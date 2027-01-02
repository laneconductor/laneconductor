import { KEY_HEADER, type DeskAnswer, type ErrorAnswer, type FilesAnswer, type ProjectAnswer, type ProjectsAnswer, type StampAnswer } from '../../shared/api.ts';

export type Result<T> = { state: 'ready'; answer: T } | { state: 'no-key' } | { state: 'problem'; message: string };

const NO_KEY = 'This page does not have the right key. Open the whole address that the terminal shows.';
/** What to tell the person when it did not work, or null. */
export const messageOf = (result: Result<unknown>) => result.state === 'problem' ? result.message : result.state === 'no-key' ? NO_KEY : null;

export type Page = { projects: string[]; found: string[]; current: string | null; result: Result<ProjectAnswer> };

async function ask<T extends object>(url: string, key: string, input?: object): Promise<Result<T>> {
  let response: Response;
  try {
    response = await fetch(url, input
      ? { method: 'POST', headers: { [KEY_HEADER]: key, 'Content-Type': 'application/json' }, body: JSON.stringify(input) }
      : { headers: { [KEY_HEADER]: key } });
  } catch {
    return { state: 'problem', message: 'The Boardroom server is not running. Start it again with npm start, then reload this page.' };
  }
  if (response.status === 401) return { state: 'no-key' };
  try {
    const body: T | ErrorAnswer = await response.json();
    return 'error' in body ? { state: 'problem', message: body.error.message } : { state: 'ready', answer: body };
  } catch {
    return { state: 'problem', message: 'The server gave an answer this page does not understand.' };
  }
}

/** Reads the project names and the wanted project, or the first one when the wanted one is not there. */
export async function readPage(key: string | null, wanted: string | null): Promise<Page> {
  if (!key) return { projects: [], found: [], current: null, result: { state: 'no-key' } };
  const list = await ask<ProjectsAnswer>('/api/projects', key);
  if (list.state !== 'ready') return { projects: [], found: [], current: null, result: list };
  const { projects, found } = list.answer;
  const current = projects.find((name) => name === wanted) ?? projects[0]!;
  return { projects, found, current, result: await ask<ProjectAnswer>(`/api/project?${new URLSearchParams({ name: current })}`, key) };
}

export type Desk = Result<DeskAnswer>;
/** Asks the server to do one of the fixed things in a project; the answer is the project's desk after it. */
export type Act = (action: 'owner' | 'meeting/start' | 'meeting/say' | 'meeting/end' | 'decision' | 'decision/push-back', input: object) => Promise<string | null>;

export const readDesk = (key: string, name: string) => ask<DeskAnswer>(`/api/desk?${new URLSearchParams({ name })}`, key);
export const readStamp = (key: string, name: string) => ask<StampAnswer>(`/api/stamp?${new URLSearchParams({ name })}`, key);
export const readProjectFiles = (key: string, name: string) => ask<FilesAnswer>(`/api/files?${new URLSearchParams({ name })}`, key);
export const readTrack = (key: string, name: string, id: string) => ask<FilesAnswer>(`/api/track?${new URLSearchParams({ name, id })}`, key);
export const changeDesk = (key: string, name: string, action: Parameters<Act>[0], input: object) =>
  ask<DeskAnswer>(`/api/${action}`, key, { ...input, name });
export const changeProjects = (key: string, action: 'add' | 'remove', name: string) =>
  ask<ProjectsAnswer>(`/api/projects/${action}`, key, { name });
