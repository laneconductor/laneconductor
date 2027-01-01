import type { ReadErrorCode } from '../api.ts';

/** A reason the project could not be read. The message is shown to the person, so it holds no program output and names only files of the project. */
export class ReadError extends Error {
  readonly code: ReadErrorCode;
  constructor(code: ReadErrorCode, message: string, cause?: unknown) {
    super(message, { cause });
    this.code = code;
  }
}

/** Characters that nobody sees on a page or in a text box, and that Claude would still read. */
const UNSEEN = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F-\u009F\u00AD\u180E\u200B\u202A-\u202E\u2060-\u2064\u206A-\u206F\uFEFF\uFFF9-\uFFFB\u{E0000}-\u{E007F}\u{E0100}-\u{E01EF}]/gu;

/** As much of a file as is read. Far more than any file of a project needs. */
export const LONGEST_READ = 256 * 1024;

/**
 * Text of a project as it may be used: without unseen characters, and without runs of spaces or empty lines so long that
 * reading them would hold the server up, and with one kind of line ending. Hebrew, emoji and indented text stay as they are.
 */
export const clean = (text: string): string =>
  text.replace(UNSEEN, '').replace(/\r\n?/g, '\n').replace(/[^\S\n]{100,}/g, ' ').replace(/(?:\n[^\S\n]*){20,}(?=\n)/g, '\n');
