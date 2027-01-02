import { useCallback, useEffect, useState, type ReactNode } from 'react';
import type { ProjectAnswer } from '../../shared/api.ts';
import { Brand } from './Brand.tsx';
import { messageOf, readPage, readProjectFiles, readStamp, readTrack, type Page } from './api.ts';
import { Projects } from './desk/Projects.tsx';
import { useDesk } from './desk/useDesk.ts';
import { TrackFiles } from './office/ReadPlan.tsx';
import { ProjectView } from './ProjectView.tsx';

const when = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });

function Message({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div role="alert">
      <h1 className="text-3xl font-extrabold">{title}</h1>
      <p className="mt-2 max-w-prose">{children}</p>
    </div>
  );
}

const LOOK_EVERY_MS = 3000;
/** When files go on changing, for example because several agents are at work, the page does not wait for quiet any longer. */
const LONGEST_WAIT_MS = 10_000;

/**
 * Looks whether the project's files have changed, and calls `readAgain` when they are quiet again. Not while the page is hidden.
 * Gives why it cannot see the project any more, and the version of what the Boardroom itself keeps. `stamp` is null while the project could not be read.
 */
function useChanges(key: string | null, project: string | null, stamp: string | null, readAgain: () => Promise<string | null>) {
  const [trouble, setTrouble] = useState<string | null>(null);
  const [desk, setDesk] = useState(0);
  useEffect(() => {
    if (!key || project === null) return;
    let current = true;
    let last = stamp;
    let changedAt: number | null = null;
    let busy = false;
    const look = async () => {
      if (document.hidden || busy) return;
      busy = true;
      const seen = await readStamp(key, project);
      let message = messageOf(seen);
      if (current && seen.state === 'ready') {
        const now = seen.answer.stamp;
        setDesk(seen.answer.desk);
        if (now !== stamp) {
          changedAt ??= Date.now();
          if (now === last || Date.now() - changedAt > LONGEST_WAIT_MS) message = await readAgain();
        }
        last = now;
      }
      busy = false;
      if (current) setTrouble(message);
    };
    const timer = setInterval(look, LOOK_EVERY_MS);
    document.addEventListener('visibilitychange', look);
    return () => { current = false; setTrouble(null); clearInterval(timer); document.removeEventListener('visibilitychange', look); };
  }, [key, project, stamp, readAgain]);
  return { trouble, desk };
}

function Project({ answer, boardroomKey, version }: { answer: ProjectAnswer; boardroomKey: string; /** Of what the Boardroom keeps. */ version: number }) {
  const { project, stamp, readAt } = answer;
  const { desk, problem, act } = useDesk(boardroomKey, project, `${stamp} ${version}`);
  const readFiles = useCallback(() => readProjectFiles(boardroomKey, project), [boardroomKey, project]);
  const trackFiles = useCallback((id: string) => readTrack(boardroomKey, project, id), [boardroomKey, project]);
  const footer = (
    <p className="text-ink/80">
      Read on <time dateTime={readAt}>{when.format(new Date(readAt))}</time>. It reads again by itself when the project’s files change.
    </p>
  );
  return (
    <TrackFiles.Provider value={trackFiles}>
      <ProjectView answer={answer} desk={desk} problem={problem} act={act} readFiles={readFiles} footer={footer} />
    </TrackFiles.Provider>
  );
}

export function App({ boardroomKey, wanted }: { boardroomKey: string | null; wanted: string | null }) {
  const [page, setPage] = useState<Page | null>(null);

  useEffect(() => {
    let current = true;
    readPage(boardroomKey, wanted).then((p) => { if (current) setPage(p); });
    return () => { current = false; };
  }, [boardroomKey, wanted]);

  const result = page?.result;
  const readAgain = useCallback(async () => {
    // When it fails, what was read before stays, with a message above it.
    const p = await readPage(boardroomKey, wanted);
    if (p.result.state === 'ready') setPage(p);
    return messageOf(p.result);
  }, [boardroomKey, wanted]);
  const { trouble, desk } = useChanges(boardroomKey, page?.current ?? null, result?.state === 'ready' ? result.answer.stamp : null, readAgain);

  return (
    <main className="mx-auto max-w-6xl px-5 py-8 text-[17px] leading-normal">
      <Brand />
      {!page && <p role="status">Reading the tracks…</p>}
      {page?.current && boardroomKey && <Projects boardroomKey={boardroomKey} projects={page.projects} found={page.found} current={page.current} />}
      {result?.state === 'ready' && trouble && (
        <div role="alert" className="mb-6 rounded-2xl bg-lamp px-6 py-4 text-night">
          <p className="text-xl font-bold">What you see is old, from {when.format(new Date(result.answer.readAt))}</p>
          <p className="mt-1">{trouble}</p>
        </div>
      )}
      {result?.state === 'ready' && boardroomKey && <Project answer={result.answer} boardroomKey={boardroomKey} version={desk} />}
      {result?.state === 'no-key' && (
        <Message title="Open the Boardroom from its own address">
          This page needs the full address that <code>npm start</code> printed in the terminal. Open that once, and this browser remembers it.
        </Message>
      )}
      {result?.state === 'problem' && (
        <Message title={page?.current ? `${page.current} could not be read` : 'The tracks could not be read'}>{result.message}</Message>
      )}
    </main>
  );
}
