import { nameOfPlace, replacedIn, stillWritten, type Decision, type Meeting, type Place, type Progress, type ProgressByTrack } from '../../../shared/api.ts';
import { takeOutOnly, type Where } from '../desk/forClaude.ts';
import { Copy, day, Fold } from '../parts.tsx';

type Followed = { decision: Decision; meeting: Meeting };
/** Many decisions can stand in one track, and only the track tells how far they are. One in a file is a direction: there is nothing to finish. */
type Group = { place: Place | null; how: Progress | null; decisions: Followed[] };

const ORDER = ['stuck', 'not_started', 'working', 'gone', 'done'] as const;
const stateOf = ({ how }: Group) => how?.state ?? 'gone';
const NAMES = { stuck: 'is stuck', not_started: 'has not started', working: 'is in progress', gone: 'is not there any more', done: 'is done' };

function groupsOf(meetings: Meeting[], progress: ProgressByTrack): Group[] {
  const groups = new Map<string | null, Group>();
  const replaced = replacedIn(meetings);
  for (const meeting of meetings) {
    for (const decision of meeting.decisions.filter((d) => d.state === 'approved' && !replaced.has(d.id))) {
      const place = decision.result;
      const name = place && nameOfPlace(place);
      if (!groups.has(name)) groups.set(name, { place, how: (place?.track !== undefined && progress[place.track]) || null, decisions: [] });
      groups.get(name)!.decisions.push({ decision, meeting });
    }
  }
  const place = (g: Group) => g.place === null ? -1 : ORDER.indexOf(stateOf(g));
  return [...groups.values()].sort((a, b) => place(a) - place(b));
}

function OneTrack({ place, group }: { place: Place; group: Group }) {
  const { how, decisions } = group;
  return (
    <li className="min-w-0 break-words">
      <h3 className="text-xl font-bold">{place.file ?? `Track ${place.track} ${NAMES[stateOf(group)]}`}</h3>
      {how?.state === 'stuck' && <p className="mt-1">{how.why ? `Waits for: ${how.why}` : 'The track does not say what it waits for.'}</p>}
      <ul className="mt-2 list-disc space-y-1 pl-5">
        {decisions.map(({ decision, meeting }) => (
          <li key={decision.id} dir="auto">{decision.title} <span className="whitespace-nowrap text-sm text-ink/80">{day(meeting.startedAt)}</span></li>
        ))}
      </ul>
    </li>
  );
}

/** What became of the decisions the owner approved, as LaneConductor's tracks and files have it. Those not written down yet only count; they have a place of their own. */
export function FollowUp({ where, meetings, progress }: { where: Where; meetings: Meeting[]; progress: ProgressByTrack }) {
  const all = groupsOf(meetings, progress);
  const groups = all.filter((g) => !g.place?.file);
  const inFiles = all.filter((g) => g.place?.file);
  const left = stillWritten(meetings);
  if (all.every((g) => g.place === null) && left.length === 0) return null;
  const count = (some: Group[]) => some.reduce((sum, g) => sum + g.decisions.length, 0);
  const done = groups.filter((g) => stateOf(g) === 'done');
  const list = (some: Group[]) => (
    <ul className="mt-4 grid gap-x-8 gap-y-6 sm:grid-cols-2">{some.map((g) => g.place && <OneTrack key={nameOfPlace(g.place)} place={g.place} group={g} />)}</ul>
  );
  return (
    <section aria-label="Your decisions" className="rounded-2xl bg-card p-6 sm:px-8">
      <div className="flex flex-wrap items-baseline justify-between gap-x-6">
        <h2 className="text-2xl font-extrabold">What became of your decisions</h2>
        {groups.length > 0 && <p className="text-xl"><strong className="text-4xl font-extrabold tabular-nums">{count(done)}</strong> of {count(groups)} in a finished track</p>}
      </div>
      {left.length > 0 && (
        <div className="mt-4">
          <h3 className="text-xl font-bold">Not holding any more, but still written down</h3>
          <ul className="mt-2 list-disc space-y-1 pl-5">{left.map(({ decision, place }) => <li key={decision.id} dir="auto"><s>{decision.title}</s> In {nameOfPlace(place)}</li>)}</ul>
          <div className="mt-3"><Copy text={takeOutOnly(where, left)} name="Copy for Claude to take them out" /></div>
        </div>
      )}
      {list(groups.filter((g) => stateOf(g) !== 'done'))}
      {inFiles.length > 0 && (
        <div className="mt-4"><Fold title={`Kept in the project’s files: ${count(inFiles)}`}>{list(inFiles)}</Fold></div>
      )}
      {done.length > 0 && (
        <div className="mt-4"><Fold title={`Finished: ${count(done)}`}>{list(done)}</Fold></div>
      )}
    </section>
  );
}
