import { createHash } from 'node:crypto';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { ConfigError, loadConfig } from '../server/config.ts';
import { readProject } from '../server/projects/summary.ts';
import { parseMarkers, typeOf } from '../server/projects/markers.ts';

const fixtures = path.join(import.meta.dirname, 'fixtures');
const sample = path.join(fixtures, 'sample-project');
const script = (name: string) => path.join(fixtures, 'scripts', `${name}.mjs`);
const real = process.env.LC_BOARD_SCRIPT ?? path.join(import.meta.dirname, '../../connector/bin/lc-board.mjs');

const expected = {
  open: 6,
  inBacklog: 2,
  byType: [
    { type: 'dev', count: 2 },
    { type: 'content', count: 1 },
    { type: 'marketing', count: 1 },
    { type: 'marketing + frontend', count: 1 },
    { type: null, count: 1 },
  ],
};

let tmp: string;
beforeAll(async () => { tmp = await fs.mkdtemp(path.join(os.tmpdir(), 'boardroom-')); });
afterAll(() => fs.rm(tmp, { recursive: true, force: true }));

async function fingerprint(dir: string): Promise<string> {
  const hash = createHash('sha256');
  for (const name of (await fs.readdir(dir, { recursive: true })).sort()) {
    const file = path.join(dir, name);
    const stat = await fs.stat(file);
    hash.update(`${name}|${stat.mtimeMs}|${stat.size}|`);
    if (stat.isFile()) hash.update(await fs.readFile(file));
  }
  return hash.digest('hex');
}

describe('reading a project', () => {
  it('counts open tracks by the type as written', async () => {
    const answer = await readProject({ name: 'Sample', path: sample }, script('good'));
    expect(answer).toMatchObject({ project: 'Sample', readAt: '2026-12-30T20:37:00.973Z', ...expected });
    expect(answer.byType.reduce((n, t) => n + t.count, 0)).toBe(answer.open);
  });

  it.skipIf(!real)('TC-3: gives the same with the real board script', async () => {
    expect(await readProject({ name: 'Sample', path: sample }, real!)).toMatchObject({ project: 'Sample', ...expected });
  });

  it.skipIf(!real)('counts a track folder with no index.md as open with no type', async () => {
    const dir = path.join(tmp, 'no-index');
    await fs.mkdir(path.join(dir, 'conductor/tracks/XX-1-empty'), { recursive: true });
    expect(await readProject({ name: 'Sample', path: dir }, real!)).toMatchObject({ open: 1, byType: [{ type: null, count: 1 }] });
  });

  it('TC-5: ignores a type below the first heading, and accepts other spellings', () => {
    expect(typeOf(parseMarkers('# T\n\n**Lane**: plan\n\n## Notes\n**Type**: dev\n'))).toBeNull();
    expect(typeOf(parseMarkers('# T\r\n**type**:  Dev \r\n'))).toBe('dev');
    expect(typeOf(parseMarkers('# T\n**Type**:\n'))).toBeNull();
  });

  it('a folder or file that cannot be opened is said, never zero tracks', async () => {
    const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'boardroom-shut-'));
    await fs.cp(sample, dir, { recursive: true });
    const read = () => readProject({ name: 'Sample', path: dir }, script('good'));
    const tracks = path.join(dir, 'conductor/tracks');
    await fs.chmod(tracks, 0o000);
    await expect(read()).rejects.toMatchObject({ code: 'file_unreadable', message: expect.stringContaining('conductor/tracks') });
    await fs.chmod(tracks, 0o755);
    const index = path.join(tracks, 'XX-1-dev-in-plan/index.md');
    await fs.chmod(index, 0o000);
    await expect(read()).rejects.toMatchObject({ code: 'file_unreadable', message: expect.stringContaining('XX-1-dev-in-plan/index.md') });
    await fs.rm(dir, { recursive: true });
  });

  it('TC-6: says when the project or its tracks are missing', async () => {
    await fs.mkdir(path.join(tmp, 'empty'), { recursive: true });
    for (const dir of [path.join(tmp, 'nowhere'), path.join(tmp, 'empty')]) {
      await expect(readProject({ name: 'Sample', path: dir }, script('good'))).rejects.toMatchObject({ code: 'project_missing' });
    }
  });

  it.skipIf(!real)('TC-7: an empty tracks folder is zero, not an error', async () => {
    const dir = path.join(tmp, 'zero');
    await fs.mkdir(path.join(dir, 'conductor/tracks'), { recursive: true });
    expect(await readProject({ name: 'Sample', path: dir }, real!)).toMatchObject({ open: 0, inBacklog: 0, byType: [] });
  });

  it('TC-8: says when the board script is missing', async () => {
    await expect(readProject({ name: 'Sample', path: sample }, script('nothing-here'))).rejects.toMatchObject({ code: 'script_missing' });
  });

  it.each(['fails', 'slow', 'not-json', 'no-lane', 'outside'])('TC-9, TC-10: refuses the script "%s"', async (name) => {
    const error = await readProject({ name: 'Sample', path: sample }, script(name), { timeoutMs: 1000 }).catch((e: unknown) => e);
    expect(error).toMatchObject({ code: 'script_failed' });
    expect((error as Error).message).not.toContain('/');
  });

  it('TC-11: a strange folder name is only a name', async () => {
    const dir = path.join(tmp, 'a b; touch owned $(touch owned2)');
    await fs.cp(sample, dir, { recursive: true });
    expect((await readProject({ name: 'Sample', path: dir }, real ?? script('good'))).open).toBe(6);
    const names = [...(await fs.readdir(tmp)), ...(await fs.readdir(process.cwd()))];
    expect(names.filter((n) => n.startsWith('owned'))).toEqual([]);
  });

  it('TC-12: changes nothing in the project', async () => {
    const before = await fingerprint(sample);
    await readProject({ name: 'Sample', path: sample }, real ?? script('good'));
    expect(await fingerprint(sample)).toBe(before);
  });
});

