const { execFileSync } = require('node:child_process');

function git(...args) {
  return execFileSync('git', args, { encoding: 'utf8' });
}

function sections(text) {
  const result = new Map();
  for (const section of text.replace(/\r\n/g, '\n').split(/^## /m).slice(1)) {
    const [title, ...lines] = section.split('\n');
    if (result.has(title)) throw Error('Duplicate section ' + title);
    result.set(title, lines.join('\n').trim());
  }
  return result;
}

function validateSpec(text, template, architecture) {
  const spec = sections(text);
  for (const [title, prompt] of sections(template)) {
    const body = spec.get(title);
    if (!body || body.includes(prompt)) throw Error('Complete the ' + title + ' section');
  }
  const known = new Set(Array.from(architecture.matchAll(/^\| ([A-Z]+\d+) \|/gm), match => match[1]));
  const refs = spec.get('Architecture').match(/\b(?:TV|CI)\d+\b/g) || [];
  if (!refs.length || refs.some(id => !known.has(id))) {
    throw Error('Reference existing rule IDs from docs/architecture.md');
  }
}

if (require.main === module) {
  const base = process.argv[2];
  if (!/^[a-f0-9]{40}$/.test(base)) throw Error('Expected a base commit SHA');
  const names = git('diff', '--diff-filter=A', '--name-only', '-z', base, 'HEAD', '--', 'docs/changes');
  const files = names.split('\0').filter(name => name.endsWith('.md'));
  if (!files.length) throw Error('Add docs/changes/<short-name>.md using docs/change-template.md');
  const template = git('show', 'HEAD:docs/change-template.md');
  const architecture = git('show', 'HEAD:docs/architecture.md');
  for (const file of files) {
    if (!/^docs\/changes\/[a-z0-9]+(-[a-z0-9]+)*\.md$/.test(file)) throw Error('Invalid spec name ' + file);
    try {
      validateSpec(git('show', 'HEAD:' + file), template, architecture);
      console.log('Checked ' + file);
    } catch (error) {
      throw Error(file + ' — ' + error.message);
    }
  }
}

module.exports = { validateSpec };
