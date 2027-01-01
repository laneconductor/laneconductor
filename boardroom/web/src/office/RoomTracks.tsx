import type { Progress, ProgressByTrack, Room, Track } from '../../../shared/api.ts';
import type { Where } from '../desk/forClaude.ts';
import { InClaude } from './InClaude.tsx';
import { ToClaude } from './ToClaude.tsx';

const HOW: Record<Progress['state'], string> = { not_started: 'Not started.', working: 'In progress.', stuck: 'It waits, and does not say for what.', done: 'Done.' };

type Props = { tracks: Track[]; progress: ProgressByTrack; where: Where };

/** One line for each track. What can be done with it shows when it is opened. */
function List({ tracks, progress, where }: Props) {
  return (
    <ul className="mt-3 rounded-2xl bg-card px-6 py-3 sm:px-8">
      {tracks.map((t) => {
        const how = progress[t.number];
        return (
          <li key={`${t.number} ${t.title}`}>
            <details>
              <summary className="flex cursor-pointer items-baseline gap-x-4 rounded py-1.5 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-ink">
                <span className="w-12 shrink-0 tabular-nums text-ink/80">{t.number}</span>
                <span className="min-w-0 flex-1 break-words">{t.title}</span>
                {t.state === 'waiting' && <strong className="shrink-0">waits for you</strong>}
              </summary>
              <div className="flex flex-col gap-3 pb-4 pt-1 sm:pl-16">
                {how && <p className="max-w-prose break-words" dir="auto">{how.why ? `Waits for: ${how.why}` : HOW[how.state]}</p>}
                <div className="flex flex-wrap gap-3">
                  <ToClaude where={where} track={{ number: t.number, title: t.title, todo: how?.why ?? null }} />
                  {t.canRun && <InClaude what="Run" track={t.number} folder={where.folder} />}
                  {t.canPlan && <InClaude what="Plan" track={t.number} folder={where.folder} />}
                </div>
              </div>
            </details>
          </li>
        );
      })}
    </ul>
  );
}

/** What goes on in one room. A track with no room of its own is shown in Strategy. */
export function RoomTracks({ room, tracks, ...rest }: Props & { room: Room }) {
  const here = tracks.filter((t) => (t.room ?? 'Strategy') === room);
  const backlog = here.filter((t) => t.state === 'backlog');
  const current = [...here.filter((t) => t.state === 'waiting'), ...here.filter((t) => t.state === 'started')];
  return (
    <section aria-label={`Tracks in ${room}`}>
      <h2 className="text-2xl font-extrabold">Tracks</h2>
      {here.length === 0 && <p className="mt-1">No open tracks in this room.</p>}
      {current.length > 0 && <List tracks={current} {...rest} />}
      {backlog.length > 0 && (
        <details key={room} className="mt-3">
          <summary className="cursor-pointer font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:outline-ink">{backlog.length} {current.length > 0 && 'more '}in the backlog</summary>
          <List tracks={backlog} {...rest} />
        </details>
      )}
    </section>
  );
}
