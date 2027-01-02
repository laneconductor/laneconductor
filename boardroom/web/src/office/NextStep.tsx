import { useRef, useState } from 'react';
import { daysUntil, isSoon, type BoardList, type ReadyText, type Step, type Track } from '../../../shared/api.ts';
import { useAway } from '../away.ts';
import { ClaudeForm } from '../desk/ClaudeForm.tsx';
import { AskClaude, Trust } from '../online/AskClaude.tsx';
import { answerMessage, doneMessage } from '../online/messages.ts';
import { doneWith, today, type Where } from '../desk/forClaude.ts';
import { Write } from '../Write.tsx';
import { dayName, inWords } from './ComingUp.tsx';
import { ReadPlan } from './ReadPlan.tsx';
import { laneName } from './RoomWall.tsx';
import { ToClaude } from './ToClaude.tsx';
import { Copy, Fold, MainButton, runsTooLong, SideButton } from '../parts.tsx';

/** Where an owner action breaks into its parts: at "; ", and not inside brackets. */
const PARTS = /; (?![^()]*\))/;

const soonBy = (s: Step) => isSoon(s, today()) ? s.due : null;
const sameRank = (a: Step, b: Step) => soonBy(a) === soonBy(b) && a.servesGoal === b.servesGoal && a.blocked === b.blocked && a.behind === b.behind;
const others = (n: number, one: string, many: string) => `${n} other ${n === 1 ? `track ${one}` : `tracks ${many}`}`;

/** The rule's reason, in the order the rule looks at things. */
export function whyThis(step: Step, steps: Step[]): string {
  if (step.listed) return `It is number ${step.listed.at} on the board’s list${step.listed.kpi ? `, for ${step.listed.kpi}` : ''}.`;
  const reasons = [
    soonBy(step) && (daysUntil(step.due!, today()) < 0 ? 'Its day has passed.' : 'Its day is close.'),
    step.servesGoal && 'It serves your goal, and it waits for you.',
    step.behind > 0 && `${others(step.behind, 'waits', 'wait')} for it.`,
    step.blocked && 'Another open track has to come first.',
  ].filter(Boolean);
  if (reasons.length === 0) reasons.push('It waits for you, and nothing blocks it.');
  const ties = steps.filter((s) => s !== step && sameRank(s, step)).length;
  if (ties > 0) reasons.push(`${others(ties, 'is', 'are')} just as important; the newest comes first.`);
  return reasons.join(' ');
}

/** What to send, with its own copy button, so that no note goes out by accident. */
function Ready({ title, text, note }: ReadyText) {
  return (
    <li className="flex min-w-0 flex-col items-start gap-3 break-words rounded-xl bg-ground p-4 [&>*]:max-w-full">
      <h3 className="font-bold" dir="auto">{title}</h3>
      {text !== null && <p className="max-h-60 w-full overflow-y-auto whitespace-pre-wrap break-words" tabIndex={0} role="region" aria-label={title} dir="auto">{text}</p>}
      {note && <p className="text-ink/80" dir="auto">{note}</p>}
      {text !== null && <Copy isShown asIs text={text} label="Copy this text" done="Copied" name={`Copy the text ${title}`} />}
    </li>
  );
}

/** The items of the list that nobody waits for the owner with, so that it is clear why the card is not about them. */
function Under({ list }: { list: BoardList }) {
  const others = list.items.filter((i) => i.state === 'claude' || i.state === 'stuck');
  return others.length > 0 && (
    <ul className="mt-3 space-y-1 text-ink/80">
      {others.map((i) => <li key={i.at} dir="auto">{i.state === 'claude' ? `Claude is at work on number ${i.at}` : `Number ${i.at} waits for somebody else`}: {i.what}</li>)}
    </ul>
  );
}

type LineProps = { list: BoardList | null; /** Nothing on the list needs the owner, and they have not picked anything else. */ isQuiet: boolean; steps: Step[]; at: number; onGo: () => void; /** The owner works on this one, so it stays here. */ onStay: () => void; /** To the one after, or back to the one before; the ends meet. */ onMove: (by: 1 | -1) => void; withoutReason: number };

