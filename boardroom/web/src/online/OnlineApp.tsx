import { useCallback, useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import type { FilesAnswer, ProjectAnswer } from '../../../shared/api.ts';
import { readFiles } from '../../../shared/read/docs.ts';
import { githubSource, parseRepo, type Kept, type Repo } from '../../../shared/read/github.ts';
import type { Source } from '../../../shared/read/source.ts';
import { summarize } from '../../../shared/read/summary.ts';
import { ReadError } from '../../../shared/read/text.ts';
import type { Result } from '../api.ts';
import { AwayContext } from '../away.ts';
import { input, MainButton, Problem, SideButton, SideLink } from '../parts.tsx';
import { ProjectView } from '../ProjectView.tsx';
import { demoSource } from './demo.ts';
import { browserKept } from './kept.ts';

const LAST = 'boardroom-repository';
/** Coming back to the page reads again, but not more often than this: GitHub allows 60 requests an hour. */
const AGAIN_AFTER_MS = 60_000;

const when = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

const messageFor = (error: unknown) => {
  if (error instanceof ReadError) return error.message;
  console.error(error);
  return 'This repository could not be read.';
};

let kept: Promise<Kept> | null = null;

type Read = { source: Source; answer: ProjectAnswer };

async function readRepository(repo: Repo): Promise<Read> {
  kept ??= browserKept();
  const source = await githubSource(repo, { fetch: (url, init) => fetch(url, init), kept: await kept });
  return { source, answer: await summarize({ name: repo.name }, source) };
}

/** What cannot be seen from GitHub, said where the person chooses. */
function Limits() {
  return (
    <ul className="max-w-prose list-disc space-y-1 pl-5 text-ink/80">
      <li>Your browser reads the repository from GitHub itself. Nothing passes through a server of ours.</li>
      <li>Only public repositories, and only what is in the default branch.</li>
      <li>Meetings held on your computer, and what its settings say (the goal, the rooms of tracks), are not shown.</li>
      <li>The board’s list shows only when the repository commits conductor/boardroom.md.</li>
    </ul>
  );
}

/** Goes to the page of another repository, by its address, so that the link can be kept and shared. */
function Choose({ children }: { children?: ReactNode }) {
  const [wrong, setWrong] = useState(false);
  const open = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const repo = parseRepo(String(new FormData(event.currentTarget).get('repository')));
    if (!repo) return setWrong(true);
    location.assign(`/?repo=${encodeURIComponent(repo.owner)}/${encodeURIComponent(repo.name)}`);
  };
  return (
    <form onSubmit={open} className="flex max-w-xl flex-col gap-3">
      <label className="font-semibold">A public GitHub repository with LaneConductor tracks
        <input name="repository" required placeholder="owner/name" autoCapitalize="none" autoCorrect="off" spellCheck={false} className={`mt-1 font-normal ${input}`} />
      </label>
      {wrong && <Problem>Write it as owner/name, for example octocat/hello-world, or paste its GitHub address.</Problem>}
      <div className="flex flex-wrap gap-3"><MainButton type="submit">Show it</MainButton>{children}</div>
    </form>
  );
}

/** The made-up project: everything as for a repository, but no request leaves the page and its buttons open nothing. */
function Demo() {
  const [read, setRead] = useState<Read | null>(null);
  useEffect(() => {
    const source = demoSource();
    void summarize({ name: 'Crumb and Copper' }, source).then((answer) => setRead({ source, answer }));
  }, []);
  const source = read?.source;
  const files = useCallback(async (): Promise<Result<FilesAnswer>> => ({ state: 'ready', answer: { files: await readFiles(source!.read) } }), [source]);
  if (!read) return <p role="status">Opening the demo…</p>;
  const footer = (
    <div className="flex flex-col items-start gap-3">
      <p className="text-ink/80">A demo with a made-up bakery. Nothing is read from anywhere, and its buttons only show what they would say to Claude.</p>
      <SideButton onClick={() => location.assign('/?choose')}>Show my repository</SideButton>
    </div>
  );
  return (
    <AwayContext.Provider value={{ repo: null }}>
      <p className="mb-5 rounded-xl bg-card px-5 py-3 font-semibold">This is a demo with a made-up bakery. <a className="underline underline-offset-4" href="/?choose">Show my repository</a></p>
      <ProjectView answer={read.answer} desk={null} problem={null} act={async () => null} readFiles={files} footer={footer} />
    </AwayContext.Provider>
  );
}

