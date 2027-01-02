import { parseRepo } from '../../../shared/read/github.ts';
import type { Session } from './signin.ts';

/**
 * The repositories a person chose to work on, by name only. This browser keeps them. Signed in, the account's list on our side
 * (function/projects.js) is the one that counts, and what is kept here is a copy of it and what it does not know yet.
 * Each account has its own: what nobody signed in added, where there is no sign-in, is nobody's.
 */
const KEY = 'boardroom-projects';
/** As many as the account's list takes. */
const MOST = 50;
/** `of`: the account. `synced`: its list has it too. `gone`: removed here, and its list does not know yet. */
type Mine = { name: string; of?: string; synced?: true; gone?: true };

function all(): Mine[] {
  try {
    const kept = JSON.parse(localStorage.getItem(KEY) ?? '[]') as unknown;
    return Array.isArray(kept) ? (kept as Mine[]).filter((k) => typeof k?.name === 'string' && parseRepo(k.name) !== null) : [];
  } catch {
    return [];
  }
}

function keep(list: Mine[]) {
  // A full disk or blocked storage only means that the list does not change.
  try {
    // A browser that never had a list is not given an empty one.
    if (list.length > 0 || localStorage.getItem(KEY) !== null) localStorage.setItem(KEY, JSON.stringify(list));
  } catch { /* As said. */ }
}

const shownTo = (login: string | null) => (k: Mine) => k.of === (login ?? undefined);
/** GitHub's names do not differ by case. */
const isSame = (name: string) => (k: { name: string }) => k.name.toLowerCase() === name.toLowerCase();

/** One of each, as first added. */
function oneOfEach(names: string[]): string[] {
  const byName = new Map<string, string>();
  for (const name of names) if (!byName.has(name.toLowerCase())) byName.set(name.toLowerCase(), name);
  return [...byName.values()];
}

export const myProjects = (login: string | null): string[] => oneOfEach(all().filter((k) => !k.gone && shownTo(login)(k)).map((k) => k.name));

/** Whether some that were added signed in wait for a sign-in. Their names are not given. */
export const hasHidden = (login: string | null) => login === null && all().some((k) => k.of !== undefined && !k.gone);

/** Where one can sign in, what nobody added belongs to no account, and nothing would show it: it is forgotten. */
export function forgetNobodys() {
  const list = all();
  if (list.some((k) => k.of === undefined)) keep(list.filter((k) => k.of !== undefined));
}

export function addProject(name: string, login: string | null): string[] {
  const list = all().filter((k) => !(k.gone && k.of === login && isSame(name)(k)));
  keep(list.some((k) => shownTo(login)(k) && isSame(name)(k)) ? list : [...list, login === null ? { name } : { name, of: login }]);
  return myProjects(login);
}

export function removeProject(name: string, login: string | null): string[] {
  const others = all().filter((k) => !(shownTo(login)(k) && isSame(name)(k)));
  keep(login === null ? others : [...others, { name, of: login, gone: true }]);
  return myProjects(login);
}

/** `full`: the account's list has no room for all of them. */
export type Synced = 'ok' | 'full' | 'signed_out' | 'failed';

async function account(session: Session, names?: string[]): Promise<string[]> {
  const response = await fetch('/api/projects', {
    cache: 'no-store',
    method: names ? 'PUT' : 'GET',
    headers: { Authorization: `Bearer ${session.token}`, ...(names && { 'Content-Type': 'application/json' }) },
    body: names && JSON.stringify({ names }),
  });
  if (!response.ok) throw new Error(`status ${response.status}`);
  const answer = (await response.json()) as { names?: unknown };
  if (!Array.isArray(answer.names)) throw new Error('no list');
  return answer.names.filter((name): name is string => typeof name === 'string' && parseRepo(name) !== null);
}

/**
 * Brings the account's list and this browser's together: what was removed here is removed there, and what was added here,
 * signed in, is added there once. The account's list is read each time, so that what another device did stays.
 */
async function bringTogether(session: Session): Promise<Synced> {
  const { login } = session;
  try {
    const theirs = await account(session);
    const seen = all();
    const here = seen.filter(shownTo(login));
    const added = here.filter((k) => !k.gone && !k.synced).map((k) => k.name);
    const wanted = oneOfEach([...theirs, ...added]).filter((name) => !here.some((k) => k.gone && isSame(name)(k)));
    const result = wanted.slice(0, MOST);
    if (result.length !== theirs.length || result.some((name, i) => name !== theirs[i])) await account(session, result);

    // What was changed here while this was under way waits for the next time.
    const now = all();
    const was = new Set(seen.map((k) => JSON.stringify(k)));
    const waiting = now.filter((k) => shownTo(login)(k) && !k.synced && !was.has(JSON.stringify(k)));
    const noRoom: Mine[] = wanted.slice(MOST).map((name) => ({ name, of: login }));
    const theirsNow: Mine[] = result.filter((name) => !waiting.some(isSame(name))).map((name) => ({ name, of: login, synced: true }));
    keep([...now.filter((k) => !shownTo(login)(k)), ...theirsNow, ...noRoom, ...waiting]);
    return noRoom.length > 0 ? 'full' : 'ok';
  } catch (error) {
    // Nothing is written to the console: leaving the page breaks an exchange off, and the page says when it did not work.
    return error instanceof Error && error.message === 'status 401' ? 'signed_out' : 'failed';
  }
}

/** One at a time, so that two quick changes do not undo each other. */
let turn: Promise<unknown> = Promise.resolve();
export function syncProjects(session: Session): Promise<Synced> {
  const next = turn.then(() => bringTogether(session));
  turn = next;
  return next;
}
