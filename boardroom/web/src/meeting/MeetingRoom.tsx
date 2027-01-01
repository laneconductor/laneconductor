import { useEffect, useRef, useState } from 'react';
import { FINISH, FINISH_BOARD, isListed, isRemoved, ROLE, type BoardList, type DeskAnswer, type Kpis, type Meeting, type Room, type Track, type Turn } from '../../../shared/api.ts';
import type { Act } from '../api.ts';
import { Write } from '../Write.tsx';
import { MainButton, Problem, QuietButton, SideButton, ViewTitle } from '../parts.tsx';
import { Decisions } from './Decisions.tsx';
import { Table } from './Table.tsx';
import { Targets } from './Targets.tsx';

/** `isNow` is the last turn of an open meeting: its question stands beside the answer field, not here. */
function Said({ turn, isNow }: { turn: Turn; isNow: boolean }) {
  if (turn.by === 'owner') {
    return <li className="ml-auto max-w-prose whitespace-pre-wrap break-words rounded-2xl bg-ink px-4 py-3 text-card" dir="auto"><span className="sr-only">{turn.about === undefined ? 'You: ' : 'You push back on: '}</span>{turn.about !== undefined && <s className={`block text-sm ${turn.text ? 'mb-2' : ''}`} dir="auto">{turn.about}</s>}<span className="block" dir="auto">{turn.text}</span></li>;
  }
  return (
    <li className="flex max-w-prose flex-col gap-3">
      {turn.lines.map((line, i) => (
        <p key={i} className="break-words rounded-2xl bg-card px-4 py-3 lg:bg-ground" dir="auto"><strong className="block">{ROLE[line.room]}</strong>{line.text}</p>
      ))}
      {!isNow && turn.question && <p className="break-words px-4 text-lg font-bold" dir="auto">{turn.question}</p>}
      {turn.go && <p className="px-4" dir="auto">Go into <strong>{turn.go.room}</strong> first: {turn.go.why}</p>}
    </li>
  );
}

type Props = { project: string; folder: string; goal: string | null; kpis: Kpis | null; list: BoardList | null; meeting: Meeting; tracks: Track[]; desk: DeskAnswer; act: Act; onGo: (room: Room) => void; onLeave: () => void };

/** What was typed and not sent, by meeting, so that a look at the office does not lose it. */
const drafts = new Map<string, string>();

