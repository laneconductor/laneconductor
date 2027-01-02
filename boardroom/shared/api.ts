export const ROOMS = ['Strategy', 'Product', 'Engineering', 'Marketing', 'Sales', 'Partnerships', 'Customers', 'Money and legal', 'People'] as const;
export type Room = (typeof ROOMS)[number];

export type TypeCount = { type: string | null; count: number };

/** The projects in the settings file, by name, in its order, and folders with tracks beside them that are not in it. */
export type ProjectsAnswer = { projects: string[]; found: string[] };

/** An open track. `waiting` means it waits for the owner. */
export type Track = {
  /** The track's folder. */
  id: string;
  number: number; title: string; room: Room | null; state: 'backlog' | 'waiting' | 'started'; /** It is not past planning yet. */ canPlan: boolean; /** Code, with a plan that has open steps, and nobody is at work on it or waited for. */ canRun: boolean;
  /** The column it stands in on its room's board. */
  lane: string;
  status: string | null;
  type: string | null;
  /** In percent. */
  progress: number | null;
  next: NextCommand | null;
};

/** A track's next step, as the board in Claude shows it. `command` is null when there is nothing to run, or nothing the Boardroom knows. */
export type NextCommand = { why: string; command: string | null };

/** What a room's board needs besides its tracks. */
export type Wall = {
  /** The project's lanes in its order, with the backlog and done. */
  lanes: string[];
  /** The tracks that are done, by room: how many, and those with the highest numbers. */
  finished: Partial<Record<Room, { count: number; newest: { id: string; number: number; title: string }[] }>>;
};

/** Something only the owner can do now, and what the rule saw in it. */
export type Step = {
  /** The track's folder. Two tracks can have one number, by mistake. */
  id: string;
  /** null for an item of the board's list that has no track yet. */
  number: number | null;
  title: string;
  room: Room | null;
  todo: string;
  servesGoal: boolean;
  blocked: boolean;
  /** How many other open tracks wait for this one. */
  behind: number;
  /** The day it has to be done by, as 2027-01-12. */
  due: string | null;
  /** Its place on the board's list. */
  listed?: { at: number; /** As the list says it. */ what: string; kpi: string | null };
  /** Claude does it, once the owner has given it to Claude. */
  forClaude?: true;
  /** Its track says that Claude has been at work since then, which is too long to still be true. */
  runningSince?: string;
  /** How to do it, one by one, when the track says so. */
  howTo: string[];
  /** What to send, ready to copy. */
  texts: ReadyText[];
};
/** `note` is for the owner and does not go out with the text. `text` is null when it is not clear what to send. */
export type ReadyText = { title: string; text: string | null; note: string | null };

/** Something in an open track that has a day. `what` is null when the track does not say it. */
export type DatedThing = { /** The track's folder. */ id: string; number: number; title: string; room: Room | null; /** As 2027-01-12. */ day: string; what: string | null; /** `owner`: the owner must do it by then. `numbers`: the track's numbers are to be looked at. */ kind: 'owner' | 'numbers' | 'planned' };

/** One of the things the board put first. `owner`: its track waits for the owner. `claude`: Claude is at work on it. `to_start`: Claude can go on with it. */
export type BoardItem = { /** From 1. */ at: number; what: string; kpi: string | null; /** As 2027-01-12. */ day: string | null; track: number | null; /** The first eight letters of the decision's id. */ mark: string | null; state: 'done' | 'owner' | 'claude' | 'stuck' | 'to_start' | 'no_track'; /** What it waits for, when that is somebody else. */ why: string | null; /** Its track has been running since then, too long to still be true. */ runningSince?: string };
/** What the board put off on purpose. */
export type Later = { what: string; track: number | null };
/** conductor/boardroom.md: what matters most for the business now, in order. It anchors what the Boardroom shows first. */
export type BoardList = { agreedOn: string | null; items: BoardItem[]; notNow: Later[] };
/** Whether the board has to meet again: with everything done, or after a week. */
export const meetingDue = ({ agreedOn, items }: BoardList, today: string): 'done' | 'old' | null =>
  items.length > 0 && items.every((i) => i.state === 'done') ? 'done' : agreedOn !== null && daysUntil(agreedOn, today) <= -7 ? 'old' : null;

/** The day on the owner's calendar, as 2026-12-31. */
export const ownDate = (at: string | Date) => new Intl.DateTimeFormat('sv-SE').format(new Date(at));
export const daysUntil = (day: string, today: string) => Math.round((Date.parse(day) - Date.parse(today)) / 86_400_000);
/** A step with a day this close, or past, comes before all others, unless another track has to come first. */
export const isSoon = ({ due, blocked }: Pick<Step, 'due' | 'blocked'>, today: string) => due !== null && !blocked && daysUntil(due, today) <= 7;

