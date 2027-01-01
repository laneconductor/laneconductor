import { boardFromFiles } from '../../../connector/src/board-input.mjs';
import { parseBoard } from './board.ts';
import type { Source } from './source.ts';
import { clean, ReadError } from './text.ts';

/** A file of a project that is not a folder on this computer. A link is a file that says where another one is. */
export type File = { sha: string; isLink: boolean };

type Tree = {
  folder: string;
  /** The name its board is made under. */
  project: string;
  /** By path from the project's root. */
  files: Map<string, File>;
  /** The names of the folders under conductor/tracks. */
  folders: string[];
  textOf: (path: string, file: File) => Promise<string>;
  stamp: () => Promise<string>;
  now: () => number;
};

/** The readers' view of a list of files: from GitHub, or the demo's. */
export function treeSource({ folder, project, files, folders, textOf, stamp, now }: Tree): Source {
  return {
    folder,
    stamp,
    read: async (...parts) => {
      const path = parts.join('/');
      const file = files.get(path);
      if (!file) return null;
      if (file.isLink) throw new ReadError('file_unreadable', `${path} of this project is a link to another place, so the Boardroom does not read it. Put the file itself there.`);
      return clean(await textOf(path, file));
    },
    board: async () => {
      try {
        const { board } = await boardFromFiles({
          read: async (path) => {
            const file = files.get(path);
            return file && !file.isLink ? { content: await textOf(path, file), sha: file.sha } : null;
          },
          folders,
          generatedAt: new Date(now()).toISOString(),
          project,
        });
        return parseBoard(JSON.stringify(board));
      } catch (cause) {
        if (cause instanceof ReadError) throw cause;
        throw new ReadError('script_failed', 'The tracks of this project could not be made into a board.', cause);
      }
    },
  };
}