const silentOf = (withoutReason: number) => withoutReason > 0 && `${withoutReason} more ${withoutReason === 1 ? 'track waits' : 'tracks wait'} without saying for what.`;

/** Above the office: the one thing to do next, in a few lines. How to do it is in its room. */
export function NextLine({ list, isQuiet, steps, at, onGo, onStay, onMove, withoutReason }: LineProps) {
  const step = steps[at];
  if (!step) {
    return (
      <section aria-label="Next step" className="rounded-2xl bg-card px-6 py-4 sm:px-8">
        <h2 className="text-2xl font-extrabold">Nothing waits for you</h2>
        <p className="mt-1">No started track names something you have to do. {silentOf(withoutReason)}</p>
      </section>
    );
  }
  if (list && isQuiet) {
    return (
      <section aria-label="Next step" className="rounded-2xl bg-card px-6 py-4 sm:px-8">
        <h2 className="text-2xl font-extrabold">Nothing on the board’s list needs you now</h2>
        <Under list={list} />
        <p className="mt-2 max-w-prose">{steps.length === 1 ? 'One other track waits' : `${steps.length} other tracks wait`} for you. The board did not put {steps.length === 1 ? 'it' : 'them'} on the list.</p>
        <div className="mt-3"><SideButton onClick={onStay}>Look at {steps.length === 1 ? 'it' : 'them'}</SideButton></div>
      </section>
    );
  }
  const { room, todo, due, runningSince } = step;
  return (
    <section aria-label="Next step" className="flex flex-wrap items-center gap-x-8 gap-y-3 rounded-2xl bg-card px-6 py-4 sm:px-8">
      <div className="min-w-0 grow basis-80 break-words">
        <h2 className="text-2xl font-extrabold">Do this next, in {room ?? 'Strategy'}</h2>
        {due && <p className="mt-1 font-bold">By {dayName(due)}, {inWords(daysUntil(due, today()))}</p>}
        <p className="mt-1 line-clamp-2 text-lg" dir="auto">{todo.split(PARTS)[0]}</p>
        {runningSince && <p className="mt-1 font-semibold">{runsTooLong(runningSince)}</p>}
      </div>
      <div className="flex flex-wrap gap-3">
        <MainButton onClick={onGo}>Go to {room ?? 'Strategy'}</MainButton>
        {steps.length > 1 && (
          <div className="flex items-center gap-2">
            <SideButton onClick={() => onMove(-1)} aria-label="The one before">←</SideButton>
            <span className="whitespace-nowrap font-semibold">{at + 1} of {steps.length}</span>
            <SideButton onClick={() => onMove(1)} aria-label="The one after">→</SideButton>
          </div>
        )}
      </div>
    </section>
  );
}

type Props = { where: Where; /** The step's track as its files have it. */ track: Track | undefined; list: BoardList | null; /** It is the one the office points at. */ isNext: boolean; steps: Step[]; step: Step; /** The owner works on this one, so it stays here. */ onStay: () => void; hasGoal: boolean; withoutReason: number };

