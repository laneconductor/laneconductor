import { timingSafeEqual } from 'node:crypto';
import type { IncomingMessage } from 'node:http';
import { KEY_HEADER } from '../shared/api.ts';

export type Refusal = { status: 401 | 403 | 405; code: string; message: string };

function sameKey(given: unknown, key: string): boolean {
  if (typeof given !== 'string') return false;
  const a = Buffer.from(given);
  const b = Buffer.from(key);
  return a.length === b.length && timingSafeEqual(a, b);
}

/** Decides whether a request may be answered. Every request passes here first; the order is the one in the track's spec. */
export function refuse(req: IncomingMessage, { port, key, isApi }: { port: number; key: string; isApi: boolean }): Refusal | null {
  const { host, origin } = req.headers;
  if (host !== `127.0.0.1:${port}`) return { status: 403, code: 'wrong_host', message: 'This address is not allowed.' };
  if (origin !== undefined && origin !== `http://127.0.0.1:${port}`) return { status: 403, code: 'wrong_origin', message: 'Another page may not ask for this.' };
  const isPost = isApi && req.method === 'POST';
  if (req.method !== 'GET' && !isPost) return { status: 405, code: 'wrong_method', message: 'This is not possible here.' };
  // A browser always names the page a POST comes from, so one without it did not come from this page.
  if (isPost && origin === undefined) return { status: 403, code: 'wrong_origin', message: 'Another page may not ask for this.' };
  if (isApi && !sameKey(req.headers[KEY_HEADER], key)) return { status: 401, code: 'wrong_key', message: 'The key is missing or old.' };
  return null;
}
