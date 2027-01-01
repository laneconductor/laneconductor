import { clean as visible } from '../../shared/read/text.ts';
import { dayOf } from '../../shared/read/dates.ts';
import { randomUUID } from 'node:crypto';
import { nameOfPlace, replacedIn, ROLE, ROOMS, stillWritten, TRACK_TYPES, type Decision, type DeskAnswer, type Line, type Meeting, type Place, type Room, type TrackType, type Turn } from '../../shared/api.ts';
import type { Config, Project } from '../config.ts';
import { AppError } from '../http.ts';
import { ReadError } from '../../shared/read/text.ts';
import { readOpenTracks } from '../projects/local.ts';
import { findMarks, placeAmong, stampOf } from '../projects/watch.ts';
import type { Desk, Store } from '../store.ts';
import { commandFor, SCHEMA, shortId, textFor } from './brief.ts';
import { ClaudeError, type AskClaude } from './claude.ts';

const KEPT = 30;
/** What Claude's answer may hold at most; the schema asks for less. */
const MOST = { lines: 12, decisions: 8, text: 2000, title: 200, why: 600 };

export const isRoom = (v: unknown): v is Room => ROOMS.includes(v as Room);
const isText = (v: unknown): v is string => typeof v === 'string' && v.trim() !== '';

/**
 * On one line, so that the words of a decision cannot look like a line of their own in the request for Claude. Without a mark: written
 * down with these words, it would say that another decision stands there.
 */
function onOneLine(text: string, most: number): string {
  let clean = visible(text);
  // Again and again, because what is left around one could be a mark too.
  for (let before = ''; before !== clean;) {
    before = clean;
    clean = clean.replace(/\[?\s*Boardroom[\s>]+decision[\s>]+[0-9a-f]{8}\b\s*\]?/gi, ' ');
  }
  return clean.replace(/\s+/g, ' ').trim().slice(0, most);
}

/** Checks Claude's answer again here: the page shows it, and decisions can become tracks. */
export function parseTurn(answer: unknown, meeting: Meeting, openNumbers: Set<number>, earlier: Decision[] = []): { turn: Turn; decisions: Decision[] } {
  const a = answer as { lines?: unknown; question?: unknown; go?: { room?: unknown; why?: unknown } | null; decisions?: unknown };
  const spoken = (Array.isArray(a?.lines) ? a.lines : [])
    .filter((l): l is Line => isRoom(l?.room) && meeting.roles.includes(l.room) && isText(l.text))
    .slice(0, MOST.lines);
  // One can come in two pieces; at the table each speaks once.
  const lines = [...Map.groupBy(spoken, (l) => l.room)].map(([room, said]) => ({ room, text: said.map((l) => l.text.trim()).join('\n\n').slice(0, MOST.text) }));
  if (lines.length === 0) throw new ClaudeError('Claude gave no usable answer. Try again.');

  // One the owner pushed back on may come again: they can have changed their mind in the talk. One they removed may not.
  const known = new Set(meeting.decisions.filter((d) => d.state !== 'not_now' || d.removed).map((d) => d.title.toLowerCase()));
  const decisions = (Array.isArray(a.decisions) ? a.decisions : [])
    .filter((d) => isText(d?.title) && isText(d.why))
    .map((d) => ({ ...d, title: onOneLine(d.title, MOST.title) }))
    .filter(({ title }) => title !== '' && !known.has(title.toLowerCase()) && known.add(title.toLowerCase()))
    .slice(0, MOST.decisions)
    .map((d): Decision => ({
      id: randomUUID(),
      title: d.title,
      why: onOneLine(d.why, MOST.why),
      type: TRACK_TYPES.includes(d.type) ? d.type as TrackType : 'other',
      room: isRoom(d.room) ? d.room : meeting.room,
      track: openNumbers.has(d.track) ? d.track : null,
      kpi: isText(d.kpi) && !/^(none|null)$/i.test(d.kpi.trim()) ? onOneLine(d.kpi, 200) : null,
      day: dayOf(typeof d.day === 'string' ? d.day : undefined),
      state: 'open',
      against: earlier.filter((e) => e.state !== 'not_now' && Array.isArray(d.against) && d.against.includes(shortId(e))).map((e) => e.id),
      result: null,
    }));
  const go = a.go && isRoom(a.go.room) && a.go.room !== meeting.room && isText(a.go.why) ? { room: a.go.room, why: a.go.why.trim().slice(0, MOST.why) } : null;
  return { turn: { by: 'team', lines, question: isText(a.question) ? a.question.trim().slice(0, MOST.text) : null, go }, decisions };
}

