import { useEffect, useRef, useState, type DragEvent } from 'react';
import type { Progress, ProgressByTrack, Room, Track, Wall } from '../../../shared/api.ts';
import { useAway } from '../away.ts';
import type { Where } from '../desk/forClaude.ts';
import { AskClaude, Trust } from '../online/AskClaude.tsx';
import { moveMessage, nextMessage } from '../online/messages.ts';
import { Copy, QuietButton, SideButton, SideLink } from '../parts.tsx';
import { claudeLink, InClaude } from './InClaude.tsx';
import { ReadPlan } from './ReadPlan.tsx';
import { ToClaude } from './ToClaude.tsx';

const HOW: Record<Progress['state'], string> = { not_started: 'Not started.', working: 'In progress.', stuck: 'It waits, and does not say for what.', done: 'Done.' };

/** As in "quality-gate": "Quality gate". */
export const laneName = (lane: string) => lane.charAt(0).toUpperCase() + lane.slice(1).replaceAll('-', ' ');
const focus = 'focus-visible:outline focus-visible:outline-2 focus-visible:outline-ink';

/** A note's place on the wall, for moving it. `running`: Claude may be at work on it. */
type Held = { number: number; lane: string; running: boolean };

type Moves = {
  lanes: string[];
  /** The note whose lanes are shown to choose from. */
  choosing: number | null;
  choose: (number: number | null) => void;
  move: (held: Held, to: string) => void;
  /** The note that is being dragged. */
  dragged: Held | null;
  drag: (held: Held | null) => void;
};

const dragStart = (held: Held, moves: Moves) => (e: DragEvent<HTMLElement>) => {
  // Some browsers drag only what carries something.
  e.dataTransfer.setData('text/plain', String(held.number));
  e.dataTransfer.effectAllowed = 'move';
  const note = e.currentTarget.closest('[data-note]');
  if (note) e.dataTransfer.setDragImage(note, 24, 16);
  moves.drag(held);
};

/** What makes a part of the wall take the note that is being dragged. A note dropped anywhere else stays. */
function dropOn(lane: string, moves: Moves) {
  const takes = moves.dragged !== null && moves.dragged.lane !== lane;
  return {
    'data-lane': lane,
    'data-takes': takes || undefined,
    onDragOver: takes ? (e: DragEvent) => e.preventDefault() : undefined,
    onDrop: takes ? (e: DragEvent) => { e.preventDefault(); moves.move(moves.dragged!, lane); moves.drag(null); } : undefined,
  };
}

/** For the keyboard and the phone, where a note cannot be dragged. */
function Mover({ held, moves }: { held: Held; moves: Moves }) {
  const open = moves.choosing === held.number;
  return (
    <div className="text-sm">
      <QuietButton onClick={() => moves.choose(open ? null : held.number)} aria-expanded={open} aria-label={`Move track ${held.number}`}>Move</QuietButton>
      {open && (
        <ul className="mt-1 flex flex-wrap gap-1.5" aria-label={`Move track ${held.number} to`}>
          {moves.lanes.filter((l) => l !== held.lane).map((l) => (
            <li key={l}><button type="button" onClick={() => moves.move(held, l)} className={`rounded-lg border border-current px-2 py-0.5 ${focus}`}>{laneName(l)}</button></li>
          ))}
        </ul>
      )}
    </div>
  );
}

type NoteProps = { track: Track; how: Progress | undefined; where: Where; moves: Moves };

