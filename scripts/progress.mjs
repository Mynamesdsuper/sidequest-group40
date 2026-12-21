#!/usr/bin/env node
// Progress bar in README.md, computed from the plan and the task issues (closed issue = DONE).
//   npm run progress              rewrite the block between the progress markers of README.md
//   npm run progress -- --print   only print the block (used at the start of every session)
// Self-check: node --test scripts/progress.test.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { ROOT, loadPlan, repoName, loadIssuesByTask } from './lib.mjs';

const START = '<!-- progress:start -->';
const END = '<!-- progress:end -->';
const WIDTH = 30;

export function bar(label, done, total) {
  const pct = total ? Math.round((done / total) * 100) : 0;
  const full = Math.round((pct / 100) * WIDTH);
  return `${label.padEnd(16)}${'█'.repeat(full)}${'░'.repeat(WIDTH - full)} ${String(pct).padStart(3)}%  (${done}/${total})`;
}

export function progressBlock(tasks, isDone, today) {
  const count = (list) => [list.filter(isDone).length, list.length];
  const requirements = tasks.filter((t) => /^R\d/.test(t.id));
  return [
    START,
    `**Progress on ${today}** (closed task issues; rebuild with \`npm run progress\`):`,
    '',
    '```text',
    bar('Plan tasks', ...count(tasks)),
    bar('Requirements', ...count(requirements)),
    ...['P1', 'P2', 'P3'].map((p) => bar(`  ${p} tasks`, ...count(tasks.filter((t) => t.owner === p)))),
    '```',
    END,
  ].join('\n');
}

export function replaceBlock(readme, block) {
  const from = readme.indexOf(START);
  const to = readme.indexOf(END);
  if (from < 0 || to < from) throw new Error(`README.md has no ${START} ... ${END} block`);
  return readme.slice(0, from) + block + readme.slice(to + END.length);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { tasks, team } = loadPlan();
  const issues = loadIssuesByTask(repoName(team));
  const isDone = (t) => issues.get(t.id)?.state === 'CLOSED';
  const file = join(ROOT, 'README.md');
  const block = progressBlock(tasks, isDone, new Date().toISOString().slice(0, 10));
  if (!process.argv.includes('--print')) writeFileSync(file, replaceBlock(readFileSync(file, 'utf8'), block));
  console.log(block);
}
