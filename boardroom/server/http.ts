import fs from 'node:fs/promises';
import http from 'node:http';
import type { AddressInfo } from 'node:net';
import path from 'node:path';
import type { ErrorAnswer, ReadErrorCode } from '../shared/api.ts';
import { refuse } from './guard.ts';
import { ReadError } from '../shared/read/text.ts';

const HEADERS = {
  'Cache-Control': 'no-store',
  'Content-Security-Policy': "default-src 'none'; script-src 'self'; style-src 'self'; font-src 'self'; img-src 'self'; connect-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
  'Referrer-Policy': 'no-referrer',
  'X-Content-Type-Options': 'nosniff',
};

const STATUS: Record<ReadErrorCode, number> = { project_missing: 503, script_missing: 503, script_failed: 502, file_unreadable: 503, github_failed: 502, github_limit: 429, signed_out: 401 };

const MIME: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.woff2': 'font/woff2',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.webp': 'image/webp',
};

/** Something the person can understand and act on; the message is shown on the page. */
export class AppError extends Error {
  readonly status: number;
  readonly code: string;
  constructor(status: number, code: string, message: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

/** The fixed set of things the page can ask for, by method and path. The input is the query of a GET or the JSON body of a POST. */
export type Routes = Record<string, (input: Record<string, unknown>) => Promise<object>>;

type Options = { key: string; pageDir: string; routes: Routes; log?: (error: unknown) => void };

const MAX_BODY = 64 * 1024;

async function readBody(req: http.IncomingMessage): Promise<Record<string, unknown>> {
  const parts: Buffer[] = [];
  let size = 0;
  for await (const part of req as AsyncIterable<Buffer>) {
    size += part.length;
    if (size > MAX_BODY) throw new AppError(413, 'too_long', 'This text is too long.');
    parts.push(part);
  }
  try {
    const body: unknown = JSON.parse(Buffer.concat(parts).toString('utf8'));
    if (typeof body === 'object' && body !== null && !Array.isArray(body)) return body as Record<string, unknown>;
  } catch { /* answered below */ }
  throw new AppError(400, 'wrong_input', 'The server did not understand the page.');
}

/** The file a path names inside the page folder, or null when it names anything else. */
function pageFile(pageDir: string, pathname: string): string | null {
  let name: string;
  try { name = decodeURIComponent(pathname); } catch { return null; }
  if (name.includes('\0')) return null;
  const file = path.resolve(pageDir, `.${name === '/' ? '/index.html' : name}`);
  return file.startsWith(pageDir + path.sep) && path.extname(file) in MIME ? file : null;
}

export function createServer({ key, pageDir, routes, log = console.error }: Options): http.Server {
  const root = path.resolve(pageDir);
  // The page asks again every few seconds, so the same trouble with a project is told once.
  let told = '';

  const server = http.createServer(async (req, res) => {
    const json = (status: number, body: object) => {
      res.writeHead(status, { ...HEADERS, 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify(body));
    };
    const fail = (status: number, code: string, message: string) => json(status, { error: { code, message } } satisfies ErrorAnswer);

    try {
      const [pathname = '/', query = ''] = (req.url ?? '/').split('?', 2);
      const isApi = pathname.startsWith('/api/');
      const { port } = server.address() as AddressInfo;
      const refusal = refuse(req, { port, key, isApi });
      if (refusal) return fail(refusal.status, refusal.code, refusal.message);

      const name = `${req.method} ${pathname}`;
      if (Object.hasOwn(routes, name)) {
        const input = req.method === 'POST' ? await readBody(req) : Object.fromEntries(new URLSearchParams(query));
        return json(200, await routes[name]!(input));
      }

      const file = isApi ? null : pageFile(root, pathname);
      const content = file && await fs.readFile(file).catch(() => null);
      if (!file || !content) return fail(404, 'not_found', 'There is nothing here.');
      res.writeHead(200, { ...HEADERS, 'Content-Type': MIME[path.extname(file)]! });
      res.end(content);
    } catch (error) {
      if (error instanceof AppError) return fail(error.status, error.code, error.message);
      if (error instanceof ReadError) {
        if (told !== error.message) log(error);
        told = error.message;
        return fail(STATUS[error.code], error.code, error.message);
      }
      log(error);
      fail(500, 'unexpected', 'Something went wrong in the server. The terminal says more.');
    }
  });
  return server;
}

/** Listens on this computer only, at a free port, and gives the port. */
/** Port 0 is any free one. */
export async function listen(server: http.Server, port = 0): Promise<number> {
  await new Promise<void>((resolve, reject) => {
    server.once('error', reject);
    server.listen({ host: '127.0.0.1', port }, resolve);
  });
  return (server.address() as AddressInfo).port;
}
