import { useCallback, useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import type { FilesAnswer, ProjectAnswer } from '../../../shared/api.ts';
import { readFiles, readTrackFiles } from '../../../shared/read/docs.ts';
import { githubSource, NotSetUp, parseRepo, type GitHubSource, type Kept, type Repo } from '../../../shared/read/github.ts';
import { summarize } from '../../../shared/read/summary.ts';
import { ReadError } from '../../../shared/read/text.ts';
import type { Waiting } from '../../../shared/read/waiting.ts';
import type { Result } from '../api.ts';
import { AwayContext } from '../away.ts';
import { TrackFiles } from '../office/ReadPlan.tsx';
import { Copy, input, MainButton, Problem, SideButton, SideLink } from '../parts.tsx';
import { ProjectView } from '../ProjectView.tsx';
import { demoSource } from './demo.ts';
import { Install } from './Install.tsx';
import { browserKept, memoryKept } from './kept.ts';
import { addProject, hasHidden, myProjects, removeProject, syncProjects, type Synced } from './mine.ts';
import { Brand } from '../Brand.tsx';
import { Masthead } from './Masthead.tsx';
import { MyProjects } from './MyProjects.tsx';
import { NewerVersion } from './NewerVersion.tsx';
import { Repositories } from './Repositories.tsx';
import { Foot, Terms } from './Terms.tsx';
import { CHOSEN, forget, githubApp, hasRunOut, session, signIn, type App, type Session } from './signin.ts';

const LAST = 'boardroom-repository';
/** The demo is this project's own repository, which is public: real work, read as anyone reads it. */
const DEMO: Repo = { owner: 'laneconductor', name: 'laneconductor' };
/** Coming back to the page reads again, but not more often than this: GitHub allows 60 requests an hour. */
const AGAIN_AFTER_MS = 60_000;

const when = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

const messageFor = (error: unknown) => {
  if (error instanceof ReadError) return error.message;
  console.error(error);
  return 'This repository could not be read.';
};

let onDisk: Promise<Kept> | null = null;
/** What is read with a sign-in stays here: in the page, and gone with it. */
const inPage = memoryKept();

type Read = { source: GitHubSource; answer: ProjectAnswer };
const fromGitHub = (url: string, init?: RequestInit) => fetch(url, init);

async function readRepository(repo: Repo, signedIn: Session | null): Promise<Read> {
  const read = async (token?: string): Promise<Read> => {
    const kept = token ? inPage : await (onDisk ??= browserKept());
    const source = await githubSource(repo, { fetch: fromGitHub, kept, token });
    return { source, answer: await summarize({ name: repo.name }, source) };
  };
  if (!signedIn) return read();
  try {
    return await read(signedIn.token);
  } catch (error) {
    if (!(error instanceof ReadError) || error.code !== 'project_missing') throw error;
    // A public repository that the app is not installed on reads as it does without a sign-in.
    return read().catch(() => { throw error; });
  }
}

const addressOf = (name: string) => `/?repo=${name.split('/').map(encodeURIComponent).join('/')}`;
const openRepository = (name: string) => location.assign(addressOf(name));

/** Signing out starts a new page, so that nothing that was read stays. */
function signOut() {
  forget();
  location.assign('/?choose');
}

/** Above every page: the way to the active repositories, and to sign in or out. `back` is where a sign-in comes back to; none where the page has its own button. */
function Top({ app, signedIn, back, hasBrand }: { app: App | null; signedIn: Session | null; back: string | null; hasBrand: boolean }) {
  return (
    <header data-brand className="mb-6 flex flex-wrap items-center gap-x-6 gap-y-3">
      {hasBrand && <Brand href="/?choose" className="" />}
      <nav aria-label="Active repositories and sign-in" className="ml-auto flex flex-wrap items-center justify-end gap-x-5 gap-y-2">
        <a className="font-bold underline underline-offset-4" href="/?choose">Active repositories</a>
        {signedIn ? (
          <>
            <p>Signed in as <strong>{signedIn.login}</strong></p>
            <SideButton onClick={signOut}>Sign out</SideButton>
          </>
        ) : app && back && <SideButton onClick={() => void signIn(app, back)}>Sign in with GitHub</SideButton>}
      </nav>
    </header>
  );
}

/** What cannot be seen from GitHub, said where the person chooses. */
function Limits({ canSignIn }: { canSignIn: boolean }) {
  return (
    <ul className="max-w-prose list-disc space-y-1 pl-5 text-ink/80">
      {canSignIn ? (
        <>
          <li>Your browser reads the repository from GitHub itself. Its files never pass through a server of ours.</li>
          <li>Public repositories need no sign-in. Private ones need one, which only invited accounts have for now. It can only read, only the repositories you choose, and ends after 8 hours or when you close the tab.</li>
          <li>The board shows what is in the default branch. Signed in, you also see which branches wait to be merged.</li>
        </>
      ) : (
        <>
          <li>Your browser reads the repository from GitHub itself. Nothing passes through a server of ours.</li>
          <li>Only public repositories, and only what is in the default branch.</li>
        </>
      )}
      <li>Meetings held on your computer, and what its settings say (the goal, the rooms of tracks), are not shown.</li>
      <li>The board’s list shows only when the repository commits conductor/boardroom.md.</li>
      <li>{canSignIn ? 'Signed in, your active repositories are kept with your account, so that your other devices show the same ones. Signed out they are kept in this browser only.' : 'Your active repositories are kept in this browser: another computer or browser has its own.'}</li>
    </ul>
  );
}

const INSTALL = ['claude plugin marketplace add laneconductor/laneconductor', 'claude plugin install laneconductor@laneconductor'];

/** A repository shows here once LaneConductor has written its tracks into it. */
function Start() {
  return (
    <section aria-labelledby="start" className="max-w-prose">
      <h2 id="start" className="text-2xl font-extrabold">New to LaneConductor? Start here</h2>
      <p className="mt-2">LaneConductor is a plugin for Claude Code. It keeps your plans as files in your repository, and this page reads them.</p>
      <ol className="mt-3 list-decimal space-y-3 pl-6">
        <li>Install the plugin, in a terminal:
          {INSTALL.map((command) => (
            <div key={command} className="mt-2 flex flex-col items-start gap-2 rounded-xl bg-card px-4 py-3">
              <code className="break-all text-sm">{command}</code>
              <Copy small asIs text={command} label="Copy" done="Copied" name={`Copy the command ${command}`} />
            </div>
          ))}
        </li>
        <li>Open Claude Code in your repository and type <code>/laneconductor:setup</code>. For an empty folder, type <code>/laneconductor:new-project</code>.</li>
        <li>Commit and push the <code>conductor</code> folder. If setup kept your tracks out of git, tell Claude “commit my tracks”.</li>
        <li>Come back here and show your repository.</li>
      </ol>
      <p className="mt-3"><a className="underline underline-offset-4" href="https://github.com/laneconductor/laneconductor" target="_blank" rel="noreferrer">More about LaneConductor on GitHub</a></p>
    </section>
  );
}

/** Goes to the page of another repository, by its address, so that the link can be kept and shared. */
function Choose({ children, onAdd }: { children?: ReactNode; onAdd?: (name: string) => void }) {
  const [wrong, setWrong] = useState(false);
  const open = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const repo = parseRepo(String(new FormData(form).get('repository')));
    if (!repo) return setWrong(true);
    const name = `${repo.owner}/${repo.name}`;
    if ((event.nativeEvent as SubmitEvent).submitter?.getAttribute('value') !== 'add') return openRepository(name);
    onAdd?.(name);
    setWrong(false);
    form.reset();
  };
  return (
    <form onSubmit={open} className="flex max-w-xl flex-col gap-3">
      <label className="font-semibold">{session() ? 'Or any' : 'A public'} GitHub repository with LaneConductor tracks
        <input name="repository" required placeholder="owner/name" autoCapitalize="none" autoCorrect="off" spellCheck={false} className={`mt-1 font-normal ${input}`} />
      </label>
      {wrong && <Problem>Write it as owner/name, for example octocat/hello-world, or paste its GitHub address.</Problem>}
      <div className="flex flex-wrap gap-3"><MainButton type="submit">Show it</MainButton>{onAdd && <SideButton type="submit" value="add">Make active</SideButton>}{children}</div>
    </form>
  );
}