/** In a room: what the owner has to do there, how, with what, and a way to say that it is done. */
export function NextStep({ where, track, list, isNext, steps, step, onStay, hasGoal, withoutReason }: Props) {
  const [saying, setSaying] = useState(false);
  const away = useAway();
  const card = useRef<HTMLElement>(null);
  const close = () => { setSaying(false); card.current?.focus(); };
  const silent = silentOf(withoutReason);
  const { room, todo, howTo, texts, due, number, forClaude, listed, runningSince } = step;
  const isQuestion = todo.trimEnd().endsWith('?');
  const [first, ...rest] = todo.split(PARTS);
  const ready = texts.filter((t) => t.text !== null).length;
  return (
    <section ref={card} tabIndex={-1} aria-label={isNext ? 'Next step' : `To do in ${room ?? 'Strategy'}`} className="rounded-2xl bg-card p-6 outline-none sm:px-8">
      <div className="flex flex-col gap-5 lg:flex-row lg:gap-10">
        <div className="min-w-0 grow break-words">
          <h2 className="text-3xl font-extrabold">{isNext ? 'Do this next' : 'To do here'}, in {room ?? 'Strategy'}</h2>
          {due && <p className="mt-2 text-lg font-bold">By {dayName(due)}, {inWords(daysUntil(due, today()))}</p>}
          {howTo.length > 0 ? (
            <>
              <ol aria-label="How to do it" className="mt-3 list-decimal space-y-1 pl-6 text-lg">{howTo.map((h, i) => <li key={i} dir="auto">{h}</li>)}</ol>
              <p className="mt-3" dir="auto">The track waits for this: {todo}</p>
            </>
          ) : (
            <>
              <p className="mt-2 text-xl" dir="auto">{first}</p>
              {rest.length > 0 && <p className="mt-1" dir="auto">After that: {rest.join('; ').replace(/^then /, '')}</p>}
            </>
          )}
          {runningSince && <p className="mt-3 font-semibold">{runsTooLong(runningSince)}</p>}
          <p className="mt-3 text-ink/80">
            Why: {whyThis(step, steps)}
            {!room && number !== null && ' No room is set for this track.'}
            {!hasGoal && ' This project has no goal, so this advice is weaker. Set a target under Score in the office, and that is the goal.'}
          </p>
          <p className="mt-1 text-ink/80" dir="auto">
            {number === null ? 'It has no track yet. Claude makes one when you give it to Claude.' : `This comes from track ${number}, ${step.title}.${away ? '' : ' When Claude writes into the track, this card changes by itself.'}`}
            {list && !listed && ' It is not on the board’s list.'}
          </p>
          {number !== null && <div className="mt-2"><ReadPlan id={step.id} number={number} title={step.title} /></div>}
          {list && <Under list={list} />}
          {silent && <p className="mt-1 text-ink/80">{silent}</p>}
        </div>
        <div className="flex shrink-0 flex-col items-start gap-3 lg:w-72 lg:items-stretch">
          {!away && !saying && !forClaude && <MainButton onClick={() => { onStay(); setSaying(true); }}>{isQuestion ? 'Answer it' : 'Done and verified, close it'}</MainButton>}
          {away && !forClaude && number !== null && (
            <div className="flex flex-wrap gap-3 lg:flex-col"><AskClaude main message={isQuestion ? answerMessage(number) : doneMessage(number)} label={isQuestion ? 'Answer it' : 'Done and verified, close it'} name={isQuestion ? `Answer track ${number}` : `Done and verified, close track ${number}`} /></div>
          )}
          <ToClaude where={where} track={step} main={forClaude || (away !== null && number === null)} />
          {!away && !saying && forClaude && <SideButton onClick={() => { onStay(); setSaying(true); }}>Done and verified, close it</SideButton>}
          {track && <p className="text-ink/80">Track {track.number} is in {laneName(track.lane)}{track.progress === null ? '' : `, at ${track.progress}%`}. It closes only when nothing else in its plan is open.</p>}
        </div>
      </div>
      {away && <div className="mt-4"><Trust /></div>}
      {saying && (
        <ClaudeForm then="When Claude has written it into the track, the next step shows here by itself." onClose={close} textFrom={(data) => doneWith(where, step, String(data.get('words')))}>
          <Write label={isQuestion ? 'Your answer. One line is enough.' : 'What happened? One line is enough, and you can leave it empty.'} name="words" maxLength={2000} autoFocus />
        </ClaudeForm>
      )}
      {texts.length > 0 && (
        <div className="mt-6">
          <Fold title={ready === 0 ? 'Texts to send: look at them in the track' : `Ready to send: ${ready} ${ready === 1 ? 'text' : 'texts'}`}>
            <ul className="mt-3 grid gap-4 lg:grid-cols-2">{texts.map((t, i) => <Ready key={i} {...t} />)}</ul>
          </Fold>
        </div>
      )}
    </section>
  );
}
