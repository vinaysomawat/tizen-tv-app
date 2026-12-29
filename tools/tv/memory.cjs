const assert = require('node:assert/strict');
const { limit } = require('./common.cjs');

module.exports = async function memory({ page, client, start, selectLocal, play, back, requests }, report) {
  // Instrument only this disposable page. Track IDs rather than retaining callbacks.
  await page.addInitScript(() => {
    const timers = new Set();
    const timeout = window.setTimeout;
    const interval = window.setInterval;
    window.setTimeout = (fn, delay, ...args) => {
      const id = timeout(() => {
        timers.delete(id);
        fn(...args);
      }, delay);
      timers.add(id);
      return id;
    };
    window.setInterval = (...args) => {
      const id = interval(...args);
      timers.add(id);
      return id;
    };
    for (const key of ['clearInterval', 'clearTimeout']) {
      const clear = window[key];
      window[key] = id => { timers.delete(id); clear(id); };
    }
    window.duskTimers = () => timers.size;
  });
  await start();
  Object.assign(report, await page.evaluate(() => ({
    cards: document.querySelectorAll('#list button').length,
    posterBytes: [...document.querySelectorAll('#list img')]
      .reduce((sum, img) => sum + img.naturalWidth * img.naturalHeight * 4, 0),
    players: document.querySelectorAll('video').length
  })));
  for (const metric of ['cards', 'posterBytes', 'players']) limit(metric, report[metric]);
  assert.equal(report.players, 1);
  const tile = await selectLocal();
  const visibility = hidden => page.evaluate(value => {
    Object.defineProperty(document, 'hidden', { configurable: true, value });
    document.dispatchEvent(new Event('visibilitychange'));
  }, hidden);
  report.samples = [];
  report.suspensions = 0;
  for (let cycle = 1; cycle <= 25; cycle++) {
    report.cycle = cycle;
    await play();
    assert.equal(await page.locator('video').count(), 1);
    if (cycle <= 10) {
      await visibility(true);
      assert.ok(await page.evaluate(() => {
        const v = document.querySelector('video');
        return v.paused && !v.hasAttribute('src') && !window.duskTimers();
      }), 'Source or timer survived suspension');
      await visibility(false);
      await page.waitForFunction(() => {
        const v = document.querySelector('video');
        return !v.paused && v.currentTime > 0 && v.readyState >= 2;
      });
      report.suspensions++;
    }
    await back(tile);
    assert.equal(await page.evaluate(() => window.duskTimers()), 0, 'Timer survived Back');
    assert.equal(requests.length, 0, 'Unexpected network request');
    if (cycle % 5) continue;
    await client.send('HeapProfiler.collectGarbage');
    const { nodes, jsEventListeners } = await client.send('Memory.getDOMCounters');
    const { usedSize } = await client.send('Runtime.getHeapUsage');
    report.samples.push({ cycle, nodes, listeners: jsEventListeners, heapBytes: usedSize });
    const warm = report.samples[0];
    report.growth = {
      nodeGrowth: nodes - warm.nodes,
      listenerGrowth: jsEventListeners - warm.listeners,
      heapGrowthBytes: usedSize - warm.heapBytes
    };
    for (const [metric, value] of Object.entries(report.growth)) limit(metric, value);
  }
};
