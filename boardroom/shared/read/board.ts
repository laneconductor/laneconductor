import type { NextCommand } from '../api.ts';
import { clean } from './text.ts';
import { lanesOf, nextOf } from './wall.ts';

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

const isTextOrNull = (v: unknown): v is string | null => v === null || typeof v === 'string';
export const isPlainName = (v: unknown): v is string => typeof v === 'string' && v !== '' && v !== '.' && v !== '..' && !/[/\\\0]/.test(v);

/** What LaneConductor's board says, as text, checked: a project's files decide what is in it. */
export function parseBoard(text: string): Board {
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
