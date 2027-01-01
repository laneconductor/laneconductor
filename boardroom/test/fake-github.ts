import { createHash } from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import type { Kept } from '../shared/read/github.ts';

const hash = (kind: string, bytes: Buffer) => createHash('sha1').update(`${kind} ${bytes.length}\0`).update(bytes).digest('hex');

type Entry = { path: string; mode: string; type: 'blob' | 'tree'; sha: string };

/** GitHub as far as the Boardroom asks it, made from a folder: one commit of all files in it. */
export async function fakeGitHub(dir: string) {
  const files = new Map<string, Buffer>();
  const trees = new Map<string, Entry[]>();

  async function walk(folder: string): Promise<{ sha: string; entries: Entry[] }> {
    const entries: Entry[] = [];
    const deep: Entry[] = [];
    for (const item of (await fs.readdir(path.join(dir, folder), { withFileTypes: true })).sort((a, b) => a.name.localeCompare(b.name))) {
      const at = folder ? `${folder}/${item.name}` : item.name;
      if (item.isDirectory()) {
        const below = await walk(at);
        entries.push({ path: item.name, mode: '040000', type: 'tree', sha: below.sha });
        deep.push({ path: item.name, mode: '040000', type: 'tree', sha: below.sha }, ...below.entries.map((e) => ({ ...e, path: `${item.name}/${e.path}` })));
        continue;
      }
      const isLink = item.isSymbolicLink();
      const bytes = isLink ? Buffer.from(await fs.readlink(path.join(dir, at))) : await fs.readFile(path.join(dir, at));
      files.set(at, bytes);
      const entry: Entry = { path: item.name, mode: isLink ? '120000' : '100644', type: 'blob', sha: hash('blob', bytes) };
      entries.push(entry);
      deep.push(entry);
    }
    const sha = hash('tree', Buffer.from(JSON.stringify(entries)));
    trees.set(sha, entries);
    trees.set(`${sha}?recursive=1`, deep);
    return { sha, entries: deep };
  }

  const root = await walk('');
  const commit = hash('commit', Buffer.from(root.sha));
  const api: string[] = [];
  const raw: string[] = [];

  async function fetch(url: string): Promise<Response> {
    const [, asked] = /^https:\/\/api\.github\.com\/repos\/owner\/repo\/(.+)$/.exec(url) ?? [];
    if (asked) {
      api.push(asked);
      if (asked === 'commits?per_page=1') return Response.json([{ sha: commit, commit: { tree: { sha: root.sha } } }]);
      const tree = trees.get(asked.replace('git/trees/', ''));
      return tree ? Response.json({ tree, truncated: false }) : new Response('', { status: 404 });
    }
    const [, at] = new RegExp(`^https://raw\\.githubusercontent\\.com/owner/repo/${commit}/(.+)$`).exec(url) ?? [];
    const bytes = at === undefined ? undefined : files.get(at.split('/').map(decodeURIComponent).join('/'));
    if (at !== undefined) raw.push(at);
    return bytes ? new Response(new Uint8Array(bytes)) : new Response('', { status: 404 });
  }

  return { fetch, api, raw };
}

export const memory = (): Kept & { size: () => number } => {
  const kept = new Map<string, string>();
  return { get: async (k) => kept.get(k), set: async (k, v) => { kept.set(k, v); }, size: () => kept.size };
};
