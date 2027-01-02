import type { DeskAnswer, FilesAnswer, ProjectsAnswer, Room, StampAnswer } from '../shared/api.ts';
import fs from 'node:fs/promises';
import { ConfigError, loadConfig, type Config, type Project } from './config.ts';
import { createQueue, replaceFile } from './files.ts';
import { AppError, type Routes } from './http.ts';
import type { AskClaude } from './meeting/claude.ts';
import { isRoom, Meetings } from './meeting/meetings.ts';
import { isPlainName } from '../shared/read/board.ts';
import { readFiles, readTrackFiles } from '../shared/read/docs.ts';
import { findProjects } from './projects/found.ts';
import { readerOf, readProject } from './projects/local.ts';
import { stampOf } from './projects/watch.ts';
import type { Store } from './store.ts';

type Input = Record<string, unknown>;

const wrong = (message = 'The server did not understand the page.') => new AppError(400, 'wrong_input', message);

function text(input: Input, name: string, max = 4000): string {
  const value = input[name];
  if (typeof value !== 'string' || value.length > max) throw wrong();
  return value.trim();
}

function rooms(input: Input, name: string): Room[] {
  const value = input[name];
  if (!Array.isArray(value) || !value.every(isRoom)) throw wrong();
  return value;
}

/** Everything the page can ask for. */
export function createRoutes({ config, configFile, store, ask }: { config: Config; configFile: string; store: Store; ask: AskClaude }): Routes {
  const meetings = new Meetings(config, store, ask);

  // Only a name from the settings is used; a request can never name a folder.
  const project = (input: Input): Project => {
    const found = config.projects.find((p) => p.name === input.name);
    if (!found) throw new AppError(404, 'unknown_project', 'This project is not in the settings file.');
    return found;
  };
  const list = async (): Promise<ProjectsAnswer> => ({
    projects: config.projects.map((p) => p.name),
    found: (await findProjects(config)).map((p) => p.name),
  });
  const inTurn = createQueue();
  /** Changes the list in the settings file as it is now, so what the owner wrote there since the start stays. */
  const changeList = (change: (lists: { projects: Project[]; removed: Project[] }) => Promise<void> | void) => inTurn(async () => {
    let fresh: Config;
    try {
      fresh = await loadConfig({ LC_BOARDROOM_CONFIG: configFile });
    } catch (error) {
      if (!(error instanceof ConfigError)) throw error;
      console.error(error.message);
      throw new AppError(409, 'settings', 'The settings file has a mistake in it. Correct it first; the terminal says where.');
    }
    const lists = { projects: fresh.projects, removed: fresh.removed ?? [] };
    await change(lists);
    await replaceFile(configFile, { ...JSON.parse(await fs.readFile(configFile, 'utf8')), ...lists });
    Object.assign(config, fresh, lists);
    return list();
  });
  /** Does something to the project's desk and gives the desk as it is then. */
  const atDesk = (act: (p: Project, input: Input) => Promise<void> | void) => async (input: Input): Promise<DeskAnswer> => {
    const p = project(input);
    await act(p, input);
    return meetings.desk(p);
  };

  return {
    'GET /api/projects': list,
    'GET /api/project': async (input) => readProject(project(input), config.boardScript),
    'GET /api/stamp': async (input): Promise<StampAnswer> => ({ stamp: await stampOf(project(input).path), desk: store.changes }),
    'GET /api/files': async (input): Promise<FilesAnswer> => ({ files: await readFiles(readerOf(project(input).path)) }),
    'GET /api/track': async (input): Promise<FilesAnswer> => {
      const folder = text(input, 'id', 200);
      if (!isPlainName(folder)) throw wrong();
      return { files: await readTrackFiles(readerOf(project(input).path), folder) };
    },
    'GET /api/desk': atDesk(() => {}),

    'POST /api/projects/add': (input) => changeList(async (lists) => {
      const added = (await findProjects(lists)).find((p) => p.name === input.name);
      if (!added) throw new AppError(404, 'unknown_project', 'This folder was not found beside your projects.');
      lists.projects.push(added);
      lists.removed = lists.removed.filter((p) => p.path !== added.path);
    }),
    'POST /api/projects/remove': (input) => changeList((lists) => {
      const removed = lists.projects.find((p) => p.name === input.name);
      if (!removed) throw new AppError(404, 'unknown_project', 'This project is not in the settings file.');
      if (lists.projects.length === 1) throw wrong('The last project has to stay.');
      lists.projects = lists.projects.filter((p) => p !== removed);
      lists.removed.push(removed);
    }),

    'POST /api/owner': atDesk((_, input) => store.setOwner({ holds: rooms(input, 'holds'), strong: text(input, 'strong', 500), weak: text(input, 'weak', 500) })),
    'POST /api/meeting/start': atDesk((p, input) => {
      if (!isRoom(input.room)) throw wrong();
      return meetings.start(p, input.room, rooms(input, 'roles'), text(input, 'question'), input.ends === null ? null : text(input, 'ends'));
    }),
    'POST /api/meeting/say': atDesk((p, input) => meetings.say(p, text(input, 'meeting'), text(input, 'text'))),
    'POST /api/meeting/end': atDesk((p, input) => meetings.end(p, text(input, 'meeting'))),
    'POST /api/decision': atDesk((p, input) => {
      const { state } = input;
      if (state !== 'open' && state !== 'approved' && state !== 'removed') throw wrong();
      return meetings.decide(p, text(input, 'meeting'), text(input, 'decision'), state);
    }),
    'POST /api/decision/push-back': atDesk((p, input) => meetings.pushBack(p, text(input, 'meeting'), text(input, 'decision'), text(input, 'reason'))),
  };
}