/** Reads a track's files from where the board was read. */
function useTrackFiles(source: GitHubSource | undefined) {
  return useCallback(async (id: string): Promise<Result<FilesAnswer>> => {
    try {
      return { state: 'ready', answer: { files: await readTrackFiles(source!.read, id) } };
    } catch (error) {
      return { state: 'problem', message: messageFor(error) };
    }
  }, [source]);
}

/** The made-up project: everything as for a repository, but no request leaves the page and its buttons open nothing. */
function Demo() {
  const [read, setRead] = useState<Read | null>(null);
  useEffect(() => {
    const source: GitHubSource = demoSource();
    void summarize({ name: 'Crumb and Copper' }, source).then((answer) => setRead({ source, answer }));
  }, []);
  const source = read?.source;
  const files = useCallback(async (): Promise<Result<FilesAnswer>> => ({ state: 'ready', answer: { files: await readFiles(source!.read) } }), [source]);
  const trackFiles = useTrackFiles(source);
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
      <TrackFiles.Provider value={trackFiles}>
        <ProjectView answer={read.answer} desk={null} problem={null} act={async () => null} readFiles={files} footer={footer} />
      </TrackFiles.Provider>
    </AwayContext.Provider>
  );
}

type Shown = { repo: Repo; app: App | null; signedIn: Session | null; onEnded: () => void; /** For a visitor: its buttons open nothing, and it is not remembered. */ isDemo?: boolean };

