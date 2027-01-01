import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { isListed, isRemoved, nameOfPlace, replacedIn, stillWritten, type BoardList, type Decision, type Meeting, type Track } from '../../../shared/api.ts';
import type { Act } from '../api.ts';
import { takeOutOnly } from '../desk/forClaude.ts';
import { dayName } from '../office/ComingUp.tsx';
import { InClaude } from '../office/InClaude.tsx';
import { Write } from '../Write.tsx';
import { agreedText, isWaiting } from './agreed.ts';
import { Copy, day, Fold, MainButton, Problem, QuietButton, SideButton } from '../parts.tsx';

/** The approved decisions that cannot hold together with this one, with their day. */
const conflictsOf = ({ id, state, against }: Decision, meetings: Meeting[]) =>
  meetings.flatMap((m) => m.decisions.filter((d) => d.state === 'approved' && (against.includes(d.id) || (state !== 'approved' && d.against.includes(id)))).map((d) => ({ ...d, day: day(m.startedAt) })));

type OneProps = Props & { decision: Decision };

/** Why the owner pushes back, typed and not sent, by decision, so that a look at the office does not lose it. */
const reasons = new Map<string, string>();

function OneDecision({ project, folder, meeting, meetings, tracks, decision, act }: OneProps) {
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const item = useRef<HTMLLIElement>(null);
  const { title, why, room, track, state, result, kpi, day: by } = decision;
  const [reason, setReason] = useState(reasons.get(decision.id) ?? '');
  useEffect(() => { reasons.set(decision.id, reason); }, [decision.id, reason]);
  const [pushes, setPushes] = useState(reason !== '');
  const form = useRef<HTMLFormElement>(null);
  // With its buttons, which can be below the edge of the list.
  useEffect(() => { if (pushes) form.current?.scrollIntoView({ block: 'nearest' }); }, [pushes]);
  const answer = async (next: 'approved') => {
    setBusy(true);
    setProblem(await act('decision', { meeting: meeting.id, decision: decision.id, state: next }));
    setBusy(false);
    // The pressed button is gone, so the focus goes to the decision.
    item.current?.focus({ preventScroll: true });
  };
  const pushBack = async () => {
    // The decision leaves the list, so the focus goes to the list.
    item.current?.closest<HTMLElement>('section, dialog')?.focus({ preventScroll: true });
    setBusy(true);
    setProblem(await act('decision/push-back', { meeting: meeting.id, decision: decision.id, reason }));
    setBusy(false);
  };
  const remove = async () => {
    item.current?.closest<HTMLElement>('section, dialog')?.focus({ preventScroll: true });
    setBusy(true);
    setProblem(await act('decision', { meeting: meeting.id, decision: decision.id, state: 'removed' }));
    setBusy(false);
  };
  const canPlan = tracks.some((t) => t.number === result?.track && t.canPlan);
  const isDeclined = state === 'not_now';
  const conflicts = conflictsOf(decision, meetings);
  const instead = replacedIn(meetings).get(decision.id);
  if (instead) {
    return (
      <li ref={item} tabIndex={-1} className="flex flex-col gap-3 py-5 outline-none" dir="auto">
        <h3 className="text-xl font-bold text-ink/80"><s>{title}</s></h3>
        <p>You approved this, and later approved “{instead.title}” instead.{result && ` It still stands in ${nameOfPlace(result)}, and Claude has to take it out.`}</p>
        <div><QuietButton disabled={busy} onClick={() => answer('approved')}>Go back to this one</QuietButton></div>
        <Problem>{problem}</Problem>
      </li>
    );
  }
  return (
    <li ref={item} tabIndex={-1} className="flex flex-col gap-3 py-5 outline-none" dir="auto">
      <div className={isDeclined ? 'text-ink/80' : undefined}>
        <h3 className="text-xl font-bold">{isDeclined ? <s>{title}</s> : title}</h3>
        {!isDeclined && <p className="mt-1">{why}</p>}
        {!isDeclined && (kpi || by) && <p className="mt-1 font-semibold">{[kpi && `For ${kpi}`, by && `by ${dayName(by)}`].filter(Boolean).join(', ')}</p>}
      </div>
      {!isDeclined && conflicts.map((c) => (
        <p key={c.id} className="rounded-xl bg-lamp px-4 py-3 text-night">
          <strong>{state === 'open' ? 'This goes against what you approved' : 'It takes the place of what you approved'} on {c.day}:</strong> {c.title}
        </p>
      ))}
      <p role="status">
        {state === 'approved' && <strong>Approved. </strong>}
        {isDeclined && result && (<><strong>{decision.removed ? 'You removed this' : 'You pushed back'}, but Claude had already written it into {nameOfPlace(result)}.</strong> Ask Claude to take it out, or approve it after all.</>)}
        {!isDeclined && (result ? `It stands in ${nameOfPlace(result)} of ${project}.`
          : `${state === 'approved' ? 'Not written down yet: Claude does that. ' : ''}${track === null ? `It is for ${room} and has no track yet.` : `It belongs to track ${track}, for ${room}.`}`)}
      </p>
      {/* The answer stays in sight while a long decision moves under it. */}
      {pushes && !isDeclined && !result ? (
        <form ref={form} onSubmit={(e) => { e.preventDefault(); void pushBack(); }} className="flex scroll-mb-4 flex-col gap-3">
          <Write label="Why not?" autoFocus={reason === ''} value={reason} onChange={(e) => setReason(e.target.value)} maxLength={2000} />
          <div className="flex flex-wrap gap-3">
            <MainButton type="submit" disabled={busy}>Push back</MainButton>
            <SideButton disabled={busy} onClick={() => { setPushes(false); setReason(''); item.current?.focus({ preventScroll: true }); }}>Cancel</SideButton>
          </div>
        </form>
      ) : <div className={`flex flex-wrap gap-3 empty:hidden ${state === 'open' ? 'sticky bottom-0 bg-card py-2' : ''}`}>
        {state === 'open' && <MainButton disabled={busy} onClick={() => answer('approved')}>{conflicts.length > 0 ? 'Approve this instead' : 'Approve'}</MainButton>}
        {!isDeclined && !result && <SideButton disabled={busy} onClick={() => setPushes(true)}>Push back</SideButton>}
        {!isDeclined && !result && <QuietButton disabled={busy} onClick={remove}>Remove</QuietButton>}
        {isDeclined && result && (
          <>
            <Copy text={takeOutOnly({ project, folder }, [{ decision, place: result, by: null }])} />
            <SideButton disabled={busy} onClick={() => answer('approved')}>Approve after all</SideButton>
          </>
        )}
        {state === 'approved' && result?.track !== undefined && canPlan && <InClaude what="Plan" track={result.track} folder={folder} />}
      </div>}
      <Problem>{problem}</Problem>
    </li>
  );
}

