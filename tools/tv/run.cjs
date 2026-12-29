const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const { profiles, budgets, output, limit, scriptBytes, launch, open } = require('./common.cjs');

async function run(mode, profile) {
  assert.ok(['memory', 'audit', 'preview'].includes(mode), 'Unknown check');
  const names = profile ? [profile] : mode === 'memory' ? ['legacy-hd'] : Object.keys(profiles);
  assert.ok(names.every(name => Object.hasOwn(profiles, name)), 'Unknown TV profile');
  const check = require('./' + mode + '.cjs');
  fs.mkdirSync(output, { recursive: true });
  const file = path.join(output, mode + '.json');
  const report = { mode, started: new Date().toISOString(), budgets, results: [], passed: false };
  let browser;
  try {
    report.scriptBytes = scriptBytes();
    limit('scriptBytes', report.scriptBytes);
    browser = await launch();
    report.browser = browser.version();
    for (const name of names) {
      const result = { name, ...profiles[name] };
      report.results.push(result);
      const session = await open(browser, name, result);
      try {
        await check(session, result);
        assert.deepEqual(session.errors, []);
        result.passed = true;
        const { focusSamples, ...summary } = result;
        console.log(name, summary);
      } finally {
        await session.page.close();
      }
    }
    if (mode === 'preview') {
      const sections = report.results.map(({ name, width, height, frames }) =>
        `<h2>${name} · ${width} × ${height}</h2><section>` +
        frames.map(file => `<a href="${name}/${file}"><img src="${name}/${file}" loading="lazy"
          alt="">${file.slice(0, -4)}</a>`).join('') + '</section>');
      fs.writeFileSync(path.join(output, 'preview/index.html'), `<!doctype html>
        <meta charset="utf-8"><title>Dusk Player previews</title>
        <style>body{background:#101115;color:white;font:16px system-ui;margin:4vw}
        section{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(300px,100%),1fr));gap:20px}
        img{display:block;width:100%;margin-bottom:6px}a{color:#ff9e82}</style>
        <h1>Dusk Player previews</h1>${report.started} · Empty layout is simulated.
        ${sections.join('')}`);
    }
    report.passed = true;
  } catch (error) {
    report.error = error.message;
    throw error;
  } finally {
    fs.writeFileSync(file, JSON.stringify(report, null, 2) + '\n');
    console.log(file);
    if (browser) await browser.close();
  }
}

run(...process.argv.slice(2)).catch(error => {
  console.error(error.message);
  process.exitCode = 1;
});
