// What both functions ask GitHub, and as whom.

export const API = 'https://api.github.com';
const HEADERS = { Accept: 'application/vnd.github+json', 'User-Agent': 'LC-Boardroom' };

/** The app speaking for itself, with its secret. */
export const asApp = ({ clientId, clientSecret }) => ({ ...HEADERS, Authorization: `Basic ${Buffer.from(`${clientId}:${clientSecret}`).toString('base64')}` });
export const asUser = (token) => ({ ...HEADERS, Authorization: `Bearer ${token}` });

/**
 * How GitHub is reached. In the emulator, and only there, a stand-in on this computer can take its place.
 * @param env the function's environment.
 */
export function reach(env, fetch) {
  const standIn = env.FUNCTIONS_EMULATOR === 'true' && env.BOARDROOM_GITHUB_STANDIN;
  return standIn ? (url, init) => fetch(url.replace(/^https:\/\/(api\.)?github\.com(?=\/)/, standIn), init) : fetch;
}