/** Taken off the list, and one click away from being back on it. */
function Removed({ meeting, act }: Props) {
  const [problem, setProblem] = useState<string | null>(null);
  const removed = meeting.decisions.filter(isRemoved);
  if (removed.length === 0) return null;
  return (
    <div className="border-t-2 border-ground py-5">
      <Fold title={`Removed: ${removed.length}`}>
        <ul className="mt-3 space-y-3">
          {removed.map((d) => (
            <li key={d.id} dir="auto">
              <s className="text-ink/80">{d.title}</s>{' '}
              <QuietButton aria-label={`Put back: ${d.title}`} onClick={async () => setProblem(await act('decision', { meeting: meeting.id, decision: d.id, state: 'open' }))}>Put back</QuietButton>
            </li>
          ))}
        </ul>
      </Fold>
      <Problem>{problem}</Problem>
    </div>
  );
}

type Props = { project: string; folder: string; meeting: Meeting; /** All of them, to see what goes against what. */ meetings: Meeting[]; tracks: Track[]; /** The boardroom file, as it is now. */ list: BoardList | null; act: Act };

function List(props: Props) {
  const { project, folder, meeting, meetings } = props;
  const agreed = agreedText({ project, folder }, [meeting], meetings, props.list);
  const replaced = replacedIn(meetings);
  const waiting = meeting.decisions.filter((d) => isWaiting(d, replaced)).length;
  const left = stillWritten(meetings).length;
  return (
    <>
      <ul className="divide-y-2 divide-ground">
        {meeting.decisions.filter(isListed).map((d) => <OneDecision key={d.id} {...props} decision={d} />)}
      </ul>
      {agreed && (
        <div className="flex flex-col items-start gap-3 border-t-2 border-ground py-5">
          {waiting > 0 && <p><strong>{waiting} approved, not written down yet.</strong> Copy this and paste it in Claude. When Claude has written it down, you see it here by itself.</p>}
          {left > 0 && <p><strong>{left} not holding any more, but still written down.</strong> The same text tells Claude to take {left === 1 ? 'it' : 'them'} out.</p>}
          <Copy main={waiting + left > 0} text={agreed} label="Copy all we agreed, for Claude" />
        </div>
      )}
      <Removed {...props} />
    </>
  );
}

const WIDE = '(min-width: 1024px)';
const watchWidth = (changed: () => void) => {
  const query = matchMedia(WIDE);
  query.addEventListener('change', changed);
  return () => query.removeEventListener('change', changed);
};

/** Always in sight: beside the game when there is room for it, and else behind a button that stays on the screen. */
export function Decisions(props: Props) {
  const isWide = useSyncExternalStore(watchWidth, () => matchMedia(WIDE).matches);
  const dialog = useRef<HTMLDialogElement>(null);
  const decisions = props.meeting.decisions.filter(isListed);
  const replaced = replacedIn(props.meetings);
  const open = decisions.filter((d) => d.state === 'open').length;
  const toCopy = decisions.filter((d) => isWaiting(d, replaced)).length;
  const title = <h2 id="decisions" className="text-2xl font-extrabold">Decisions for you</h2>;
  if (isWide) {
    return (
      <section aria-labelledby="decisions" tabIndex={0} className="overflow-y-auto rounded-2xl bg-card px-6 pt-5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-ink lg:col-start-2 lg:row-start-1 2xl:row-span-3">
        {title}
        <List {...props} />
      </section>
    );
  }
  return (
    <div className="sticky bottom-3 z-10">
      <MainButton aria-haspopup="dialog" className="w-full shadow-lg" onClick={() => dialog.current?.showModal()}>
        {open > 0 ? `Decisions for you: ${open}` : toCopy > 0 ? `Decisions: ${toCopy} to copy for Claude` : `Decisions: all ${decisions.length} answered`}
      </MainButton>
      <dialog
        ref={dialog}
        tabIndex={-1}
        aria-labelledby="decisions"
        // A click beside the panel lands on the dialog itself.
        onClick={(e) => { if (e.target === e.currentTarget) e.currentTarget.close(); }}
        className="mx-auto mb-0 mt-auto max-h-[88dvh] w-full max-w-2xl overflow-y-auto rounded-t-2xl bg-card p-0 text-ink backdrop:bg-night/60"
      >
        <div className="px-6 pt-6 sm:px-8">
          <div className="flex flex-wrap items-center justify-between gap-3">{title}<SideButton onClick={() => dialog.current?.close()}>Close</SideButton></div>
          <List {...props} />
        </div>
      </dialog>
    </div>
  );
}
