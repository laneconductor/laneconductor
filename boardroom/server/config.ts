import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { ROOMS, type Room } from '../shared/api.ts';

export type Project = {
  name: string;
  path: string;
  /** What the project is about now. A track serves it when its goal line starts with the id. */
  goal?: { id: string; text: string };
  /** The room of a track, by number, where its type does not tell. */
  rooms?: Record<string, Room>;
};
export type Config = {
  projects: Project[];
  /** Taken off the list in the page; kept so that adding one again brings its settings back. */
  removed?: Project[];
  boardScript: string;
  /** The Claude model for meetings. */
  model?: string;
  /** The folder of LaneConductor's plugin, whose command holds the rules of a meeting. Without it all but the meetings works. */
  plugin?: string;
};

export class ConfigError extends Error {}

const EXAMPLE = `{
  "projects": [{ "name": "My project", "path": "/path/to/project" }],
  "boardScript": "/path/to/laneconductor/connector/bin/lc-board.mjs",
  "plugin": "/path/to/laneconductor/plugins/laneconductor"
}`;

const isFullPath = (v: unknown): v is string => typeof v === 'string' && path.isAbsolute(v);
const isText = (v: unknown): v is string => typeof v === 'string' && v.trim() !== '';
const isProject = (v: unknown): v is Record<string, unknown> & { name: string; path: string } => {
  const { name, path: folder } = (v ?? {}) as Record<string, unknown>;
  return isText(name) && isFullPath(folder);
};
const isGoal = (v: unknown): v is Project['goal'] => {
  const { id, text } = (v ?? {}) as Record<string, unknown>;
  return v === undefined || (isText(id) && isText(text));
};
const isRooms = (v: unknown): v is Project['rooms'] => v === undefined || (typeof v === 'object' && v !== null
  && Object.entries(v).every(([number, room]) => /^\d+$/.test(number) && ROOMS.includes(room)));

export const configFile = (env: NodeJS.ProcessEnv = process.env): string =>
  env.LC_BOARDROOM_CONFIG || path.join(os.homedir(), '.config', 'lc-boardroom', 'config.json');

export async function loadConfig(env: NodeJS.ProcessEnv = process.env): Promise<Config> {
  const file = configFile(env);
  const problem = (what: string) => new ConfigError(`${what}\n\nPut this in ${file}, with your own full paths:\n\n${EXAMPLE}\n`);

  let text: string;
  try { text = await fs.readFile(file, 'utf8'); } catch { throw problem('The settings file could not be read.'); }
  let value: unknown;
  try { value = JSON.parse(text); } catch { throw problem('The settings file is not valid JSON.'); }

  const { projects, removed = [], boardScript, model, plugin } = (value ?? {}) as Record<string, unknown>;
  if (!Array.isArray(projects) || projects.length === 0 || !projects.every(isProject)) {
    throw problem('"projects" in the settings file must be a list, and each project needs a "name" and a full "path".');
  }
  if (new Set(projects.map((p) => p.name)).size < projects.length) throw problem('Two projects in the settings file have the same name.');
  if (!Array.isArray(removed) || !removed.every(isProject)) throw problem('"removed" in the settings file must be a list like "projects".');
  if (!isFullPath(boardScript)) throw problem('"boardScript" in the settings file must be a full path.');
  if (model !== undefined && !(isText(model) && /^[a-z0-9]/i.test(model))) throw problem('"model" in the settings file must be the name of a Claude model.');
  if (plugin !== undefined && !isFullPath(plugin)) throw problem('"plugin" in the settings file must be a full path.');
  const read = ({ name, path, goal, rooms }: (typeof projects)[number]): Project => {
    if (!isGoal(goal)) throw problem(`The "goal" of "${name}" in the settings file needs an "id" and a "text".`);
    if (!isRooms(rooms)) throw problem(`The "rooms" of "${name}" in the settings file must give each track number one of these: ${ROOMS.join(', ')}.`);
    return { name, path, ...(goal && { goal }), ...(rooms && { rooms }) };
  };
  return {
    boardScript,
    ...(model !== undefined && { model }),
    ...(plugin !== undefined && { plugin }),
    projects: projects.map(read),
    ...(removed.length > 0 && { removed: removed.map(read) }),
  };
}
