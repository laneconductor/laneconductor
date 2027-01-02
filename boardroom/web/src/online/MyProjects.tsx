import { QuietButton, SideButton } from '../parts.tsx';

type Props = { list: string[]; /** Some were chosen signed in, and nobody is signed in now. */ isHiding: boolean; onOpen: (name: string) => void; onRemove: (name: string) => void };

/** What the person works on, first on the page where they choose. */
export function MyProjects({ list, isHiding, onOpen, onRemove }: Props) {
  return (
    <section aria-labelledby="mine" className="flex flex-col items-start gap-3">
      <h2 id="mine" className="text-2xl font-extrabold">My projects</h2>
      {list.length === 0 && !isHiding && <p className="max-w-prose">None yet. Add the ones you work on, from your repositories or by name, and they wait here.</p>}
      {isHiding && <p className="max-w-prose">Sign in to see the ones you chose while signed in.</p>}
      <ul className="flex flex-wrap gap-x-6 gap-y-3">
        {list.map((name) => (
          <li key={name} className="flex items-center gap-2">
            <SideButton onClick={() => onOpen(name)}>{name}</SideButton>
            <QuietButton onClick={() => onRemove(name)} aria-label={`Remove ${name} from my projects`}>Remove</QuietButton>
          </li>
        ))}
      </ul>
    </section>
  );
}