/** The newest meetings, and the older ones that something still hangs on, with those whose decisions replace one of theirs or the other way round. */
export function keep(meetings: Meeting[]): Meeting[] {
  const replaced = replacedIn(meetings);
  const left = new Set(stillWritten(meetings).map((l) => l.decision.id));
  const kept = new Set(meetings.filter((m, i) => i < KEPT || m.decisions.some((d) => left.has(d.id) || (d.state === 'approved' && !d.result && !replaced.has(d.id)))));
  const ids = (list: Iterable<Meeting>, of: (d: Decision) => string[]) => new Set([...list].flatMap((m) => m.decisions.flatMap(of)));
  for (let size = -1; size !== kept.size;) {
    size = kept.size;
    const [own, against] = [ids(kept, (d) => [d.id]), ids(kept, (d) => d.against)];
    for (const m of meetings) if (m.decisions.some((d) => against.has(d.id) || d.against.some((id) => own.has(id)))) kept.add(m);
  }
  return meetings.filter((m) => kept.has(m));
}

export class Meetings {
  readonly #config: Config;
  readonly #store: Store;
  readonly #ask: AskClaude;
  /** By folder, in memory only: the team is thinking (or about to), and why it could not answer. */
  readonly #thinking = new Map<string, AbortController>();
  readonly #problems = new Map<string, string>();
  /** By folder: what was looked at last for decisions that were written down, so that nothing is read twice. */
  readonly #looked = new Map<string, string>();

  constructor(config: Config, store: Store, ask: AskClaude) {
    this.#config = config;
    this.#store = store;
    this.#ask = ask;
  }

