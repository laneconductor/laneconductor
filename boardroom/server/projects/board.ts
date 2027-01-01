import { execFile } from 'node:child_process';
import fs from 'node:fs/promises';
import path from 'node:path';
import { promisify } from 'node:util';
import { parseBoard, type Board } from '../../shared/read/board.ts';
import { ReadError } from '../../shared/read/text.ts';

const run = promisify(execFile);

/** Runs LaneConductor's board script, which only reads, and checks what it printed. */
export async function readBoard(project: string, boardScript: string, timeoutMs = 10_000): Promise<Board> {
  // For a folder it cannot open the script reports zero tracks, so look first.
  try {
    await fs.readdir(path.join(project, 'conductor', 'tracks'));
  } catch (cause) {
    if (['ENOENT', 'ENOTDIR'].includes((cause as NodeJS.ErrnoException).code ?? '')) {
      throw new ReadError('project_missing', 'The project folder, or its tracks, could not be found. Check "projects" in the settings file.');
    }
    throw new ReadError('file_unreadable', 'The folder conductor/tracks of this project could not be opened. Check that you may read it.', cause);
  }
  const script = await fs.stat(boardScript).catch(() => null);
  if (!script?.isFile()) {
    throw new ReadError('script_missing', 'LaneConductor’s board script could not be found. Check "boardScript" in the settings file.');
  }
  try {
    const { stdout } = await run(process.execPath, [boardScript, '--repo', project], {
      timeout: timeoutMs, killSignal: 'SIGKILL', maxBuffer: 16 * 1024 * 1024, windowsHide: true,
    });
    return parseBoard(stdout);
  } catch (cause) {
    throw new ReadError('script_failed', 'LaneConductor’s board script did not give a usable answer. The terminal says more.', cause);
  }
}
