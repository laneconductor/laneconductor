import fs from 'node:fs/promises';
import path from 'node:path';
import { ReadError } from './board.ts';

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

/** The start of an ordinary file. Anything else, such as a pipe that nobody writes into, would never end. */
export async function readStart(file: string): Promise<string> {
  if (!(await fs.stat(file)).isFile()) throw new Error('not an ordinary file');
  const handle = await fs.open(file, 'r');
  try {
    const buffer = Buffer.alloc(Math.min((await handle.stat()).size, LONGEST_READ));
    const { bytesRead } = await handle.read(buffer, 0, buffer.length, 0);
    return clean(buffer.toString('utf8', 0, bytesRead));
  } finally {
    await handle.close();
  }
}

/** The text of a file in a project, or null when it is not there. A link is refused: it could lead to anything on this computer. */
export async function readText(project: string, ...parts: string[]): Promise<string | null> {
  const name = parts.join('/');
  let isItself: boolean;
  try {
    const [root, file] = await Promise.all([fs.realpath(project), fs.realpath(path.join(project, ...parts))]);
    isItself = file === path.join(root, ...parts);
    if (isItself) return await readStart(file);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return null;
    throw new ReadError('file_unreadable', `The file ${name} of this project could not be opened. It has to be an ordinary file that you may read.`, error);
  }
  throw new ReadError('file_unreadable', `${name} of this project is a link to another place, so the Boardroom does not read it. Put the file itself there.`);
}
