import { AskClaude } from '../online/AskClaude.tsx';
import { boardMessage, goalMessage } from '../online/messages.ts';

/** What the repository does not have yet and the office would use. Each button hands Claude a fixed message. */
export function Missing({ hasGoal, hasList }: { hasGoal: boolean; hasList: boolean }) {
  const items = [
    !hasGoal && { name: 'goal', label: 'Set a goal', message: goalMessage, why: 'No goal yet, so the advice is weaker and there is no score.' },
    !hasList && { name: 'whiteboard', label: 'Set up the whiteboard', message: boardMessage, why: 'No list of what matters most now, so “Do this next” is a guess from all tracks.' },
  ].filter((item) => !!item);
  if (items.length === 0) return null;
  return (
    <details className="rounded-2xl bg-card px-5 py-4">
      <summary className="cursor-pointer rounded font-bold focus-visible:outline focus-visible:outline-2 focus-visible:outline-ink">Still to set up: {items.map((item) => item.name).join(' and ')}</summary>
      <ul className="mt-2 divide-y-2 divide-ground">
        {items.map((item) => (
          <li key={item.name} className="flex flex-col items-start gap-2 py-3">
            <p className="max-w-prose">{item.why}</p>
            <div className="flex flex-wrap items-center gap-3"><AskClaude message={item.message} label={item.label} /></div>
          </li>
        ))}
      </ul>
    </details>
  );
}
