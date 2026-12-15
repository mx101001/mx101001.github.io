import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parse, canonical, complete, COMMANDS, formatMs } from '../assets/terminal-core.mjs';
import { DEMO_TRACKS, nextTrack, progressBar, spotifyLine } from '../assets/spotify.js';

test('alias linux risolvono al comando canonico', () => {
  assert.equal(canonical('ll'), 'ls');
  assert.equal(canonical('dir'), 'ls');
  assert.equal(canonical('np'), 'spotify');
  assert.equal(canonical('nowplaying'), 'spotify');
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
  assert.equal(parse('np').name, 'spotify');
  assert.equal(parse('').name, '');
});

test('tab completion trova candidati', () => {
  assert.ok(complete('spo').includes('spotify'));
  assert.ok(complete('pro').includes('projects'));
  assert.ok(complete('').length >= COMMANDS.length);
  assert.equal(complete('zzz').length, 0);
});

test('formatMs e progressBar', () => {
  assert.equal(formatMs(0), '0:00');
  assert.equal(formatMs(65000), '1:05');
  assert.equal(progressBar(50000, 100000, 10), '█████·····');
  assert.equal(progressBar(0, 0, 4), '····');
});

test('demo playlist avanza in modo ciclico', () => {
  assert.equal(nextTrack(0), 1);
  assert.equal(nextTrack(DEMO_TRACKS.length - 1), 0);
  assert.equal(nextTrack(-1), 0);
});

test('spotifyLine descrive lo stato', () => {
  assert.match(spotifyLine({ isPlaying: false, title: null }), /niente/);
  assert.match(spotifyLine({ mode: 'demo', isPlaying: true, title: 'X', artist: 'Y', progressMs: 1000, durationMs: 200000 }), /demo/);
});
