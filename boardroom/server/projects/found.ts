import fs from 'node:fs/promises';
import path from 'node:path';
import type { Project } from '../config.ts';
import { clean } from '../../shared/read/text.ts';

const hasTracks = async (folder: string) =>
  (await fs.stat(path.join(folder, 'conductor', 'tracks')).catch(() => null))?.isDirectory() ?? false;

/**
 * What can be added: projects taken off the list earlier, with their settings, and folders with tracks beside the known ones.
 * Only these can be, so a request never names a path.
 */
export async function findProjects({ projects, removed = [] }: { projects: Project[]; removed?: Project[] }): Promise<Project[]> {
  const known = new Set([...projects, ...removed].map((p) => path.resolve(p.path)));
  const parents = [...new Set([...known].map((p) => path.dirname(p)))];
  const beside = await Promise.all(parents.map(async (parent) => {
    const entries = await fs.readdir(parent, { withFileTypes: true }).catch(() => []);
    return entries.filter((e) => e.isDirectory() && !e.name.startsWith('.') && clean(e.name) === e.name && !/[\r\n\t]/.test(e.name)).map((e): Project => ({ name: e.name, path: path.join(parent, e.name) }));
  }));
  const candidates = [...removed, ...beside.flat().filter((p) => !known.has(p.path))];
  const isThere = await Promise.all(candidates.map((p) => hasTracks(p.path)));

  // A name must tell one project, so the first one with a name keeps it.
  const taken = new Set(projects.map((p) => p.name));
  const found = candidates.filter((p, i) => isThere[i] && !taken.has(p.name) && taken.add(p.name));
  return found.sort((a, b) => a.name.localeCompare(b.name));
}
