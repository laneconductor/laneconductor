import { ownDate, type DatedThing } from '../../shared/api.ts';
import type { Markers } from './markers.ts';

/** A real day, written as 2027-01-12, or null. */
export function dayOf(text: string | undefined): string | null {
  const day = /^\d{4}-\d{2}-\d{2}$/.exec(text?.trim() ?? '')?.[0];
  const at = new Date(`${day}T00:00:00Z`);
  return day && !Number.isNaN(at.getTime()) && at.toISOString().startsWith(day) ? day : null;
}

/** LaneConductor writes the end of a run as a day or as a moment. A moment falls on the owner's own day. */
function dayOfCheck(text: string | undefined): string | null {
  return dayOf(text) ?? (/^\d{4}-\d{2}-\d{2}T/.test(text ?? '') && !Number.isNaN(Date.parse(text!)) ? ownDate(text!) : null);
}

/**
 * Everything in a track that has a day: what the owner must do by then, when its numbers are to be looked at, and "**Dates**", which
 * holds all others: "2027-01-12 Send the invitation; 2027-01-20 Read the numbers". The first two are LaneConductor's own.
 */
export function datesOf(markers: Markers, { isWaiting }: { isWaiting: boolean }): Pick<DatedThing, 'day' | 'what' | 'kind'>[] {
  const action = markers.get('owner action');
  const due = dayOf(markers.get('owner action due'));
  const check = isWaiting ? dayOfCheck(markers.get('kpi check after')) : null;
  const others = (markers.get('dates') ?? '').split(/;\s*(?=\d{4}-\d{2}-\d{2}(?!\d))/).flatMap((part) => {
    const [, written, what] = /^\s*(\d{4}-\d{2}-\d{2})(?!\d)[\s:,–-]*([\s\S]*)$/.exec(part) ?? [];
    const day = dayOf(written);
    return day ? [{ day, what: what!.slice(0, 1000).replace(/[\s;]+$/, '').slice(0, 300) || null, kind: 'planned' as const }] : [];
  });
  return [
    ...(action && due ? [{ day: due, what: action, kind: 'owner' as const }] : []),
    ...(check ? [{ day: check, what: null, kind: 'numbers' as const }] : []),
    ...others,
  ];
}
