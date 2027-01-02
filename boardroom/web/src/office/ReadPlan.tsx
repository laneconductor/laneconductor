import { createContext, useContext, useRef, useState } from 'react';
import type { FilesAnswer, ProjectFile } from '../../../shared/api.ts';
import { messageOf, type Result } from '../api.ts';
import { Problem, SideButton, SmallButton } from '../parts.tsx';
import { Doc } from './Doc.tsx';

/** Reads the files of one track, by the name of its folder. */
export const TrackFiles = createContext<((id: string) => Promise<Result<FilesAnswer>>) | null>(null);

/** Opens a track's own files to read: its plan, what it has to do, and how that is checked. */
export function ReadPlan({ id, number, title }: { id: string; number: number; title: string }) {
  const read = useContext(TrackFiles);
  const dialog = useRef<HTMLDialogElement>(null);
  const [files, setFiles] = useState<ProjectFile[] | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [picked, setPicked] = useState('index.md');
  // Nothing of it is on the page while it is closed, so its title is not found beside the card's.
  const [isOpen, setOpen] = useState(false);
  if (!read) return null;

  const open = () => {
    setOpen(true);
    dialog.current?.showModal();
    void read(id).then((r) => {
      if (r.state === 'ready') setFiles(r.answer.files);
      setProblem(messageOf(r));
    });
  };
  const there = files?.filter((f) => f.text !== null) ?? [];
  const shown = there.find((f) => f.name === picked) ?? there[0];
  return (
    <>
      <SmallButton onClick={open} aria-haspopup="dialog" aria-label={`Read the plan of track ${number}`}>Read the plan</SmallButton>
      <dialog
        ref={dialog}
        onClose={() => setOpen(false)}
        aria-label={`Track ${number}, ${title}`}
        // A click beside the panel lands on the dialog itself.
        onClick={(e) => { if (e.target === e.currentTarget) e.currentTarget.close(); }}
        className="m-auto max-h-[92dvh] w-[min(52rem,calc(100vw-1.5rem))] overflow-y-auto rounded-2xl bg-card p-0 text-left text-base text-ink backdrop:bg-night/60"
      >
        {isOpen && (
          <>
            <div className="sticky top-0 flex flex-col gap-3 bg-card px-5 pb-3 pt-5 sm:px-8">
              <div className="flex items-start justify-between gap-3">
                <h2 className="min-w-0 break-words text-lg font-extrabold sm:text-2xl" dir="auto"><span className="tabular-nums">{number}</span> {title}</h2>
                <SideButton onClick={() => dialog.current?.close()}>Close</SideButton>
              </div>
              {there.length > 1 && (
                <div className="flex flex-wrap gap-2">
                  {there.map((f) => (
                    <button key={f.name} type="button" aria-pressed={f === shown} onClick={() => setPicked(f.name)}
                      className={`rounded-lg border-2 border-ink px-3 py-1 font-semibold focus-visible:outline focus-visible:outline-4 focus-visible:outline-lamp ${f === shown ? 'bg-ink text-card' : ''}`}>{f.title}</button>
                  ))}
                </div>
              )}
            </div>
            <div className="px-5 pb-6 sm:px-8">
              <Problem>{problem}</Problem>
              {!files && !problem && <p role="status">Reading…</p>}
              {files && !shown && <p>This track has no plan, spec or tests yet.</p>}
              {shown && <Doc text={shown.text!} />}
            </div>
          </>
        )}
      </dialog>
    </>
  );
}
