/**
 * Signing in with GitHub. The page sends the person to GitHub and gets a code back; the one server function trades it for a
 * token, which stays in this tab and is gone with it. Nothing else of a sign-in is kept, except the projects the person adds to My projects (mine.ts).
 */

export type App = { clientId: string; slug: string };
export type Session = { token: string; login: string; until: number };

const SESSION = 'boardroom-session';
const STARTED = 'boardroom-signin';
/** The repository chosen while signed in. It stays in the tab, as the sign-in does. */
export const CHOSEN = 'boardroom-chosen';

/** The GitHub app this page was built for, or null: none is set up yet, or this is not the address it sends people back to. */
export function githubApp(): App | null {
  const meta = document.querySelector<HTMLMetaElement>('meta[name="github-app"]');
  const clientId = meta?.dataset.clientId ?? '';
  return clientId && meta!.dataset.origin === location.origin ? { clientId, slug: meta!.dataset.slug ?? '' } : null;
}

export function session(): Session | null {
  try {
    const kept = JSON.parse(sessionStorage.getItem(SESSION) ?? 'null') as Session | null;
    if (kept && typeof kept.token === 'string' && kept.until > Date.now()) return kept;
  } catch { /* What cannot be read is no sign-in. */ }
  return null;
}

/** Whether there was a sign-in in this tab that no longer holds. */
export const hasRunOut = () => sessionStorage.getItem(SESSION) !== null && session() === null;

/** Forgets the token and what was chosen with it. What was read is only in the page's memory, which a new page does not have. */
export function forget() {
  for (const key of [SESSION, STARTED, CHOSEN]) sessionStorage.removeItem(key);
}

const inAddress = (bytes: Uint8Array) => btoa(String.fromCharCode(...bytes)).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '');
const random = () => inAddress(crypto.getRandomValues(new Uint8Array(32)));

/** @param back where on this page to return to. */
export async function signIn(app: App, back: string) {
  const state = random();
  const verifier = random() + random();
  sessionStorage.setItem(STARTED, JSON.stringify({ state, verifier, back }));
  const challenge = inAddress(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier))));
  location.assign(`https://github.com/login/oauth/authorize?${new URLSearchParams({
    client_id: app.clientId, redirect_uri: `${location.origin}/`, state, code_challenge: challenge, code_challenge_method: 'S256',
  })}`);
}

/** Whether GitHub has just sent the person back. */
export const isReturning = () => { const query = new URLSearchParams(location.search); return query.has('code') || (query.has('state') && query.has('error')); };

/** Ends a sign-in that GitHub sent back. Returns what went wrong, or null. The code leaves the address bar before anything else. */
export async function finishSignIn(): Promise<string | null> {
  const query = new URLSearchParams(location.search);
  let started: { state?: string; verifier?: string; back?: string } = {};
  try {
    started = JSON.parse(sessionStorage.getItem(STARTED) ?? '{}') as typeof started;
  } catch { /* As if none had started. */ }
  sessionStorage.removeItem(STARTED);
  // Only an address of this page.
  const back = started.back?.startsWith('/?') ? started.back : '/?choose';
  history.replaceState(null, '', back);

  // A link that someone else made does not have the state this tab made.
  if (!started.state || query.get('state') !== started.state) return 'This sign-in did not start here. Press Sign in again.';
  const code = query.get('code');
  if (!code) return 'You were not signed in.';
  try {
    const response = await fetch('/api/token', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ code, verifier: started.verifier }) });
    const answer = await response.json() as { token?: string; expiresIn?: number; login?: string; error?: string };
    if (response.ok && answer.token) {
      sessionStorage.setItem(SESSION, JSON.stringify({ token: answer.token, login: answer.login ?? '', until: Date.now() + (answer.expiresIn ?? 28800) * 1000 }));
      return null;
    }
    if (answer.error === 'not_listed') return `The GitHub account ${answer.login} may not sign in here yet. Public repositories can be read without signing in.`;
    return 'GitHub did not confirm the sign-in. Press Sign in again.';
  } catch {
    return 'The sign-in could not be completed. Check your connection and press Sign in again.';
  }
}
