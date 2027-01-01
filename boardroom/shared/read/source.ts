import type { Room } from '../api.ts';
import type { Board } from './board.ts';

/** The text of a file of a project, cleaned, or null when it is not there. */
export type Read = (...parts: string[]) => Promise<string | null>;

/** Where a project's files come from: a folder on this computer, or a repository on GitHub. */
export type Source = {
  /** Names the project to Claude: a folder, or "owner/name". */
  folder: string;
  read: Read;
  board: () => Promise<Board>;
  /** Another text whenever the files changed. */
  stamp: () => Promise<string>;
};

export type ProjectSettings = {
  name: string;
  /** What the project is about now. A track serves it when its goal line starts with the id. */
  goal?: { id: string; text: string };
  /** The room of a track, by number, where its type does not tell. */
  rooms?: Record<string, Room>;
};
