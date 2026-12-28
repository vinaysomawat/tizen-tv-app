const { execFileSync } = require('node:child_process');
const { readFileSync } = require('node:fs');

const base = process.argv[2];
if (!/^[a-f0-9]{40}$/.test(base)) throw Error('Expected a base commit SHA');
const files = execFileSync('git', [
  'diff', '--diff-filter=A', '--name-only', '-z', base, 'HEAD', '--', 'docs/changes'
], { encoding: 'utf8' }).split('\0').filter(name => /^docs\/changes\/[a-z0-9-]+\.md$/.test(name));
if (!files.length) throw Error('Add docs/changes/<short-name>.md using docs/change-template.md');
for (const file of files) {
  const text = readFileSync(file, 'utf8');
  const sections = text.split(/^## /m).slice(1);
  for (const title of ['Requirement', 'Acceptance criteria', 'Architecture', 'Plan', 'Verification', 'Rollback']) {
    const section = sections.find(part => part.startsWith(title + '\n'));
    if (!section || !section.slice(title.length).trim()) throw Error(file + ' needs ' + title);
    if (title === 'Architecture' && !/\b(TV[1-5]|CI1)\b/.test(section)) {
      throw Error(file + ' must reference a rule from docs/architecture.md');
    }
  }
  console.log('Checked ' + file);
}