export type ProjectAnswer = {
  /** null when the project has no kpis.md with metrics in it. */
  kpis: Kpis | null;
  project: string;
  /** The project's folder on this computer, for the link that opens Claude there. */
  folder: string;
  /** Changes when the project's files do. */
  stamp: string;
  readAt: string;
  open: number;
  inBacklog: number;
  byType: TypeCount[];
  /** From the settings, or else the first metric of kpis.md with its target. */
  goal: string | null;
  wall: Wall;
  /** null when there is no conductor/boardroom.md. */
  list: BoardList | null;
  /** The board's list first, in its order, then the best first. */
  steps: Step[];
  /** Tracks that wait without saying for what, so they cannot be recommended. */
  waitingWithoutReason: number;
  tracks: Track[];
  /** Soonest first. */
  dates: DatedThing[];
  /** Of every track, finished ones too, by number. */
  progress: ProgressByTrack;
};

/** `stamp` changes with the project's files, `desk` with what the Boardroom keeps, also when another page changed it. */
export type StampAnswer = { stamp: string; desk: number };

/** One of LaneConductor's standard files about a project. `text` is null when it is not there. */
export type ProjectFile = { name: string; title: string; text: string | null };
export type FilesAnswer = { files: ProjectFile[] };
/** A meeting gets no more of one file than this, so that one runaway file cannot fill the whole talk. */
export const LONGEST_FILE = 60_000;

/** The metrics of the current goal, as kpis.md has them. `null` is not set, or not in the file. */
export type Kpis = { heading: string; items: { /** Its name in the ID column, when there is one. */ id?: string; metric: string; target: string | null; /** The number to reach, when the target has one. */ goal: Amount | null; now: string | null; /** The number in `now`, when there is one. */ counted: Counted | null }[] };
export type Amount = { number: number; isPercent: boolean };

/** A number as the "Now" of kpis.md gives it. */
export type Counted = { value: number; date: string | null; before: { value: number; date: string } | null };

/** How far a track is, from its lane and status. `why` is what it waits for. */
export type Progress = { state: 'not_started' | 'working' | 'stuck' | 'done'; why: string | null };
export type ProgressByTrack = Record<number, Progress>;

/** What the owner said about themselves. */
export type Owner = { holds: Room[]; strong: string; weak: string };

export type Line = { room: Room; text: string };
export type Turn =
  | { by: 'owner'; text: string; /** The title of the decision the owner pushes back on here. The text says why, and can be empty. */ about?: string }
  | { by: 'team'; lines: Line[]; question: string | null; go: { room: Room; why: string } | null };

