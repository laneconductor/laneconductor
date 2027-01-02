import { Problem, QuietButton, SideButton } from '../parts.tsx';
import type { Synced } from './mine.ts';

const SAID: Partial<Record<Synced, string>> = {
  failed: 'Your account’s list could not be reached. This is the list of this browser, and what you change here is saved to your account next time.',
  full: 'Your account keeps 50 active repositories at most. The rest stay in this browser.',
};

type Props = {
  list: string[];
  /** Some were chosen signed in, and nobody is signed in now. */
  isHiding: boolean;
  /** The account's list is being asked for. */
  isAsking: boolean;
  synced: Synced | null;
  onOpen: (name: string) => void;
  onRemove: (name: string) => void;
};

/** The repositories the person works on now, first on the page where they choose. */
export function MyProjects({ list, isHiding, isAsking, synced, onOpen, onRemove }: Props) {
  return (
    <section aria-labelledby="mine" className="flex flex-col items-start gap-3">
      <h2 id="mine" className="text-2xl font-extrabold">Active repositories</h2>
      <Problem>{(synced && SAID[synced]) ?? null}</Problem>
      {list.length === 0 && isAsking && <p role="status">Getting your list…</p>}
      {list.length === 0 && !isAsking && !isHiding && <p className="max-w-prose">None yet. Press “Make active” on the ones you work on, and they show here.</p>}
      {isHiding && <p className="max-w-prose">Sign in to see the ones you chose while signed in.</p>}
      <ul className="flex flex-wrap gap-x-6 gap-y-3">
        {list.map((name) => (
          <li key={name} className="flex flex-wrap items-center gap-2">
            <SideButton onClick={() => onOpen(name)}><span className="[overflow-wrap:anywhere]">{name}</span></SideButton>
            <QuietButton onClick={() => onRemove(name)} aria-label={`Remove ${name} from the active ones`}>Remove</QuietButton>
          </li>
        ))}
      </ul>
    </section>
  );
}
