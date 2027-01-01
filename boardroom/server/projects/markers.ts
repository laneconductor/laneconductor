import { readText } from './text.ts';

/** The `**Name**: value` lines of a track, by lower-case name. */
export type Markers = Map<string, string>;

/** Only lines before the first `## ` count, the first line of a name wins, and an empty one is left out. */
export function parseMarkers(index: string): Markers {
  const markers: Markers = new Map();
  for (const line of index.split(/\r?\n/)) {
    if (line.startsWith('## ')) break;
    const match = /^\*\*([^*]+)\*\*:(.*)$/.exec(line);
    const [name, value] = [match?.[1]?.trim().toLowerCase(), match?.[2]?.trim()];
    if (name && value && !markers.has(name)) markers.set(name, value);
  }
  return markers;
}

/** The type as written, in lower case. The board script reports most types as `dev`, so it is read from the track itself. */
export const typeOf = (markers: Markers): string | null => markers.get('type')?.toLowerCase() ?? null;

export const readMarkers = async (project: string, folder: string): Promise<Markers> =>
  parseMarkers(await readText(project, 'conductor', 'tracks', folder, 'index.md') ?? '');
