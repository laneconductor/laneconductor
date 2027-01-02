import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { readTrackFiles } from '../shared/read/docs.ts';
import { githubSource } from '../shared/read/github.ts';
import { summarize } from '../shared/read/summary.ts';
import { readProject } from '../server/projects/local.ts';
import { fakeGitHub, memory } from './fake-github.ts';

const sample = path.join(import.meta.dirname, 'fixtures', 'sample-project');
const script = path.join(import.meta.dirname, '../../connector/bin/lc-board.mjs');
const repo = { owner: 'owner', name: 'repo' };
const NOW = Date.parse('2027-01-02T10:00:00Z');
const TOKEN = 'ghu_token_of_the_test';

let tmp: string;
beforeAll(async () => { tmp = await fs.mkdtemp(path.join(os.tmpdir(), 'boardroom-signed-')); });
afterAll(() => fs.rm(tmp, { recursive: true, force: true }));

const comparable = <T extends { stamp: string; readAt: string; folder: string }>({ stamp, readAt, folder, ...rest }: T) => rest;

const index = (number: number, title: string, lane = 'plan') => [`conductor/tracks/XX-${number}-t/index.md`, `# Track XX-${number}: ${title}\n\n**Lane**: ${lane}\n**Lane Status**: queue\n**Type**: dev\n`] as const;

async function project(name: string, files: Record<string, string>): Promise<string> {
  const dir = path.join(tmp, name);
  for (const [file, text] of Object.entries(files)) {
    await fs.mkdir(path.dirname(path.join(dir, file)), { recursive: true });
    await fs.writeFile(path.join(dir, file), text);
  }
  return dir;
}

const open = async (dir: string, options: Parameters<typeof fakeGitHub>[1] = {}, token = TOKEN) => {
  const github = await fakeGitHub(dir, { token: TOKEN, ...options });
  const source = await githubSource(repo, { fetch: github.fetch, kept: memory(), now: () => NOW, token });
  return { github, source };
};

describe('a private repository, signed in', () => {
  it('TC-6: gives the same as the same files in a folder, with the files asked for in batches', async () => {
    const { github, source } = await open(sample);
    const answer = await summarize({ name: 'Sample' }, source);
    expect(comparable(answer)).toEqual(comparable(await readProject({ name: 'Sample', path: sample }, script)));
    expect(github.raw).toEqual([]);
    const batches = github.api.filter((a) => a === 'graphql').length;
    expect(batches).toBeGreaterThan(0);
    // Far fewer requests than files.
    expect(github.api.length).toBeLessThan(15);
    expect(github.api.filter((a) => a.startsWith('git/blobs/'))).toEqual([]);
  });

  it('TC-12: sends the token to the API and nowhere else', async () => {
    const { github, source } = await open(sample);
    await summarize({ name: 'Sample' }, source);
    await source.waiting!();
    expect(github.sent.every(([url, authorization]) => url.startsWith('https://api.github.com/') && authorization === `Bearer ${TOKEN}`)).toBe(true);
  });

  it('reads a track’s own files, through the API only', async () => {
    const dir = await project('plan', Object.fromEntries([index(3, 'Read'), ['conductor/tracks/XX-3-t/plan.md', '## Phase 1\n']]));
    const { github, source } = await open(dir);
    const files = await readTrackFiles(source.read, 'XX-3-t');
    expect(files.map((f) => [f.name, f.text === null])).toEqual([['index.md', false], ['plan.md', false], ['spec.md', true], ['test.md', true]]);
    expect(files[0]!.text).toContain('## Phase 1');
    expect(github.raw).toEqual([]);
  });

  it('asks for a file on its own when a batch does not give its text', async () => {
    const { github, source } = await open(sample, { noText: true });
    const answer = await summarize({ name: 'Sample' }, source);
    expect(comparable(answer)).toEqual(comparable(await readProject({ name: 'Sample', path: sample }, script)));
    expect(github.api.some((a) => a.startsWith('git/blobs/'))).toBe(true);
  });

  it('TC-7: says that the sign-in has ended', async () => {
    await expect(open(sample, {}, 'ghu_run_out')).rejects.toMatchObject({ code: 'signed_out' });
  });

  it('without a sign-in cannot be read, and says what would help', async () => {
    const github = await fakeGitHub(sample, { token: TOKEN });
    await expect(githubSource(repo, { fetch: github.fetch, kept: memory() })).rejects.toThrow('needs signing in');
  });

  it('a public repository read without a sign-in has no branches to show', async () => {
    const github = await fakeGitHub(sample);
    expect((await githubSource(repo, { fetch: github.fetch, kept: memory() })).waiting).toBeUndefined();
  });
});

