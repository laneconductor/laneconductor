import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import type { ProjectAnswer, Room, Step, TypeCount } from '../../shared/api.ts';
import { messageOf, readPage, readStamp, type Act, type Page } from './api.ts';
import { ProjectFiles } from './desk/ProjectFiles.tsx';
import { Projects } from './desk/Projects.tsx';
import { ScoreBoard } from './desk/ScoreBoard.tsx';
import { useDesk } from './desk/useDesk.ts';
import { MeetingRoom } from './meeting/MeetingRoom.tsx';
import { Start } from './meeting/Start.tsx';
import { BoardList } from './office/BoardList.tsx';
import { ComingUp } from './office/ComingUp.tsx';
import { FollowUp } from './office/FollowUp.tsx';
import { NextStep } from './office/NextStep.tsx';
import { NotWritten } from './office/NotWritten.tsx';
import { Office } from './office/Office.tsx';
import { RoomTracks } from './office/RoomTracks.tsx';
import { day, Fold, MainButton, Problem, SideButton } from './parts.tsx';

const when = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });

function Message({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div role="alert">
      <h1 className="text-3xl font-extrabold">{title}</h1>
      <p className="mt-2 max-w-prose">{children}</p>
    </div>
  );
}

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

const LOOK_EVERY_MS = 3000;
/** When files go on changing, for example because several agents are at work, the page does not wait for quiet any longer. */
const LONGEST_WAIT_MS = 10_000;

/**
 * Looks whether the project's files have changed, and calls `readAgain` when they are quiet again. Not while the page is hidden.
 * Gives why it cannot see the project any more, and the version of what the Boardroom itself keeps. `stamp` is null while the project could not be read.
 */
function useChanges(key: string | null, project: string | null, stamp: string | null, readAgain: () => Promise<string | null>) {
  const [trouble, setTrouble] = useState<string | null>(null);
  const [desk, setDesk] = useState(0);
  useEffect(() => {
    if (!key || project === null) return;
    let current = true;
    let last = stamp;
    let changedAt: number | null = null;
    let busy = false;
    const look = async () => {
      if (document.hidden || busy) return;
      busy = true;
      const seen = await readStamp(key, project);
      let message = messageOf(seen);
      if (current && seen.state === 'ready') {
        const now = seen.answer.stamp;
        setDesk(seen.answer.desk);
        if (now !== stamp) {
          changedAt ??= Date.now();
          if (now === last || Date.now() - changedAt > LONGEST_WAIT_MS) message = await readAgain();
        }
        last = now;
      }
      busy = false;
      if (current) setTrouble(message);
    };
    const timer = setInterval(look, LOOK_EVERY_MS);
    document.addEventListener('visibilitychange', look);
    return () => { current = false; setTrouble(null); clearInterval(timer); document.removeEventListener('visibilitychange', look); };
  }, [key, project, stamp, readAgain]);
  return { trouble, desk };
}

/** Where the owner is: in the office, before a meeting in a room, or in a meeting. */
type Place = { at: 'office' } | { at: 'start'; room: Room } | { at: 'meeting'; /** null is the newest one. */ id: string | null };

const keyOf = ({ id, todo }: Step) => `${id}\n${todo}`;