function Repository({ repo, app, signedIn, onEnded, isDemo = false }: Shown) {
  const name = `${repo.owner}/${repo.name}`;
  const [read, setRead] = useState<Read | null>(null);
  const [waiting, setWaiting] = useState<Waiting | null>(null);
  const [isUnchecked, setUnchecked] = useState(false);
  const [trouble, setTrouble] = useState<string | null>(null);
  const [lacks, setLacks] = useState<NotSetUp['lacks'] | null>(null);
  const [busy, setBusy] = useState(true);
  const askedAt = useRef(0);

  const again = useCallback(async () => {
    askedAt.current = Date.now();
    setBusy(true);
    try {
      const next = await readRepository(repo, signedIn);
      // Nothing changed: what is open on the page stays as it is.
      setRead((last) => (last && last.answer.stamp === next.answer.stamp ? { ...last, answer: { ...last.answer, readAt: next.answer.readAt } } : next));
      setTrouble(null);
      if (signedIn) sessionStorage.setItem(CHOSEN, name);
      else if (!isDemo) localStorage.setItem(LAST, name);
      // After the board, and without holding it up: branches can change while the default branch does not.
      void next.source.waiting?.().then(
        (found) => { setWaiting(found); setUnchecked(false); },
        (error: unknown) => { console.warn(error); setUnchecked(true); },
      );
    } catch (error) {
      if (error instanceof ReadError && error.code === 'signed_out') return onEnded();
      setTrouble(messageFor(error));
      setLacks(error instanceof NotSetUp ? error.lacks : null);
    }
    setBusy(false);
  }, [repo, name, signedIn, onEnded, isDemo]);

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
  const trackFiles = useTrackFiles(source);

  if (!read) {
    return trouble
      ? <div className="flex flex-col gap-5"><h1 className="break-words text-3xl font-extrabold">{name} {lacks === 'conductor' ? 'has no LaneConductor yet' : lacks === 'tracks' ? 'has no committed tracks yet' : 'could not be read'}</h1><Problem>{trouble}</Problem>
        {lacks === 'tracks' && <p className="max-w-prose">It has a <code>conductor</code> folder, but no tracks are committed in it. In Claude Code on your computer, say “commit my tracks”, then push: in a public repository they will be public. If there are none yet, type <code>/laneconductor:new</code>.</p>}
        {lacks && <div><SideButton onClick={() => void again()} disabled={busy}>{busy ? 'Reading…' : 'Try again'}</SideButton></div>}
        {lacks === 'conductor' && <Start />}
        <Choose>{isDemo && <SideLink href="/?demo=bakery">See a made-up bakery instead</SideLink>}</Choose></div>
      : <p role="status">Reading {name} from GitHub…</p>;
  }
  const footer = (
    <div className="flex flex-col items-start gap-3">
      <p className="text-ink/80">Read from {name} on <time dateTime={read.answer.readAt}>{when.format(new Date(read.answer.readAt))}</time>. It shows what is in the default branch.</p>
      {isUnchecked && <p className="text-ink/80">The branches that wait to be merged could not be checked.</p>}
      <div className="flex flex-wrap gap-3">
        <SideButton onClick={() => void again()} disabled={busy}>{busy ? 'Reading…' : 'Refresh'}</SideButton>
        <SideButton onClick={() => location.assign('/?choose')}>{isDemo ? 'Try it with your project' : 'Another repository'}</SideButton>
      </div>
    </div>
  );
  return (
    <AwayContext.Provider value={{ repo: isDemo ? null : name }}>
      {isDemo && (
        <div className="mb-6">
          <Masthead>
            <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-3">
              <SideLink main href="/?choose">Try it with your project</SideLink>
              <p className="min-w-0 grow basis-72"><strong>See how it works on LaneConductor’s own project</strong>, below, as it is on GitHub. Here the buttons only show what they would say to Claude.</p>
            </div>
          </Masthead>
        </div>
      )}
      {trouble && (
        <div role="alert" className="mb-6 rounded-2xl bg-lamp px-6 py-4 text-night">
          <p className="text-xl font-bold">What you see is old</p>
          <p className="mt-1">{trouble}</p>
        </div>
      )}
      <TrackFiles.Provider value={trackFiles}>
        <ProjectView answer={read.answer} desk={null} problem={null} act={async () => null} readFiles={files} footer={footer} waiting={waiting} />
      </TrackFiles.Provider>
    </AwayContext.Provider>
  );
}