describe('changes that wait to be merged', () => {
  const at = '2027-01-02T00:00:00Z';
  const base = () => project('base', Object.fromEntries([index(1, 'One'), index(2, 'Two'), ['src/a.js', 'a']]));

  it('TC-9: lists a branch that changed a track, and not after the default branch has the same, as after a squash', async () => {
    const before = await base();
    const changed = await project('changed', Object.fromEntries([index(1, 'One', 'review'), index(2, 'Two'), index(3, 'Three'), ['src/a.js', 'a']]));

    const waiting = await (await open(before, { branches: [{ name: 'claude/new work', dir: changed, at }] })).source.waiting!();
    expect(waiting).toEqual({
      more: false,
      branches: [{
        name: 'claude/new work',
        files: ['conductor/tracks/XX-1-t/index.md', 'conductor/tracks/XX-3-t/index.md'],
        folders: ['XX-1-t', 'XX-3-t'],
        url: 'https://github.com/owner/repo/compare/main...claude/new%20work',
      }],
    });

    const merged = await open(changed, { branches: [{ name: 'claude/new work', dir: changed, base: before, at }] });
    expect((await merged.source.waiting!()).branches).toEqual([]);
  });

  it('TC-10: leaves out a branch that changed only code, or is only behind', async () => {
    const before = await base();
    const code = await project('code', Object.fromEntries([index(1, 'One'), index(2, 'Two'), ['src/a.js', 'changed']]));
    const later = await project('later', Object.fromEntries([index(1, 'One', 'done'), index(2, 'Two'), ['src/a.js', 'a']]));

    const onlyCode = await open(before, { branches: [{ name: 'code', dir: code, at }] });
    expect((await onlyCode.source.waiting!()).branches).toEqual([]);

    const behind = await open(later, { branches: [{ name: 'old', dir: before, base: before, ahead: 0, at }] });
    expect((await behind.source.waiting!()).branches).toEqual([]);
    // Ahead only in code, while the default branch moved on in the tracks.
    const codeBehind = await open(later, { branches: [{ name: 'code', dir: code, base: before, at }] });
    expect((await codeBehind.source.waiting!()).branches).toEqual([]);
  });

  it('TC-10: finds the newest branch also past the first 100 by name', async () => {
    const before = await base();
    const changed = await project('far', Object.fromEntries([index(1, 'One', 'review'), index(2, 'Two'), ['src/a.js', 'a']]));
    const branches = Array.from({ length: 120 }, (_, i) => ({ name: `b${String(i).padStart(3, '0')}`, dir: before, at: '2027-01-01T00:00:00Z' }));
    const newest = { name: 'zz-newest', dir: changed, at: '2027-01-02T00:00:00Z' };
    const { github, source } = await open(before, { branches: [...branches, newest] });
    const waiting = await source.waiting!();
    expect(waiting.branches.map((b) => b.name)).toEqual(['zz-newest']);
    expect(waiting.more).toBe(true);
    expect(github.api.filter((a) => a === 'graphql').length).toBe(2);
  });

  it('TC-10: looks at the newest 20 branches and says that there are more', async () => {
    const before = await base();
    const changed = await project('many', Object.fromEntries([index(1, 'One', 'review'), index(2, 'Two'), ['src/a.js', 'a']]));
    const branches = Array.from({ length: 23 }, (_, i) => ({ name: `b${i}`, dir: changed, at: `2027-01-02T${String(i).padStart(2, '0')}:00:00Z` }));
    const waiting = await (await open(before, { branches })).source.waiting!();
    expect(waiting.more).toBe(true);
    expect(waiting.branches.map((b) => b.name)).toEqual(Array.from({ length: 20 }, (_, i) => `b${22 - i}`));
  });
});
