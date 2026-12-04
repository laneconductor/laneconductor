// Track AM-10148, Task 7.4: a size budget for the base plugin. Anthropic's directory accepts a NEW plugin with more than 500 KiB of text
// only from a Verified organization (the portal's Validate on the fork, 2026-12-04: "New plugins with over 500 KiB of text accepted only
// from Verified organizations"). The base keeps a margin under that limit: its text must stay at or under 480 KiB.
// Text is measured as the portal's report was matched in Task 7.1: every git-tracked file under plugins/laneconductor, except images and
// fonts, by its size in bytes (630,959 bytes at c94a0e9, before the moves of Task 7.3).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { REPO, PLUGIN_REL } from '../../scripts/build-plugin.mjs';

export const KIB = 1024;
export const BUDGET_BYTES = 480 * KIB; // 491,520 bytes; the directory's limit is 500 KiB (512,000 bytes)
const NOT_TEXT = /\.(png|jpe?g|gif|webp|ico|bmp|tiff?|svg|avif|woff2?|ttf|otf|eot)$/i;

/** Bytes of text in one folder of a git repository: the git-tracked files under it, images and fonts left out. A tracked file missing on disk is an error. */
export function textBytes(repo, rel) {
  const files = execFileSync('git', ['-C', repo, 'ls-files', '-z', '--', rel], { encoding: 'utf8' }).split('\0').filter(Boolean);
  if (!files.length) throw new Error(`no tracked file under ${rel}`);
  let total = 0;
  const sizes = [];
  for (const f of files) {
    if (NOT_TEXT.test(f)) continue;
    const abs = path.join(repo, f);
    if (!fs.existsSync(abs)) throw new Error(`${f} is tracked but missing on disk: commit the deletion or restore the file before measuring`);
    const size = fs.statSync(abs).size;
    total += size;
    sizes.push([size, f]);
  }
  return { total, largest: sizes.sort((a, b) => b[0] - a[0]).slice(0, 5) };
}

const git = (dir, ...args) => execFileSync('git', ['-C', dir, ...args], { encoding: 'utf8' });
function fixture(files) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'lc-size-'));
  git(dir, 'init', '-q', '-b', 'main');
  for (const [rel, content] of Object.entries(files)) {
    fs.mkdirSync(path.dirname(path.join(dir, rel)), { recursive: true });
    fs.writeFileSync(path.join(dir, rel), content);
  }
  git(dir, 'add', '--', '.');
  return dir;
}

test('the measure: tracked text only, images and fonts left out, untracked files ignored, a tracked file missing on disk is an error', () => {
  const dir = fixture({ 'p/a.md': 'x'.repeat(100), 'p/sub/b.json': 'y'.repeat(50), 'p/.claude-plugin/icon.png': 'z'.repeat(5000), 'p/font.woff2': 'f'.repeat(700), 'other/c.md': 'o'.repeat(9) });
  try {
    fs.writeFileSync(path.join(dir, 'p/untracked.md'), 'u'.repeat(1000));
    assert.equal(textBytes(dir, 'p').total, 150);
    fs.rmSync(path.join(dir, 'p/a.md'));
    assert.throws(() => textBytes(dir, 'p'), /tracked but missing on disk/);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('the budget fails above 480 KiB and passes at it', () => {
  const dir = fixture({ 'p/at.md': 'a'.repeat(BUDGET_BYTES), 'q/over.md': 'b'.repeat(BUDGET_BYTES + 1) });
  try {
    assert.ok(textBytes(dir, 'p').total <= BUDGET_BYTES, 'exactly 480 KiB is within the budget');
    assert.ok(textBytes(dir, 'q').total > BUDGET_BYTES, 'one byte more is over it');
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test(`the base plugin holds at most 480 KiB of text (${BUDGET_BYTES} bytes), a margin under the directory's 500 KiB for new plugins`, () => {
  const { total, largest } = textBytes(REPO, PLUGIN_REL);
  assert.ok(total <= BUDGET_BYTES, `${PLUGIN_REL} holds ${total} bytes of text (${(total / KIB).toFixed(1)} KiB), ${total - BUDGET_BYTES} bytes over the budget of ${BUDGET_BYTES}. Largest files: ${largest.map(([s, f]) => `${f} ${s}`).join(', ')}`);
});
