import { useState } from 'react';
import type { Kpis } from '../../../shared/api.ts';
import { useAway } from '../away.ts';
import { day, input, SideButton } from '../parts.tsx';
import { ClaudeForm } from './ClaudeForm.tsx';
import { Bar, Stars, STARS, starsFor } from './Stars.tsx';
import { firstMetric, numbersFor, unitOf, type Item, type Where } from './forClaude.ts';

const numberIn = (data: FormData, name: string) => { const v = String(data.get(name) ?? '').trim(); return v === '' ? null : Number(v); };

/** For a project without metrics in kpis.md: starts one, with the number its goal is about. */
function NoScore({ where, goal }: { where: Where; goal: string | null }) {
  const [editing, setEditing] = useState(false);
  const away = useAway();
  return (
    <section aria-label="Score" className="rounded-2xl bg-card p-6 sm:px-8">
      <h2 className="text-2xl font-extrabold">No score yet</h2>
      <p className="mt-1">One real number shows whether the goal comes closer. It belongs in the project’s kpis.md.</p>
      {away ? null : !editing ? <div className="mt-4"><SideButton onClick={() => setEditing(true)}>Set the score</SideButton></div> : (
        <ClaudeForm then="The score changes here by itself when Claude has written it into kpis.md." onClose={() => setEditing(false)} textFrom={(data) => firstMetric(where, goal, { label: String(data.get('label')), target: numberIn(data, 'target')!, value: numberIn(data, 'value') })}>
          <p>Pick the one number your goal is about. Count people or money, not features.</p>
          <label className="font-semibold">What it counts
            <input name="label" required maxLength={60} placeholder="people who came back this week" className={`mt-1 font-normal ${input}`} />
          </label>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="font-semibold">Today
              <input name="value" type="number" min="0" step="any" placeholder="empty if you do not know" className={`mt-1 font-normal ${input}`} />
            </label>
            <label className="font-semibold">Target
              <input name="target" type="number" min="0.01" step="any" required className={`mt-1 font-normal ${input}`} />
            </label>
          </div>
        </ClaudeForm>
      )}
    </section>
  );
}

/** A number nobody has counted starts at 0, like in a game; the text beside it says that it is not counted. */
export const starsOf = ({ goal, counted }: Item) => goal ? starsFor(counted?.value ?? 0, goal.number) : 0;

function Metric({ item }: { item: Item }) {
  const { metric, target, goal, now, counted } = item;
  const unit = unitOf(item);
  const value = counted?.value ?? 0;
  // A target with nothing to fill up is often one where less is better, and there an uncounted 0 would look like a win.
  const isBlank = !counted && target !== null && !goal;
  return (
    <li className="flex min-w-0 flex-col gap-2 break-words">
      <h3 className="font-bold sm:min-h-[2lh]">{metric}</h3>
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
        <p><strong className="text-3xl font-extrabold tabular-nums">{isBlank ? '?' : `${value}${unit}`}</strong>{goal && <span className="text-lg"> of {goal.number}{unit}</span>}</p>
        {goal && <Stars won={starsOf(item)} />}
      </div>
      {goal && <Bar value={value} goal={goal.number} />}
      <p className="text-sm text-ink/80">
        {counted?.date ? `Counted on ${day(counted.date)}.` : now ? `kpis.md says: ${now}.` : 'Not counted yet.'}
        {counted?.date && counted.before && ` It was ${counted.before.value}${unit} on ${day(counted.before.date)}.`}
        {' '}{target ? `Target: ${target}` : 'It has no target, so no stars yet.'}
      </p>
    </li>
  );
}

/** Where the current goal stands: the metrics, targets and numbers of kpis.md. */
export function ScoreBoard({ kpis, where, goal }: { kpis: Kpis | null; where: Where; goal: string | null }) {
  const away = useAway();
  const [editing, setEditing] = useState(false);
  const items = kpis?.items ?? [];
  const played = items.filter((item) => item.goal);
  const won = played.reduce((sum, item) => sum + starsOf(item), 0);

  // The numbers in kpis.md changed while the page was open: back to the board, and say what was won.
  const numbers = JSON.stringify(items.map((i) => [i.metric, i.counted, i.goal]));
  const [last, setLast] = useState({ numbers, won, fresh: 0 });
  if (last.numbers !== numbers) {
    setLast({ numbers, won, fresh: won - last.won });
    setEditing(false);
  }
  const { fresh } = last;

  if (!kpis) return <NoScore where={where} goal={goal} />;
  const next = played.find((item) => starsOf(item) < STARS);
  const nextNumber = next && Math.ceil((next.goal!.number * (starsOf(next) + 1)) / STARS - 1e-9);
  return (
    <section aria-label="Score" className="rounded-2xl bg-card p-6 sm:px-8">
      <div className="flex flex-wrap items-baseline justify-between gap-x-6">
        <h2 className="text-2xl font-extrabold">Score</h2>
        {played.length > 0 && <p className="text-xl"><strong className="text-4xl font-extrabold tabular-nums">{won}</strong> of {played.length * STARS} stars</p>}
      </div>
      <p className="mt-1 text-ink/80">From kpis.md: {kpis.heading}</p>
      <p role="status" className="text-xl font-bold [&:not(:empty)]:mt-3">{fresh > 0 && `You won ${fresh} new ${fresh === 1 ? 'star' : 'stars'}!`}</p>
      {editing ? (
        <ClaudeForm then="The score changes here by itself when Claude has written it into kpis.md." onClose={() => setEditing(false)} textFrom={(data) => numbersFor(where, kpis, items.map((_, i) => numberIn(data, `n${i}`)))}>
          <p>Type in only what you know. Leave the rest empty.</p>
          {items.map((item, i) => (
            <label key={item.metric} className="grid items-center gap-x-8 gap-y-1 font-semibold sm:grid-cols-2">
              <span className="break-words">{item.metric}{unitOf(item) && ', in %'}</span>
              <input name={`n${i}`} type="number" min="0" step="any" defaultValue={item.counted?.value ?? ''} className={`font-normal ${input}`} />
            </label>
          ))}
        </ClaudeForm>
      ) : (
        <>
          {next && <p className="mt-2"><strong>Next star:</strong> {next.metric}, at {nextNumber}{unitOf(next)}.</p>}
          {played.length > 0 && !next && <p className="mt-2 font-bold">Every target is reached. Time for a new goal.</p>}
          {played.length === 0 && <p className="mt-2">Give a metric a number to reach in kpis.md, and you can win stars here.</p>}
          <ul className="mt-5 grid gap-x-8 gap-y-6 sm:grid-cols-2 lg:grid-cols-4">
            {items.map((item) => <Metric key={item.metric} item={item} />)}
          </ul>
          {!away && <div className="mt-6"><SideButton onClick={() => setEditing(true)}>Type in numbers</SideButton></div>}
        </>
      )}
    </section>
  );
}
