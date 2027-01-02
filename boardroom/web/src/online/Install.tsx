import { useSyncExternalStore } from 'react';
import { Fold } from '../parts.tsx';
import { entry } from './Dropdown.tsx';

/** A browser that can install the page offers it once, early: it is kept here until the button is pressed. */
type Offer = Event & { prompt: () => Promise<unknown> };
let offer: Offer | null = null;
let isInstalled = false;
const listeners = new Set<() => void>();
const changed = () => listeners.forEach((listener) => listener());
window.addEventListener('beforeinstallprompt', (event) => { event.preventDefault(); offer = event as Offer; changed(); });
window.addEventListener('appinstalled', () => { isInstalled = true; offer = null; changed(); });
const subscribe = (listener: () => void) => { listeners.add(listener); return () => { listeners.delete(listener); }; };

async function install() {
  const asked = offer;
  // One offer can be asked once.
  offer = null;
  changed();
  await asked?.prompt();
}

/** An iPhone or iPad offers nothing to a page: the person does it by hand. An iPad may call itself a Mac. */
const isIphone = () => /iPad|iPhone|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
const isRunningInstalled = () => matchMedia('(display-mode: standalone)').matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;

/** Nothing where the page is installed already, or the browser cannot install it. */
export function Install() {
  const canAsk = useSyncExternalStore(subscribe, () => offer !== null);
  const installed = useSyncExternalStore(subscribe, () => isInstalled);
  if (installed || isRunningInstalled()) return null;
  if (canAsk) return <button type="button" className={entry} onClick={() => void install()}>Install the app</button>;
  if (!isIphone()) return null;
  return (
    <div className="px-4 py-3">
      <Fold title="Install the app on your iPhone or iPad">
        <ol className="mt-3 list-decimal space-y-1 pl-6">
          <li>Open this page in Safari.</li>
          <li>Press the Share button.</li>
          <li>Choose <strong>Add to Home Screen</strong>, then <strong>Add</strong>.</li>
        </ol>
      </Fold>
    </div>
  );
}
