import fs from 'node:fs/promises';
import path from 'node:path';
import { isAreaFile, LONGEST_AREA_FILE, LONGEST_FILE, nameOfPlace, replacedIn, ROLE, ROOMS, TRACK_TYPES, type Decision, type Meeting, type Owner, type ProgressByTrack, type ProjectFile, type Turn } from '../../shared/api.ts';
import type { Project } from '../config.ts';
import { localDay } from '../files.ts';
import type { Desk } from '../store.ts';
import { ClaudeError } from './claude.ts';
import { readerOf } from '../projects/local.ts';
import { readFiles } from '../../shared/read/docs.ts';
import { goalOf, readKpis } from '../../shared/read/kpis.ts';
import { readList } from '../../shared/read/list.ts';
import { rankSteps, roomOf, type OpenTrack } from '../../shared/read/steps.ts';

export const SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['lines', 'question', 'go', 'decisions'],
  properties: {
    lines: {
      type: 'array', minItems: 1, maxItems: 9,
      items: { type: 'object', additionalProperties: false, required: ['room', 'text'], properties: { room: { enum: ROOMS }, text: { type: 'string' } } },
    },
    question: { type: ['string', 'null'] },
    go: { type: ['object', 'null'], additionalProperties: false, required: ['room', 'why'], properties: { room: { enum: ROOMS }, why: { type: 'string' } } },
    decisions: {
      type: 'array', maxItems: 5,
      items: {
        type: 'object', additionalProperties: false, required: ['title', 'why', 'type', 'room', 'track', 'against', 'kpi', 'day'],
        properties: { title: { type: 'string' }, why: { type: 'string' }, type: { enum: TRACK_TYPES }, room: { enum: ROOMS }, track: { type: ['integer', 'null'] }, against: { type: 'array', items: { type: 'string' } },
          kpi: { type: ['string', 'null'], description: 'The metric of kpis.md that it moves, by its name there, or null.' },
          day: { type: ['string', 'null'], description: 'YYYY-MM-DD, the day it is to be done by: the one agreed in the talk, or one you propose. null when it has none.' } },
      },
    },
  },
} as const;

/** How Claude names an earlier decision. The mark in the tracks ends with the same. */
export const shortId = ({ id }: Pick<Decision, 'id'>) => id.slice(0, 8);

/** All files together get no more bytes than this, so that a request stays well under the 200,000 tokens of Claude's smaller window, in any language. */
const MOST_OF_FILES = 200_000;
/** How much of one file fits when they all have to: only the longest are cut, and all of those to the same length. */
export function roomForEach(files: ProjectFile[]): number {
  let most = LONGEST_FILE;
  while (files.reduce((sum, { text }) => sum + Buffer.byteLength(text?.slice(0, most) ?? ''), 0) > MOST_OF_FILES) most = Math.floor(most * 0.9);
  return most;
}

const showFile = ({ name, text }: ProjectFile, most: number) => {
  if (text === null) return `${name}: the project does not have this file`;
  // Counted here, because Claude counts lines badly.
  const lines = text.trimEnd().split('\n').length;
  return `${name}${isAreaFile(name) && lines > LONGEST_AREA_FILE ? ` (${lines} lines; the file of an area should have at most ${LONGEST_AREA_FILE})` : ''}:
${text.length > most ? `${text.slice(0, most)}
(the rest of this file is left out)` : text}`;
};

function describe(track: OpenTrack, project: Project): string {
  const get = (name: string) => track.markers.get(name)?.slice(0, 400);
  const facts = [
    `room ${roomOf(track, project.rooms ?? {}) ?? 'not set'}`,
    `${track.lane}:${track.lane_status}`,
    get('summary') ?? get('problem'),
    get('waiting reason') && `waits for: ${get('waiting reason')}`,
    get('owner action') && `the owner must: ${get('owner action')}${get('owner action due') ? ` (by ${get('owner action due')})` : ''}`,
    get('dates') && `dates: ${get('dates')}`,
    (get('serves') ?? get('maps to') ?? get('kpi maps to')) && `serves: ${get('serves') ?? get('maps to') ?? get('kpi maps to')}`,
    track.depends_on.length > 0 && `needs first: ${track.depends_on.join(', ')}`,
  ];
  return `- Track ${track.number}, "${track.title}": ${facts.filter(Boolean).join('; ')}`;
}

