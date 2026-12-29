const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const { launch, output } = require('./common.cjs');

function generate(slug, root = path.join(output, 'drafts')) {
  if (!/^[a-z][a-z0-9]*(-[a-z0-9]+)*$/.test(slug || '') || slug.length > 60) {
    throw Error('Use a short kebab-case component name, e.g. npm run tv:generate -- playback-note');
  }
  const mount = 'mount' + slug.split('-').map(s => s[0].toUpperCase() + s.slice(1)).join('');
  fs.mkdirSync(root, { recursive: true });
  const dir = path.join(root, slug);
  fs.mkdirSync(dir); // Never replace an edited draft.
  const file = path.join(dir, slug + '.js');
  fs.writeFileSync(file, `function ${mount}(parent, initialText) {
  'use strict';
  let label = document.createElement('span');
  label.className = '${slug}';
  function update(text) {
    if (label && label.textContent !== text) label.textContent = text;
  }
  update(initialText);
  parent.appendChild(label);
  return {
    update,
    dispose() {
      if (label && label.parentNode) label.parentNode.removeChild(label);
      label = null;
    }
  };
}
`, { flag: 'wx' });
  return { file, mount };
}

async function verify(draft) {
  const browser = await launch();
  try {
    const page = await browser.newPage();
    await page.addScriptTag({ path: draft.file });
    const result = await page.evaluate(name => {
      const host = document.createElement('div');
      const view = window[name](host, 'Ready');
      const initial = host.textContent;
      view.update('<b>Paused</b>');
      const content = host.textContent;
      const count = host.querySelectorAll('*').length;
      view.dispose();
      view.dispose();
      view.update('late callback');
      return [initial, content, count, host.childNodes.length];
    }, draft.mount);
    assert.deepEqual(result, ['Ready', '<b>Paused</b>', 1, 0]);
    console.log('Verified mount, safe update and cleanup:', draft.file);
  } finally {
    await browser.close();
  }
}

if (require.main === module) verify(generate(process.argv[2]));
module.exports = { generate };
