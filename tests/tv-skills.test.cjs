const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const { once } = require('node:events');
const { createPreview } = require('../preview.cjs');
const { generate } = require('../tools/tv/generate.cjs');
const { budgets, limit, profiles, launch } = require('../tools/tv/common.cjs');

test('both agents use one definition for each TV skill', () => {
  for (const name of ['tizen-code-generator', 'tv-live-preview', 'memory-guard', 'performance-audit']) {
    const file = agent => path.resolve(__dirname, '..', agent, 'skills', name, 'SKILL.md');
    assert.equal(fs.realpathSync(file('.agents')), fs.realpathSync(file('.claude')));
    const lines = fs.readFileSync(file('.agents'), 'utf8').split(/\r?\n/);
    assert.deepEqual(lines.slice(0, 2), ['---', 'name: ' + name]);
    assert.match(lines[2], /^description: .+/);
    assert.equal(lines[3], '---');
  }
});

test('draft names cannot escape the folder or overwrite prior work', t => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dusk-'));
  t.after(() => fs.rmSync(dir, { recursive: true }));
  for (const slug of ['../outside', '', 'bad name', 'a'.repeat(61)]) {
    assert.throws(() => generate(slug, dir), /kebab-case/);
  }
  const draft = generate('playback-note', dir);
  assert.equal(draft.mount, 'mountPlaybackNote');
  fs.writeFileSync(draft.file, 'edited');
  assert.throws(() => generate('playback-note', dir), { code: 'EEXIST' });
  assert.equal(fs.readFileSync(draft.file, 'utf8'), 'edited');
});

test('budget checks reject missing measurements and regressions', () => {
  for (const [key, max] of Object.entries(budgets)) {
    limit(key, max);
    for (const value of [max + 1, NaN, undefined]) assert.throws(() => limit(key, value));
  }
  assert.throws(() => limit('unknown', 0));
});

test('live TV profiles, remote playback and focus restoration', { timeout: 30000 }, async t => {
  const server = createPreview(true).listen(0, '127.0.0.1');
  t.after(() => server.close());
  await once(server, 'listening');
  const origin = 'http://127.0.0.1:' + server.address().port;
  const browser = await launch();
  t.after(() => browser.close());
  const page = await browser.newPage();
  page.setDefaultTimeout(5000);
  await page.route('**/*', route => route.request().url().startsWith(origin + '/') ?
    route.continue() : route.abort());
  await page.goto(origin + '/tv');
  await page.frameLocator('iframe').locator('#list button').first().waitFor();
  const frame = page.frames()[1];
  for (const [name, { width, height }] of Object.entries(profiles)) {
    await page.selectOption('#profile', name);
    await frame.waitForFunction(([w, h]) => innerWidth === w && innerHeight === h, [width, height]);
  }
  const press = code => page.click('[data-key="' + code + '"]');
  await press(40);
  await press(39);
  const focused = frame.locator('#list button:focus');
  assert.match(await focused.textContent(), /Neon Horizon/);
  await press(13);
  await frame.waitForFunction(() => document.querySelector('video').currentTime > 0);
  await press(19);
  assert.ok(await frame.locator('video').evaluate(v => v.paused));
  await press(415);
  await frame.waitForFunction(() => !document.querySelector('video').paused);
  await press(10009);
  assert.match(await focused.textContent(), /Neon Horizon/);
  await page.keyboard.press('ArrowLeft');
  assert.match(await focused.textContent(), /Passing Traffic/);
  await Promise.all([frame.waitForNavigation(), page.click('#reload')]);
  assert.match(await focused.textContent(), /Flower in Bloom/);
});
