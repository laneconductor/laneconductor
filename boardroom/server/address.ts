import { randomBytes, randomInt } from 'node:crypto';
import fs from 'node:fs/promises';
import type http from 'node:http';
import { replaceFile } from './files.ts';
import { listen } from './http.ts';

type Address = { port: number; key: string };

/** Below the ports that systems hand out by themselves, so that another program rarely sits on it at the next start. */
const LOWEST = 20_000;
const HIGHEST = 30_000;

const newKey = () => randomBytes(32).toString('base64url');
const isTaken = (error: unknown) => ['EADDRINUSE', 'EACCES'].includes((error as NodeJS.ErrnoException).code ?? '');

/** The port of the last start, or null when there is none that can be used. */
async function readPort(file: string): Promise<number | null> {
  try {
    const { port } = JSON.parse(await fs.readFile(file, 'utf8'));
    return Number.isInteger(port) && port >= 1024 && port <= 65_535 ? port : null;
  } catch {
    return null;
  }
}

/**
 * Starts the server at the same port as the last time, with a key of its own. The same port keeps the page at one place in the
 * browser, so a bookmark works once the new key has been given to that browser. A key is never written down and never used twice:
 * one that another program got hold of while the server was off opens nothing at the next start.
 */
export async function listenAtSamePort(file: string, create: (key: string) => http.Server): Promise<Address & { isUsual: boolean }> {
  const usual = await readPort(file);
  const key = newKey();
  for (let tries = usual ? 0 : 1; ; tries++) {
    try {
      const port = await listen(create(key), tries === 0 ? usual! : randomInt(LOWEST, HIGHEST));
      await replaceFile(file, { port: usual ?? port });
      return { port, key, isUsual: !usual || port === usual };
    } catch (error) {
      if (!isTaken(error) || tries === 20) throw error;
    }
  }
}
