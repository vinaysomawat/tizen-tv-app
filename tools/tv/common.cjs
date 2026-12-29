const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require('playwright-core');
const profiles = require('./profiles.json');
const budgets = require('./budgets.json');
const app = path.resolve(__dirname, '../../app');
const output = path.resolve(__dirname, '../../.tv-artifacts');
const url = pathToFileURL(path.join(app, 'index.html')).href;

function limit(metric, value) {
  const max = budgets[metric];
  assert.ok(Number.isFinite(value) && Number.isFinite(max) && value <= max,
    metric + ' measured ' + value + ', limit ' + max);
}

function scriptBytes() {
  return fs.readdirSync(app, { recursive: true })
    .filter(name => name.endsWith('.js') && !name.startsWith('.buildResult/'))
    .reduce((total, name) => total + fs.statSync(path.join(app, name)).size, 0);
}

function launch() {
  const mac = '/Applications/Google Chrome 2.app/Contents/MacOS/Google Chrome';
  const executablePath = process.env.CHROME_PATH || (fs.existsSync(mac) && mac);
  return chromium.launch(executablePath ? { executablePath } : { channel: 'chrome' });
}

async function open(browser, name, report) {
  const { width, height, cpu } = profiles[name];
  const page = await browser.newPage({ viewport: { width, height }, serviceWorkers: 'block' });
  page.setDefaultTimeout(12000);
  const client = await page.context().newCDPSession(page);
  await client.send('Emulation.setCPUThrottlingRate', { rate: cpu });
  const errors = [];
  const requests = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('crash', () => errors.push('Chrome page crashed'));
  await page.route(/^https?:/, route => {
    requests.push(route.request().resourceType());
    return route.abort();
  });
  const key = keyCode => page.evaluate(code => {
    document.dispatchEvent(new KeyboardEvent('keydown', { keyCode: code }));
  }, keyCode);
  async function start() {
    await page.goto(url);
    const ready = await page.evaluate(async () => {
      await Promise.all([...document.images].map(img => img.decode()));
      await new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)));
      if (!document.querySelector('#list button:focus')) throw Error('No initial focus');
      return performance.now();
    });
    report.startupRequests = requests.length;
    limit('startupRequests', requests.length);
    return ready;
  }
  async function selectLocal() {
    const tiles = page.locator('#list button');
    const local = tiles.filter({ has: page.locator('small', { hasText: /^Offline$/ }) }).first();
    await local.focus();
    return local;
  }
  async function play() {
    await key(13);
    await page.waitForFunction(() => {
      const v = document.querySelector('video');
      return !v.hidden && !v.paused && v.videoWidth && v.currentTime > 0;
    });
  }
  async function back(tile) {
    await key(10009);
    await page.waitForFunction(() => {
      const v = document.querySelector('video');
      return v.hidden && v.paused && !v.hasAttribute('src') && v.readyState === 0;
    });
    assert.ok(await tile.evaluate(el => el === document.activeElement), 'Focus lost on Back');
  }
  return { page, client, errors, requests, key, start, selectLocal, play, back };
}

module.exports = { profiles, budgets, output, limit, scriptBytes, launch, open };
