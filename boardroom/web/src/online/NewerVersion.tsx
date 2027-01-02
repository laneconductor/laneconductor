import { useEffect, useState } from 'react';
import { MainButton } from '../parts.tsx';

/** Which build this page is. The same is in version.json beside it (vite.online.config.ts). */
declare const __BUILD__: string;

const CHECK_EVERY_MS = 5 * 60_000;

/** Says that a newer build is live. It never reloads by itself: the person may be in the middle of something. */
export function NewerVersion() {
  const [isNewer, setNewer] = useState(false);
  useEffect(() => {
    if (!import.meta.env.PROD || isNewer) return;
    const check = async () => {
      if (document.hidden) return;
      try {
        const { build } = await (await fetch('/version.json', { cache: 'no-store' })).json() as { build?: unknown };
        if (typeof build === 'string' && build !== __BUILD__) setNewer(true);
      } catch { /* Offline, or not there: asked again later. */ }
    };
    const timer = setInterval(() => void check(), CHECK_EVERY_MS);
    const onReturn = () => void check();
    document.addEventListener('visibilitychange', onReturn);
    return () => { clearInterval(timer); document.removeEventListener('visibilitychange', onReturn); };
  }, [isNewer]);

  if (!isNewer) return null;
  return (
    <div role="status" className="fixed inset-x-3 bottom-3 z-50 mx-auto flex max-w-xl flex-wrap items-center justify-between gap-3 rounded-2xl border-2 border-ink bg-card px-5 py-3 shadow-[0_10px_30px_rgb(0_0_0/0.35)]">
      <p className="font-bold">A newer version of this page is ready.</p>
      <MainButton onClick={() => location.reload()}>Reload</MainButton>
    </div>
  );
}
