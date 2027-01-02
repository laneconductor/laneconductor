import { parseRepo } from '../../../shared/read/github.ts';

/**
 * The repositories a person chose to work on, by name only. They are kept in this browser; a server could take its place here.
 * One that was added while signed in is shown to that account only.
 */
const KEY = 'boardroom-projects';
type Mine = { name: string; of?: string };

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
  try { localStorage.setItem(KEY, JSON.stringify(list)); } catch { /* As said. */ }
}

const shownTo = (login: string | null) => (k: Mine) => k.of === undefined || k.of === login;
/** GitHub's names do not differ by case. */
const isSame = (name: string) => (k: Mine) => k.name.toLowerCase() === name.toLowerCase();

/** One of each, as first added: signed out, a project can be added that the account has already. */
export function myProjects(login: string | null): string[] {
  const byName = new Map<string, string>();
  for (const { name } of all().filter(shownTo(login))) if (!byName.has(name.toLowerCase())) byName.set(name.toLowerCase(), name);
  return [...byName.values()];
}

/** Whether some that were added signed in wait for a sign-in. Their names are not given. */
export const hasHidden = (login: string | null) => login === null && all().some((k) => k.of !== undefined);

export function addProject(name: string, login: string | null): string[] {
  if (!all().filter(shownTo(login)).some(isSame(name))) keep([...all(), login === null ? { name } : { name, of: login }]);
  return myProjects(login);
}

export function removeProject(name: string, login: string | null): string[] {
  keep(all().filter((k) => !(shownTo(login)(k) && isSame(name)(k))));
  return myProjects(login);
}
