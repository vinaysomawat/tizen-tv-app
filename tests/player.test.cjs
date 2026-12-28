const test = require('node:test');
const assert = require('node:assert/strict');
const { existsSync, readFileSync } = require('node:fs');
const { resolve } = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require('playwright-core');

const app = resolve(__dirname, '../app');
const macChrome = '/Applications/Google Chrome 2.app/Contents/MacOS/Google Chrome';
const executablePath = process.env.CHROME_PATH || (existsSync(macChrome) && macChrome);

test('packaged library, remote controls and playback', { timeout: 60000 }, async t => {
  const browser = await chromium.launch(executablePath ? { executablePath } : { channel: 'chrome' });
  t.after(() => browser.close());
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  page.setDefaultTimeout(8000);
  const errors = [];
  const requests = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.route(/^https?:/, route => {
    requests.push(route.request().url());
    return route.abort();
  });
  await page.addInitScript(() => {
    window.registered = [];
    window.tizen = {
      tvinputdevice: { registerKey: key => registered.push(key) },
      application: { getCurrentApplication: () => ({ exit: () => { window.exited = true; } }) }
    };
  });
  await page.goto(pathToFileURL(resolve(app, 'index.html')).href);
  const tiles = page.locator('#list button');
  const video = page.locator('video');
  const press = key => page.keyboard.press(key);
  const remote = keyCode => page.evaluate(code => {
    document.dispatchEvent(new KeyboardEvent('keydown', { keyCode: code }));
  }, keyCode);

  await t.test('manifest and assets match the offline library', async () => {
    const xml = readFileSync(resolve(app, 'config.xml'), 'utf8');
    const manifest = await page.evaluate(text => {
      const doc = new DOMParser().parseFromString(text, 'application/xml');
      const attr = (tag, name) => Array.from(doc.getElementsByTagNameNS('*', tag), el => el.getAttribute(name));
      return {
        entry: attr('content', 'src'), profile: attr('profile', 'name'),
        app: attr('application', 'id'), origins: attr('access', 'origin'),
        privileges: attr('privilege', 'name')
      };
    }, xml);
    assert.deepEqual(manifest.entry, ['index.html']);
    assert.deepEqual(manifest.profile, ['tv-samsung']);
    assert.deepEqual(manifest.app, ['DuskPlay01.Player']);
    assert.deepEqual(manifest.privileges.sort(), [
      'http://tizen.org/privilege/internet', 'http://tizen.org/privilege/tv.inputdevice'
    ]);
    const catalog = await page.evaluate(() => clips);
    assert.equal(await tiles.count(), catalog.length);
    const origins = new Set();
    for (const clip of catalog) {
      if (/^https:\/\//.test(clip.url)) origins.add(new URL(clip.url).origin);
      else assert.ok(existsSync(resolve(app, clip.url)), clip.url);
    }
    assert.deepEqual(manifest.origins.sort(), [...origins].sort());
    assert.ok(await page.evaluate(() => Array.from(document.images).every(img => img.naturalWidth)));
    assert.deepEqual(requests, []);
    assert.deepEqual(await page.evaluate(() => registered), ['MediaPlay', 'MediaPause', 'MediaPlayPause']);
  });

  await t.test('four-way focus stays in bounds and Back restores the selected tile', async () => {
    for (const [key, index] of [['Left', 0], ['Down', 3], ['Right', 4], ['Up', 1], ['Right', 2], ['Right', 2], ['Left', 1], ['Down', 4]]) {
      await press('Arrow' + key);
      assert.ok(await tiles.nth(index).evaluate(el => el === document.activeElement), key);
    }
    await press('Enter');
    await page.waitForFunction(() => document.querySelector('video').currentTime > 0);
    await remote(19);
    assert.ok(await video.evaluate(v => v.paused));
    const start = await video.evaluate(v => v.currentTime);
    // Allow several frames to pass so a broken Pause mapping fails.
    await page.waitForTimeout(300);
    assert.equal(await video.evaluate(v => v.currentTime), start);
    await remote(415);
    await page.waitForFunction(time => document.querySelector('video').currentTime > time + 0.2, start);
    await remote(19);
    const pausedAt = await video.evaluate(v => v.currentTime);
    await press('ArrowRight');
    assert.ok(await video.evaluate(v => v.currentTime) >= pausedAt + 4.9);
    await press('ArrowLeft');
    assert.ok(await video.evaluate(v => v.currentTime) < pausedAt + 0.5);
    await video.evaluate(v => { v.currentTime = v.duration - 0.25; });
    await remote(10252);
    await page.waitForFunction(() => {
      const v = document.querySelector('video');
      return !v.paused && v.currentTime < 1;
    });
    await remote(10009);
    assert.ok(await video.evaluate(v => v.paused && !v.hasAttribute('src')));
    assert.ok(await tiles.nth(4).evaluate(el => el === document.activeElement));
  });

  await t.test('repeated playback releases the decoder source and restores focus', async () => {
    for (let cycle = 0; cycle < 3; cycle++) {
      await remote(13);
      await page.waitForFunction(() => document.querySelector('video').currentTime > 0);
      assert.equal(await video.count(), 1);
      await remote(10009);
      await page.waitForFunction(() => document.querySelector('video').readyState === 0);
      assert.ok(await video.evaluate(v => v.paused && !v.hasAttribute('src')));
      assert.ok(await tiles.nth(4).evaluate(el => el === document.activeElement));
    }
    assert.deepEqual(requests, []);
  });

  await t.test('unavailable streams allow retry and return to library', async () => {
    await tiles.first().click();
    await page.getByText('Video unavailable').waitFor();
    await press('Enter');
    await page.getByText('Video unavailable').waitFor();
    assert.equal(requests.length, 2);
    await page.click('#back');
    await remote(10009);
    assert.ok(await page.evaluate(() => window.exited));
  });
  assert.deepEqual(errors, []);
});
