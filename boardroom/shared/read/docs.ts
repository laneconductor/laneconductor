import type { ProjectFile } from '../api.ts';
import type { Read } from './source.ts';

/** LaneConductor's standard files, with the names and the order its own board has. Meetings get these and nothing else of a project's folder. */
const FILES: [name: string, title: string][] = [
  ['product.md', 'Overview'],
  ['tech-stack.md', 'Tech stack'],
  ['workflow.md', 'Workflow'],
  ['quality-gate.md', 'Quality gate'],
  ['kpis.md', 'KPIs'],
  ['marketing.md', 'Marketing'],
  ['sales.md', 'Sales'],
  ['partnerships.md', 'Partnerships'],
  ['customers.md', 'Customers'],
  ['money-and-legal.md', 'Money and legal'],
  ['people.md', 'People'],
  ['product-guidelines.md', 'Guidelines'],
  ['design-language.md', 'Design'],
  ['user-stories.md', 'Stories'],
  ['deployment-stack.md', 'Deployment'],
];

export const isProjectFile = (name: string) => FILES.some(([n]) => n === name);

/** `text` is null when the file is not there. */
export const readFiles = (read: Read): Promise<ProjectFile[]> =>
  Promise.all(FILES.map(async ([name, title]) => ({ name, title, text: await read('conductor', name) })));

/** A track's own files, in the order they are read. */
const OF_A_TRACK: [name: string, title: string][] = [['plan.md', 'Plan'], ['spec.md', 'Spec'], ['test.md', 'Tests'], ['index.md', 'About']];

/** `folder` is the track's folder under conductor/tracks; the caller has checked that it is a plain name. */
export const readTrackFiles = (read: Read, folder: string): Promise<ProjectFile[]> =>
  Promise.all(OF_A_TRACK.map(async ([name, title]) => ({ name, title, text: await read('conductor', 'tracks', folder, name) })));
