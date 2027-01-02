import type { Source } from './source.ts';
import { LONGEST_READ, ReadError } from './text.ts';
import { treeSource } from './tree.ts';
import { waitingChanges, type Waiting } from './waiting.ts';

/**
 * A project read from GitHub by the browser itself. A public repository: three small requests to its API, which allows 60 an
 * hour without sign-in, and the files from its file server, each only once for as long as it stays the same. With a
 * sign-in: everything from the API, which that file server does not let a web page do, the files in batches.
 */

const API = 'https://api.github.com';
const RAW = 'https://raw.githubusercontent.com';
const AT_ONCE = 8;
/** How many files one request to GitHub asks for. */
const IN_ONE = 50;
const HOUR = 3_600_000;

export type Repo = { owner: string; name: string };

/** "owner/name", also as pasted from the address bar. Only the characters GitHub allows pass, so it can stand in an address and in a message. */
export function parseRepo(text: string): Repo | null {
  const [, owner, name] = /^(?:(?:https?:\/\/)?github\.com\/)?([A-Za-z0-9][A-Za-z0-9-]{0,38})\/([A-Za-z0-9._-]{1,100}?)(?:\.git)?\/?$/.exec(text.trim()) ?? [];
  return owner && name && name !== '.' && name !== '..' ? { owner, name } : null;
}

/** What was read before, by git's hash of it, so it is not asked for twice. */
export type Kept = { get: (hash: string) => Promise<string | undefined>; set: (hash: string, text: string) => Promise<void> };

type Options = { fetch: (url: string, init?: RequestInit) => Promise<Response>; kept: Kept; now?: () => number; /** Of a signed-in person. It is sent to GitHub's API and nowhere else. */ token?: string };

export type GitHubSource = Source & { /** Only with a sign-in: without it GitHub allows too few requests to look at branches. */ waiting?: () => Promise<Waiting> };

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

const trimmed = (text: string) => (text.length * 3 <= LONGEST_READ ? text : new TextDecoder('utf-8', { ignoreBOM: true }).decode(new TextEncoder().encode(text).subarray(0, LONGEST_READ)));