/** The page where a person says which repository to show. */
function Choosing({ app, signedIn, isWrongName, onEnded }: { app: App | null; signedIn: Session | null; isWrongName: boolean; onEnded: () => void }) {
  const login = signedIn?.login ?? null;
  const [mine, setMine] = useState(() => myProjects(login));
  const [hadProjects] = useState(() => mine.length > 0);
  /** How the last exchange with the account's list went; none while the first is under way. */
  const [synced, setSynced] = useState<Synced | null>(null);
  const askedAt = useRef(0);
  const sync = useCallback(async () => {
    if (!signedIn) return;
    askedAt.current = Date.now();
    const result = await syncProjects(signedIn);
    if (result === 'signed_out') return onEnded();
    setSynced(result);
    setMine(myProjects(signedIn.login));
  }, [signedIn, onEnded]);

  useEffect(() => {
    setMine(myProjects(login));
    void sync();
    // Another device may have changed the account's list meanwhile.
    const onReturn = () => { if (!document.hidden && Date.now() - askedAt.current > AGAIN_AFTER_MS) void sync(); };
    document.addEventListener('visibilitychange', onReturn);
    return () => document.removeEventListener('visibilitychange', onReturn);
  }, [login, sync]);

  const add = (name: string) => { setMine(addProject(name, login)); void sync(); };
  const remove = (name: string) => { setMine(removeProject(name, login)); void sync(); };
  const isAsking = Boolean(signedIn) && synced === null;
  return (
    <div className="flex flex-col gap-6">
      <Masthead withOffice isBack={Boolean(signedIn) || hadProjects} />
      {isWrongName && <Problem>Write the repository as owner/name.</Problem>}
      <MyProjects list={mine} isHiding={hasHidden(login)} isAsking={isAsking} synced={synced} onOpen={openRepository} onRemove={remove} />
      <Install />
      {/* Only when the account's list is known: it opens by itself when nothing is active, and not otherwise. */}
      {app && signedIn && !isAsking && <Repositories app={app} session={signedIn} mine={mine} onOpen={openRepository} onAdd={add} onEnded={onEnded} />}
      <Choose onAdd={add}><SideLink href="/?demo">See a demo</SideLink></Choose>
      <Start />
      <Limits canSignIn={Boolean(app)} />
    </div>
  );
}

