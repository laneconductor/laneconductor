import type { Track } from '../../../shared/api.ts';
import type { Waiting } from '../../../shared/read/waiting.ts';

/** The number of a track, from its folder's name. */
const numberOf = (folder: string) => Number(/^(?:[A-Za-z]+-)?(\d+)/.exec(folder)?.[1] ?? NaN);

/** What the folder's name says of a track that is not on the board yet. */
const fromFolder = (folder: string) => folder.replace(/^(?:[A-Za-z]+-)?\d+-/, '').replaceAll('-', ' ');

type Props = { waiting: Waiting; tracks: Track[]; /** In a room: only what touches one of its tracks. */ room?: string };

/** What was worked on in a branch and is not on the board yet, because it is not merged. */
export function WaitingMerge({ waiting, tracks, room }: Props) {
  const known = new Map(tracks.map((t) => [t.number, t]));
  const branches = waiting.branches
    .map((b) => ({ ...b, tracks: b.folders.map((folder) => ({ folder, number: numberOf(folder), track: known.get(numberOf(folder)) })) }))
    // A track that is only on the branch has no room yet, and counts in Strategy.
    .filter((b) => !room || b.tracks.some((t) => (t.track?.room ?? 'Strategy') === room));
  if (branches.length === 0 && (room || !waiting.more)) return null;
  return (
    <section aria-label="Waiting to be merged" className="rounded-2xl bg-card px-5 py-4">
      <h2 className="text-2xl font-extrabold">Waiting to be merged</h2>
      <ul className="mt-2 flex flex-col gap-3">
        {branches.map((b) => (
          <li key={b.name}>
            <p className="break-all font-semibold">{b.name}</p>
            <p className="break-words">
              {b.tracks.length === 0
                ? `${b.files.length} of the project's files changed`
                : b.tracks.map((t) => (t.track ? `Track ${t.number}: ${t.track.title}` : `Track ${t.number}: ${fromFolder(t.folder)} (not on the board)`)).join(', ')}
            </p>
            <a className="underline underline-offset-4" href={b.url} target="_blank" rel="noreferrer" aria-label={`See and merge the branch ${b.name} on GitHub`}>See and merge on GitHub</a>
          </li>
        ))}
      </ul>
      {waiting.more && <p className="mt-2 text-sm text-ink/80">Only the 20 newest branches were checked.</p>}
    </section>
  );
}
