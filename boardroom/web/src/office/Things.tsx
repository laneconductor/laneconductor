import { daysUntil, meetingDue, type BoardList, type DatedThing } from '../../../shared/api.ts';
import { today } from '../desk/forClaude.ts';
import { SideButton } from '../parts.tsx';

export const THINGS = { board: 'Whiteboard', calendar: 'Calendar', score: 'Score', meetings: 'Meetings', files: 'Files' } as const;
export type Thing = keyof typeof THINGS;

const SOON = 7;

/** What each thing has to say from outside, in a few words. Nothing when it has nothing new. */
export function notes(list: BoardList | null, dates: DatedThing[], unwritten: number): Partial<Record<Thing, string>> {
  const open = list?.items.filter((i) => i.state !== 'done').length;
  const late = dates.filter((d) => daysUntil(d.day, today()) < 0).length;
  const soon = dates.filter((d) => daysUntil(d.day, today()) >= 0 && daysUntil(d.day, today()) <= SOON).length;
  return {
    board: list ? (meetingDue(list, today()) ? 'time to meet' : `${open} to do`) : 'not set up',
    calendar: late > 0 ? `${late} late` : soon > 0 ? `${soon} this week` : undefined,
    meetings: unwritten > 0 ? `${unwritten} not written down` : undefined,
  };
}

/** The things in the office, to open one at a time. */
export function Things({ said, onOpen, without }: { said: Partial<Record<Thing, string>>; onOpen: (thing: Thing) => void; /** What there is none of here. */ without?: Thing }) {
  return (Object.keys(THINGS) as Thing[]).filter((thing) => thing !== without).map((thing) => (
    <SideButton key={thing} onClick={() => onOpen(thing)}>
      {THINGS[thing]}
      {/* The space is for a screen reader, which would run the words together. */}
      {said[thing] && <>{' '}<span className="ml-1 rounded-full bg-lamp px-2 text-sm font-bold text-night">{said[thing]}</span></>}
    </SideButton>
  ));
}
