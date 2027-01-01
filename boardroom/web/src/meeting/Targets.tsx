import type { Kpis } from '../../../shared/api.ts';
import { unitOf } from '../desk/forClaude.ts';
import { starsOf } from '../desk/ScoreBoard.tsx';
import { Bar, Stars, STARS } from '../desk/Stars.tsx';

const SHOWN = 4;

/** What the meeting is for, always above it: the goal, and the targets that are not reached yet. */
export function Targets({ project, goal, kpis }: { project: string; goal: string | null; kpis: Kpis | null }) {
  const played = kpis?.items.filter((item) => item.goal) ?? [];
  const open = played.filter((item) => starsOf(item) < STARS);
  const shown = open.slice(0, SHOWN);
  const stars = played.reduce((sum, item) => sum + starsOf(item), 0);
  return (
    <section aria-label="What we are working for" className="rounded-2xl bg-card px-5 py-4 lg:flex lg:items-center lg:gap-8">
      <div className="min-w-0 lg:w-80 lg:shrink-0">
        <p className="truncate text-sm font-semibold text-ink/80">{project}</p>
        <p className="line-clamp-2 text-lg font-bold leading-snug" dir="auto">{goal ? `Goal: ${goal}` : 'This project has no goal yet.'}</p>
        <p className="mt-1 text-sm text-ink/80">
          {played.length === 0 ? 'No target with a number yet. Set the score in the office.' : `${stars} of ${played.length * STARS} stars.${open.length === 0 ? ' Every target is reached.' : ''}`}
        </p>
      </div>
      {shown.length > 0 && (
        <ul className="mt-3 grid min-w-0 grow grid-cols-2 gap-x-6 gap-y-3 lg:mt-0 lg:grid-cols-4">
          {shown.map((item) => {
            const value = item.counted?.value ?? 0;
            const unit = unitOf(item);
            return (
              <li key={item.metric} className="flex min-w-0 flex-col justify-end gap-1 max-lg:[&:nth-child(n+3)]:hidden">
                <p className="line-clamp-2 break-words text-sm font-semibold leading-tight">{item.metric}</p>
                <div className="flex flex-wrap items-center justify-between gap-x-2">
                  <p className="tabular-nums"><strong>{value}{unit}</strong> of {item.goal!.number}{unit}</p>
                  {item.counted ? <Stars won={starsOf(item)} small /> : <span className="text-sm text-ink/80">not counted</span>}
                </div>
                <Bar value={value} goal={item.goal!.number} />
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
