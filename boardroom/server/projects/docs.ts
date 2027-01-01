import type { ProjectFile } from '../../shared/api.ts';
import { readText } from './text.ts';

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
export const readFiles = (project: string): Promise<ProjectFile[]> =>
  Promise.all(FILES.map(async ([name, title]) => ({ name, title, text: await readText(project, 'conductor', name) })));
