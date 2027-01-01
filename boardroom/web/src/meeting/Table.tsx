import { ROLE, type Room } from '../../../shared/api.ts';
import picture from './boardroom.webp';
import { HEIGHT, SIGNS, WALL, WIDTH } from './geometry.ts';

const percent = (part: number, whole: number) => `${(part / whole) * 100}%`;

/** The game: the table from the owner's chair, with what this meeting is about on the wall. Who is there has a name sign; who spoke last has a lit one. */
export function Table({ wall, goal, present, speaking }: { wall: string | null; goal: string | null; present: Room[]; speaking: Room[] }) {
  const [[left, top], [right, bottom]] = WALL;
  return (
    // On a phone it stays at the top while the talk moves under it, unless the screen lies on its side.
    <div className="contents lg:row-span-2 lg:grid lg:min-h-0 lg:place-items-center lg:[container-type:size]">
    <div className="sticky top-0 z-10 bg-ground pb-2 shadow-[0_0_0_.5rem_rgb(var(--ground))] [@media(max-height:560px)]:static lg:static lg:w-[min(100cqw,100cqh*16/9)] lg:pb-0 lg:shadow-none">
    <div className="relative overflow-hidden rounded-2xl [container-type:inline-size]">
      <img src={picture} width={WIDTH} height={HEIGHT} alt="Your team at the long table, seen from your chair" className="block h-auto w-full dark:brightness-[.8]" />
      {wall && (
        <p
          style={{ left: percent(left, WIDTH), top: percent(top, HEIGHT), width: percent(right - left, WIDTH), height: percent(bottom - top, HEIGHT) }}
          className="absolute flex items-center justify-center overflow-hidden px-[1.5cqw] text-center text-[3cqw] font-bold leading-tight text-night sm:text-[2.1cqw]"
          dir="auto"
        >
          <span className="line-clamp-2 sm:line-clamp-3">{wall}</span>
        </p>
      )}
      {present.map((room) => (
        <span
          key={room}
          style={{ left: percent(SIGNS[room][0], WIDTH), top: percent(SIGNS[room][1], HEIGHT) }}
          data-speaking={speaking.includes(room) || undefined}
          className="absolute hidden sm:block -translate-x-1/2 -translate-y-1/2 whitespace-nowrap rounded-full bg-white px-[.7cqw] py-[.2cqw] text-[1.45cqw] font-bold leading-tight text-night data-[speaking]:bg-lamp"
        >
          {room === 'Strategy' ? 'CEO adviser' : room}
        </span>
      ))}
    </div>
    {/* The targets above it are out of sight by now. */}
    {goal && <p aria-hidden className="mt-1 truncate text-sm font-semibold lg:hidden" dir="auto">Goal: {goal}</p>}
    </div>
    {/* The signs are too small to read on a phone. */}
    <p className="sm:hidden"><strong>With you:</strong> {present.map((room) => ROLE[room]).join(', ')}</p>
    </div>
  );
}
