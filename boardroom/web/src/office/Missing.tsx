import { AskClaude } from '../online/AskClaude.tsx';
import { goalMessage } from '../online/messages.ts';

/** What the repository does not have yet and the office would use. The button hands Claude a fixed message. */
export function Missing({ hasGoal }: { hasGoal: boolean }) {
  if (hasGoal) return null;
  return (
    <details className="rounded-2xl bg-card px-5 py-4">
      <summary className="cursor-pointer rounded font-bold focus-visible:outline focus-visible:outline-2 focus-visible:outline-ink">Still to set up: goal</summary>
      <div className="flex flex-col items-start gap-2 py-3">
        <p className="max-w-prose">No goal yet, so the advice is weaker and there is no score.</p>
        <div className="flex flex-wrap items-center gap-3"><AskClaude message={goalMessage} label="Set a goal" /></div>
      </div>
    </details>
  );
}