export type Decision = {
  id: string;
  title: string;
  why: string;
  type: TrackType;
  /** The area it belongs to, which may be another one than the meeting's. */
  room: Room;
  /** An open track it belongs to; null means it needs a new one. */
  track: number | null;
  /** The metric it moves, and its day, as 2027-01-12. Not there in meetings from before 2027-01-01. */
  kpi?: string | null;
  day?: string | null;
  /** `not_now`: the owner pushed back, or removed it. */
  state: 'open' | 'approved' | 'not_now';
  /** Why the owner pushed back, when they said so. */
  reason?: string;
  /** Taken off the list without a word: it is not in the talk, and the team does not answer to it. */
  removed?: true;
  /** The ids of decisions that cannot hold together with this one. Once this one is approved, they do not hold any more. */
  against: string[];
  /**
   * Where it was found. An approved decision has none until Claude has written it down. One the owner took back has it when
   * Claude wrote it all the same.
   */
  result: Place | null;
};
/** Work stands in a track, a direction in the file of its area in conductor/. */
export type Place = { track: number; file?: undefined } | { file: string; track?: undefined };
export const nameOfPlace = ({ track, file }: Place) => file ?? `track ${track}`;
/** The approved decisions that do not hold any more, by id, each with the approved one that took its place. */
export function replacedIn(meetings: Meeting[]): Map<string, Decision> {
  const approved = meetings.flatMap((m) => m.decisions).filter((d) => d.state === 'approved');
  const replaced = new Map<string, Decision>();
  for (const old of approved) {
    const by = approved.find((d) => d.against.includes(old.id));
    if (by) replaced.set(old.id, by);
  }
  return replaced;
}
/** The decisions that do not hold any more and are still written down, so whoever works on it does not know yet. */
export function stillWritten(meetings: Meeting[]): { decision: Decision; place: Place; by: Decision | null }[] {
  const replaced = replacedIn(meetings);
  return meetings.flatMap((m) => m.decisions).flatMap((decision) => {
    const by = replaced.get(decision.id) ?? null;
    return decision.result && (by || decision.state === 'not_now') ? [{ decision, place: decision.result, by }] : [];
  });
}
/** One the owner pushed back on is out of the list, and in the talk. Only when Claude wrote it all the same is there still something to do. */
export const isListed = ({ state, result }: Decision) => state !== 'not_now' || result !== null;
/** One the owner removed can be put back. */
export const isRemoved = (d: Decision) => d.removed === true && !isListed(d);
/** What the newest board meeting put on the list, in its order, and whether conductor/boardroom.md does not have it yet. A standing rule stands in a file and is not on it. */
export function agreedList(meetings: Meeting[], list: BoardList | null): { meeting: Meeting; items: Decision[]; isMissing: boolean } | null {
  const replaced = replacedIn(meetings);
  const itemsOf = (m: Meeting) => m.room !== 'Strategy' ? [] : m.decisions.filter((d) => d.state === 'approved' && d.kpi !== undefined && !d.result?.file && !replaced.has(d.id));
  const meeting = meetings.find((m) => itemsOf(m).length > 0);
  if (!meeting) return null;
  const items = itemsOf(meeting);
  // One of them there is enough: the owner can have taken others off since. A list from a later day was written on purpose.
  const isThere = (list?.agreedOn ?? '') > ownDate(meeting.startedAt) || items.some((d) => list?.items.some((i) => i.mark === d.id.slice(0, 8)));
  return { meeting, items, isMissing: !isThere };
}
/** Claude writes this beside the decision, so the Boardroom can see where it stands. */
export const markOf = ({ id }: Pick<Decision, 'id'>) => `Boardroom decision ${id.slice(0, 8)}`;
/** What a track can be, as LaneConductor has it. Only `dev` has code. */
export const TRACK_TYPES = ['dev', 'product', 'strategy', 'marketing', 'sales', 'partnerships', 'support', 'finance', 'legal', 'people', 'other'] as const;
export type TrackType = (typeof TRACK_TYPES)[number];

/** A meeting in Strategy is the board meeting. */
export type Meeting = { id: string; room: Room; roles: Room[]; startedAt: string; endedAt: string | null; turns: Turn[]; decisions: Decision[] };

/** What the Boardroom itself keeps about a project, beside the settings file. */
export type DeskAnswer = {
  owner: Owner | null;
  /** Newest first; only the first can still be open. */
  meetings: Meeting[];
  /** The team is working on its answer. */
  thinking: boolean;
  /** Why the last answer did not come. */
  problem: string | null;
};

export type ReadErrorCode = 'project_missing' | 'script_missing' | 'script_failed' | 'file_unreadable' | 'github_failed' | 'github_limit' | 'signed_out';
export type ErrorAnswer = { error: { code: string; message: string } };

export const KEY_HEADER = 'x-boardroom-key';

export const ROLE: Record<Room, string> = {
  'Strategy': 'CEO adviser',
  'Product': 'Head of product',
  'Engineering': 'CTO',
  'Marketing': 'Head of marketing',
  'Sales': 'Head of sales',
  'Partnerships': 'Head of partnerships',
  'Customers': 'Head of customers',
  'Money and legal': 'CFO',
  'People': 'Head of people',
};

/** The file in conductor/ that keeps the direction and the decisions of a room, as LaneConductor's plugin has it. */
export const FILE_OF: Record<Room, string> = {
  'Strategy': 'product.md',
  'Product': 'product.md',
  'Engineering': 'tech-stack.md',
  'Marketing': 'marketing.md',
  'Sales': 'sales.md',
  'Partnerships': 'partnerships.md',
  'Customers': 'customers.md',
  'Money and legal': 'money-and-legal.md',
  'People': 'people.md',
};

/** The files that hold one business area each, and nothing else about the project. */
export const isAreaFile = (name: string) => !['product.md', 'tech-stack.md'].includes(name) && Object.values(FILE_OF).includes(name);
/** The most lines such a file may have, by LaneConductor's track 10161: it says what holds now, and work goes into tracks. */
export const LONGEST_AREA_FILE = 80;

/** What the owner says to close a meeting. */
export const FINISH = 'Let us finish. Sum up in one line each what matters, and propose the decisions we have reached.';
/** And in a board meeting, which ends with the board's list. */
export const FINISH_BOARD = 'Let us finish. Sum up in one line each what matters, and propose the decisions for the board’s list: the three to five things to do next, the most important first, each with the KPI it moves and its day. What is still open on the old list and still matters goes on it again.';
