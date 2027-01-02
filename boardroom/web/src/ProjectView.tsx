import { useEffect, useRef, useState, type ReactNode } from 'react';
import type { DeskAnswer, FilesAnswer, ProjectAnswer, Room, Step, TypeCount } from '../../shared/api.ts';
import type { Waiting } from '../../shared/read/waiting.ts';
import type { Act, Result } from './api.ts';
import { useAway } from './away.ts';
import { ProjectFiles } from './desk/ProjectFiles.tsx';
import { ScoreBoard } from './desk/ScoreBoard.tsx';
import { MeetingRoom } from './meeting/MeetingRoom.tsx';
import { Start } from './meeting/Start.tsx';
import { BoardList } from './office/BoardList.tsx';
import { ComingUp } from './office/ComingUp.tsx';
import { FirstList } from './office/FirstList.tsx';
import { FollowUp } from './office/FollowUp.tsx';
import { Missing } from './office/Missing.tsx';
import { NextLine, NextStep } from './office/NextStep.tsx';
import { NotWritten, unwrittenCount } from './office/NotWritten.tsx';
import { Office, RoomPicture } from './office/Office.tsx';
import { RoomWall } from './office/RoomWall.tsx';
import { notes, Things, THINGS, type Thing } from './office/Things.tsx';
import { WaitingMerge } from './office/WaitingMerge.tsx';
import { AskClaude, Trust } from './online/AskClaude.tsx';
import { meetingMessage } from './online/messages.ts';
import { day, Fold, MainButton, Problem, SideButton, ViewTitle } from './parts.tsx';