function Repository({ repo }: { repo: Repo }) {
  const name = `${repo.owner}/${repo.name}`;
  const [read, setRead] = useState<Read | null>(null);
  const [trouble, setTrouble] = useState<string | null>(null);
  const [busy, setBusy] = useState(true);
  const askedAt = useRef(0);

  const again = useCallback(async () => {
    askedAt.current = Date.now();
    setBusy(true);
    try {
      const next = await readRepository(repo);
      // Nothing changed: what is open on the page stays as it is.
      setRead((last) => (last && last.answer.stamp === next.answer.stamp ? { ...last, answer: { ...last.answer, readAt: next.answer.readAt } } : next));
      setTrouble(null);
      localStorage.setItem(LAST, name);
    } catch (error) {
      setTrouble(messageFor(error));
    }
    setBusy(false);
  }, [repo, name]);

  useEffect(() => {
    void again();
    const onReturn = () => { if (!document.hidden && Date.now() - askedAt.current > AGAIN_AFTER_MS) void again(); };
    document.addEventListener('visibilitychange', onReturn);
    return () => document.removeEventListener('visibilitychange', onReturn);
  }, [again]);

  const source = read?.source;
  const files = useCallback(async (): Promise<Result<FilesAnswer>> => {
    try {
      return { state: 'ready', answer: { files: await readFiles(source!.read) } };
    } catch (error) {
      return { state: 'problem', message: messageFor(error) };
    }
  }, [source]);

  if (!read) {
    return trouble
      ? <div className="flex flex-col gap-5"><h1 className="break-words text-3xl font-extrabold">{name} could not be read</h1><Problem>{trouble}</Problem><Choose /></div>
      : <p role="status">Reading {name} from GitHub…</p>;
  }
  const footer = (
    <div className="flex flex-col items-start gap-3">
      <p className="text-ink/80">Read from {name} on <time dateTime={read.answer.readAt}>{when.format(new Date(read.answer.readAt))}</time>. It shows what is in the default branch.</p>
      <div className="flex flex-wrap gap-3">
        <SideButton onClick={() => void again()} disabled={busy}>{busy ? 'Reading…' : 'Refresh'}</SideButton>
        <SideButton onClick={() => location.assign('/?choose')}>Another repository</SideButton>
      </div>
    </div>
  );
  return (
    <AwayContext.Provider value={{ repo: name }}>
      {trouble && (
        <div role="alert" className="mb-6 rounded-2xl bg-lamp px-6 py-4 text-night">
          <p className="text-xl font-bold">What you see is old</p>
          <p className="mt-1">{trouble}</p>
        </div>
      )}
      <ProjectView answer={read.answer} desk={null} problem={null} act={async () => null} readFiles={files} footer={footer} />
    </AwayContext.Provider>
  );
}

export function OnlineApp() {
  const query = new URLSearchParams(location.search);
  // The last one opens again by itself, unless the person asked to choose.
  const [repo] = useState(() => parseRepo(query.get('repo') ?? (query.has('choose') ? '' : localStorage.getItem(LAST) ?? '')));
  return (
    <main className="mx-auto max-w-6xl px-5 py-8 text-[17px] leading-normal">
      {query.has('demo') ? <Demo /> : repo ? <Repository repo={repo} /> : (
        <div className="flex flex-col gap-6">
          <div>
            <h1 className="text-4xl font-extrabold">LC Boardroom</h1>
            <p className="mt-2 max-w-prose text-xl">Your LaneConductor tracks as an office: what needs you, room by room. The talking happens in Claude.</p>
          </div>
          {query.has('repo') && <Problem>Write the repository as owner/name.</Problem>}
          <Choose><SideLink href="/?demo">See a demo</SideLink></Choose>
          <Limits />
        </div>
      )}
    </main>
  );
}
