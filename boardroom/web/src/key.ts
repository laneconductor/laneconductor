const STORED = 'boardroom-key';

/**
 * Takes the key out of the address, so it is not left in the address bar, and keeps it in this browser, so that a reload and a bookmark
 * of the page work. Each start of the server has a new key, and the page it opens puts that one here.
 */
export function takeKey(): string | null {
  const given = new URLSearchParams(location.hash.slice(1)).get('key');
  if (given) {
    localStorage.setItem(STORED, given);
    history.replaceState(null, '', location.pathname + location.search);
  }
  return localStorage.getItem(STORED);
}
