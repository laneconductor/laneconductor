// My projects kept under a GitHub account, so that a phone and a computer show the same list. It holds names of repositories
// and nothing else. Who is asking is what GitHub says about the token, and only a token of this app is accepted.

import { API, asApp } from './github.js';
import { record } from './log.js';

const PATH = '/api/projects';
export const MOST = 50;
const LONGEST_BODY = 10_000;
/** As the page takes a repository (parseRepo): owner/name. */
const NAME = /^[A-Za-z0-9][A-Za-z0-9-]{0,38}\/(?!\.{1,2}$)[A-Za-z0-9._-]{1,100}$/;

const answer = (status, body, detail) => ({ status, body, detail });
const refuse = (status, error, detail) => answer(status, { error }, detail);

/** The list in a request's body, one of each, or null when it is not one. */
function listOf(body) {
  const names = body?.names;
  if (!Array.isArray(names) || names.length > MOST || !names.every((n) => typeof n === 'string' && NAME.test(n))) return null;
  // GitHub's names do not differ by case.
  return [...new Map(names.map((n) => [n.toLowerCase(), n])).values()];
}

/** A request of the page, checked in itself before anyone is asked about it. Returns null when it is right. */
function wrong({ method, path, origin, site, type, size, body, token }, ownOrigin) {
  if (path !== PATH) return refuse(404, 'not_found');
  if (method !== 'GET' && method !== 'PUT') return refuse(405, 'method');
  // A browser does not name the origin of a GET to the page's own address. It names it for every other request.
  const isOwnRead = method === 'GET' && origin === undefined && (site === undefined || site === 'same-origin');
  if (origin !== ownOrigin && !isOwnRead) return refuse(403, 'origin');
  if (token === null) return refuse(401, 'token');
  if (method !== 'PUT') return null;
  if (!/^application\/json\b/.test(type ?? '')) return refuse(415, 'type');
  if (!(size <= LONGEST_BODY)) return refuse(413, 'size');
  return listOf(body) === null ? refuse(400, 'names') : null;
}

/** The account a token belongs to, or null when GitHub does not know it as a token of this app. */
async function whose(token, settings) {
  const response = await settings.fetch(`${API}/applications/${encodeURIComponent(settings.clientId)}/token`, {
    method: 'POST',
    headers: asApp(settings),
    body: JSON.stringify({ access_token: token }),
  });
  // Only this says that the token is not this app's. Anything else, also 422 ("or the endpoint has been spammed"), ends no sign-in.
  if (response.status === 404) return null;
  if (!response.ok) throw new Error('who');
  const id = (await response.json()).user?.id;
  return Number.isInteger(id) ? id : null;
}

async function serve(request, settings) {
  const { clientId, clientSecret, allowedIds, origin, store } = settings;
  const token = /^Bearer ([A-Za-z0-9_]{1,255})$/.exec(request.authorization ?? '')?.[1] ?? null;
  const refused = wrong({ ...request, token }, origin);
  if (refused) return refused;
  if (!clientId || !clientSecret || allowedIds.length === 0) return refuse(503, 'not_set_up');

  let id;
  try {
    id = await whose(token, settings);
  } catch {
    return refuse(502, 'github');
  }
  if (id === null) return refuse(401, 'token');
  if (!allowedIds.includes(id)) return refuse(403, 'not_listed');

  try {
    if (request.method === 'GET') return answer(200, { names: await store.read(id) });
    const names = listOf(request.body);
    await store.write(id, names);
    return answer(200, { names });
  } catch (error) {
    // The database's own number of the error, not its words: those can name the account's record.
    // Postgres's code for it, such as 28P01, or the network's, such as ECONNREFUSED.
    return refuse(502, 'store', /^[A-Z0-9_]{2,20}$/.test(error?.code) ? error.code : undefined);
  }
}

/**
 * @param request `{ method, path, origin, site, type, size, body, authorization }` of what came in.
 * @param settings `{ clientId, clientSecret, allowedIds, origin, fetch, store, log }`; the store is `{ read(id), write(id, names) }`.
 */
export async function projects(request, settings) {
  const answered = await serve(request, settings);
  record(settings.log, request.method === 'PUT' ? 'projects_saved' : 'projects_read', answered);
  return { status: answered.status, body: answered.body };
}
