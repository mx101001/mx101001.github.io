import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parse, canonical, complete, COMMANDS, formatMs } from '../assets/terminal-core.mjs';

test('alias linux risolvono al comando canonico', () => {
  assert.equal(canonical('ll'), 'ls');
  assert.equal(canonical('dir'), 'ls');
  assert.equal(canonical('portfolio'), 'projects');
  assert.equal(canonical('chi'), 'about');
  assert.equal(canonical('cls'), 'clear');
  assert.equal(canonical('gh'), 'github');
  assert.equal(canonical('sconosciuto'), 'sconosciuto');
});

test('parse separa comando e argomenti', () => {
  assert.deepEqual(parse('  cat   about.txt ').args, ['about.txt']);
  assert.equal(parse('open life').name, 'open');
  assert.equal(parse('open life').args[0], 'life');
  assert.equal(parse('ll').name, 'ls');
  assert.equal(parse('').name, '');
});

test('tab completion trova candidati', () => {
  assert.ok(complete('pro').includes('projects'));
  assert.ok(complete('ski').includes('skills'));
  assert.ok(complete('').length >= COMMANDS.length);
  assert.equal(complete('zzz').length, 0);
});

test('formatMs', () => {
  assert.equal(formatMs(0), '0:00');
  assert.equal(formatMs(65000), '1:05');
});
