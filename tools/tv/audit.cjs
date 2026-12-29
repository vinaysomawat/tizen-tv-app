const assert = require('node:assert/strict');
const { limit } = require('./common.cjs');

module.exports = async function audit({ page, start, selectLocal, key, back, requests }, report) {
  report.starts = [];
  for (let i = 0; i < 5; i++) {
    const ms = await start();
    report.starts.push(ms);
    limit('startupMs', ms);
  }
  report.startupMs = Math.max(...report.starts);
  report.focusSamples = await page.evaluate(async () => {
    const times = [];
    for (let i = 0; i < 100; i++) {
      const before = document.activeElement;
      const t = performance.now();
      document.dispatchEvent(new KeyboardEvent('keydown', { keyCode: i % 2 ? 37 : 39 }));
      if (document.activeElement === before) throw Error('Focus did not move at input ' + i);
      await new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)));
      times.push(performance.now() - t);
    }
    return times;
  });
  report.focusP95Ms = [...report.focusSamples].sort((a, b) => a - b)[94];
  limit('focusP95Ms', report.focusP95Ms);
  const tile = await selectLocal();
  report.playbackMs = await page.evaluate(async () => {
    const video = document.querySelector('video');
    const t = performance.now();
    document.dispatchEvent(new KeyboardEvent('keydown', { keyCode: 13 }));
    while (video.paused || !video.videoWidth || video.currentTime <= 0) {
      if (video.error || performance.now() - t > 10000) throw Error('Playback did not start');
      await new Promise(requestAnimationFrame);
    }
    return performance.now() - t;
  });
  limit('playbackMs', report.playbackMs);
  await key(19);
  assert.ok(await page.locator('video').evaluate(v => v.paused));
  await back(tile);
  assert.equal(requests.length, 0);
};