/** One track, pinned to the wall. What can be done with it beyond the next step shows when it is opened. */
function Note({ track: t, how, where, moves }: NoteProps) {
  const held: Held = { number: t.number, lane: t.lane, running: t.status === 'running' };
  const waits = t.state === 'waiting';
  const command = t.next?.command ?? null;
  const away = useAway();
  return (
    <li data-note={t.number} className={`note relative flex flex-col gap-2 rounded-md px-3 pb-3 pt-4 ${waits ? 'note-waiting text-night' : ''} ${moves.dragged?.number === t.number ? 'note-lifted' : ''}`}>
      <span className="pin" aria-hidden="true" />
      <details>
        <summary draggable onDragStart={dragStart(held, moves)} onDragEnd={() => moves.drag(null)} className={`flex cursor-grab items-baseline gap-2 rounded hover:underline ${focus}`}>
          <span className="shrink-0 tabular-nums">{t.number}</span>
          <span className="min-w-0 flex-1 break-words font-semibold leading-snug" dir="auto">{t.title}</span>
        </summary>
        <div className="mt-2 flex flex-col gap-3 rounded-lg bg-card p-2 text-sm text-ink">
          {how && <p className="break-words" dir="auto">{how.why ? `Waits for: ${how.why}` : HOW[how.state]}</p>}
          <div className="flex flex-wrap gap-2">
            <ReadPlan id={t.id} number={t.number} title={t.title} />
            <ToClaude where={where} track={{ number: t.number, title: t.title, todo: how?.why ?? null }} />
            {t.lane === 'backlog' && t.canRun && <InClaude what="Run" track={t.number} folder={where.folder} />}
            {t.lane === 'backlog' && t.canPlan && <InClaude what="Plan" track={t.number} folder={where.folder} />}
          </div>
          <Trust />
        </div>
      </details>
      <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
        {waits ? <strong>waits for you</strong> : t.status && <span>{t.status}</span>}
        {t.type && t.type !== 'dev' && <span className="rounded border border-current px-1.5">{t.type}</span>}
        {t.progress !== null && t.progress > 0 && <span className="ml-auto tabular-nums">{t.progress}%</span>}
      </p>
      {t.progress !== null && t.progress > 0 && (
        <div className="-mt-1 h-1.5 rounded bg-current/20" aria-hidden="true"><div className="h-full rounded bg-current" style={{ width: `${t.progress}%` }} /></div>
      )}
      {t.next && (
        <div className="flex flex-col gap-1.5 border-t border-dashed border-current/50 pt-2 text-sm">
          <p className="break-words" dir="auto">{t.next.why}</p>
          {command && (
            <>
              {!away && <code className="text-xs [overflow-wrap:anywhere]">{command}</code>}
              <div className="flex flex-wrap gap-2">
                {away ? <AskClaude small message={nextMessage(t.number, command)} label="Open in Claude" name={`Do the next step of track ${t.number} in Claude`} /> : (
                  <>
                    <Copy small isShown text={command} label="Copy" name={`Copy the next step of track ${t.number}`} />
                    <SideLink small href={claudeLink(where.folder, command)} aria-label={`Do the next step of track ${t.number} in Claude`}>Open in Claude</SideLink>
                  </>
                )}
              </div>
            </>
          )}
        </div>
      )}
      <Mover held={held} moves={moves} />
    </li>
  );
}

const notes = 'flex flex-col gap-3';

type Finished = NonNullable<Wall['finished'][Room]>;

