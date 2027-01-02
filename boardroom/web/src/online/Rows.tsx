import type { ReactNode } from 'react';

/** A list of repositories: one row each, what can be done with one at the row's end. */
export const rows = 'w-full max-w-2xl divide-y divide-ink/15 overflow-hidden rounded-2xl border-2 border-ink/25 bg-card';

/** The part of a row that opens the repository. */
export function Open({ onClick, children }: { onClick: () => void; children: ReactNode }) {
  return (
    <button type="button" onClick={onClick} className="flex min-w-0 grow items-center gap-3 px-4 py-3 text-left font-bold hover:bg-ground focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ink">
      <span className="min-w-0 grow [overflow-wrap:anywhere]">{children}</span>
      <span aria-hidden="true">›</span>
    </button>
  );
}
