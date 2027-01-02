import { Problem, QuietButton } from '../parts.tsx';
import type { Synced } from './mine.ts';
import { Open, rows } from './Rows.tsx';

const SAID: Partial<Record<Synced, string>> = {
  failed: 'Your account’s list could not be reached. This is the list of this browser, and what you change here is saved to your account next time.',
  full: 'Your account keeps 50 active repositories at most. The rest stay in this browser.',
};

type Props = {
  list: string[];
  /** The account's list is being asked for. */
  isAsking: boolean;
  synced: Synced | null;
  onOpen: (name: string) => void;
  /** Only where the list is changed. */
  onRemove?: (name: string) => void;
};

/** The repositories the person works on now: all that the first page shows, once there are any. */
export function MyProjects({ list, isAsking, synced, onOpen, onRemove }: Props) {
  return (
    <section aria-labelledby="mine" className="flex w-full flex-col items-start gap-3">
      <h1 id="mine" className="text-2xl font-extrabold">Active repositories</h1>
      <Problem>{(synced && SAID[synced]) ?? null}</Problem>
      {list.length === 0 && isAsking && <p role="status">Getting your list…</p>}
      {list.length === 0 && !isAsking && <p className="max-w-prose">None yet. Press “Make active” on the ones you work on, and they show here.</p>}
      {list.length > 0 && (
        <ul className={rows}>
          {list.map((name) => (
            <li key={name} className="flex items-center">
              <Open onClick={() => onOpen(name)}>{name}</Open>
              {onRemove && <span className="shrink-0 px-3"><QuietButton onClick={() => onRemove(name)} aria-label={`Remove ${name} from the active ones`}>Remove</QuietButton></span>}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
