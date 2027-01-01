import type { DatedThing, ProgressByTrack, ProjectAnswer, Room, Track, Wall } from '../../shared/api.ts';
import type { Project } from '../config.ts';
import { readBoard, type BoardTrack } from './board.ts';
import { datesOf } from './dates.ts';
import { datesOfList, followList, readList } from './list.ts';
import { readMarkers, typeOf } from './markers.ts';
import { readHowTo } from './howto.ts';
import { goalOf, readKpis } from './kpis.ts';
import { stampOf } from './watch.ts';
import { columnOf } from './wall.ts';
import { canPlan, canRun, isWaiting, progressOf, rankSteps, roomOf, type OpenTrack } from './steps.ts';

const isFinished = (t: BoardTrack) => t.lane === 'done' && t.lane_status === 'success';
const isOpen = (t: BoardTrack) => !t.archived && !isFinished(t);

const STATUSES = ['queue', 'running', 'success', 'failure', 'waiting'];
/** The most finished tracks a room names. */
const NEWEST = 5;

/** How many tracks of each room are done, and the newest of them. A track with no room of its own counts in Strategy. */
async function finishedByRoom(path: string, tracks: BoardTrack[], rooms: Record<number, Room>): Promise<Wall['finished']> {
  const done = tracks.filter((t) => !t.archived && isFinished(t)).sort((a, b) => b.number - a.number);
  const inRooms = await Promise.all(done.map(async (t) => {
    // A finished track whose file cannot be read is still counted, and stops nothing.
    const markers = await readMarkers(path, t.folder).catch(() => new Map<string, string>());
    return { number: t.number, title: t.title, room: roomOf({ number: t.number, markers }, rooms) ?? 'Strategy' };
  }));
  const finished: Wall['finished'] = {};
  for (const { room, number, title } of inRooms) {
    const here = (finished[room] ??= { count: 0, newest: [] });
    here.count += 1;
    if (here.newest.length < NEWEST) here.newest.push({ number, title });
  }
  return finished;
}

type Options = { timeoutMs?: number };

/** The open tracks with what their files say, and how far every track is. */
export async function readOpenTracks({ path }: Project, boardScript: string, { timeoutMs }: Options = {}): Promise<{ readAt: string; lanes: string[]; all: BoardTrack[]; open: OpenTrack[]; progress: ProgressByTrack }> {
  const board = await readBoard(path, boardScript, timeoutMs);
  const open = await Promise.all(board.tracks.filter(isOpen).map(async (t) => ({ ...t, markers: await readMarkers(path, t.folder) })));
  const markers = new Map(open.map((t) => [t.folder, t.markers]));
  const progress = Object.fromEntries(board.tracks.filter((t) => !t.archived).map((t) => [t.number, progressOf(t, markers.get(t.folder))]));
  return { readAt: board.readAt, lanes: board.lanes, all: board.tracks, open, progress };
}

/** What a track's note on the board shows, beside what its line had. */
function onWall(t: OpenTrack, lanes: string[]): Pick<Track, 'lane' | 'status' | 'type' | 'progress' | 'next'> {
  const lane = columnOf(t.lane, lanes);
  const status = t.lane_status?.toLowerCase() ?? '';
  return {
    lane,
    status: STATUSES.includes(status) ? status : null,
    type: typeOf(t.markers),
    progress: t.progress ?? null,
    // The backlog keeps Plan and Run, as its lines had them.
    next: lane === 'backlog' ? null : t.next ?? null,
  };
}

export async function readProject(project: Project, boardScript: string, options?: Options): Promise<ProjectAnswer> {
  const { name, rooms = {} } = project;
  // Taken first, so a change during the reading is seen as one.
  const stamp = await stampOf(project.path);
  const { readAt, lanes, all, open, progress } = await readOpenTracks(project, boardScript, options);

  const kpis = await readKpis(project.path, project.goal?.id);
  const goal = goalOf(project, kpis);

  const counts = new Map<string | null, number>();
  for (const type of open.map((t) => typeOf(t.markers))) counts.set(type, (counts.get(type) ?? 0) + 1);

  const { steps, waitingWithoutReason } = rankSteps(open, { goalId: goal?.id ?? null, rooms });
  const forOwner = new Set(steps.map((s) => s.id));

  const list = await readList(project.path, open, progress, steps);
  const ordered = followList(list, steps, open, { goalId: goal?.id ?? null, rooms });
  const dates = open.flatMap((t) => datesOf(t.markers, { isWaiting: isWaiting(t) }).map((d): DatedThing => ({ id: t.folder, number: t.number, title: t.title, room: roomOf(t, rooms), ...d })));

  return {
    kpis,
    project: name,
    folder: project.path,
    stamp,
    readAt,
    open: open.length,
    inBacklog: open.filter((t) => t.lane === 'backlog').length,
    // Most first, then by name; "no type given" comes last among equals.
    byType: [...counts]
      .map(([type, count]) => ({ type, count }))
      .sort((a, b) => b.count - a.count || (a.type === null ? 1 : b.type === null ? -1 : a.type.localeCompare(b.type))),
    goal: goal?.text ?? null,
    list,
    steps: await Promise.all(ordered.map(async (s) => ({ ...s, ...(s.forClaude ? { howTo: [], texts: [] } : await readHowTo(project.path, s.id)) }))),
    waitingWithoutReason,
    dates: [...dates, ...datesOfList(list, open, dates, rooms)]
      .sort((a, b) => a.day.localeCompare(b.day) || a.number - b.number),
    progress,
    tracks: await Promise.all(open.map(async (t): Promise<Track> => ({
      number: t.number,
      title: t.title,
      room: roomOf(t, rooms),
      state: t.lane === 'backlog' ? 'backlog' : forOwner.has(t.folder) ? 'waiting' : 'started',
      canPlan: canPlan(t),
      canRun: await canRun(project.path, t),
      ...onWall(t, lanes),
    }))),
    wall: { lanes, finished: await finishedByRoom(project.path, all, rooms) },
  };
}
