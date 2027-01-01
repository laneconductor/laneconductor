import { useState } from 'react';
import { changeProjects } from '../api.ts';
import { input, Problem, SideButton } from '../parts.tsx';

const linkTo = (name: string) => `?${new URLSearchParams({ project: name })}`;

/** The projects to switch between, and a panel to add or remove one. */
export function Projects({ boardroomKey, projects, found, current }: { boardroomKey: string; projects: string[]; found: string[]; current: string }) {
  const [open, setOpen] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const change = async (action: 'add' | 'remove', name: string) => {
    const result = await changeProjects(boardroomKey, action, name);
    if (result.state === 'ready') window.location.assign(linkTo(action === 'add' ? name : result.answer.projects[0]!));
    else setProblem(result.state === 'problem' ? result.message : 'This page does not have the right key. Open the whole address that the terminal shows.');
  };
  return (
    // Not in a meeting: that is one place, with one way back to the office.
    <div className="mb-6 [main:has([data-meeting])_&]:hidden">
      <div className="flex flex-wrap gap-2">
        <nav aria-label="Projects" className="flex flex-wrap gap-2">
          {projects.map((name) => (
            <a
              key={name}
              href={linkTo(name)}
              aria-current={name === current ? 'page' : undefined}
              className="rounded-full border-2 border-ink px-4 py-1.5 font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink aria-[current=page]:bg-ink aria-[current=page]:text-card"
            >
              {name}
            </a>
          ))}
        </nav>
        <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="rounded-full px-4 py-1.5 font-semibold underline underline-offset-4 focus-visible:outline focus-visible:outline-2 focus-visible:outline-ink">
          Add or remove
        </button>
      </div>
      {open && (
        <section aria-label="Add or remove projects" className="mt-4 flex flex-col gap-4 rounded-2xl bg-card p-6 sm:px-8">
          <div>
            <h2 className="text-xl font-extrabold">Add a project</h2>
            <p className="mt-1">{found.length > 0 ? 'These folders beside your projects have LaneConductor tracks.' : 'No other folder beside your projects has LaneConductor tracks.'}</p>
            {found.length > 0 && (
              <form
                onSubmit={(e) => { e.preventDefault(); void change('add', String(new FormData(e.currentTarget).get('folder'))); }}
                className="mt-3 flex flex-wrap gap-3"
              >
                <select name="folder" aria-label="Folder" className={`max-w-sm ${input}`}>
                  {found.map((name) => <option key={name}>{name}</option>)}
                </select>
                <SideButton type="submit">Add it</SideButton>
              </form>
            )}
          </div>
          {projects.length > 1 && (
            <div>
              <h2 className="text-xl font-extrabold">Remove {current}</h2>
              <p className="mt-1">It only leaves this list. Its folder stays as it is.</p>
              <div className="mt-3"><SideButton onClick={() => change('remove', current)}>Remove {current} from the list</SideButton></div>
            </div>
          )}
          <Problem>{problem}</Problem>
        </section>
      )}
    </div>
  );
}
