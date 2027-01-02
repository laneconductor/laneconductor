import { AskClaude, Trust } from '../online/AskClaude.tsx';
import { boardMessage, INIT_COMMAND } from '../online/messages.ts';

/** The command that makes the board's list, with its button and what to do after it. */
export function InitList() {
  return (
    <div className="mt-3 flex flex-col items-start gap-3">
      <code className="max-w-full break-words rounded-lg bg-ground px-3 py-2 text-sm font-semibold sm:text-base">{INIT_COMMAND}</code>
      <div className="flex flex-wrap items-center gap-3"><AskClaude main message={boardMessage} label="Set up the board’s list" /></div>
      <p className="max-w-prose">Claude proposes the list and writes it after your yes. Then ask it to commit and push: in a public repository that makes the list public.</p>
      <Trust />
    </div>
  );
}

/** In the place of the next step while there is no list: nothing is recommended before it is made. */
export function FirstList() {
  return (
    <section aria-label="Next step" className="rounded-2xl bg-card px-6 py-4 sm:px-8">
      <h2 className="text-2xl font-extrabold">First, set up the board’s list</h2>
      <p className="mt-1 max-w-prose">This project has no list of what matters most now, so nothing is recommended yet.</p>
      <InitList />
    </section>
  );
}
