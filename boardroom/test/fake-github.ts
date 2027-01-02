import { createHash } from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import type { Kept } from '../shared/read/github.ts';

const hash = (kind: string, bytes: Buffer) => createHash('sha1').update(`${kind} ${bytes.length}\0`).update(bytes).digest('hex');

type Entry = { path: string; mode: string; type: 'blob' | 'tree'; sha: string };

type Branch = { name: string; /** Its files. */ dir: string; /** What they were when it left the default branch; left out, what the default branch has now. */ base?: string; ahead?: number; at: string };
type Options = { /** The repository is private: only this token reads it, and its file server gives nothing. */ token?: string; branches?: Branch[]; /** GitHub's batches give no text. */ noText?: boolean };

/** GitHub as far as the Boardroom asks it, made from a folder: one commit of all files in it, and one for each branch. */
export async function fakeGitHub(dir: string, { token, branches = [], noText = false }: Options = {}) {
  const blobs = new Map<string, Buffer>();
  const trees = new Map<string, Entry[]>();

  /** One commit of a folder: its root tree, and its files by path. */
  async function commitOf(from: string, name = '') {
    const files = new Map<string, { sha: string; bytes: Buffer }>();
    async function walk(folder: string): Promise<{ sha: string; entries: Entry[] }> {
      const entries: Entry[] = [];
      const deep: Entry[] = [];
      for (const item of (await fs.readdir(path.join(from, folder), { withFileTypes: true })).sort((a, b) => a.name.localeCompare(b.name))) {
        const at = folder ? `${folder}/${item.name}` : item.name;
        if (item.isDirectory()) {
          const below = await walk(at);
          entries.push({ path: item.name, mode: '040000', type: 'tree', sha: below.sha });
          deep.push({ path: item.name, mode: '040000', type: 'tree', sha: below.sha }, ...below.entries.map((e) => ({ ...e, path: `${item.name}/${e.path}` })));
          continue;
        }
        const isLink = item.isSymbolicLink();
        const bytes = isLink ? Buffer.from(await fs.readlink(path.join(from, at))) : await fs.readFile(path.join(from, at));
        const sha = hash('blob', bytes);
        blobs.set(sha, bytes);
        files.set(at, { sha, bytes });
        const entry: Entry = { path: item.name, mode: isLink ? '120000' : '100644', type: 'blob', sha };
        entries.push(entry);
        deep.push(entry);
      }
      const sha = hash('tree', Buffer.from(JSON.stringify(entries)));
      trees.set(sha, entries);
      trees.set(`${sha}?recursive=1`, deep);
      return { sha, entries: deep };
    }
    const root = await walk('');
    const conductor = trees.get(root.sha)!.find((e) => e.path === 'conductor')?.sha;
    return { sha: hash('commit', Buffer.from(`${root.sha}${name}`)), tree: root.sha, conductor, files };
  }

  const main = await commitOf(dir);
  const others = await Promise.all(branches.map(async (b) => ({ ...b, head: await commitOf(b.dir, b.name), from: b.base ? await commitOf(b.base) : main })));
  const api: string[] = [];
  const raw: string[] = [];
  /** The Authorization header of every request, by address. */
  const sent: [url: string, authorization: string | undefined][] = [];

  const node = (name: string, c: typeof main, at: string) => ({ name, target: { oid: c.sha, committedDate: at, file: c.conductor ? { oid: c.conductor } : null } });

  function graphql(query: string) {
    if (query.includes('refs(')) {
      // By name, 100 at a time, as GitHub lists branches.
      const all = [node('main', main, '2027-01-01T00:00:00Z'), ...others.map((b) => node(b.name, b.head, b.at))].sort((a, b) => a.name.localeCompare(b.name));
      const from = Number(/after:"(\d+)"/.exec(query)?.[1] ?? 0);
      return { defaultBranchRef: node('main', main, '2027-01-01T00:00:00Z'), refs: { totalCount: all.length, pageInfo: { hasNextPage: from + 100 < all.length, endCursor: String(from + 100) }, nodes: all.slice(from, from + 100) } };
    }
    return Object.fromEntries([...query.matchAll(/(f\d+):object\(oid:"([0-9a-f]+)"\)/g)].map(([, alias, sha]) => [alias!, blobs.has(sha!) ? { text: noText ? null : blobs.get(sha!)!.toString('utf8') } : null]));
  }

  function compare(head: string) {
    const b = others.find((o) => o.head.sha === head)!;
    const paths = [...new Set([...b.from.files.keys(), ...b.head.files.keys()])];
    const files = paths.filter((f) => b.from.files.get(f)?.sha !== b.head.files.get(f)?.sha)
      .map((filename) => ({ filename, sha: b.head.files.get(filename)?.sha ?? null, status: !b.head.files.has(filename) ? 'removed' : b.from.files.has(filename) ? 'modified' : 'added' }));
    return { ahead_by: b.ahead ?? 1, files };
  }

  async function fetch(url: string, init?: RequestInit): Promise<Response> {
    const authorization = new Headers(init?.headers).get('authorization') ?? undefined;
    sent.push([url, authorization]);
    if (url.startsWith('https://api.github.com/')) {
      if (authorization && authorization !== `Bearer ${token}`) return new Response('', { status: 401 });
      if (token && !authorization) return new Response('', { status: 404 });
      if (url === 'https://api.github.com/graphql') {
        api.push('graphql');
        if (!authorization) return new Response('', { status: 401 });
        return Response.json({ data: { repository: graphql((JSON.parse(String(init!.body)) as { query: string }).query) } });
      }
      const [, asked] = /^https:\/\/api\.github\.com\/repos\/owner\/repo\/(.+)$/.exec(url) ?? [];
      if (!asked) return new Response('', { status: 404 });
      api.push(asked);
      if (asked === 'commits?per_page=1') return Response.json([{ sha: main.sha, commit: { tree: { sha: main.tree } } }]);
      if (asked.startsWith('git/blobs/')) {
        const bytes = blobs.get(asked.slice('git/blobs/'.length));
        return bytes ? new Response(new Uint8Array(bytes)) : new Response('', { status: 404 });
      }
      if (asked.startsWith('compare/')) return Response.json(compare(asked.split('...')[1]!));
      const tree = trees.get(asked.replace('git/trees/', ''));
      return tree ? Response.json({ tree, truncated: false }) : new Response('', { status: 404 });
    }
    const [, at] = new RegExp(`^https://raw\\.githubusercontent\\.com/owner/repo/${main.sha}/(.+)$`).exec(url) ?? [];
    const file = at === undefined || token ? undefined : main.files.get(at.split('/').map(decodeURIComponent).join('/'));
    if (at !== undefined) raw.push(at);
    return file ? new Response(new Uint8Array(file.bytes)) : new Response('', { status: 404 });
  }

  return { fetch, api, raw, sent };
}

export const memory = (): Kept & { size: () => number } => {
  const kept = new Map<string, string>();
  return { get: async (k) => kept.get(k), set: async (k, v) => { kept.set(k, v); }, size: () => kept.size };
};