function Types({ byType }: { byType: TypeCount[] }) {
  const most = Math.max(1, ...byType.map((t) => t.count));
  return (
    <table className="mt-4 w-full bg-card">
      <caption className="sr-only">Open tracks by type</caption>
      <thead className="sr-only">
        <tr><th scope="col">Type</th><th scope="col">Open tracks</th></tr>
      </thead>
      <tbody>
        {byType.map(({ type, count }) => (
          <tr key={type ?? ''}>
            <th scope="row" className="w-2/5 break-words px-4 py-2 text-left font-normal sm:w-1/3 sm:px-7">{type ?? 'no type given'}</th>
            <td className="py-2 pr-4 sm:pr-7">
              <div className="flex items-center gap-4">
                <div className="grow" aria-hidden="true">
                  <div className="h-5 bg-ink" style={{ width: `${(count / most) * 100}%` }} />
                </div>
                <strong className="w-8 text-right tabular-nums">{count}</strong>
              </div>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/** Where the owner is: in the office, before a meeting in a room, or in a meeting. */
type Place = { at: 'office' } | { at: 'room'; room: Room } | { at: Thing } | { at: 'start'; room: Room } | { at: 'meeting'; /** null is the newest one. */ id: string | null };

const keyOf = ({ id, todo }: Step) => `${id}\n${todo}`;

type Props = {
  answer: ProjectAnswer;
  /** What the Boardroom keeps on this computer. null where there is none, and while it is not read yet. */
  desk: DeskAnswer | null;
  problem: string | null;
  act: Act;
  readFiles: () => Promise<Result<FilesAnswer>>;
  /** Says when it was read, and how it is read again. */
  footer: ReactNode;
  /** Changes in branches that are not merged. null where they are not looked for, and while they are not read yet. */
  waiting?: Waiting | null;
};

/** One project: the office, its rooms and the things in it. */
export function ProjectView({ answer, desk, problem, act, readFiles, footer, waiting = null }: Props) {
  const { project, folder, stamp, kpis, goal, open, inBacklog, byType, steps, tracks, waitingWithoutReason, progress, dates, list, wall } = answer;
  /** The step the owner picked; when it is done or says something else, the first one counts again. */
  const [picked, setPicked] = useState<string | null>(null);
  const [place, setPlace] = useState<Place>({ at: 'office' });
  const away = useAway();
  const at = Math.max(0, steps.findIndex((s) => keyOf(s) === picked));
  const step = steps[at];
  const isQuiet = list !== null && step !== undefined && !step.listed && keyOf(step) !== picked;
  // Online, nothing is recommended before the board's list is there.
  const isUnset = away !== null && list === null;
  const next = step && !isQuiet && !isUnset ? step.room ?? 'Strategy' : null;
  const needs: Partial<Record<Room, number>> = {};
  for (const s of steps) needs[s.room ?? 'Strategy'] = (needs[s.room ?? 'Strategy'] ?? 0) + 1;

  const office = useRef<HTMLDivElement>(null);
  const card = useRef<HTMLDivElement>(null);
  const go = (to: Place) => { setPlace(to); window.scrollTo(0, 0); };
  // The other places have a title that takes the focus.
  const isBack = useRef(false);
  useEffect(() => {
    if (place.at !== 'office') isBack.current = true;
    else if (isBack.current) office.current?.focus({ preventScroll: true });
  }, [place]);
  const toOffice = () => go({ at: 'office' });
  const meeting = place.at === 'meeting' && desk?.meetings.find((m, i) => place.id === m.id || (place.id === null && i === 0));
  const running = desk?.meetings.find((m) => !m.endedAt);
  const past = desk?.meetings.filter((m) => m.endedAt) ?? [];
  const actAndEnter: Act = async (action, input) => {
    const message = await act(action, input);
    if (!message && action === 'meeting/start') go({ at: 'meeting', id: null });
    return message;
  };
  const header = (
    <header>
      <h1 className="break-words text-4xl font-extrabold">{project}</h1>
      <p className="mt-1 text-xl">{goal ? `Goal: ${goal}` : 'This project has no goal yet, so the advice is weaker.'}</p>
    </header>
  );

  if (desk && place.at === 'start') {
    return <div className="flex flex-col gap-6">{header}<Start key={place.room} room={place.room} owner={desk.owner} running={running ?? null} act={actAndEnter} onLeave={toOffice} /></div>;
  }
  if (desk && meeting) {
    return (
      // Wider than the other pages, so that the game, the talk and the decisions fit beside each other.
      // It fills the window, so that nothing but the talk and the decisions has to scroll.
      <div data-meeting className="flex flex-col gap-4 lg:relative lg:left-1/2 lg:h-[calc(100dvh-4rem)] lg:min-h-[36rem] lg:w-[min(100vw-3.5rem,112rem)] lg:-translate-x-1/2">
        <h1 className="sr-only">{project}</h1>
        <Problem>{problem}</Problem>
        <MeetingRoom key={meeting.id} project={project} folder={folder} goal={goal} kpis={kpis} list={list} meeting={meeting} tracks={tracks} desk={desk} act={actAndEnter} onGo={(room) => go({ at: 'start', room })} onLeave={toOffice} />
      </div>
    );
  }
  const back = <div><SideButton onClick={toOffice}>← Back to the office</SideButton></div>;
  if (place.at === 'room') {
    const { room } = place;
    const here = steps.filter((s) => (s.room ?? 'Strategy') === room);
    // The one the owner picked or is asked for next; else the first one of this room.
    const todo = here.find((s) => keyOf(s) === picked) ?? here.find((s) => s === step) ?? here[0];
    return (
      <div className="flex flex-col gap-6">
        {back}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:gap-8">
          <RoomPicture room={room} moves={here.length > 0} />
          <div className="flex flex-col items-start gap-3">
            <ViewTitle key={room}>{room}</ViewTitle>
            <p>{here.length === 0 ? 'Nothing here needs you now.' : here.length === 1 ? 'One thing here needs you.' : `${here.length} things here need you.`}</p>
            {desk && (running ? <MainButton onClick={() => go({ at: 'meeting', id: running.id })}>Back to your meeting</MainButton>
              : <MainButton onClick={() => go({ at: 'start', room })}>{room === 'Strategy' ? 'Call the board meeting' : `Meet in ${room}`}</MainButton>)}
            {away && <div className="flex flex-wrap gap-3"><AskClaude main message={meetingMessage(room)} label={room === 'Strategy' ? 'Call the board meeting' : `Meet in ${room}`} /></div>}
            {away && <Trust />}
          </div>
        </div>
        <Problem>{problem}</Problem>
        {todo && <NextStep key={keyOf(todo)} where={{ project, folder }} list={list} isNext={todo === step && next === room} steps={steps} step={todo} track={tracks.find((t) => t.id === todo.id)} onStay={() => setPicked(keyOf(todo))} hasGoal={goal !== null} withoutReason={waitingWithoutReason} />}
        {waiting && <WaitingMerge waiting={waiting} tracks={tracks} room={room} />}
        <RoomWall key={room} room={room} tracks={tracks} wall={wall} progress={progress} where={{ project, folder }} />
      </div>
    );
  }
  if (place.at !== 'office' && place.at !== 'start' && place.at !== 'meeting') {
    return (
      <div className="flex flex-col gap-6">
        {back}
        <ViewTitle key={place.at}>{THINGS[place.at]}</ViewTitle>
        <Problem>{problem}</Problem>
        {place.at === 'board' && <BoardList where={{ project, folder }} goal={goal} list={list} kpis={kpis} tracks={tracks} meetings={desk?.meetings ?? null} onMeet={away || running ? null : () => go({ at: 'start', room: 'Strategy' })} />}
        {place.at === 'calendar' && <ComingUp where={{ project, folder }} dates={dates} />}
        {place.at === 'score' && <ScoreBoard kpis={kpis} where={{ project, folder }} goal={goal} />}
        {place.at === 'files' && <ProjectFiles read={readFiles} project={project} stamp={stamp} />}
        {place.at === 'meetings' && desk && (
          <>
            {desk.meetings.length === 0 && <p>No meetings yet.</p>}
            <NotWritten where={{ project, folder }} meetings={desk.meetings} list={list} onOpen={(id) => go({ at: 'meeting', id })} />
            <FollowUp where={{ project, folder }} meetings={desk.meetings} progress={progress} />
            {past.length > 0 && (
              <section aria-label="Past meetings">
                <h3 className="text-2xl font-extrabold">Past meetings</h3>
                {past.length >= 25 && <p className="mt-1">The Boardroom keeps the last 30, and older ones with a decision that is not written down yet.</p>}
                <ul className="mt-3 flex flex-wrap gap-3">
                  {past.map((m) => (
                    <li key={m.id}><SideButton onClick={() => go({ at: 'meeting', id: m.id })}>{m.room === 'Strategy' ? 'Board' : m.room}, {day(m.startedAt)}</SideButton></li>
                  ))}
                </ul>
              </section>
            )}
          </>
        )}
      </div>
    );
  }
  return (
    <div ref={office} tabIndex={-1} className="flex flex-col gap-4 outline-none">
      {header}
      <Problem>{problem}</Problem>
      {away && <Missing hasGoal={goal !== null} />}
      <div ref={card} tabIndex={-1} aria-label="The next step" role="group" className="outline-none">
        {isUnset ? <FirstList /> : <NextLine
          onStay={() => setPicked(keyOf(step!))}
          onGo={() => go({ at: 'room', room: next ?? 'Strategy' })}
          list={list}
          isQuiet={isQuiet}
          steps={steps}
          at={at}
          onMove={(by) => { setPicked(keyOf(steps[(at + by + steps.length) % steps.length]!)); card.current?.focus(); }}
          withoutReason={waitingWithoutReason}
        />}
      </div>
      {/* No taller than what is left of the window, so that the things under it are in sight too. */}
      <div className="lg:mx-auto lg:w-full lg:max-w-[max(44rem,calc((100dvh-28rem)*16/9))]">
        <Office next={next} needs={needs} onOpen={(room) => go({ at: 'room', room })} />
      </div>
      <nav aria-label="In the office" className="flex flex-wrap gap-3 lg:justify-center">
        {desk && (running ? <MainButton onClick={() => go({ at: 'meeting', id: running.id })}>Back to your meeting</MainButton>
          : <MainButton onClick={() => go({ at: 'start', room: 'Strategy' })}>Call the board meeting</MainButton>)}
        {away && <AskClaude main={!isUnset} message={meetingMessage('Strategy')} label="Call the board meeting" />}
        {away && <div className="w-full"><Trust /></div>}
        <Things said={notes(list, dates, desk ? unwrittenCount(desk.meetings) : 0)} onOpen={(at) => go({ at })} without={away ? 'meetings' : undefined} />
      </nav>
      {waiting && <WaitingMerge waiting={waiting} tracks={tracks} />}
      <section aria-label="All open tracks" className="mt-4">
        <Fold title={`All rooms: ${open} open ${open === 1 ? 'track' : 'tracks'}, ${inBacklog} of them in the backlog`}>
          {byType.length > 0 && <Types byType={byType} />}
        </Fold>
      </section>
      {footer}
    </div>
  );
}
