const STORED = 'boardroom-key';

/** Takes the key out of the address, so it is not left in the address bar, and keeps it in this browser, so that a bookmark of the page works. */
export function takeKey(): string | null {
  const given = new URLSearchParams(location.hash.slice(1)).get('key');
  if (given) {
    localStorage.setItem(STORED, given);
    history.replaceState(null, '', location.pathname + location.search);
  }
  return localStorage.getItem(STORED);
}
