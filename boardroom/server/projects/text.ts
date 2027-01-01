import fs from 'node:fs/promises';
import path from 'node:path';
import { clean, LONGEST_READ, ReadError } from '../../shared/read/text.ts';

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
