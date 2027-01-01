import { ownDate } from '../../../shared/api.ts';
import type { Source } from '../../../shared/read/source.ts';
import { treeSource } from '../../../shared/read/tree.ts';

const FILES = import.meta.glob<string>('../../../demo/conductor/**/*', { query: '?raw', import: 'default', eager: true });
const DAY = 86_400_000;

/** A made-up project that comes with the page. Its days, written as {{+2}} or {{-3}}, are counted from today, so that it does not grow old. */
export function demoSource(now = Date.now()): Source {
  const texts = new Map(Object.entries(FILES).map(([file, text]) => [
    file.slice(file.indexOf('conductor/')),
    text.replace(/\{\{([+-]\d+)\}\}/g, (_, days: string) => ownDate(new Date(now + Number(days) * DAY).toISOString())),
  ]));
  return treeSource({
    folder: 'demo',
    project: 'Crumb and Copper',
    // The page has no use for git's hash of a file it brought along.
    files: new Map([...texts.keys()].map((file) => [file, { sha: '0'.repeat(40), isLink: false }])),
    folders: [...new Set([...texts.keys()].flatMap((file) => /^conductor\/tracks\/([^/]+)\//.exec(file)?.[1] ?? []))],
    textOf: async (file) => texts.get(file)!,
    stamp: async () => 'demo',
    now: () => now,
  });
}