export function OnlineApp({ problem = null }: { /** Why a sign-in that just ended did not work. */ problem?: string | null }) {
  const query = new URLSearchParams(location.search);
  const app = githubApp();
  const [signedIn, setSignedIn] = useState(session);
  const [hasEnded, setEnded] = useState(hasRunOut);
  const onEnded = useCallback(() => { forget(); setSignedIn(null); setEnded(true); }, []);
  // Settled when the page opens: removing the last project there does not send the person elsewhere.
  const [{ repo, isChoosing }] = useState(() => {
    const asked = query.get('repo');
    const login = session()?.login ?? null;
    // Without a repository in the address, the active repositories open when there are any, also ones that wait for a sign-in.
    const chooses = asked === null && (query.has('choose') || myProjects(login).length > 0 || hasHidden(login));
    return { repo: chooses ? null : parseRepo(asked ?? sessionStorage.getItem(CHOSEN) ?? localStorage.getItem(LAST) ?? ''), isChoosing: chooses };
  });

  // A first visit has nothing of its own to show, so it shows how the office works.
  const isFirstVisit = !repo && !isChoosing && !signedIn && !query.has('repo');

  // Said once: what ran out is forgotten, so that the page's links lead on.
  const saysEnded = hasEnded && !query.has('terms');
  useEffect(() => { if (saysEnded) forget(); }, [saysEnded]);

  // The browser can bring back a page as it was, signed in, after a sign-out.
  useEffect(() => {
    const onShow = (event: PageTransitionEvent) => { if (event.persisted && signedIn && !session()) location.reload(); };
    window.addEventListener('pageshow', onShow);
    return () => window.removeEventListener('pageshow', onShow);
  }, [signedIn]);

  // These pages show the logo in their masthead; every other one gets it at the top.
  const showsMasthead = !query.has('terms') && !hasEnded && query.get('demo') !== 'bakery' && (query.has('demo') || !repo);
  // A sign-in from a repository's page comes back to it; from any other it lands on the active repositories.
  const isOnRepository = repo && !query.has('terms') && !query.has('demo');
  const back = saysEnded ? null : isOnRepository ? addressOf(`${repo.owner}/${repo.name}`) : '/?choose';

  return (
    <main className="mx-auto max-w-6xl px-5 py-8 text-[17px] leading-normal">
      <Top app={app} signedIn={signedIn} back={back} hasBrand={!showsMasthead} />
      {problem && <div className="mb-5"><Problem>{problem}</Problem></div>}
      {query.has('terms') ? <Terms /> : hasEnded ? (
        <div className="flex flex-col items-start gap-4">
          <h1 className="text-3xl font-extrabold">Your sign-in has ended</h1>
          <p className="max-w-prose">It lasts 8 hours. Sign in again to come back to where you were.</p>
          <div className="flex flex-wrap gap-3">
            {app && <MainButton onClick={() => void signIn(app, repo ? addressOf(`${repo.owner}/${repo.name}`) : '/?choose')}>Sign in with GitHub</MainButton>}
            <SideButton onClick={signOut}>Continue without signing in</SideButton>
          </div>
        </div>
      ) : query.get('demo') === 'bakery' ? <Demo /> : query.has('demo') || isFirstVisit ? <Repository repo={DEMO} app={null} signedIn={null} onEnded={onEnded} isDemo /> : repo ? <Repository repo={repo} app={app} signedIn={signedIn} onEnded={onEnded} /> : <Choosing app={app} signedIn={signedIn} isWrongName={query.has('repo')} onEnded={onEnded} />}
      <Foot />
      <NewerVersion />
    </main>
  );
}
