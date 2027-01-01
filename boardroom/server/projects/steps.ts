import { isSoon, ownDate, ROOMS, type Progress, type Room, type Step } from '../../shared/api.ts';
import type { BoardTrack } from './board.ts';
import { dayOf } from './dates.ts';
import { typeOf, type Markers } from './markers.ts';
import { readText } from './text.ts';

export type OpenTrack = BoardTrack & { markers: Markers };
export type RoomSettings = Record<string, Room>;

const ROOM_OF_TYPE: Record<string, Room> = {
  marketing: 'Marketing', content: 'Marketing', social: 'Marketing',
  sales: 'Sales',
  support: 'Customers',
  product: 'Product', design: 'Product',
  strategy: 'Strategy',
  partnerships: 'Partnerships',
  finance: 'Money and legal', legal: 'Money and legal',
  people: 'People',
  dev: 'Engineering', frontend: 'Engineering', backend: 'Engineering', bug: 'Engineering',
};

/** As in "money-and-legal" or "Money and legal". */
const plainName = (name: string) => name.toLowerCase().replaceAll('-', ' ');

/** The room the track names, or the one from the settings, or the one of the type's first word, or null when none tells. */
export function roomOf({ number, markers }: Pick<OpenTrack, 'number' | 'markers'>, rooms: RoomSettings): Room | null {
  const word = /^[a-z]+/.exec(typeOf(markers) ?? '')?.[0] ?? '';
  const named = plainName(markers.get('room') ?? '');
  return ROOMS.find((r) => plainName(r) === named) ?? rooms[number] ?? ROOM_OF_TYPE[word] ?? null;
}

export function servesGoal(markers: Markers, goalId: string | null): boolean {
  if (!goalId) return false;
  const id = goalId.toLowerCase();
  return ['serves', 'maps to', 'kpi maps to'].some((name) => {
    const text = markers.get(name)?.toLowerCase() ?? '';
    return text.startsWith(id) && !/^[a-z0-9]/.test(text.slice(id.length));
  });
}

/** Tracks in the backlog or in planning; `planning` is the older name of the lane. */
export const canPlan = ({ lane }: BoardTrack) => ['backlog', 'plan', 'planning'].includes(lane?.toLowerCase() ?? '');

/**
 * Whether it is ready to be built. The lane does not tell by itself, because some projects put a planned track back in the backlog,
 * so an open step in the plan counts too.
 */
export async function canRun(project: string, { lane, lane_status, folder, markers }: OpenTrack): Promise<boolean> {
  if (!['backlog', 'plan', 'planning', 'implement', 'in-progress'].includes(lane?.toLowerCase() ?? '')) return false;
  if (typeOf(markers) !== 'dev' || lane_status === 'running' || lane_status === 'waiting' || /^yes\b/i.test(markers.get('waiting for reply') ?? '')) return false;
  const plan = await readText(project, 'conductor', 'tracks', folder, 'plan.md') ?? '';
  return /^[ \t]*- \[ \] /m.test(plan);
}

const sentence = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

/** What the owner has to do, or null when the track waits for somebody else. A reason counts only when it starts with the owner. */
export function todoForOwner(markers: Markers): string | null {
  const action = markers.get('owner action');
  if (action) return sentence(action);
  const reason = markers.get('waiting reason') ?? '';
  if (!/^(the )?owner\b/i.test(reason)) return null;
  return sentence(reason.replace(/^[^:(]{0,40}:\s*/, '')) || null;
}

/** As LaneConductor itself has it: after that, a session that was closed has left the track behind as running. */
const LONGEST_RUN_HOURS = 6;
/** Since when it has been running, when that is too long to still be true. Without the day in "Run Started" nobody can tell. */
export function oldRun({ lane_status, markers }: OpenTrack, now = Date.now()): string | null {
  const since = Date.parse(markers.get('run started') ?? '');
  return lane_status === 'running' && now - since >= LONGEST_RUN_HOURS * 3_600_000 ? new Date(since).toISOString() : null;
}

export const isWaiting = (t: OpenTrack) =>
  t.lane !== 'backlog' && (t.lane_status === 'waiting' || /^yes\b/i.test(t.markers.get('waiting for reply') ?? ''));

/** How far a track is. Only an open one needs its markers. */
export function progressOf({ lane, lane_status }: BoardTrack, markers?: Markers): Progress {
  const [at, status] = [lane?.toLowerCase() ?? 'backlog', lane_status?.toLowerCase()];
  if (at === 'done' && status === 'success') return { state: 'done', why: null };
  if (at === 'backlog') return { state: 'not_started', why: null };
  if (status === 'waiting' || status === 'failure' || /^yes\b/i.test(markers?.get('waiting for reply') ?? '')) {
    const why = markers?.get('waiting reason') ?? markers?.get('owner action') ?? (status === 'failure' ? 'Its last step failed.' : null);
    return { state: 'stuck', why: why?.slice(0, 400) ?? null };
  }
  return { state: (at === 'plan' || at === 'planning') && status !== 'running' ? 'not_started' : 'working', why: null };
}

export type RankedStep = Omit<Step, 'howTo' | 'texts'>;

/** Puts what waits for the owner in order: a day that is close or past, then the goal, then not blocked, then most tracks behind it, then the newest. */
export function rankSteps(open: OpenTrack[], { goalId, rooms, today = ownDate(new Date()) }: { goalId: string | null; rooms: RoomSettings; today?: string }): { steps: RankedStep[]; waitingWithoutReason: number } {
  const waiting = open.filter(isWaiting);
  const numbers = new Set(open.map((t) => t.number));

  // "The owner sends the invitation (XX-7)": the work itself is in the other track, so that one comes first. Only in brackets:
  // "approve it, so that track 7 can go" means the opposite.
  const pointsAway = (t: OpenTrack, todo: string) => waiting.some((other) => other.number !== t.number && todoForOwner(other.markers) !== null
    && [`track ${other.number}`, /^[a-z]+-\d+(?=-)/i.exec(other.folder)?.[0]].some((name) => name && todo.toLowerCase().includes(`(${name.toLowerCase()})`)));

  const steps = waiting.flatMap((t): RankedStep[] => {
    const todo = todoForOwner(t.markers);
    return todo === null ? [] : [{
      id: t.folder,
      number: t.number,
      title: t.title,
      room: roomOf(t, rooms),
      todo,
      servesGoal: servesGoal(t.markers, goalId),
      blocked: t.depends_on.some((n) => numbers.has(n)) || pointsAway(t, todo),
      behind: open.filter((other) => other.depends_on.includes(t.number)).length,
      due: t.markers.has('owner action') ? dayOf(t.markers.get('owner action due')) : null,
    }];
  });
  const soon = (s: RankedStep) => isSoon(s, today) ? s.due! : '9999';
  steps.sort((a, b) =>
    soon(a).localeCompare(soon(b)) || Number(b.servesGoal) - Number(a.servesGoal) || Number(a.blocked) - Number(b.blocked) || b.behind - a.behind || b.number! - a.number!);

  const silent = waiting.filter((t) => !t.markers.has('waiting reason') && !t.markers.has('owner action'));
  return { steps, waitingWithoutReason: silent.length };
}
