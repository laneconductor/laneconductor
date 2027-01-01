import type { BoardItem, BoardList, DatedThing, Later, ProgressByTrack } from '../../shared/api.ts';
import { dayOf } from './dates.ts';
import { oldRun, roomOf, servesGoal, type OpenTrack, type RankedStep, type RoomSettings } from './steps.ts';
import { readText } from './text.ts';

type Written = Omit<BoardItem, 'state' | 'why'>;

const none = (text: string | undefined) => text === undefined || /^(none|no|null|-|–|—)?$/i.test(text.trim()) ? null : text.trim();

/** "What | KPI: a metric | By: 2027-01-08 | Track: 12 | [Boardroom decision 1a2b3c4d]", without what stands before it. */
function fieldsOf(line: string): Omit<Written, 'at'> | null {
  const mark = /Boardroom decision ([0-9a-f]{8})\b/.exec(line)?.[1] ?? null;
  const [what = '', ...fields] = line.replace(/\[?Boardroom decision [0-9a-f]{8}\]?/, '').split('|').map((part) => part.replaceAll('**', '').trim());
  const field = (name: string) => none(fields.find((f) => f.toLowerCase().startsWith(`${name}:`))?.slice(name.length + 1));
  const track = /(\d+)\D*$/.exec(field('track') ?? '')?.[1];
  return what ? { what: what.slice(0, 300), kpi: field('kpi')?.slice(0, 200) ?? null, day: dayOf(field('by') ?? undefined), track: track ? Number(track) : null, mark } : null;
}

/** conductor/boardroom.md: the numbered lines under "## Now", and the list under "## Not now". null when there is no such file. */
export function parseList(text: string): { agreedOn: string | null; items: Written[]; notNow: Later[] } | null {
  if (!text.trim()) return null;
  const parts = new Map<string, string[]>();
  let part = '';
  // An editor may have broken a long line.
  for (const line of text.replace(/\r/g, '').replace(/\n[ \t]+(?=\S)/g, ' ').split('\n')) {
    const heading = /^#{1,3}\s+(.*?)\s*$/.exec(line)?.[1];
    if (heading !== undefined) part = heading.toLowerCase();
    else (parts.get(part) ?? parts.set(part, []).get(part)!).push(line.slice(0, 2000));
  }
  const linesOf = (name: string, start: RegExp) => (parts.get(name) ?? []).flatMap((line) => {
    const item = start.test(line) ? fieldsOf(line.replace(start, '')) : null;
    return item ? [item] : [];
  });
  return {
    agreedOn: dayOf(/Agreed on (\d{4}-\d{2}-\d{2})/i.exec(text)?.[1]),
    items: linesOf('now', /^\d+[.)]\s+/).map((item, i) => ({ at: i + 1, ...item })),
    notNow: linesOf('not now', /^[-*+]\s+/).map(({ what, track }) => ({ what, track })),
  };
}

/** Who has to move an item now. Only its track tells. */
export function stateOf({ track }: Pick<Written, 'track'>, open: OpenTrack[], progress: ProgressByTrack, steps: RankedStep[], now?: number): Pick<BoardItem, 'state' | 'why' | 'runningSince'> {
  const how = track === null ? undefined : progress[track];
  if (!how) return { state: 'no_track', why: null };
  if (how.state === 'done') return { state: 'done', why: null };
  if (steps.some((s) => s.number === track)) return { state: 'owner', why: null };
  const running = open.find((t) => t.number === track && t.lane_status === 'running');
  const since = running && oldRun(running, now);
  if (since) return { state: 'to_start', why: null, runningSince: since };
  if (running) return { state: 'claude', why: null };
  return how.state === 'stuck' ? { state: 'stuck', why: how.why } : { state: 'to_start', why: null };
}

export async function readList(project: string, open: OpenTrack[], progress: ProgressByTrack, steps: RankedStep[]): Promise<BoardList | null> {
  const list = parseList(await readText(project, 'conductor', 'boardroom.md') ?? '');
  return list && { ...list, items: list.items.map((item) => ({ ...item, ...stateOf(item, open, progress, steps) })) };
}

/** The steps in the order of the list, then all others. Work for Claude is a step too: the owner has to give it to Claude. */
export function followList(list: BoardList | null, steps: RankedStep[], open: OpenTrack[], { goalId, rooms }: { goalId: string | null; rooms: RoomSettings }): RankedStep[] {
  const listed = (list?.items ?? []).flatMap((item): RankedStep[] => {
    const place = { listed: { at: item.at, what: item.what, kpi: item.kpi } };
    if (item.state === 'owner') return steps.filter((s) => s.number === item.track).map((s) => ({ ...s, due: s.due ?? item.day, ...place }));
    if (item.state !== 'to_start' && item.state !== 'no_track') return [];
    const track = open.find((t) => t.number === item.track);
    return [{
      id: track?.folder ?? `boardroom ${item.at}`, number: track?.number ?? null, title: track?.title ?? item.what, room: track ? roomOf(track, rooms) : null,
      todo: item.what, servesGoal: track !== undefined && servesGoal(track.markers, goalId), blocked: track?.depends_on.some((n) => open.some((t) => t.number === n)) ?? false,
      behind: open.filter((t) => track && t.depends_on.includes(track.number)).length, due: item.day, forClaude: true, ...(item.runningSince && { runningSince: item.runningSince }), ...place,
    }];
  });
  // Two items can stand in one track, and it waits for the owner only once.
  const first = listed.filter((s, i) => s.forClaude || listed.findIndex((other) => other.id === s.id) === i);
  return [...first, ...steps.filter((s) => !first.some((l) => l.id === s.id))];
}

/** The days of the list that do not stand in their track too. */
export function datesOfList(list: BoardList | null, open: OpenTrack[], known: DatedThing[], rooms: RoomSettings): DatedThing[] {
  return (list?.items ?? []).flatMap((item) => {
    const track = open.find((t) => t.number === item.track);
    if (!track || !item.day || known.some((d) => d.number === track.number && d.day === item.day)) return [];
    return [{ id: track.folder, number: track.number, title: track.title, room: roomOf(track, rooms), day: item.day, what: item.what, kind: item.state === 'owner' ? 'owner' as const : 'planned' as const }];
  });
}
