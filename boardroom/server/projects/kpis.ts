import type { Amount, Counted, Kpis } from '../../shared/api.ts';
import type { Project } from '../config.ts';
import { readText } from './text.ts';

/** No cell or heading is longer than this; without an end, looking for numbers in one could take very long. */
const plain = (cell: string) => cell.slice(0, 2000).replace(/[*`]/g, '').replace(/\s+/g, ' ').trim();
const cells = (line: string) => line.trim().replace(/^\||\|$/g, '').split(/(?<!\\)\|/).map((c) => plain(c.replaceAll('\\|', '|')));
/** Templates and owners write an open value in many ways. */
const isOpen = (text: string) => text === '' || /^<.*>$/.test(text) || /^(tbd|todo|not (set|defined)|owner to set)\b/i.test(text);
const known = (text: string | undefined) => text === undefined || isOpen(text) ? null : text;

/**
 * The number to reach in a target written as a sentence: its first number that is not a time, so 12 in "12-15 orders in 7 days".
 * null when there is none, or when less is better, because then there is nothing to fill up.
 */
export function goalIn(target: string): Amount | null {
  if (/[<≤]|\b(under|below|less|fewer|at most|down|max(imum)?|no more)\b/i.test(target)) return null;
  for (const [, digits, percent, after] of target.matchAll(/(?<![\w.,])(\d+(?:,\d{3})*(?:\.\d+)?)(?:\s?[-–]\s?\d+(?:\.\d+)?)?\s?(%?)\s*([a-z]*)/gi)) {
    const number = Number(digits!.replaceAll(',', ''));
    if (number > 0 && !/^(h|hours?|min|minutes?|days?|weeks?|months?|years?)$/i.test(after!)) return { number, isPercent: percent === '%' };
  }
  return null;
}

const isDay = (text: string | undefined): text is string => text !== undefined && !Number.isNaN(Date.parse(text));

/** The number in a "Now" like "27% on 2026-12-31, before 20% on 2026-12-12". null when the text does not start with one number. */
export function countedIn(now: string): Counted | null {
  // Not the year of a date, and not the start of a range.
  const number = /^[~≈$€£]?\s?(\d+(?:,\d{3})*(?:\.\d+)?)(?![\d.,]*\s?[-–/]\s?\d)/.exec(now)?.[1];
  if (!number) return null;
  const toNumber = (digits: string) => Number(digits.replaceAll(',', ''));
  const [latest = '', earlier] = now.split(/\bbefore\b/i);
  const date = /\bon (\d{4}-\d{2}-\d{2})\b/.exec(latest)?.[1];
  const [, was, then] = /(\d+(?:,\d{3})*(?:\.\d+)?)\s?%? on (\d{4}-\d{2}-\d{2})\b/.exec(earlier ?? '') ?? [];
  return { value: toNumber(number), date: isDay(date) ? date : null, before: was && isDay(then) ? { value: toNumber(was), date: then } : null };
}

const metric = (name: string, target: string | null, now: string | null): Kpis['items'][number] =>
  ({ metric: name, target, goal: target === null ? null : goalIn(target), now, counted: now === null ? null : countedIn(now) });

/** Some projects have no table, but a heading for each metric, "### 1. Active users — 100 by spring", and maybe a line "**Now**: 12". */
function fromHeadings(text: string): Kpis | null {
  for (const part of text.split(/^(?=#{1,2}\s)/m)) {
    const heading = plain(/^#{1,2}\s+(.*)/.exec(part)?.[1] ?? '');
    const items = part.split(/^(?=###\s)/m).flatMap((section): Kpis['items'] => {
      // The heading's line by itself: looking across lines of spaces can take very long.
      const line = (/^###[ \t].*$/m.exec(section)?.[0] ?? '').slice(0, 2000).replace(/\s+/g, ' ');
      const [, title, rest] = /^### (?:\d+[.)] )?(.+?) [—–] (.+)$/.exec(line) ?? [];
      const name = title === undefined ? null : known(plain(title));
      return name === null ? [] : [metric(name, known(plain(rest!)), known(plain(/^\*\*Now\*\*:(.*)$/im.exec(section)?.[1] ?? '')))];
    });
    if (items.length > 0) return { heading, items };
  }
  return null;
}

/**
 * The metrics of the current goal in kpis.md: the table under the heading that starts with the goal's id, or else the first
 * table. A table counts when it has a "Metric" column and a "Target" or "Bar" column.
 */
export function parseKpis(text: string, goalId?: string): Kpis | null {
  const tables: Kpis[] = [];
  let heading = '';
  const lines = text.split(/\r?\n/);
  for (let i = 0; i < lines.length; i++) {
    const title = /^#{1,2}\s+(.*)/.exec(lines[i]!);
    if (title) heading = plain(title[1]!);
    if (!lines[i]!.trim().startsWith('|') || !/^\s*\|[\s:|-]+$/.test(lines[i + 1] ?? '')) continue;

    const names = cells(lines[i]!).map((n) => n.toLowerCase());
    const column = (...wanted: string[]) => names.findIndex((n) => wanted.some((w) => n === w || n.startsWith(`${w} `)));
    const [idAt, nameAt, targetAt, nowAt, focus] = [column('id'), column('metric'), column('target', 'bar'), column('now', 'today', 'current', 'actual'), column('focus')];
    const items: Kpis['items'] = [];
    for (i += 2; lines[i]?.trim().startsWith('|'); i++) {
      const row = cells(lines[i]!);
      const name = known(row[nameAt]);
      if (nameAt < 0 || targetAt < 0 || !name || /^\(.*\)$/.test(name) || (focus >= 0 && row[focus]?.toLowerCase() === 'future')) continue;
      const id = known(row[idAt]);
      items.push({ ...(id && { id }), ...metric(name, known(row[targetAt]), nowAt < 0 ? null : known(row[nowAt])) });
    }
    i--;
    if (items.length > 0) tables.push({ heading, items });
  }
  const isGoal = ({ heading: h }: Kpis) => goalId !== undefined && h.toLowerCase().startsWith(goalId.toLowerCase()) && !/^\w/.test(h.slice(goalId.length));
  return tables.find(isGoal) ?? tables[0] ?? fromHeadings(text);
}

export async function readKpis(project: string, goalId?: string): Promise<Kpis | null> {
  const text = await readText(project, 'conductor', 'kpis.md');
  return text === null ? null : parseKpis(text, goalId);
}

/** What the project is about now: from the settings, or else the first metric of kpis.md that has a target. Without an id, a track serves it by its name. */
export function goalOf({ goal }: Project, kpis: Kpis | null): { id: string; text: string } | null {
  if (goal) return goal;
  const first = kpis?.items.find((k) => k.target !== null);
  return first ? { id: first.id ?? first.metric, text: `${first.metric}: ${first.target}` } : null;
}
