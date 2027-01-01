import { useEffect, useState } from 'react';
import type { ProjectFile } from '../../../shared/api.ts';
import { messageOf, readProjectFiles } from '../api.ts';
import { FileList, Fold, Problem } from '../parts.tsx';

/** LaneConductor's files about the project: what every expert knows in a meeting. */
export function ProjectFiles({ boardroomKey, project, stamp }: { boardroomKey: string; project: string; stamp: string }) {
  const [files, setFiles] = useState<ProjectFile[]>([]);
  const [problem, setProblem] = useState<string | null>(null);
  useEffect(() => {
    let current = true;
    void readProjectFiles(boardroomKey, project).then((r) => {
      if (!current) return;
      if (r.state === 'ready') setFiles(r.answer.files);
      setProblem(messageOf(r));
    });
    return () => { current = false; };
  }, [boardroomKey, project, stamp]);

  const missing = files.filter((f) => f.text === null).map((f) => f.name);
  return (
    <section aria-label="Project files">
      <Fold title="Project files">
      <p className="mt-1">LaneConductor keeps these about {project}. Everyone in a meeting knows them.</p>
      <Problem>{problem}</Problem>
      <div className="mt-3 rounded-2xl bg-card px-6 sm:px-8"><FileList files={files} /></div>
      {missing.length > 0 && <p className="mt-3">Not there yet: {missing.join(', ')}.</p>}
      </Fold>
    </section>
  );
}
