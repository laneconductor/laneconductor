import { boardFromFiles } from '../../../connector/src/board-input.mjs';
import { parseBoard } from './board.ts';
import type { Source } from './source.ts';
import { clean, LONGEST_READ, ReadError } from './text.ts';

/**
 * A project read from its public repository on GitHub, by the browser itself: three small requests to its API, which allows
 * 60 an hour without sign-in, and the files from its file server, each only once for as long as it stays the same.
 */

const API = 'https://api.github.com/repos';
const RAW = 'https://raw.githubusercontent.com';
const AT_ONCE = 8;
const HOUR = 3_600_000;

export type Repo = { owner: string; name: string };

/** "owner/name", also as pasted from the address bar. Only the characters GitHub allows pass, so it can stand in an address and in a message. */
export function parseRepo(text: string): Repo | null {
  const [, owner, name] = /^(?:(?:https?:\/\/)?github\.com\/)?([A-Za-z0-9][A-Za-z0-9-]{0,38})\/([A-Za-z0-9._-]{1,100}?)(?:\.git)?\/?$/.exec(text.trim()) ?? [];
  return owner && name && name !== '.' && name !== '..' ? { owner, name } : null;
}

/** What was read before, by git's hash of it, so it is not asked for twice. */
export type Kept = { get: (hash: string) => Promise<string | undefined>; set: (hash: string, text: string) => Promise<void> };

type Options = { fetch: (url: string, init?: RequestInit) => Promise<Response>; kept: Kept; now?: () => number };

type Entry = { path: string; mode: string; type: string; sha: string };
const isHash = (v: unknown): v is string => typeof v === 'string' && /^[0-9a-f]{40,64}$/.test(v);
const isEntry = (v: unknown): v is Entry => {
  const { path, mode, type, sha } = (v ?? {}) as Record<string, unknown>;
  return typeof path === 'string' && typeof mode === 'string' && typeof type === 'string' && isHash(sha);
};

const unexpected = (cause?: unknown) => new ReadError('github_failed', 'GitHub did not answer as expected. Try again in a while.', cause);

/** No more than a few downloads at a time. */
function inTurns(atOnce: number) {
  let free = atOnce;
  const waiting: (() => void)[] = [];
  return async <T>(job: () => Promise<T>): Promise<T> => {
    if (free > 0) free -= 1;
    else await new Promise<void>((go) => waiting.push(go));
    try {
      return await job();
    } finally {
      const next = waiting.shift();
      if (next) next();
      else free += 1;
    }
  };
}

/** As much of a file as the Boardroom reads from any folder, and no more of it is downloaded. */
async function startOf(response: Response): Promise<string> {
  const reader = response.body!.getReader();
  const bytes = new Uint8Array(LONGEST_READ);
  let length = 0;
  while (length < LONGEST_READ) {
    const { done, value } = await reader.read();
    if (done) break;
    const part = value.subarray(0, LONGEST_READ - length);
    bytes.set(part, length);
    length += part.length;
  }
  if (length === LONGEST_READ) await reader.cancel();
  return new TextDecoder('utf-8', { ignoreBOM: true }).decode(bytes.subarray(0, length));
}

