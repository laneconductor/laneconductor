import { daysUntil, type DatedThing } from '../../../shared/api.ts';
import { today, updateDates, type Where } from '../desk/forClaude.ts';
import { useAway } from '../away.ts';
import { Copy, Fold } from '../parts.tsx';

const SHOWN = 5;
const dayFormat = new Intl.DateTimeFormat('en-GB', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' });
const withYear = new Intl.DateTimeFormat('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
/** As in "Tue 12 Jan", with the year when it is far from today. */
export const dayName = (day: string) => (Math.abs(daysUntil(day, today())) < 180 ? dayFormat : withYear).format(new Date(day)).replace(',', '');

export function inWords(days: number): string {
  if (days < 0) return days === -1 ? '1 day late' : `${-days} days late`;
  return days === 0 ? 'today' : days === 1 ? 'tomorrow' : `in ${days} days`;
}

function One({ thing: { day, what, kind, number, title, room } }: { thing: DatedThing }) {
  const days = daysUntil(day, today());
  const name = what ?? (kind === 'numbers' ? 'Look at the numbers' : title);
  return (
    <li className="grid gap-x-6 py-3 sm:grid-cols-[9rem_1fr]">
      <p>
        <time dateTime={day} className="block text-lg font-bold">{dayName(day)}</time>
        <span className={days < 0 ? 'rounded bg-lamp px-2 font-semibold text-night' : 'text-ink/80'}>{inWords(days)}</span>
      </p>
      <div className="min-w-0 break-words">
        <p className="text-lg" dir="auto">{kind === 'owner' && <strong>You: </strong>}{name}</p>
        <p className="text-ink/80">{room ?? 'No room'}, track {number}{name !== title && `: ${title}`}</p>
      </div>
    </li>
  );
}

/** Everything in the open tracks that has a day, from every room, the soonest first. */
export function ComingUp({ where, dates }: { where: Where; dates: DatedThing[] }) {
  const list = (some: DatedThing[]) => <ul className="mt-2 divide-y-2 divide-ground">{some.map((d, i) => <One key={`${d.id} ${d.day} ${i}`} thing={d} />)}</ul>;
  const away = useAway();
  return (
    <section aria-label="Coming up" className="rounded-2xl bg-card p-6 sm:px-8">
      <h2 className="text-2xl font-extrabold">Coming up</h2>
      {dates.length === 0 && <p className="mt-2 max-w-prose">No open track has a date where the Boardroom looks for it.{!away && ' Paste this in Claude, and it collects the days you have already agreed on.'}</p>}
      {dates.length > 0 && list(dates.slice(0, SHOWN))}
      {dates.length > SHOWN && <div className="mt-2"><Fold title={`Later: ${dates.length - SHOWN}`}>{list(dates.slice(SHOWN))}</Fold></div>}
      {!away && <div className="mt-4"><Copy text={updateDates(where)} label={dates.length === 0 ? 'Collect the dates with Claude' : 'Update the dates with Claude'} /></div>}
    </section>
  );
}