/** Gathers what is asked for at about the same time into a few requests. */
function inBatches(size: number, load: (hashes: string[]) => Promise<string[]>) {
  type Waits = { hash: string; give: (text: string) => void; fail: (error: unknown) => void };
  let queue: Waits[] = [];
  const send = () => {
    const all = queue;
    queue = [];
    for (let at = 0; at < all.length; at += size) {
      const batch = all.slice(at, at + size);
      load(batch.map((w) => w.hash)).then((texts) => batch.forEach((w, i) => w.give(texts[i]!)), (error: unknown) => batch.forEach((w) => w.fail(error)));
    }
  };
  return (hash: string) => new Promise<string>((give, fail) => {
    if (queue.length === 0) setTimeout(send, 0);
    queue.push({ hash, give, fail });
  });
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

/** The repository was read, and it holds no tracks yet: which folder is not there. */
export class NotSetUp extends ReadError {
  readonly lacks: 'conductor' | 'tracks';
  constructor(lacks: NotSetUp['lacks'], folder: string) {
    super('project_missing', `${folder} has no conductor/tracks folder, so there are no LaneConductor tracks to show.`);
    this.lacks = lacks;
  }
}

export async function githubSource(repo: Repo, { fetch, kept, now = Date.now, token }: Options): Promise<GitHubSource> {
  const folder = `${repo.owner}/${repo.name}`;

  async function get(url: string, init?: RequestInit): Promise<Response> {
    try {
      return await fetch(url, init);
    } catch (cause) {
      throw new ReadError('github_failed', 'GitHub could not be reached. Check your connection.', cause);
    }
  }

  /** A request to GitHub's API. What a signed-in person reads is not left in the browser's own cache on the disk. */
  async function api(path: string, { accept = 'application/vnd.github+json', body }: { accept?: string; body?: unknown } = {}): Promise<Response> {
    const response = await get(`${API}/${path}`, {
      headers: { Accept: accept, ...(token ? { Authorization: `Bearer ${token}` } : {}), ...(body === undefined ? {} : { 'Content-Type': 'application/json' }) },
      ...(token ? { cache: 'no-store' as const } : {}),
      ...(body === undefined ? {} : { method: 'POST', body: JSON.stringify(body) }),
    });
    if (response.ok) return response;
    const { status, headers } = response;
    if (status === 401) throw new ReadError('signed_out', 'Your sign-in has ended. Sign in again.');
    if (status === 429 || (status === 403 && (headers.get('x-ratelimit-remaining') === '0' || headers.has('retry-after')))) {
      const reset = Number(headers.get('x-ratelimit-reset')) * 1000;
      const when = reset > 0 ? `after ${new Date(reset).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}` : 'in an hour';
      throw new ReadError('github_limit', `GitHub allows ${token ? 'only so many requests an hour' : '60 requests an hour without sign-in'}, and they are used up. Try again ${when}.`);
    }
    if (status === 404) {
      throw new ReadError('project_missing', token
        ? `GitHub shows you no repository ${folder} through the Boardroom. Install the Boardroom's GitHub app on it, or check the name.`
        : `GitHub knows no public repository ${folder}. A private one needs signing in.`);
    }
    if (status === 409) throw new ReadError('project_missing', `${folder} has nothing in it yet.`);
    throw unexpected(new Error(`status ${status}`));
  }

  const json = (response: Response) => response.json().catch((cause: unknown) => { throw unexpected(cause); }) as Promise<unknown>;
  const ask = async (path: string) => json(await api(`repos/${folder}/${path}`));
  const graphql = async (query: string) => json(await api('graphql', { body: { query, variables: { owner: repo.owner, name: repo.name } } }));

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
  const missing = (lacks: NotSetUp['lacks']) => new NotSetUp(lacks, folder);
  const conductor = (await tree(root, false)).find((e) => e.path === 'conductor' && e.type === 'tree');
  if (!conductor) throw missing('conductor');
  const entries = await tree(conductor.sha, true);
  if (!entries.some((e) => e.path === 'tracks' && e.type === 'tree')) throw missing('tracks');

  // A mode of 120000 is a link.
  const files = new Map(entries.filter((e) => e.type === 'blob').map((e) => [`conductor/${e.path}`, { sha: e.sha, isLink: e.mode === '120000' }]));
  const folders = entries.flatMap((e) => (e.type === 'tree' ? /^tracks\/([^/]+)$/.exec(e.path)?.[1] ?? [] : []));

  const inTurn = inTurns(AT_ONCE);

  /** One file by its hash, from the API: for what a batch does not give, such as a file GitHub takes for something other than text. */
  const blob = (sha: string) => inTurn(async () => startOf(await api(`repos/${folder}/git/blobs/${sha}`, { accept: 'application/vnd.github.raw+json' })));
  const inBatch = inBatches(IN_ONE, async (hashes) => {
    const query = `query($owner:String!,$name:String!){repository(owner:$owner,name:$name){${hashes.map((sha, i) => `f${i}:object(oid:"${sha}"){... on Blob{text}}`).join(' ')}}}`;
    // Whatever goes wrong with a batch, each file is asked for on its own, which also says what is wrong.
    const answer = await graphql(query).catch((error: unknown) => { if (error instanceof ReadError && error.code === 'signed_out') throw error; return null; });
    const found = (answer as { data?: { repository?: Record<string, { text?: unknown } | null> } } | null)?.data?.repository;
    return Promise.all(hashes.map((sha, i) => {
      const text = found?.[`f${i}`]?.text;
      return typeof text === 'string' ? trimmed(text) : blob(sha);
    }));
  });

  /** A file of a public repository, at the commit that was read. */
  const fromFileServer = (path: string) => inTurn(async () => {
    const response = await get(`${RAW}/${folder}/${commit as string}/${path.split('/').map(encodeURIComponent).join('/')}`);
    if (!response.ok) throw new ReadError('github_failed', `GitHub did not give the file ${path}. Try again in a while.`);
    return startOf(response);
  });

  const asked = new Map<string, Promise<string>>();
  /** The text of one file, downloaded once for as long as it stays the same. */
  function textOf(path: string, { sha }: { sha: string }): Promise<string> {
    let pending = asked.get(sha);
    if (!pending) {
      pending = (async () => {
        const had = await kept.get(sha);
        if (had !== undefined) return had;
        const given = await (token ? inBatch(sha) : fromFileServer(path));
        await kept.set(sha, given);
        return given;
      })();
      asked.set(sha, pending);
    }
    return pending;
  }

  const source = treeSource({
    folder,
    project: repo.name,
    files,
    folders,
    textOf,
    // And once an hour: a run gets too old without any change in a file.
    stamp: async () => `${commit}.${Math.floor(now() / HOUR)}`,
    now,
  });
  return token ? { ...source, waiting: () => waitingChanges({ folder, ask, graphql, tree, files }) } : source;
}