export function MeetingRoom({ project, folder, goal, kpis, list, meeting, tracks, desk, act, onGo, onLeave }: Props) {
  const [text, setText] = useState(drafts.get(meeting.id) ?? '');
  useEffect(() => { drafts.set(meeting.id, text); }, [meeting.id, text]);
  const [problem, setProblem] = useState<string | null>(null);
  const { turns } = meeting;
  const last = turns.at(-1);
  const isOver = meeting.endedAt !== null;
  // Both belong to the meeting that is still open, not to an older one.
  const thinking = desk.thinking && !isOver;
  const [sending, setSending] = useState(false);
  const busy = thinking || sending;

  // A new turn is read from its beginning. Beside the game only the talk moves, and on a small screen the page does.
  const talk = useRef<HTMLOListElement>(null);
  const answer = useRef<HTMLTextAreaElement>(null);
  const count = useRef(0);
  useEffect(() => {
    const [list, newest] = [talk.current!, talk.current!.lastElementChild as HTMLElement | null];
    if (!newest || turns.length === count.current) return;
    // An old meeting is read from its start, and so is one that has just begun.
    const isFromStart = count.current === 0 && (isOver || turns.length === 1);
    count.current = turns.length;
    if (isFromStart) return;
    if (getComputedStyle(list).overflowY === 'auto') list.scrollTop += newest.getBoundingClientRect().top - list.getBoundingClientRect().top - 16;
    // Not while the owner is writing.
    else if (!answer.current?.value.trim()) newest.scrollIntoView({ block: 'start' });
  }, [turns.length, isOver]);

  const say = async (words: string) => {
    // The button that was pressed goes to sleep, and would take the focus with it.
    answer.current?.focus({ preventScroll: true });
    setSending(true);
    const message = await act('meeting/say', { meeting: meeting.id, text: words });
    setSending(false);
    setProblem(message);
    // What the owner typed went with it. What they typed since then stays.
    if (!message && words.startsWith(text.trim())) setText((now) => now === text ? '' : now);
  };
  const [warned, setWarned] = useState(false);
  const finish = async () => {
    if (text.trim() && !warned) {
      setWarned(true);
      setProblem('You have written something that is not sent. Say it first, or press “End the meeting” again to leave it out.');
      return;
    }
    const message = await act('meeting/end', { meeting: meeting.id });
    if (message) setProblem(message); else onLeave();
  };

  const now = !isOver && !thinking && last?.by === 'team' ? last : null;
  const [begin] = turns;
  const topic = begin?.by === 'owner' ? begin.text : null;
  const hasDecisions = meeting.decisions.some((d) => isListed(d) || isRemoved(d));
  const hadDecisions = useRef(hasDecisions);
  useEffect(() => {
    // The last one went into the talk, and the list with it.
    if (hadDecisions.current && !hasDecisions) talk.current?.focus({ preventScroll: true });
    hadDecisions.current = hasDecisions;
  }, [hasDecisions]);
  // What the owner still has to decide gets the room; else the talk does.
  const rows = !hasDecisions ? 'lg:grid-rows-[0_minmax(0,1fr)_auto]' : meeting.decisions.some((d) => d.state === 'open') ? 'lg:grid-rows-[fit-content(58%)_minmax(0,1fr)_auto]' : 'lg:grid-rows-[fit-content(30%)_minmax(0,1fr)_auto]';
  return (
    <>
      <Targets project={project} goal={goal} kpis={kpis} />
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2">
        <ViewTitle>{meeting.room === 'Strategy' ? 'Board meeting' : `Meeting in ${meeting.room}`}</ViewTitle>
        <div className="flex flex-wrap gap-x-6 gap-y-2">
          {!isOver && <QuietButton disabled={sending} onClick={finish}>End the meeting</QuietButton>}
          <QuietButton onClick={onLeave}>Back to the office</QuietButton>
        </div>
      </div>
      {/* From 1024 pixels: the game with the answer under it, and beside it the decisions above the talk; with more room, one beside the other. */}
      <div className={`flex flex-col gap-4 lg:grid lg:min-h-0 lg:flex-1 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] ${rows} ${hasDecisions ? '2xl:grid-cols-[minmax(0,1fr)_24rem_26rem]' : ''}`}>
        <Table wall={topic ?? goal} goal={goal} present={meeting.roles} speaking={now ? now.lines.map((l) => l.room) : []} />
        <ol
          ref={talk}
          aria-label="The talk"
          tabIndex={0}
          className={`flex flex-col gap-4 focus-visible:outline focus-visible:outline-2 focus-visible:outline-ink max-lg:[&>li]:scroll-mt-[58vw] lg:relative lg:col-start-2 lg:overflow-y-auto lg:rounded-2xl lg:bg-card lg:p-4 ${hasDecisions ? 'lg:row-span-2 lg:row-start-2 2xl:col-start-3 2xl:row-span-3 2xl:row-start-1' : 'lg:row-span-3 lg:row-start-1'}`}
        >
          {turns.map((turn, i) => <Said key={i} turn={turn} isNow={turn === now} />)}
        </ol>
        <div className="relative flex min-w-0 flex-col gap-3 lg:col-start-1 lg:row-start-3">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-3 lg:flex-nowrap">
          <div role="status" className="min-w-0 grow">
            {thinking && <p className="text-xl font-bold">The team is thinking. This can take a minute.</p>}
            {now && <span className="sr-only">The team has answered.</span>}
            {now?.question && <p className={`break-words font-bold leading-snug lg:max-h-32 lg:overflow-y-auto ${now.question.length > 120 ? 'text-lg' : 'text-xl'}`} dir="auto">{now.question}</p>}
          </div>
          {now?.go && <MainButton className="shrink-0" onClick={() => onGo(now.go!.room)}>Go into {now.go.room}</MainButton>}
          </div>
          {desk.problem && !isOver && (
            <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
              <Problem>{desk.problem}</Problem>
              <div className="shrink-0"><MainButton disabled={busy} onClick={() => say('')}>Ask the team again</MainButton></div>
            </div>
          )}
          {isOver ? <p>This meeting is over. You can still answer its decisions.</p> : (
            <form onSubmit={(e) => { e.preventDefault(); if (text.trim() && !busy) void say(text); }} className="flex flex-col gap-3 lg:grid lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end">
              <Write label={<span className={now?.question ? 'sr-only' : undefined}>Your answer</span>} ref={answer} value={text} onChange={(e) => setText(e.target.value)} maxLength={3800} className="scroll-mb-24" />
              <div className="flex flex-wrap gap-3 lg:flex-col lg:gap-2">
                <MainButton type="submit" disabled={busy || !text.trim()}>Say it</MainButton>
                <SideButton disabled={busy || turns.length === 0} onClick={() => say(`${text.trim()}\n\n${meeting.room === 'Strategy' ? FINISH_BOARD : FINISH}`.trim())}>Ask for decisions</SideButton>
              </div>
              {problem && <div className="lg:col-span-2"><Problem>{problem}</Problem></div>}
            </form>
          )}
        </div>
        {hasDecisions && <Decisions project={project} folder={folder} meeting={meeting} meetings={desk.meetings} tracks={tracks} list={list} act={act} />}
      </div>
    </>
  );
}