describe('TC-13: settings', () => {
  const load = async (content?: string) => {
    const file = path.join(tmp, 'config.json');
    await fs.rm(file, { force: true });
    if (content !== undefined) await fs.writeFile(file, content);
    return loadConfig({ LC_BOARDROOM_CONFIG: file });
  };

  it('reads the projects in order', async () => {
    const config = { projects: [{ name: 'A', path: '/a' }, { name: 'B', path: '/b' }], boardScript: '/b.mjs' };
    expect(await load(JSON.stringify(config))).toEqual(config);
  });

  it('TC-7: reads the goal and the rooms, and names a wrong one', async () => {
    const file = (more: object) => JSON.stringify({ projects: [{ name: 'A', path: '/a', ...more }], boardScript: '/b.mjs' });
    const good = { goal: { id: 'Goal 0', text: 'Prove it' }, rooms: { 12: 'Customers' } };
    expect((await load(file(good))).projects[0]).toEqual({ name: 'A', path: '/a', ...good });
    await expect(load(file({ goal: 'Goal 0' }))).rejects.toThrow(/"goal" of "A"/);
    await expect(load(file({ goal: { id: '', text: 'x' } }))).rejects.toThrow(/"goal" of "A"/);
    await expect(load(file({ rooms: { 12: 'Kitchen' } }))).rejects.toThrow(/"rooms" of "A".*Money and legal/s);
    await expect(load(file({ rooms: { x: 'Sales' } }))).rejects.toThrow(/"rooms" of "A"/);
  });

  it.each([
    undefined, 'nope', 'null',
    '{"projects":[],"boardScript":"/b"}',
    '{"projects":[null],"boardScript":"/b"}',
    '{"projects":[{"name":"A","path":"a"}],"boardScript":"/b"}',
    '{"projects":[{"name":" ","path":"/a"}],"boardScript":"/b"}',
    '{"projects":[{"name":"A","path":"/a"},{"name":"A","path":"/b"}],"boardScript":"/b"}',
    '{"projects":[{"name":"A","path":"/a"}]}',
  ])('explains %s', async (content) => {
    const error = await load(content).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(ConfigError);
    expect((error as Error).message).toContain('config.json');
    expect((error as Error).message).toContain('"boardScript"');
  });
});
