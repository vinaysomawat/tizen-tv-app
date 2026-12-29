const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { output } = require('./common.cjs');

module.exports = async function preview({ page, start, selectLocal, play, key, back }, report) {
  const dir = path.join(output, 'preview', report.name);
  fs.mkdirSync(dir, { recursive: true });
  report.frames = [];
  async function capture(state) {
    await page.waitForFunction(() => !document.getAnimations().some(a =>
      a.playState === 'running' && Number.isFinite(a.effect.getComputedTiming().endTime)));
    const problems = await page.evaluate(() => {
      const tiles = [...document.querySelectorAll('#list button')];
      const visible = el => el.offsetWidth && el.offsetHeight;
      const issues = [];
      for (const el of document.querySelectorAll('button, strong, small, h1, footer, header, #status')) {
        if (!visible(el)) continue;
        const r = el.getBoundingClientRect();
        if (r.x < 0 || r.y < 0 || r.right > innerWidth + 1 || r.bottom > innerHeight + 1 ||
            el.scrollWidth > el.clientWidth + 1 || el.scrollHeight > el.clientHeight + 1) {
          issues.push('Clipped ' + el.textContent.trim());
        }
      }
      const boxes = tiles.filter(visible).map(el => el.getBoundingClientRect());
      if (boxes.length && !tiles.includes(document.activeElement)) issues.push('Missing focus');
      boxes.forEach((a, i) => {
        if (boxes.slice(i + 1).some(b => a.left < b.right && b.left < a.right &&
            a.top < b.bottom && b.top < a.bottom)) issues.push('Overlapping tile ' + i);
      });
      return issues;
    });
    const file = state + '.jpg';
    await page.screenshot({ path: path.join(dir, file), quality: 85 });
    report.frames.push(file);
    assert.deepEqual(problems, [], report.name + ' ' + state + ' ' + problems.join(', '));
  }
  await start();
  await capture('home');
  const tile = await selectLocal();
  await capture('focused');
  await play();
  await page.locator('#status').getByText('Now playing').waitFor();
  await capture('playing');
  await key(19);
  await page.locator('#status').getByText('Paused').waitFor();
  await capture('paused');
  await back(tile);
  await capture('returned');

  // Hold a remote request at the browser boundary, then simulate a network failure.
  let release;
  const pending = new Promise(resolve => { release = resolve; });
  await page.route(/^https?:/, async route => { await pending; await route.abort(); });
  try {
    await page.locator('#list button').filter({ hasNotText: 'Offline' }).first().click();
    await page.locator('#status').getByText('Loading').waitFor();
    await capture('loading');
  } finally {
    release();
  }
  await page.locator('#status').getByText('Video unavailable').waitFor();
  await capture('error');
  await key(10009);
  // Inspect the empty grid background without changing the packaged catalog.
  await page.locator('#list').evaluate(el => el.replaceChildren());
  await capture('empty-layout');
};
