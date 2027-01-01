import { replacedIn, type BoardList, type Meeting } from '../../../shared/api.ts';
import type { Where } from '../desk/forClaude.ts';
import { agreedText, isWaiting } from '../meeting/agreed.ts';
import { Copy, day, Fold, QuietButton } from '../parts.tsx';

/** How many approved decisions Claude has not written down yet. */
export function unwrittenCount(meetings: Meeting[]): number {
  const replaced = replacedIn(meetings);
  return meetings.reduce((sum, m) => sum + m.decisions.filter((d) => isWaiting(d, replaced)).length, 0);
}

/** What the owner approved and Claude has not written down, from every meeting. Nobody works on it, and no date of it shows. */
export function NotWritten({ where, meetings, list: board, onOpen }: { where: Where; meetings: Meeting[]; list: BoardList | null; onOpen: (meeting: string) => void }) {
  const replaced = replacedIn(meetings);
  const of = meetings.map((m) => ({ ...m, decisions: m.decisions.filter((d) => isWaiting(d, replaced)) })).filter((m) => m.decisions.length > 0);
  const count = of.reduce((sum, m) => sum + m.decisions.length, 0);
  if (count === 0) return null;
  const list = (
    <ul className="mt-3 space-y-4">
      {of.map((m) => (
        <li key={m.id}>
          <QuietButton onClick={() => onOpen(m.id)}>{m.room === 'Strategy' ? 'Board meeting' : `Meeting in ${m.room}`}, {day(m.startedAt)}</QuietButton>
          <ul className="mt-1 list-disc space-y-1 pl-5">{m.decisions.map((d) => <li key={d.id} dir="auto">{d.title}</li>)}</ul>
        </li>
      ))}
    </ul>
  );
  return (
    <section aria-label="Not written down yet" className="rounded-2xl bg-card p-6 sm:px-8">
      <h2 className="text-2xl font-extrabold">Agreed, not written down yet: {count}</h2>
      <p className="mt-2 max-w-prose">Claude has not written {count === 1 ? 'it' : 'them'} into the project, so nobody works on {count === 1 ? 'it' : 'them'} and no date shows here. Did you already give {count === 1 ? 'it' : 'them'} to Claude? Then ask there what it waits for.</p>
      <div className="mt-4"><Copy text={agreedText(where, meetings.filter((m) => of.some((o) => o.id === m.id)), meetings, board)!} label={count === 1 ? 'Copy it for Claude' : 'Copy them for Claude'} /></div>
      {count > 3 ? <div className="mt-4"><Fold title="See them">{list}</Fold></div> : list}
    </section>
  );
}
