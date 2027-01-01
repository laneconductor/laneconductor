import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { readProject } from '../server/projects/local.ts';
import { githubSource, parseRepo } from '../shared/read/github.ts';
import { summarize } from '../shared/read/summary.ts';
import { fakeGitHub, memory } from './fake-github.ts';

const sample = path.join(import.meta.dirname, 'fixtures', 'sample-project');
const script = path.join(import.meta.dirname, '../../connector/bin/lc-board.mjs');
const repo = { owner: 'owner', name: 'repo' };
const NOW = Date.parse('2027-01-02T10:00:00Z');

let tmp: string;
beforeAll(async () => { tmp = await fs.mkdtemp(path.join(os.tmpdir(), 'boardroom-github-')); });
afterAll(() => fs.rm(tmp, { recursive: true, force: true }));

/** What is the same for the same files, wherever they are read from. */
const comparable = <T extends { stamp: string; readAt: string; folder: string }>({ stamp, readAt, folder, ...rest }: T) => rest;

async function project(name: string, files: Record<string, string>): Promise<string> {
  const dir = path.join(tmp, name);
  for (const [file, text] of Object.entries(files)) {
    await fs.mkdir(path.dirname(path.join(dir, file)), { recursive: true });
    await fs.writeFile(path.join(dir, file), text);
  }
  return dir;
}

const track = (title: string, lane: string, more = '') => `# Track XX-1: ${title}\n\n**Lane**: ${lane}\n**Lane Status**: queue\n**Type**: dev\n${more}`;

const load = async (dir: string, kept = memory()) => {
  const github = await fakeGitHub(dir);
  const source = await githubSource(repo, { fetch: github.fetch, kept, now: () => NOW });
  return { github, answer: await summarize({ name: 'Sample' }, source), source };
};

describe('a project read from GitHub', () => {
  it('TC-2: gives the same as the same files in a folder', async () => {
    const { answer } = await load(sample);
    expect(comparable(answer)).toEqual(comparable(await readProject({ name: 'Sample', path: sample }, script)));
    expect(answer.folder).toBe('owner/repo');
    expect(answer.open).toBeGreaterThan(0);
  });

  it('TC-3: gives the same columns for the older lane names', async () => {
    const dir = await project('old-lanes', {
      'conductor/workflow.json': JSON.stringify({ lanes: { planning: {}, 'in-progress': {}, review: {}, done: {} } }),
      'conductor/tracks/XX-1-a/index.md': track('A', 'plan'),
      'conductor/tracks/XX-2-b/index.md': track('B', 'implement', '**Owner Action**: Say yes\n**Owner Action Due**: 2027-01-09\n**Lane Status**: waiting\n'),
      'conductor/tracks/XX-3-c/index.md': track('C', 'in-progress'),
    });
    const { answer } = await load(dir);
    expect(answer.wall.lanes).toEqual(['backlog', 'planning', 'in-progress', 'review', 'done']);
    expect(answer.tracks.map((t) => t.lane).sort()).toEqual(['in-progress', 'in-progress', 'planning']);
    expect(comparable(answer)).toEqual(comparable(await readProject({ name: 'Sample', path: dir }, script)));
  });

  it('TC-4: takes three requests the first time, and with nothing changed one request and no file', async () => {
    const kept = memory();
    const first = await load(sample, kept);
    expect(first.github.api).toHaveLength(3);
    expect(first.github.raw.length).toBeGreaterThan(0);
    const again = await load(sample, kept);
    expect(again.github.api).toEqual(['commits?per_page=1']);
    expect(again.github.raw).toEqual([]);
    expect(comparable(again.answer)).toEqual(comparable(first.answer));
  });

  it('TC-5: downloads only the files that changed', async () => {
    const files = { 'conductor/tracks/XX-1-a/index.md': track('A', 'plan'), 'conductor/tracks/XX-2-b/index.md': track('B', 'plan') };
    const dir = await project('one-changed', files);
    const kept = memory();
    await load(dir, kept);
    await project('one-changed', { 'conductor/tracks/XX-2-b/index.md': track('B again', 'review') });
    const { github, answer } = await load(dir, kept);
    expect(github.raw).toEqual(['conductor/tracks/XX-2-b/index.md']);
    expect(answer.tracks.map((t) => t.title).sort()).toEqual(['A', 'B again']);
  });

  it('TC-6: shows nothing when GitHub cut the list of files off', async () => {
    const github = await fakeGitHub(sample);
    const cut = async (url: string) => (url.includes('recursive=1') ? Response.json({ tree: [], truncated: true }) : github.fetch(url));
    await expect(githubSource(repo, { fetch: cut, kept: memory() })).rejects.toThrow('a part does not look like the whole');
    expect(github.raw).toEqual([]);
  });

  it('TC-7: says in plain words what is wrong with a repository', async () => {
    const answering = (status: number, headers: Record<string, string> = {}) => githubSource(repo, { fetch: async () => new Response('', { status, headers }), kept: memory() });
    await expect(answering(404)).rejects.toMatchObject({ code: 'project_missing', message: expect.stringContaining('no public repository owner/repo') });
    await expect(answering(409)).rejects.toMatchObject({ code: 'project_missing' });
    await expect(answering(403, { 'x-ratelimit-remaining': '0', 'x-ratelimit-reset': '1798848626' })).rejects.toMatchObject({ code: 'github_limit' });
    await expect(answering(429)).rejects.toMatchObject({ code: 'github_limit' });
    await expect(answering(403)).rejects.toMatchObject({ code: 'github_failed' });
    await expect(githubSource(repo, { fetch: async () => { throw new TypeError('offline'); }, kept: memory() })).rejects.toThrow('could not be reached');
    const without: Record<string, string>[] = [{ 'readme.md': 'x' }, { 'conductor/product.md': 'x' }];
    for (const files of without) {
      const dir = await project(`without-${Object.keys(files)[0]!.replaceAll('/', '-')}`, files);
      await expect(load(dir)).rejects.toThrow('no conductor/tracks folder');
    }
  });

  it('TC-7: takes owner/name as it is typed or pasted, and nothing else', () => {
    for (const text of ['owner/repo', ' owner/repo/ ', 'https://github.com/owner/repo.git', 'github.com/owner/repo']) expect(parseRepo(text)).toEqual(repo);
    expect(parseRepo('a-b/c.d_e')).toEqual({ owner: 'a-b', name: 'c.d_e' });
    for (const text of ['', 'owner', 'owner/..', '-o/repo', 'owner/re po', 'owner/repo/tree/main', 'https://example.com/owner/repo', 'owner/repo?q=1', 'o"/repo']) expect(parseRepo(text)).toBeNull();
  });

  it('does not follow a link in a repository, as it does not in a folder', async () => {
    const dir = await project('with-link', { 'conductor/tracks/XX-1-a/index.md': track('A', 'plan'), 'other.md': '**Lane**: done\n' });
    await fs.symlink('../../../other.md', path.join(dir, 'conductor/tracks/XX-1-a/plan.md'));
    await expect(load(dir)).rejects.toThrow('is a link to another place');
    await expect(readProject({ name: 'Sample', path: dir }, script)).rejects.toThrow('is a link to another place');
  });

  it('reads no more of a large file than from a folder', async () => {
    const dir = await project('large', { 'conductor/tracks/XX-1-a/index.md': track('A', 'plan'), 'conductor/product.md': 'a'.repeat(600_000) });
    const { source } = await load(dir);
    expect(await source.read('conductor', 'product.md')).toHaveLength(256 * 1024);
  });
});