export async function githubSource(repo: Repo, { fetch, kept, now = Date.now }: Options): Promise<Source> {
  const folder = `${repo.owner}/${repo.name}`;

  async function get(url: string, init?: RequestInit): Promise<Response> {
    try {
      return await fetch(url, init);
    } catch (cause) {
      throw new ReadError('github_failed', 'GitHub could not be reached. Check your connection.', cause);
    }
  }

  async function ask(path: string): Promise<unknown> {
    const response = await get(`${API}/${folder}/${path}`, { headers: { Accept: 'application/vnd.github+json' } });
    if (response.ok) return response.json().catch((cause: unknown) => { throw unexpected(cause); });
    const { status, headers } = response;
    if (status === 429 || (status === 403 && (headers.get('x-ratelimit-remaining') === '0' || headers.has('retry-after')))) {
      const reset = Number(headers.get('x-ratelimit-reset')) * 1000;
      const when = reset > 0 ? `after ${new Date(reset).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}` : 'in an hour';
      throw new ReadError('github_limit', `GitHub allows 60 requests an hour without sign-in, and they are used up. Try again ${when}.`);
    }
    if (status === 404) throw new ReadError('project_missing', `GitHub knows no public repository ${folder}. A private one cannot be read here yet.`);
    if (status === 409) throw new ReadError('project_missing', `${folder} has nothing in it yet.`);
    throw unexpected(new Error(`status ${status}`));
  }

  /** The entries of one of the repository's trees. A tree with a hash never changes, so it is asked for once. */
  async function tree(sha: string, isDeep: boolean): Promise<Entry[]> {
    const key = `${isDeep ? 'deep' : 'tree'}-${sha}`;
    const had = await kept.get(key);
    if (had !== undefined) return JSON.parse(had) as Entry[];
    const answer = await ask(`git/trees/${sha}${isDeep ? '?recursive=1' : ''}`) as { tree?: unknown; truncated?: unknown } | null;
    if (answer?.truncated) throw new ReadError('github_failed', `${folder} has more files than GitHub lists at once. Nothing is shown, so that a part does not look like the whole project.`);
    if (!Array.isArray(answer?.tree) || !answer.tree.every(isEntry)) throw unexpected();
    const entries = answer.tree.map(({ path, mode, type, sha: hash }) => ({ path, mode, type, sha: hash }));
    await kept.set(key, JSON.stringify(entries));
    return entries;
  }

  const [head] = await ask('commits?per_page=1') as { sha?: unknown; commit?: { tree?: { sha?: unknown } } }[];
  const commit = head?.sha;
  const root = head?.commit?.tree?.sha;
  if (!isHash(commit) || !isHash(root)) throw unexpected();
  const missing = () => new ReadError('project_missing', `${folder} has no conductor/tracks folder, so there are no LaneConductor tracks to show.`);
  const conductor = (await tree(root, false)).find((e) => e.path === 'conductor' && e.type === 'tree');
  if (!conductor) throw missing();
  const entries = await tree(conductor.sha, true);
  if (!entries.some((e) => e.path === 'tracks' && e.type === 'tree')) throw missing();

  const files = new Map(entries.filter((e) => e.type === 'blob').map((e) => [`conductor/${e.path}`, e]));
  const folders = entries.flatMap((e) => (e.type === 'tree' ? /^tracks\/([^/]+)$/.exec(e.path)?.[1] ?? [] : []));

  const inTurn = inTurns(AT_ONCE);
  const asked = new Map<string, Promise<string>>();
  /** The text of one file at the commit that was read. */
  function text(path: string, { sha }: Entry): Promise<string> {
    let pending = asked.get(sha);
    if (!pending) {
      pending = (async () => {
        const had = await kept.get(sha);
        if (had !== undefined) return had;
        const given = await inTurn(async () => {
          const response = await get(`${RAW}/${folder}/${commit as string}/${path.split('/').map(encodeURIComponent).join('/')}`);
          if (!response.ok) throw new ReadError('github_failed', `GitHub did not give the file ${path}. Try again in a while.`);
          return startOf(response);
        });
        await kept.set(sha, given);
        return given;
      })();
      asked.set(sha, pending);
    }
    return pending;
  }
  /** A link is a file that says where another one is. */
  const isLink = (e: Entry) => e.mode === '120000';

  return {
    folder,
    read: async (...parts) => {
      const path = parts.join('/');
      const entry = files.get(path);
      if (!entry) return null;
      if (isLink(entry)) throw new ReadError('file_unreadable', `${path} of this project is a link to another place, so the Boardroom does not read it. Put the file itself there.`);
      return clean(await text(path, entry));
    },
    board: async () => {
      try {
        const { board } = await boardFromFiles({
          read: async (path) => {
            const entry = files.get(path);
            return entry && !isLink(entry) ? { content: await text(path, entry), sha: entry.sha } : null;
          },
          folders,
          generatedAt: new Date(now()).toISOString(),
          project: repo.name,
        });
        return parseBoard(JSON.stringify(board));
      } catch (cause) {
        if (cause instanceof ReadError) throw cause;
        throw new ReadError('script_failed', 'The tracks of this repository could not be made into a board.', cause);
      }
    },
    // And once an hour: a run gets too old without any change in a file.
    stamp: async () => `${commit}.${Math.floor(now() / HOUR)}`,
  };
}
