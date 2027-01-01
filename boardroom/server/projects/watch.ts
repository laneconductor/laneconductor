import { createHash } from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import type { Place } from '../../shared/api.ts';
import { isProjectFile } from '../../shared/read/docs.ts';
import { readStart } from './text.ts';

type File = { folder: string | null; file: string; changed: number; size: number };

/** LaneConductor's files: those in conductor/, and those of each track. Links are left out. */
async function trackFiles(project: string): Promise<File[]> {
  const conductor = path.join(project, 'conductor');
  const inFolder = async (dir: string, folder: string | null): Promise<File[]> => {
    const names = (await fs.readdir(dir).catch(() => [])).filter((n) => n.endsWith('.md') || (folder === null && n === 'workflow.json'));
    const files = await Promise.all(names.map(async (n) => {
      const file = path.join(dir, n);
      // A file can go away between the two looks.
      const stat = await fs.lstat(file).catch(() => null);
      return stat?.isFile() ? { folder, file, changed: stat.mtimeMs, size: stat.size } : null;
    }));
    return files.filter((f) => f !== null);
  };
  const tracks = path.join(conductor, 'tracks');
  const folders = await fs.readdir(tracks, { withFileTypes: true }).catch(() => []);
  return (await Promise.all([
    inFolder(conductor, null),
    ...folders.filter((f) => f.isDirectory()).map((f) => inFolder(path.join(tracks, f.name), f.name)),
  ])).flat();
}

/** Another text whenever one of the files was changed, renamed, added or taken away. And once an hour: a run gets too old without any change in a file. */
export async function stampOf(project: string): Promise<string> {
  const lines = (await trackFiles(project)).map((f) => `${f.file}\0${f.changed}\0${f.size}`).sort();
  return createHash('sha256').update([...lines, Math.floor(Date.now() / 3_600_000)].join('\n')).digest('base64url').slice(0, 22);
}

/** Where a decision was written down: every track with its mark, and whether it stands in what the track is to do or only in its notes; and by name every file about the project. */
export type Places = Map<number | string, 'work' | 'notes'>;

/** The start of a note that keeps what the owner turned down, in a list, a table or a heading or not, with its day or without. Bold and the like are out of it already. */
const NOT_NOW = /^[\s>|#]*(?:(?:[-+]|\d+[.)])\s+)?(?:\[.\]\s+)?(?:\d{4}-\d{2}-\d{2}[\s:|–-]*)?Not now\s*[:|]/i;
/** What stands above such a line has ended: an empty one, a heading, a rule, a table, code, a comment, another item of a list or another day. */
const ENDS = /^[\s>]*(?:$|#+\s|[-*+]\s|\d+[.)]\s|-{3}|\*{3}|\||```|~~~|<!--|\d{4}-\d{2}-\d{2}:)/;

/** Without those notes, also where an editor broke them into several lines. A mark in one does not say that the decision stands. */
function withoutNotNow(text: string): string {
  let isIn = false;
  return text.split(/\r?\n/).filter((line) => {
    if (NOT_NOW.test(line.replace(/[*_]/g, ''))) isIn = true;
    else if (ENDS.test(line)) isIn = false;
    return !isIn;
  }).join('\n');
}

/** The places of every decision mark in the project's tracks and files, by the eight letters of the mark. */
export async function findMarks(project: string): Promise<Map<string, Places>> {
  const found = new Map<string, Places>();
  await Promise.all((await trackFiles(project)).map(async ({ folder, file }) => {
    const name = path.basename(file);
    const number = /^(?:[A-Za-z]+-)?(\d+)-/.exec(folder ?? '')?.[1];
    if (folder === null ? !isProjectFile(name) : !number) return;
    const place = number ? Number(number) : name;
    const text = withoutNotNow(await readStart(file).catch(() => ''));
    const kind = !number || ['index.md', 'spec.md', 'plan.md'].includes(name) ? 'work' : 'notes';
    // An editor may have broken the line inside the mark, also in a quoted text.
    for (const [, id] of text.matchAll(/Boardroom[\s>]+decision[\s>]+([0-9a-f]{8})\b/g)) {
      const places = found.get(id!) ?? found.set(id!, new Map()).get(id!)!;
      if (places.get(place) !== 'work') places.set(place, kind);
    }
  }));
  return found;
}

/**
 * The one place a decision belongs to: the track it names, or else the newest where it is work and not a note, or else a file, or
 * else the newest track. Where the named track only has a note of it and a file has the decision itself, that track does not count.
 */
export function placeAmong(places: Places, named: number | null): Place {
  const isInFile = [...places.keys()].some((p) => typeof p === 'string');
  if (named !== null && places.has(named) && (places.get(named) === 'work' || !isInFile)) return { track: named };
  const tracks = [...places.keys()].filter((p) => typeof p === 'number');
  const work = tracks.filter((n) => places.get(n) === 'work');
  const file = [...places.keys()].filter((p) => typeof p === 'string').sort()[0];
  return work.length === 0 && file !== undefined ? { file } : { track: Math.max(...(work.length > 0 ? work : tracks)) };
}