function Project({ answer, boardroomKey, version }: { answer: ProjectAnswer; boardroomKey: string; /** Of what the Boardroom keeps. */ version: number }) {
  const { project, folder, stamp, kpis, goal, open, inBacklog, byType, readAt, steps, tracks, waitingWithoutReason, progress, dates, list } = answer;
  /** The step the owner picked; when it is done or says something else, the first one counts again. */
  const [picked, setPicked] = useState<string | null>(null);
  const [chosen, setChosen] = useState<Room | null>(null);
  const [place, setPlace] = useState<Place>({ at: 'office' });
  const { desk, problem, act } = useDesk(boardroomKey, project, `${stamp} ${version}`);
  const at = Math.max(0, steps.findIndex((s) => keyOf(s) === picked));
  const step = steps[at];
  const isQuiet = list !== null && step !== undefined && !step.listed && keyOf(step) !== picked;
  const next = step && !isQuiet ? step.room ?? 'Strategy' : null;
  const shown = chosen ?? next ?? 'Strategy';

  const office = useRef<HTMLDivElement>(null);
  const card = useRef<HTMLDivElement>(null);
  const go = (to: Place) => { setPlace(to); window.scrollTo(0, 0); };
  // The other places have a title that takes the focus.
  const isBack = useRef(false);
  useEffect(() => {
    if (place.at !== 'office') isBack.current = true;
    else if (isBack.current) office.current?.focus({ preventScroll: true });
  }, [place]);
  const roomSection = useRef<HTMLDivElement>(null);
  // The room is further down the page, so pushing it goes there, also when it was already open.
  const enter = (room: Room) => {
    setChosen(room);
    roomSection.current?.scrollIntoView({ block: 'start' });
    roomSection.current?.focus({ preventScroll: true });
  };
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
      {goal && <p className="mt-1 text-xl">Goal: {goal}</p>}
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
  return (
    <div ref={office} tabIndex={-1} className="flex flex-col gap-6 outline-none">
      {header}
      <Problem>{problem}</Problem>
      <div ref={card} tabIndex={-1} aria-label="The next step" role="group" className="outline-none">
      <NextStep
        key={step && keyOf(step)}
        onStay={() => setPicked(keyOf(step!))}
        where={{ project, folder }}
        onGo={() => enter(next ?? 'Strategy')}
        list={list}
        isQuiet={isQuiet}
        steps={steps}
        at={at}
        onSkip={() => { setPicked(keyOf(steps[(at + 1) % steps.length]!)); setChosen(null); card.current?.focus(); }}
        hasGoal={goal !== null}
        withoutReason={waitingWithoutReason}
      />
      </div>
      <BoardList where={{ project, folder }} goal={goal} list={list} kpis={kpis} tracks={tracks} meetings={desk?.meetings ?? null} onMeet={running ? null : () => go({ at: 'start', room: 'Strategy' })} />
      <ComingUp where={{ project, folder }} dates={dates} />
      {desk && <NotWritten where={{ project, folder }} meetings={desk.meetings} list={list} onOpen={(id) => go({ at: 'meeting', id })} />}
      <Office next={next} open={shown} onOpen={enter} />
      {desk && (
        <div>
          {running ? <MainButton onClick={() => go({ at: 'meeting', id: running.id })}>Back to your meeting</MainButton>
            : <MainButton onClick={() => go({ at: 'start', room: 'Strategy' })}>Call the board meeting</MainButton>}
        </div>
      )}
      <div ref={roomSection} tabIndex={-1} className="scroll-mt-4 outline-none">
        <RoomTracks room={shown} tracks={tracks} progress={progress} where={{ project, folder }} />
        <div className="mt-4 flex flex-wrap gap-3">
          {desk && !running && shown !== 'Strategy' && <MainButton onClick={() => go({ at: 'start', room: shown })}>Meet in {shown}</MainButton>}
          <SideButton onClick={() => window.scrollTo(0, 0)}>Back to the top</SideButton>
        </div>
      </div>
      <ScoreBoard kpis={kpis} where={{ project, folder }} goal={goal} />
      {desk && <FollowUp where={{ project, folder }} meetings={desk.meetings} progress={progress} />}
      {past.length > 0 && (
        <section aria-label="Past meetings">
          <h2 className="text-2xl font-extrabold">Past meetings</h2>
          {past.length >= 25 && <p className="mt-1">The Boardroom keeps the last 30, and older ones with a decision that is not written down yet.</p>}
          <ul className="mt-3 flex flex-wrap gap-3">
            {past.map((m) => (
              <li key={m.id}><SideButton onClick={() => go({ at: 'meeting', id: m.id })}>{m.room === 'Strategy' ? 'Board' : m.room}, {day(m.startedAt)}</SideButton></li>
            ))}
          </ul>
        </section>
      )}
      <section aria-label="All open tracks" className="mt-4">
        <Fold title={`All rooms: ${open} open ${open === 1 ? 'track' : 'tracks'}, ${inBacklog} of them in the backlog`}>
          {byType.length > 0 && <Types byType={byType} />}
        </Fold>
      </section>
      <ProjectFiles boardroomKey={boardroomKey} project={project} stamp={stamp} />
      <p>
        Read on <time dateTime={readAt}>{when.format(new Date(readAt))}</time>. It reads again by itself when the project’s files change.
      </p>
    </div>
  );
}

export function App({ boardroomKey, wanted }: { boardroomKey: string | null; wanted: string | null }) {
  const [page, setPage] = useState<Page | null>(null);

  useEffect(() => {
    let current = true;
    readPage(boardroomKey, wanted).then((p) => { if (current) setPage(p); });
    return () => { current = false; };
  }, [boardroomKey, wanted]);

  const result = page?.result;
  const readAgain = useCallback(async () => {
    // When it fails, what was read before stays, with a message above it.
    const p = await readPage(boardroomKey, wanted);
    if (p.result.state === 'ready') setPage(p);
    return messageOf(p.result);
  }, [boardroomKey, wanted]);
  const { trouble, desk } = useChanges(boardroomKey, page?.current ?? null, result?.state === 'ready' ? result.answer.stamp : null, readAgain);

  return (
    <main className="mx-auto max-w-6xl px-5 py-8 text-[17px] leading-normal">
      {!page && <p role="status">Reading the tracks…</p>}
      {page?.current && boardroomKey && <Projects boardroomKey={boardroomKey} projects={page.projects} found={page.found} current={page.current} />}
      {result?.state === 'ready' && trouble && (
        <div role="alert" className="mb-6 rounded-2xl bg-lamp px-6 py-4 text-night">
          <p className="text-xl font-bold">What you see is old, from {when.format(new Date(result.answer.readAt))}</p>
          <p className="mt-1">{trouble}</p>
        </div>
      )}
      {result?.state === 'ready' && boardroomKey && <Project answer={result.answer} boardroomKey={boardroomKey} version={desk} />}
      {result?.state === 'no-key' && (
        <Message title="Open the Boardroom from its own address">
          This page needs the full address that <code>npm start</code> printed in the terminal. Open that once, and this browser remembers it.
        </Message>
      )}
      {result?.state === 'problem' && (
        <Message title={page?.current ? `${page.current} could not be read` : 'The tracks could not be read'}>{result.message}</Message>
      )}
    </main>
  );
}
