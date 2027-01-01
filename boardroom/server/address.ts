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

/** The address of the last start, or null when there is none that can be used. */
async function readAddress(file: string): Promise<Address | null> {
  try {
    const { port, key } = JSON.parse(await fs.readFile(file, 'utf8'));
    return Number.isInteger(port) && port >= 1024 && port <= 65_535 && typeof key === 'string' && /^[\w-]{43}$/.test(key) ? { port, key } : null;
  } catch {
    return null;
  }
}

/**
 * Starts the server at the same address as the last time, so that a bookmark goes on working. When another program has the port,
 * a bookmark may have given the kept key to that program. So this start gets another port and a new key, and the kept key is never
 * used again: the usual port gets the new one.
 */
export async function listenAtSameAddress(file: string, create: (key: string) => http.Server): Promise<Address & { isUsual: boolean }> {
  const kept = await readAddress(file);
  if (kept) {
    try {
      await listen(create(kept.key), kept.port);
      return { ...kept, isUsual: true };
    } catch (error) {
      if (!isTaken(error)) throw error;
    }
  }
  const key = newKey();
  for (let tries = 1; ; tries++) {
    try {
      const port = await listen(create(key), randomInt(LOWEST, HIGHEST));
      await replaceFile(file, { port: kept?.port ?? port, key });
      return { port, key, isUsual: !kept };
    } catch (error) {
      if (!isTaken(error) || tries === 20) throw error;
    }
  }
}
