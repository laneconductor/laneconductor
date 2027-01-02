import type { Kept } from '../../../shared/read/github.ts';

/** Keeps what was read in the page's memory only. */
export function memoryKept(): Kept {
  const here = new Map<string, string>();
  return { get: async (hash) => here.get(hash), set: async (hash, text) => { here.set(hash, text); } };
}

/** Keeps what was read in this browser, by git's hash, so that the next visit downloads only what changed. */
export async function browserKept(): Promise<Kept> {
  const here = new Map<string, string>();
  // A private window or a full disk only means that it is read again.
  const cache = await globalThis.caches?.open('boardroom-files-1').catch(() => undefined);
  const key = (hash: string) => `${location.origin}/kept/${hash}`;
  return {
    get: async (hash) => here.get(hash) ?? (await cache?.match(key(hash)).catch(() => undefined))?.text(),
    set: async (hash, text) => {
      here.set(hash, text);
      await cache?.put(key(hash), new Response(text)).catch(() => {});
    },
  };
}
