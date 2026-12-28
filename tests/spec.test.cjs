const test = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { resolve } = require('node:path');
const { validateSpec } = require('./check-plan.cjs');

const read = file => readFileSync(resolve(__dirname, '../docs', file), 'utf8');
const template = read('change-template.md');
const architecture = read('architecture.md');
const example = read('changes/delivery-workflow.md');
const check = text => validateSpec(text, template, architecture);

test('a complete feature spec names applicable architecture rules', () => {
  check(example);
  check(example.replaceAll('\n', '\r\n'));
});

test('incomplete specs and copied template prompts fail', () => {
  assert.throws(() => check(example.split('## Rollback')[0]), /Rollback/);
  assert.throws(() => check(example + '\n## Plan\nDuplicate'), /Duplicate/);
  assert.throws(() => check(template.replace('Name applicable', 'TV1. Name applicable')), /Requirement/);
});

test('a valid rule cannot hide an unknown architecture reference', () => {
  assert.throws(() => check(example.replace('CI1', 'CI1 and TV99')), /rule IDs/);
});
