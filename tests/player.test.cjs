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

  await t.test('Top Videos groups the curated row below the library', async () => {
    const group = page.getByRole('group', { name: 'Top Videos' });
    const heading = group.getByRole('heading', { name: 'Top Videos' });
    assert.ok(await heading.isVisible());
    assert.deepEqual(await group.locator('strong').allTextContents(),
      ['Passing Traffic', 'Neon Horizon', 'City Walk']);
    const label = await heading.boundingBox();
    const above = await tiles.first().boundingBox();
    const below = await group.locator('button').first().boundingBox();
    assert.ok(above.y + above.height < label.y && label.y + label.height < below.y);
    assert.equal(await page.locator(':focus strong').textContent(), 'Flower in Bloom');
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
    const client = await page.context().newCDPSession(page);
    async function sample() {
      await client.send('HeapProfiler.collectGarbage');
      return client.send('Memory.getDOMCounters');
    }
    let warm;
    for (let cycle = 1; cycle <= 25; cycle++) {
      await remote(13);
      await page.waitForFunction(() => document.querySelector('video').currentTime > 0);
      assert.equal(await video.count(), 1);
      await remote(10009);
      await page.waitForFunction(() => document.querySelector('video').readyState === 0);
      assert.ok(await video.evaluate(v => v.paused && !v.hasAttribute('src')));
      assert.ok(await tiles.nth(4).evaluate(el => el === document.activeElement));
      if (cycle === 5) warm = await sample();
    }
    const end = await sample();
    await client.detach();
    // Allow a little browser bookkeeping, but catch one retained object per visit.
    assert.ok(end.jsEventListeners <= warm.jsEventListeners + 2, JSON.stringify({ warm, end }));
    assert.ok(end.nodes <= warm.nodes + 10, JSON.stringify({ warm, end }));
    assert.deepEqual(requests, []);
  });

  await t.test('poster pixels stay within the six-tile memory budget', async () => {
    const images = await page.locator('#list img').evaluateAll(items =>
      items.map(img => [img.naturalWidth, img.naturalHeight]));
    for (const [width, height] of images) {
      assert.ok(width > 0 && width <= 640 && height > 0 && height <= 360, width + ' x ' + height);
    }
    assert.ok(images.reduce((sum, [w, h]) => sum + w * h * 4, 0) <= 5529600);
  });

  await t.test('hidden controls skip timeline writes and refresh on reveal', async () => {
    await tiles.nth(4).click();
    try {
      await page.locator('main.hidden').waitFor({ state: 'attached' });
      const writes = await page.evaluate(() => {
        const observer = new MutationObserver(() => {});
        observer.observe(document.querySelector('.timeline'), {
          attributes: true, childList: true, subtree: true, characterData: true
        });
        for (let i = 0; i < 100; i++) {
          document.querySelector('video').dispatchEvent(new Event('timeupdate'));
        }
        const count = observer.takeRecords().length;
        observer.disconnect();
        return count;
      });
      assert.equal(writes, 0);
      await video.evaluate(v => { v.currentTime = 12; });
      await page.waitForFunction(() => !document.querySelector('video').seeking);
      await press('ArrowUp');
      assert.equal(await page.locator('#elapsed').textContent(), '0:12');
    } finally {
      await remote(10009);
    }
  });

  await t.test('backgrounding unloads the source and preserves play or pause intent', async () => {
    const visibility = hidden => page.evaluate(value => {
      Object.defineProperty(document, 'hidden', { configurable: true, value });
      document.dispatchEvent(new Event('visibilitychange'));
    }, hidden);
    await tiles.nth(4).click();
    try {
      await page.waitForFunction(() => document.querySelector('video').currentTime > 0);
      await remote(19);
      await video.evaluate(v => { v.currentTime = 7; });
      await page.waitForFunction(() => !document.querySelector('video').seeking);
      for (const playing of [false, true]) {
        if (playing) await remote(415);
        const time = await video.evaluate(v => v.currentTime);
        await visibility(true);
        assert.ok(await video.evaluate(v => v.paused && !v.hasAttribute('src')));
        await visibility(false);
        await page.waitForFunction(() => {
          const v = document.querySelector('video');
          return v.readyState >= 2 && !v.seeking && v.currentTime >= 6.9;
        });
        assert.equal(await video.evaluate(v => v.paused), !playing);
        if (playing) await page.waitForFunction(t => document.querySelector('video').currentTime > t + 0.1, time);
        else assert.ok(Math.abs(await video.evaluate(v => v.currentTime) - time) < 0.1);
      }
      await visibility(true);
      await page.evaluate(() => {
        Object.defineProperty(document, 'hidden', { configurable: true, value: false });
        document.dispatchEvent(new Event('visibilitychange'));
        document.dispatchEvent(new KeyboardEvent('keydown', { keyCode: 10009 }));
      });
      assert.ok(await video.evaluate(v => v.hidden && v.paused && !v.hasAttribute('src')));
      assert.ok(await tiles.nth(4).evaluate(el => el === document.activeElement));
    } finally {
      await page.evaluate(() => { delete document.hidden; });
      if (await video.isVisible()) await remote(10009);
    }
  });

  await t.test('unavailable streams allow retry and return to library', async () => {
    await tiles.first().locator('strong').click();
    await page.getByText('Video unavailable').waitFor();
    await press('Enter');
    await page.getByText('Video unavailable').waitFor();
    assert.equal(requests.length, 2);
    assert.ok(await video.evaluate(v => v.paused && !v.hasAttribute('src')));
    await page.click('#back');
    await remote(10009);
    assert.ok(await page.evaluate(() => window.exited));
  });

  const catalog = readFileSync(resolve(app, 'clips.js'), 'utf8');
  let fixture;
  await page.route('**/clips.js', route => route.fulfill({
    contentType: 'application/javascript', body: fixture
  }));

  await t.test('empty curation at startup keeps the complete offline library', async () => {
    fixture = catalog.replace(/const topVideos = \[[\s\S]*?\];/, 'const topVideos = [];');
    assert.notEqual(fixture, catalog);
    await page.reload();
    assert.equal(await page.getByRole('heading', { name: 'Top Videos' }).count(), 0);
    assert.equal(await tiles.count(), 6);
    for (const code of [40, 39, 13]) await remote(code);
    await page.waitForFunction(() => document.querySelector('video').currentTime > 0);
    await remote(10009);
    assert.equal(await page.locator(':focus strong').textContent(), 'Neon Horizon');
  });

  await t.test('Right stops at a partial row even when catalog order matches display order', async () => {
    fixture = catalog + '\nclips.splice(2, 1);';
    await page.reload();
    await remote(39);
    await remote(39);
    assert.equal(await page.locator(':focus strong').textContent(), 'City Road');
    await remote(40);
    assert.equal(await page.locator(':focus strong').textContent(), 'Neon Horizon');
  });

  await t.test('uneven sections follow visual rows and restore the reordered selection', async () => {
    // Leave Flower and Passing Traffic above City Road, Neon Horizon and City Walk.
    fixture = catalog + '\nclips.splice(2, 1); topVideos[0] = clips[1];';
    await page.reload();
    assert.deepEqual(await page.locator('#library-tiles strong').allTextContents(),
      ['Flower in Bloom', 'Passing Traffic']);
    const check = async (key, title) => {
      await press('Arrow' + key);
      assert.equal(await page.locator(':focus strong').textContent(), title, key);
    };
    await check('Right', 'Passing Traffic');
    await check('Right', 'Passing Traffic');
    await check('Down', 'Neon Horizon');
    await check('Right', 'City Walk');
    await check('Up', 'Passing Traffic');
    await check('Down', 'Neon Horizon');
    await check('Left', 'City Road');
    await check('Left', 'City Road');
    await remote(13);
    await page.getByText('Video unavailable').waitFor();
    assert.equal(await page.locator('main h1').textContent(), 'City Road');
    await remote(10009);
    assert.equal(await page.locator(':focus strong').textContent(), 'City Road');
    await check('Up', 'Flower in Bloom');
  });

  await t.test('empty catalog ignores selection and allows Back', async () => {
    fixture = catalog + '\nclips.length = 0;';
    await page.reload();
    assert.equal(await tiles.count(), 0);
    assert.equal(await page.getByRole('heading', { name: 'Top Videos' }).count(), 0);
    for (const code of [40, 13, 415, 10009]) await remote(code);
    assert.ok(await video.isHidden());
    assert.ok(await page.evaluate(() => window.exited));
  });
  assert.deepEqual(errors, []);
});
