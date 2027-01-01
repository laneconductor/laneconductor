import { execFile } from 'node:child_process';
import fs from 'node:fs/promises';
import path from 'node:path';
import { promisify } from 'node:util';
import type { NextCommand, ReadErrorCode } from '../../shared/api.ts';
import { clean } from './text.ts';
import { lanesOf, nextOf } from './wall.ts';

const run = promisify(execFile);

export type BoardTrack = {
  number: number;
  folder: string;
  title: string;
  lane: string | null;
  lane_status: string | null;
  archived: boolean;
  depends_on: number[];
  /** In percent, and the next step, when the script gives them. */
  progress?: number | null;
  next?: NextCommand | null;
};
export type Board = { readAt: string; lanes: string[]; tracks: BoardTrack[] };

/** A reason the project could not be read. The message is shown to the person, so it holds no program output and names only files of the project. */
export class ReadError extends Error {
  readonly code: ReadErrorCode;
  constructor(code: ReadErrorCode, message: string, cause?: unknown) {
    super(message, { cause });
    this.code = code;
  }
}

const isTextOrNull = (v: unknown): v is string | null => v === null || typeof v === 'string';
const isPlainName = (v: unknown): v is string => typeof v === 'string' && v !== '' && v !== '.' && v !== '..' && !/[/\\\0]/.test(v);

function parseBoard(text: string): Board {
  const board = JSON.parse(text);
  if (Number.isNaN(Date.parse(board?.generated_at)) || !Array.isArray(board.tracks)) {
    throw new Error('the board has another shape');
  }
  const lanes = lanesOf(board.lanes);
  const tracks = board.tracks.map((t: Record<string, unknown> | null): BoardTrack => {
    if (!t || !Number.isInteger(t.number) || typeof t.title !== 'string' || !Array.isArray(t.depends_on) || !isPlainName(t.folder) || !isTextOrNull(t.lane) || !isTextOrNull(t.lane_status)) throw new Error('a track has another shape');
    return {
      number: t.number as number,
      folder: t.folder,
      title: clean(t.title),
      lane: t.lane,
      lane_status: t.lane_status,
      archived: t.archived === true,
      // Written as 12 or AM-12.
      depends_on: t.depends_on.map((d) => Number(/\d+$/.exec(String(d))?.[0])),
      progress: Number.isInteger(t.progress) && (t.progress as number) >= 0 && (t.progress as number) <= 100 ? t.progress as number : null,
      next: nextOf(t.action, t.number as number, lanes),
    };
  });
  return { readAt: board.generated_at, lanes, tracks };
}

/** Runs LaneConductor's board script, which only reads, and checks what it printed. */
export async function readBoard(project: string, boardScript: string, timeoutMs = 10_000): Promise<Board> {
  // For a folder it cannot open the script reports zero tracks, so look first.
  try {
    await fs.readdir(path.join(project, 'conductor', 'tracks'));
  } catch (cause) {
    if (['ENOENT', 'ENOTDIR'].includes((cause as NodeJS.ErrnoException).code ?? '')) {
      throw new ReadError('project_missing', 'The project folder, or its tracks, could not be found. Check "projects" in the settings file.');
    }
    throw new ReadError('file_unreadable', 'The folder conductor/tracks of this project could not be opened. Check that you may read it.', cause);
  }
  const script = await fs.stat(boardScript).catch(() => null);
  if (!script?.isFile()) {
    throw new ReadError('script_missing', 'LaneConductor’s board script could not be found. Check "boardScript" in the settings file.');
  }
  try {
    const { stdout } = await run(process.execPath, [boardScript, '--repo', project], {
      timeout: timeoutMs, killSignal: 'SIGKILL', maxBuffer: 16 * 1024 * 1024, windowsHide: true,
    });
    return parseBoard(stdout);
  } catch (cause) {
    throw new ReadError('script_failed', 'LaneConductor’s board script did not give a usable answer. The terminal says more.', cause);
  }
}