const HOW_FAR = { not_started: 'not started', working: 'in progress', stuck: 'stuck', done: 'done' };

const HOW_ITEM = { done: 'done', owner: 'waits for the owner', claude: 'Claude is at work on it', stuck: 'waits for somebody else', to_start: 'nobody is at work on it', no_track: 'has no track yet' };

/** The board's list as it stands, so that a meeting starts from it. */
async function boardList(project: Project, open: OpenTrack[], progress: ProgressByTrack): Promise<string> {
  const { steps } = rankSteps(open, { goalId: null, rooms: project.rooms ?? {} });
  const list = await readList(readerOf(project.path), open, progress, steps);
  if (!list) return 'there is none yet';
  const later = list.notNow.length > 0 ? `\nPut off on purpose: ${list.notNow.map((l) => l.what).join('; ')}` : '';
  return `agreed on ${list.agreedOn ?? 'an unknown day'}\n${list.items.map((i) => `${i.at}. ${i.what} (${[HOW_ITEM[i.state] + (i.why ? `: ${i.why}` : ''), i.kpi && `KPI: ${i.kpi}`, i.day && `by ${i.day}`, i.track !== null && `track ${i.track}`].filter(Boolean).join('; ')})`).join('\n') || 'nothing is on it'}${later}`;
}

/** What became of the decisions from the meetings before this one, newest first. One line for each track or file, because many can stand in one. */
function followUp(meeting: Meeting, { meetings }: Desk, progress: ProgressByTrack): string {
  const replaced = replacedIn(meetings);
  const approved = meetings.filter((m) => m.id !== meeting.id)
    .flatMap((m) => m.decisions.filter((d) => d.state === 'approved' && !replaced.has(d.id)).map((d) => ({ id: shortId(d), title: d.title, day: localDay(new Date(m.startedAt)), place: d.result })));
  const lines = [...Map.groupBy(approved.slice(0, 40), (d) => d.place && nameOfPlace(d.place))].map(([, decisions]) => {
    const { track: number, file } = decisions[0]!.place ?? {};
    const track = number === undefined ? undefined : progress[number];
    const how = file ? `Written into ${file}` : number === undefined ? 'Not written down yet' : !track ? `Track ${number}, which is not there any more` : `Track ${number}, ${HOW_FAR[track.state]}${track.why ? ` (waits for: ${track.why})` : ''}`;
    return `- ${how}: ${decisions.map((d) => `[${d.id}] "${d.title}" (${d.day})`).join('; ')}`;
  });
  return lines.join('\n') || 'none';
}

const pushedBack = ({ reason, removed }: Decision) => removed ? 'the owner removed it; do not bring it up again' : `the owner pushed back${reason ? `: "${said(reason).slice(0, 300)}"` : ''}`;

/** So that nobody proposes again what the owner has just turned down. */
function notApproved(meeting: Meeting, { meetings }: Desk): string {
  const replaced = replacedIn(meetings);
  const how = (d: Decision) => (d.state === 'open' ? 'not answered' : d.state === 'not_now' ? pushedBack(d) : `approved, then replaced by "${replaced.get(d.id)!.title}"`)
    + (d.result ? `, but it still stands in ${nameOfPlace(d.result)}` : '');
  const lines = meetings.filter((m) => m.id !== meeting.id).flatMap((m) => m.decisions.filter((d) => d.state !== 'approved' || replaced.has(d.id))
    .map((d) => `- [${shortId(d)}] ${d.title} (${localDay(new Date(m.startedAt))}, ${how(d)})`));
  return lines.slice(0, 20).join('\n') || 'none';
}

/** Why the meeting before this one sent the owner here, if it did. */
function sentHere(meeting: Meeting, { meetings }: Desk): string {
  const before = meetings[meetings.findIndex((m) => m.id === meeting.id) + 1];
  const last = before?.turns.findLast((t) => t.by === 'team');
  return last?.by === 'team' && last.go?.room === meeting.room ? `\nThe meeting before this one (${ROLE[before!.room]}) sent the owner here: ${last.go.why}\n` : '';
}

