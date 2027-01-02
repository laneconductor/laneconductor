import { useEffect, useState } from 'react';
import { Fold, Problem, QuietButton, SideButton, SideLink } from '../parts.tsx';
import type { App, Session } from './signin.ts';

type Listed = { name: string; isPrivate: boolean; pushedAt: string };
/** No more pages of 100 than this are asked for. */
const PAGES = 5;

async function pages<T>(session: Session, path: string, key: string): Promise<T[]> {
  const all: T[] = [];
  for (let page = 1; page <= PAGES; page += 1) {
    const response = await fetch(`https://api.github.com/${path}?per_page=100&page=${page}`, { headers: { Accept: 'application/vnd.github+json', Authorization: `Bearer ${session.token}` }, cache: 'no-store' });
    if (!response.ok) throw new Error(`status ${response.status}`);
    const found = ((await response.json()) as Record<string, T[]>)[key] ?? [];
    all.push(...found);
    if (found.length < 100) break;
  }
  return all;
}

/** The repositories the app was installed on and this person may see, the ones worked on last first. */
async function repositories(session: Session): Promise<Listed[]> {
  const installations = await pages<{ id: number }>(session, 'user/installations', 'installations');
  const lists = await Promise.all(installations.map(({ id }) => pages<{ full_name: string; private: boolean; pushed_at: string }>(session, `user/installations/${id}/repositories`, 'repositories')));
  return lists.flat()
    .map((r) => ({ name: r.full_name, isPrivate: r.private, pushedAt: r.pushed_at ?? '' }))
    .sort((a, b) => b.pushedAt.localeCompare(a.pushedAt));
}

type Props = { app: App; session: Session; /** Already in My projects, and not listed again. */ mine: string[]; onOpen: (name: string) => void; onAdd: (name: string) => void; onEnded: () => void };

export function Repositories({ app, session, mine, onOpen, onAdd, onEnded }: Props) {
  const [list, setList] = useState<Listed[] | null>(null);
  const [isWrong, setWrong] = useState(false);
  // Once some are chosen, the rest are looked up, not read through every time. Adding one does not close the list.
  const [startsOpen] = useState(() => mine.length === 0);
  useEffect(() => {
    repositories(session).then(setList, (error: unknown) => {
      if (error instanceof Error && error.message === 'status 401') onEnded();
      else setWrong(true);
    });
  }, [session, onEnded]);
  const install = app.slug && <SideLink href={`https://github.com/apps/${encodeURIComponent(app.slug)}/installations/new`}>Add or remove repositories on GitHub</SideLink>;
  const chosen = new Set(mine.map((name) => name.toLowerCase()));
  const others = list?.filter((r) => !chosen.has(r.name.toLowerCase()));
  const found = (
    <div className="flex flex-col items-start gap-3">
      {isWrong && <Problem>GitHub did not give the list. Reload the page to try again.</Problem>}
      {!list && !isWrong && <p role="status">Asking GitHub…</p>}
      {list?.length === 0 && <p className="max-w-prose">The Boardroom sees none yet. Install its GitHub app on the repositories you want to see here.</p>}
      <ul className="flex flex-wrap gap-x-6 gap-y-3">
        {others?.map((r) => (
          <li key={r.name} className="flex flex-wrap items-center gap-2">
            <SideButton onClick={() => onOpen(r.name)}><span className="[overflow-wrap:anywhere]">{r.name}{r.isPrivate ? ' (private)' : ''}</span></SideButton>
            <QuietButton onClick={() => onAdd(r.name)} aria-label={`Add ${r.name} to my projects`}>Add</QuietButton>
          </li>
        ))}
      </ul>
      {install}
    </div>
  );
  return (
    <section aria-label="Your repositories" className="flex flex-col items-start gap-3">
      <Fold title={mine.length > 0 ? 'Your other repositories on GitHub' : 'Your repositories on GitHub'} open={startsOpen}><div className="mt-3">{found}</div></Fold>
    </section>
  );
}
