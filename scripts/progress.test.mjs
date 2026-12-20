// Self-check of the README progress bar (built-in node:test, no dependency): node --test scripts/progress.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { bar, progressBlock, replaceBlock } from './progress.mjs';

test('bar rounds the percentage and always has the same width', () => {
  assert.equal(bar('X', 1, 3), `X${' '.repeat(15)}${'█'.repeat(10)}${'░'.repeat(20)}  33%  (1/3)`);
  assert.match(bar('X', 0, 0), /  0%  \(0\/0\)$/);
  assert.equal(bar('X', 5, 5).split('█').length - 1, 30);
});

test('progressBlock counts requirements and owners separately', () => {
  const tasks = [
    { id: 'R01', owner: 'P1' },
    { id: 'R02', owner: 'P1' },
    { id: 'SETUP', owner: 'P3' },
  ];
  const block = progressBlock(tasks, (t) => t.id !== 'R02', '2026-12-20');
  assert.match(block, /Plan tasks .* 67%  \(2\/3\)/);
  assert.match(block, /Requirements .* 50%  \(1\/2\)/);
  assert.match(block, /P2 tasks .*  0%  \(0\/0\)/);
});

test('replaceBlock keeps the text around the markers and refuses a README without them', () => {
  const readme = 'a\n<!-- progress:start -->\nold\n<!-- progress:end -->\nb';
  assert.equal(replaceBlock(readme, 'NEW'), 'a\nNEW\nb');
  assert.throws(() => replaceBlock('no markers', 'NEW'));
});
