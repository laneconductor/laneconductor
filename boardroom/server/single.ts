import { createHash } from 'node:crypto';
import { rmSync } from 'node:fs';
import fs from 'node:fs/promises';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { ConfigError } from './config.ts';

/** Two servers on one settings file would write over each other's meetings, so the second one stops. A crash leaves nothing locked. */
export async function beTheOnlyOne(settings: string): Promise<void> {
  const id = `lc-boardroom-${createHash('sha256').update(path.resolve(settings)).digest('hex').slice(0, 16)}`;
  const isWindows = process.platform === 'win32';
  // A folder that others of the computer cannot write into. On a Mac the temporary folder is one; elsewhere it is shared.
  const own = process.env.XDG_RUNTIME_DIR || (process.platform === 'darwin' ? os.tmpdir() : path.dirname(settings));
  const name = isWindows ? `\\\\.\\pipe\\${id}` : path.join(own, `${id}.sock`);
  const hold = () => new Promise<boolean>((resolve, reject) => {
    const lock = net.createServer((socket) => socket.destroy());
    lock.once('error', (e: NodeJS.ErrnoException) => { if (e.code === 'EADDRINUSE') resolve(false); else reject(e); });
    lock.listen(name, () => {
      lock.unref();
      if (!isWindows) process.on('exit', () => rmSync(name, { force: true }));
      resolve(true);
    });
  });
  const isAnswered = (at: string) => new Promise<boolean>((resolve) => {
    const socket = net.connect(at, () => { socket.destroy(); resolve(true); });
    socket.on('error', () => resolve(false));
  });
  if (await hold()) return;
  if (!await isAnswered(name)) {
    // Left behind by a server that is gone. It is moved aside first, because another one that starts now may have put its own there.
    const aside = `${name}.${process.pid}`;
    await fs.rename(name, aside).catch(() => {});
    if (await isAnswered(aside)) await fs.rename(aside, name);
    else {
      await fs.rm(aside, { force: true });
      if (await hold()) return;
    }
  }
  throw new ConfigError('LC Boardroom is already running. Use the page it opened, or stop it first with Ctrl+C in its terminal.');
}
