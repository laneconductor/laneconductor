// The one thing a web page cannot do when signing in with GitHub: trade the code for a token, which takes the app's secret.
// It stores nothing, and logs only what happened and why (log.js). The page compares `state`; GitHub checks the PKCE verifier.

import { record } from './log.js';

const TOKEN_URL = 'https://github.com/login/oauth/access_token';
const API = 'https://api.github.com';
const LONGEST_BODY = 2048;

const answer = (status, body) => ({ status, body });
const refuse = (status, error) => answer(status, { error });

/** A request of the page, checked in itself before anyone is asked about it. Returns null when it is right. */
function wrong({ method, path, origin, type, size, body }, ownOrigin) {
  if (path !== '/api/token') return refuse(404, 'not_found');
  if (method !== 'POST') return refuse(405, 'method');
  if (origin !== ownOrigin) return refuse(403, 'origin');
  if (!/^application\/json\b/.test(type ?? '')) return refuse(415, 'type');
  if (!(size <= LONGEST_BODY)) return refuse(413, 'size');
  const { code, verifier } = body ?? {};
  if (typeof code !== 'string' || !/^[A-Za-z0-9_-]{1,100}$/.test(code)) return refuse(400, 'code');
  if (typeof verifier !== 'string' || !/^[A-Za-z0-9._~-]{43,128}$/.test(verifier)) return refuse(400, 'verifier');
  return null;
}

/** Ends a token that is not going to be handed out. A failure changes nothing: it is not handed out either way. */
async function revoke(token, { clientId, clientSecret, fetch }) {
  await fetch(`${API}/applications/${encodeURIComponent(clientId)}/token`, {
    method: 'DELETE',
    headers: { Accept: 'application/vnd.github+json', 'User-Agent': 'LC-Boardroom', Authorization: `Basic ${Buffer.from(`${clientId}:${clientSecret}`).toString('base64')}` },
    body: JSON.stringify({ access_token: token }),
  }).catch(() => {});
}

/**
 * @param request `{ method, path, origin, type, size, body }` of what came in.
 * @param settings `{ clientId, clientSecret, allowedIds, origin, fetch, log }`.
 */
export async function exchange(request, settings) {
  const answered = await trade(request, settings);
  record(settings.log, 'sign_in', answered);
  return answered;
}

async function trade(request, settings) {
  const { clientId, clientSecret, allowedIds, origin, fetch } = settings;
  const refused = wrong(request, origin);
  if (refused) return refused;
  if (!clientId || !clientSecret || allowedIds.length === 0) return refuse(503, 'not_set_up');

  let token;
  try {
    const given = await (await fetch(TOKEN_URL, {
      method: 'POST',
      headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
      body: JSON.stringify({ client_id: clientId, client_secret: clientSecret, code: request.body.code, redirect_uri: `${origin}/`, code_verifier: request.body.verifier }),
    })).json();
    token = given.access_token;
    if (typeof token !== 'string' || !token) return refuse(401, 'refused');

    const response = await fetch(`${API}/user`, { headers: { Accept: 'application/vnd.github+json', 'User-Agent': 'LC-Boardroom', Authorization: `Bearer ${token}` } });
    if (!response.ok) throw new Error('who');
    const { id, login } = await response.json();
    if (!allowedIds.includes(id)) {
      await revoke(token, settings);
      return answer(403, { error: 'not_listed', login: String(login) });
    }
    // The refresh token is left here: it works only once, so two devices would knock each other out.
    return answer(200, { token, expiresIn: Number(given.expires_in) || 28800, login: String(login) });
  } catch {
    if (token) await revoke(token, settings);
    return refuse(502, 'github');
  }
}