  async desk({ path }: Project): Promise<DeskAnswer> {
    await this.#findWritten(path);
    const { meetings } = await this.#store.desk(path);
    const thinking = this.#thinking.has(path);
    const newest = meetings[0];
    // Nobody is at work on it and nothing went wrong, so the Boardroom was stopped in between.
    const wasStopped = newest && !newest.endedAt && !thinking && newest.turns.at(-1)?.by !== 'team';
    return { owner: await this.#store.owner(), meetings, thinking, problem: this.#problems.get(path) ?? (wasStopped ? 'The Boardroom was stopped before the team had answered.' : null) };
  }

  /** `ends` is the open meeting that the page said this one ends. */
  start(project: Project, room: Room, roles: Room[], question: string, ends: string | null): Promise<void> {
    return this.#thenThink(project, (desk) => {
      const now = new Date().toISOString();
      const open = desk.meetings.find((m) => !m.endedAt);
      if (open && open.id !== ends) throw new AppError(409, 'meeting_open', `There is still an open meeting with the ${ROLE[open.room]}. Go back to it, or end it first.`);
      if (open) open.endedAt = now;
      // The room's own expert is always there.
      const present = ROOMS.filter((r) => r === room || roles.includes(r));
      const turns: Turn[] = question.trim() ? [{ by: 'owner', text: question.trim() }] : [];
      desk.meetings = keep([{ id: randomUUID(), room, roles: present, startedAt: now, endedAt: null, turns, decisions: [] }, ...desk.meetings]);
    });
  }

  /** The owner speaks. With no text the team is asked again, after a problem. */
  say(project: Project, id: string, text: string): Promise<void> {
    return this.#thenThink(project, (desk) => {
      const meeting = openMeeting(desk, id);
      if (text.trim()) meeting.turns.push({ by: 'owner', text: text.trim() });
      else if (meeting.turns.at(-1)?.by === 'team') throw new AppError(400, 'nothing_said', 'Write something first.');
    });
  }

  async end({ path }: Project, id: string): Promise<void> {
    await this.#store.changeDesk(path, (desk) => { openMeeting(desk, id).endedAt = new Date().toISOString(); });
    this.#thinking.get(path)?.abort();
    this.#thinking.delete(path);
    this.#problems.delete(path);
  }

  /** Only notes the answer. Claude writes an approved decision into the project, when the owner asks it to. */
  async decide({ path }: Project, id: string, decisionId: string, state: 'open' | 'approved' | 'removed'): Promise<void> {
    // Claude may have written it since the page last looked.
    await this.#findWritten(path);
    await this.#store.changeDesk(path, (desk) => {
      const { decision } = decisionIn(desk, id, decisionId);
      if (state !== 'approved') notWritten(decision);
      decision.state = state === 'removed' ? 'not_now' : state;
      delete decision.reason;
      if (state === 'removed') decision.removed = true; else delete decision.removed;
      if (state !== 'approved') return;
      // The one approved last holds. Where an approved one was against this one, it is the other way round now.
      for (const other of desk.meetings.flatMap((m) => m.decisions)) {
        if (other.state !== 'approved' || !other.against.includes(decision.id)) continue;
        other.against = other.against.filter((id) => id !== decision.id);
        if (!decision.against.includes(other.id)) decision.against.push(other.id);
      }
    });
  }

  /** Takes a decision off the list and into the talk, with the owner's reason. While the meeting is open the team answers to it. */
  async pushBack(project: Project, id: string, decisionId: string, reason: string): Promise<void> {
    const { path } = project;
    await this.#findWritten(path);
    let isOpen = false;
    await this.#store.changeDesk(path, (desk) => {
      const { meeting, decision } = decisionIn(desk, id, decisionId);
      if (decision.state === 'not_now') throw new AppError(409, 'already_pushed_back', 'You have already pushed back on this.');
      notWritten(decision);
      const text = reason.trim();
      decision.state = 'not_now';
      if (text) decision.reason = text;
      meeting.turns.push({ by: 'owner', text, about: decision.title });
      isOpen = !meeting.endedAt;
      // The team may be at work on an answer that knows nothing of this. It starts again, with everything said so far.
      if (isOpen) this.#thinking.get(path)?.abort();
    });
    if (isOpen) this.#think(project);
  }

  /** Looks where the answered decisions stand by now, in tracks and files. */
  async #findWritten(path: string): Promise<void> {
    const answered = (desk: Desk) => desk.meetings.flatMap((m) => m.decisions).filter((d) => d.state !== 'open');
    const decisions = answered(await this.#store.desk(path));
    if (decisions.length === 0) return;
    const looked = `${await stampOf(path)} ${decisions.map((d) => d.id + d.state + d.against).join()}`;
    if (this.#looked.get(path) === looked) return;
    const marks = await findMarks(path);
    const placeOf = (d: Decision, replaced: Map<string, Decision>): Place | null => {
      const places = marks.get(shortId(d));
      if (places) return placeAmong(places, d.track);
      // One that holds keeps its track when that is gone, so that the owner is told so. Out of a file, it has to be written again.
      return d.state === 'approved' && !replaced.has(d.id) && d.result?.track !== undefined ? d.result : null;
    };
    const before = replacedIn((await this.#store.desk(path)).meetings);
    const name = (place: Place | null) => place && nameOfPlace(place);
    if (decisions.some((d) => name(placeOf(d, before)) !== name(d.result))) {
      await this.#store.changeDesk(path, (now) => {
        const replaced = replacedIn(now.meetings);
        for (const d of answered(now)) d.result = placeOf(d, replaced);
      });
    }
    this.#looked.set(path, looked);
  }

  /** Changes the desk, then gets the next turn in the background; the page asks for the desk until it is there. */
  async #thenThink(project: Project, change: (desk: Desk) => void): Promise<void> {
    const { path } = project;
    // Taken before the first wait, so a double click is refused.
    if (this.#thinking.has(path)) throw stillThinking();
    const stop = new AbortController();
    this.#thinking.set(path, stop);
    try {
      await this.#store.changeDesk(path, change);
    } catch (error) {
      this.#thinking.delete(path);
      throw error;
    }
    // Pushing back on a decision at the same moment may have stopped this one already.
    this.#think(project, stop.signal.aborted ? undefined : stop);
  }

  /** Gets the next turn, in place of any that is still on its way. */
  #think(project: Project, stop = new AbortController()): void {
    const { path } = project;
    const before = this.#thinking.get(path);
    if (before !== stop) before?.abort();
    this.#thinking.set(path, stop);
    this.#problems.delete(path);
    this.#nextTurn(project, stop.signal)
      .catch((error: unknown) => {
        // The owner ended the meeting meanwhile.
        if (stop.signal.aborted) return;
        const isKnown = error instanceof ClaudeError || error instanceof ReadError;
        if (!isKnown) console.error(error);
        this.#problems.set(path, isKnown ? error.message : 'Something went wrong before the answer was saved. The terminal says more. Try again.');
      })
      .finally(() => { if (this.#thinking.get(path) === stop) this.#thinking.delete(path); });
  }

  async #nextTurn(project: Project, signal: AbortSignal): Promise<void> {
    const { plugin } = this.#config;
    if (!plugin) throw new ClaudeError('Meetings need the LaneConductor plugin. Put "plugin" with the full path of its folder in the settings file, then start the Boardroom again.');
    const desk = await this.#store.desk(project.path);
    const meeting = desk.meetings[0]!;
    const { open, progress } = await readOpenTracks(project, this.#config.boardScript);
    if (signal.aborted || meeting.endedAt) return;
    const owner = await this.#store.owner();
    const request = await textFor(meeting, project, { open, progress }, desk, owner, new Date());
    const answer = await this.#ask({
      plugin,
      text: `${await commandFor(meeting, plugin)}\n${request}`,
      schema: SCHEMA,
      signal,
    });
    const { turn, decisions } = parseTurn(answer, meeting, new Set(open.map((t) => t.number)), desk.meetings.flatMap((m) => m.decisions));
    await this.#store.changeDesk(project.path, (desk) => {
      if (signal.aborted) return;
      const now = openMeeting(desk, meeting.id);
      // What comes after a push back takes the place of what the owner did not want, because the order says what matters most.
      const last = now.turns.findLastIndex((t) => t.by === 'team');
      const pushed = now.turns.slice(last + 1).flatMap((t) => t.by === 'owner' && t.about !== undefined ? [t.about] : []);
      const at = now.decisions.findIndex((d) => d.state === 'not_now' && pushed.includes(d.title));
      now.decisions.splice(at < 0 ? now.decisions.length : at, 0, ...decisions);
      now.turns.push(turn);
    });
  }
}

function decisionIn({ meetings }: Desk, id: string, decisionId: string): { meeting: Meeting; decision: Decision } {
  const meeting = meetings.find((m) => m.id === id);
  const decision = meeting?.decisions.find((d) => d.id === decisionId);
  if (!meeting || !decision) throw new AppError(404, 'unknown_decision', 'This decision is not there any more.');
  return { meeting, decision };
}

function notWritten({ result }: Decision): void {
  if (result) throw new AppError(409, 'already_written', `Claude has already written this decision into ${nameOfPlace(result)}.`);
}

const stillThinking = () => new AppError(409, 'thinking', 'The team is still working on its answer.');

function openMeeting({ meetings: [newest] }: Desk, id: string): Meeting {
  if (!newest || newest.id !== id || newest.endedAt) throw new AppError(404, 'meeting_over', 'This meeting is over.');
  return newest;
}
