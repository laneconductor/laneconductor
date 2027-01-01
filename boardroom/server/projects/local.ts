import type { Read, Source } from '../../shared/read/source.ts';
import { openTracks, summarize } from '../../shared/read/summary.ts';
import type { Project } from '../config.ts';
import { readBoard } from './board.ts';
import { readText } from './text.ts';
import { stampOf } from './watch.ts';

/** Reads the files of one project folder. */
export const readerOf = (project: string): Read => (...parts) => readText(project, ...parts);

type Options = { timeoutMs?: number };

export const localSource = (folder: string, boardScript: string, { timeoutMs }: Options = {}): Source => ({
  folder,
  read: readerOf(folder),
  board: () => readBoard(folder, boardScript, timeoutMs),
  stamp: () => stampOf(folder),
});

export const readProject = (project: Project, boardScript: string, options?: Options) => summarize(project, localSource(project.path, boardScript, options));

export const readOpenTracks = (project: Project, boardScript: string, options?: Options) => openTracks(localSource(project.path, boardScript, options));