const UNSEEN = '\\p{Cf}\\p{Default_Ignorable_Code_Point}';
/** The start of a tag of one of the request's blocks, also with signs in it that nobody sees. */
const BLOCK_TAG = new RegExp(`<(?=[\\s/${UNSEEN}]*(?:${['information', 'owner', 'talk'].map((name) => [...name].join(`[${UNSEEN}]*`)).join('|')}))`, 'giu');
/** Nothing in a block can close it or open another. A tag is spoiled, not taken out: what is left around a hole could be a tag again. */
const block = (name: string, text: string) => `<${name}>\n${text.replaceAll(BLOCK_TAG, '‹')}\n</${name}>`;
/** What the team said, on one line, so that no part of it looks like the owner speaking. */
const said = (text: string) => text.replace(/\s+/g, ' ');

const ownerSaid = ({ text, about }: Extract<Turn, { by: 'owner' }>) =>
  about === undefined ? `Owner: ${text}` : `Owner pushes back on the proposed decision "${about}" (it is noted and off the list; nothing is left to write down)${text ? `: ${text}` : ', and did not say why'}`;

/** The end of a long talk, so that it always fits. */
const LONGEST_TALK = 80_000;
const lastPart = (talk: string) => talk.length <= LONGEST_TALK ? talk : `(the beginning of the talk is left out)\n\n${talk.slice(-LONGEST_TALK)}`;

/** The call of the plugin's meeting command. The rules of a meeting stand there, and nowhere in this app. */
export async function commandFor({ room }: Meeting, plugin: string): Promise<string> {
  const isThere = await fs.stat(path.join(plugin, 'commands', 'boardroom.md')).then((s) => s.isFile(), () => false);
  if (!isThere) throw new ClaudeError('The LaneConductor plugin in the settings file has no meeting command. Put the folder of version 1.11.0 or later there, then start the Boardroom again.');
  return `/laneconductor:boardroom ${room.toLowerCase().replaceAll(' ', '-')} data`;
}
/** Everything Claude gets to know, in the form that LaneConductor's track 10161 describes: who is there, the owner, the project, and the talk so far. */
export async function textFor(meeting: Meeting, project: Project, { open, progress }: { open: OpenTrack[]; progress: ProgressByTrack }, desk: Desk, owner: Owner | null, now: Date): Promise<string> {
  const [files, kpis] = await Promise.all([readFiles(readerOf(project.path)), readKpis(readerOf(project.path), project.goal?.id)]);
  const most = roomForEach(files);
  const replaced = replacedIn(desk.meetings);
  const proposed = meeting.decisions.map((d) => `- [${shortId(d)}] ${d.title} (${{ open: 'not answered yet', approved: replaced.has(d.id) ? `approved, then replaced by "${replaced.get(d.id)!.title}"` : 'approved', not_now: pushedBack(d) }[d.state]})`).join('\n');
  const information = `Project: ${project.name}
Today: ${localDay(now)}
Goal now: ${goalOf(project, kpis)?.text ?? 'none is set'}
Where the metrics of kpis.md stand:
${kpis?.items.map((k) => `- ${k.metric}: ${k.now ?? 'not counted yet'}; target: ${k.target ?? 'none'}`).join('\n') ?? 'there are none'}

The board's list, the most important first:
${await boardList(project, open, progress)}

What became of the decisions the owner approved in earlier meetings:
${followUp(meeting, desk, progress)}

Proposed in earlier meetings, and not approved or replaced later:
${notApproved(meeting, desk)}
${sentHere(meeting, desk)}
Proposed in this meeting so far:
${proposed || 'none'}

Open tracks:
${open.map((t) => describe(t, project)).join('\n') || 'none'}

The project's files, the same for everyone here:

${files.map((f) => showFile(f, most)).join('\n\n')}`;

  const talk = meeting.turns.map((t) => t.by === 'owner' ? ownerSaid(t)
    : [...t.lines.map((l) => `${ROLE[l.room]}: ${said(l.text)}`), t.question && `Question to the owner: ${said(t.question)}`].filter(Boolean).join('\n')).join('\n\n');
  const holds = owner?.holds ?? [];
  return [
    `roles: ${meeting.roles.join(', ')}`,
    holds.length > 0 && `owner-holds: ${holds.join(', ')}`,
    owner && block('owner', `strong: ${said(owner.strong)}\nweak: ${said(owner.weak)}`),
    block('information', information),
    block('talk', lastPart(talk)),
  ].filter(Boolean).join('\n');
}
