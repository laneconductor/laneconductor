import type { NextCommand } from '../../shared/api.ts';
import { clean } from './text.ts';

/** What a room's board takes from the board script. A project's files decide what it says, so only known shapes pass. */

const USUAL = ['backlog', 'plan', 'implement', 'review', 'quality-gate', 'done'];
/** LaneConductor's older names, and the newer ones. */
const OTHER_NAME: Record<string, string> = { plan: 'planning', planning: 'plan', implement: 'in-progress', 'in-progress': 'implement' };

/** A lane's name can be typed into Claude, so it is a plain word: small letters and hyphens. */
const isPlain = (lane: string) => /^[a-z][a-z-]{0,29}$/.test(lane);

/** The project's lanes, in its order, always with the backlog and done. */
export function lanesOf(given: unknown): string[] {
  const plain = (Array.isArray(given) ? given : []).flatMap((l) => (typeof l === 'string' && isPlain(l.toLowerCase()) ? [l.toLowerCase()] : []));
  if (plain.length === 0) return [...USUAL];
  const lanes = [...new Set(plain)];
  if (!lanes.includes('backlog')) lanes.unshift('backlog');
  if (!lanes.includes('done')) lanes.push('done');
  return lanes;
}

/** The column a track stands in. One whose lane the project does not have stands in the backlog, so that it is not lost. */
export function columnOf(lane: string | null, lanes: string[]): string {
  const name = lane?.toLowerCase() ?? '';
  return [name, OTHER_NAME[name]].find((n) => n !== undefined && lanes.includes(n)) ?? 'backlog';
}

const COMMAND = /^\/laneconductor:(?:(?:plan|implement|review|quality-gate|merge) (\d+)|move (\d+) ([a-z][a-z-]*):(?:queue|success)|comment (\d+) <(?:your reply|what you did)>)$/;

function isKnown(command: string, number: number, lanes: string[]): boolean {
  const found = COMMAND.exec(command);
  if (!found) return false;
  const [, run, move, lane, comment] = found;
  return Number(run ?? move ?? comment) === number && (lane === undefined || lanes.includes(lane));
}

/** The script's `action`: the reason is only shown; the command is passed on when it is one the Boardroom knows, for this track. */
export function nextOf(action: unknown, number: number, lanes: string[]): NextCommand | null {
  const { c, w } = (action ?? {}) as { c?: unknown; w?: unknown };
  if (typeof w !== 'string') return null;
  return { why: clean(w).replace(/\s+/g, ' ').trim().slice(0, 200), command: typeof c === 'string' && isKnown(c, number, lanes) ? c : null };
}