function Column({ lane, tracks, finished, progress, where, moves }: { lane: string; tracks: Track[]; finished?: Finished; progress: ProgressByTrack; where: Where; moves: Moves }) {
  const count = tracks.length + (finished?.count ?? 0);
  return (
    <div role="group" aria-label={`${laneName(lane)}, ${count}`} {...dropOn(lane, moves)} className="wall-part flex min-w-0 flex-col gap-3 rounded-xl p-2">
      <h3 className="note-label self-start rounded px-2 py-0.5 text-sm font-bold">{laneName(lane)} · {count}</h3>
      {tracks.length > 0 && <ul className={notes}>{tracks.map((t) => <Note key={`${t.number} ${t.title}`} track={t} how={progress[t.number]} where={where} moves={moves} />)}</ul>}
      {finished && (
        <div className="note-label flex flex-col gap-2 rounded px-2 py-2 text-sm">
          <p className="font-semibold">{finished.count} finished{finished.count > finished.newest.length && `, the newest ${finished.newest.length}`}</p>
          <ul className="flex flex-col gap-2">
            {finished.newest.map((f) => (
              <li key={`${f.number} ${f.title}`} className="flex flex-col gap-1">
                <span className="break-words" dir="auto"><span className="tabular-nums">{f.number}</span> {f.title}</span>
                <div><ReadPlan id={f.id} number={f.number} title={f.title} /></div>
                <Mover held={{ number: f.number, lane: 'done', running: false }} moves={moves} />
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

/** Moving writes nothing here: it gives the command, and the note moves when Claude has changed the track. */
function MoveAsk({ held, to, where, onCancel }: { held: Held; to: string; where: Where; onCancel: () => void }) {
  const command = `/laneconductor:move ${held.number} ${to}:queue`;
  const away = useAway();
  const panel = useRef<HTMLDivElement>(null);
  useEffect(() => {
    panel.current?.focus({ preventScroll: true });
    panel.current?.scrollIntoView({ block: 'nearest' });
  }, [command]);
  return (
    <div ref={panel} tabIndex={-1} role="group" aria-label={`Move track ${held.number}`} className={`mt-3 flex flex-col gap-3 rounded-2xl bg-card px-6 py-4 ${focus}`}>
      <p className="text-lg font-bold">Move {held.number} to {laneName(to)}</p>
      {held.lane === 'done' && <p className="font-semibold">It is done. Moving it out of Done opens a finished track again.</p>}
      {held.running && <p className="font-semibold">It says running: Claude may be at work on it right now.</p>}
      <p>Give this to Claude. The note moves once the track’s file says so.</p>
      {!away && <code className="[overflow-wrap:anywhere]">{command}</code>}
      <div className="flex flex-wrap items-center gap-3">
        {away ? <AskClaude main message={moveMessage(held.number, to)} label="Open in Claude" name={`Move track ${held.number} in Claude`} /> : (
          <>
            <Copy main isShown text={command} label="Copy" name={`Copy the move command for track ${held.number}`} />
            <SideLink href={claudeLink(where.folder, command)} aria-label={`Move track ${held.number} in Claude`}>Open in Claude</SideLink>
          </>
        )}
        <SideButton onClick={onCancel}>Cancel</SideButton>
      </div>
      <Trust />
    </div>
  );
}

type Props = { room: Room; tracks: Track[]; wall: Wall; progress: ProgressByTrack; where: Where };

/** What goes on in one room, on a board on its wall. A track with no room of its own is shown in Strategy. */
export function RoomWall({ room, tracks, wall, progress, where }: Props) {
  const here = tracks.filter((t) => (t.room ?? 'Strategy') === room);
  const finished = wall.finished[room];
  const [choosing, setChoosing] = useState<number | null>(null);
  const [asked, setAsked] = useState<{ held: Held; to: string } | null>(null);
  const [dragged, setDragged] = useState<Held | null>(null);
  const moves: Moves = {
    lanes: wall.lanes,
    choosing,
    choose: setChoosing,
    move: (held, to) => { setChoosing(null); setAsked({ held, to }); },
    dragged,
    drag: setDragged,
  };
  // What is asked for is over once the track stands there.
  const standsThere = asked && (here.find((t) => t.number === asked.held.number)?.lane ?? (finished?.newest.some((f) => f.number === asked.held.number) ? 'done' : null)) === asked.held.lane;
  // Waiting ones first, then by number, the newest first.
  const inLane = (lane: string) => here.filter((t) => t.lane === lane).sort((a, b) => Number(b.state === 'waiting') - Number(a.state === 'waiting') || b.number - a.number);
  const backlog = inLane('backlog');
  const columns = wall.lanes.filter((l) => l !== 'backlog');
  return (
    <section aria-label={`Tracks in ${room}`}>
      <h2 className="text-2xl font-extrabold">Tracks</h2>
      {here.length === 0 && <p className="mt-1">No open tracks in this room.</p>}
      {(here.length > 0 || finished) && (
        // Wider than the rest of the page, so that the columns stand beside each other.
        <div className="wall mt-3 p-3 lg:relative lg:left-1/2 lg:w-[min(100vw-3.5rem,96rem)] lg:-translate-x-1/2">
          <div className="grid items-start gap-2 [grid-template-columns:repeat(auto-fit,minmax(min(13rem,100%),1fr))]">
            {columns.map((lane) => <Column key={lane} lane={lane} tracks={inLane(lane)} finished={lane === 'done' ? finished : undefined} progress={progress} where={where} moves={moves} />)}
          </div>
          <details key={room} {...dropOn('backlog', moves)} className="wall-part mt-2 rounded-xl p-2">
            <summary className={`note-label inline-block cursor-pointer rounded px-2 py-0.5 text-sm font-bold ${focus}`}>Backlog · {backlog.length}</summary>
            <ul className="mt-3 grid items-start gap-3 [grid-template-columns:repeat(auto-fill,minmax(min(13rem,100%),1fr))]">
              {backlog.map((t) => <Note key={`${t.number} ${t.title}`} track={t} how={progress[t.number]} where={where} moves={moves} />)}
            </ul>
          </details>
        </div>
      )}
      {asked && standsThere && <MoveAsk held={asked.held} to={asked.to} where={where} onCancel={() => setAsked(null)} />}
    </section>
  );
}
