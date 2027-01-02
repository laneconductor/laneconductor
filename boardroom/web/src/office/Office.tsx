import { useId } from 'react';
import { ROOMS, type Room } from '../../../shared/api.ts';
import { CHAIR, HEIGHT, PLACES, WIDTH } from './geometry.ts';
import picture from './office.webp';

const points = (list: [number, number][]) => list.map((p) => p.join(',')).join(' ');
const percent = (part: number, whole: number) => `${(part / whole) * 100}%`;

/** Everything but the next room in shade, and a path of lights from the owner's chair to its door. */
function Sign({ room }: { room: Room }) {
  const { floor, door, turn } = PLACES[room];
  const path = door && turn && points([CHAIR, ...turn]);
  const goesUp = door && door[1] < CHAIR[1];
  return (
    <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden="true" data-next={room}>
      <mask id="shade">
        <rect width={WIDTH} height={HEIGHT} fill="#fff" />
        <polygon points={points(floor)} fill="#000" />
        {path && <polyline points={path} fill="none" stroke="#000" strokeWidth="58" strokeLinejoin="round" strokeLinecap="round" />}
      </mask>
      <rect width={WIDTH} height={HEIGHT} className="fill-shade" opacity=".34" mask="url(#shade)" />
      <polygon points={points(floor)} fill="none" className="stroke-lamp" strokeWidth="10" strokeLinejoin="round" />
      {path && ([['stroke-lampEdge', 24], ['stroke-lamp', 17]] as const).map(([color, width]) => (
        <polyline key={color} points={path} fill="none" className={color} strokeWidth={width} strokeDasharray="1 40" strokeLinejoin="round" strokeLinecap="round" />
      ))}
      {door && (
        <g transform={`translate(${door[0]} ${door[1]}) rotate(${goesUp ? 180 : 0})`}>
          <path className="next-arrow fill-lamp stroke-shade" d="M0 14 L-42 -34 L-18 -34 L-18 -68 L18 -68 L18 -34 L42 -34 Z" strokeWidth="7" strokeLinejoin="round" />
        </g>
      )}
    </svg>
  );
}

/** The head of the person in a room, cut out of the picture, so that only it moves. */
function Head({ room }: { room: Room }) {
  const id = useId();
  const { head } = PLACES[room];
  return head && (
    <g data-moves={room}>
      <clipPath id={id}><ellipse cx={head[0]} cy={head[1]} rx={head[2]} ry={head[3]} /></clipPath>
      <g clipPath={`url(#${id})`}><image className="nod" href={picture} width={WIDTH} height={HEIGHT} /></g>
    </g>
  );
}

const isUpper = (room: Room) => PLACES[room].door !== undefined && PLACES[room].door![1] < CHAIR[1];

/** One room, cut out of the office. Its person moves when the room needs the owner. */
export function RoomPicture({ room, moves }: { room: Room; moves: boolean }) {
  const { floor, door } = PLACES[room];
  const xs = floor.map((p) => p[0]);
  const ys = floor.map((p) => p[1]);
  // Above the floor is the wall, with what hangs on it.
  const [left, top] = [Math.min(...xs) - 10, Math.min(...ys) - (!door ? 40 : isUpper(room) ? 80 : 60)];
  const [width, height] = [Math.max(...xs) + 10 - left, Math.max(...ys) + 10 - top];
  return (
    <svg viewBox={`${left} ${top} ${width} ${height}`} className={`block w-full rounded-2xl dark:brightness-[.8] ${door ? 'max-w-sm' : 'max-w-2xl'}`} role="img" aria-label={`The ${room} room`}>
      <image href={picture} width={WIDTH} height={HEIGHT} />
      {moves && <Head room={room} />}
    </svg>
  );
}

/** A room as a button over its place in the picture, with its name and how much there needs the owner. */
function RoomButton({ room, needs, isNext, onOpen }: { room: Room; needs: number; isNext: boolean; onOpen: () => void }) {
  const { floor, door } = PLACES[room];
  const upper = isUpper(room);
  const xs = floor.map((p) => p[0]);
  const ys = floor.map((p) => p[1]);
  const [left, right, bottom] = [Math.min(...xs), Math.max(...xs), Math.max(...ys)];
  // The names of the upper rooms are on the wall above their floor.
  const top = upper ? 40 : Math.min(...ys);
  const place = upper ? 'items-start justify-center' : door ? 'items-end justify-center pb-[1cqw]' : 'items-end justify-start pb-[3cqw] pl-[3.5cqw]';
  const color = isNext ? 'bg-lamp text-night' : upper ? 'text-white' : 'bg-white/85 text-night';
  const label = [room, needs > 0 && `${needs} for you`, isNext && 'go here next'].filter(Boolean).join(', ');
  return (
    <button
      type="button"
      onClick={onOpen}
      aria-label={label}
      style={{ left: percent(left, WIDTH), top: percent(top, HEIGHT), width: percent(right - left, WIDTH), height: percent(bottom - top, HEIGHT) }}
      className={`group absolute flex focus-visible:z-10 focus-visible:outline focus-visible:outline-4 focus-visible:outline-white ${place}`}
    >
      {/* In a narrow office the number goes under the name, so that it does not run into the next room. */}
      <span className={`flex items-center gap-[.5cqw] rounded-full [@container(max-width:640px)]:flex-col [@container(max-width:640px)]:gap-0 [@container(max-width:640px)]:rounded-lg px-[.9cqw] py-[.25cqw] text-center text-[max(10px,1.75cqw)] font-bold leading-tight underline-offset-4 group-hover:underline ${color}`}>
        {room}
        {needs > 0 && <strong data-needs={room} className={`min-w-[1.4em] rounded-full px-[.35em] tabular-nums ${isNext ? 'bg-night text-white' : 'bg-lamp text-night'}`}>{needs}</strong>}
      </span>
    </button>
  );
}

/** The person in the next room asks for the owner. The card above says for what. */
function Bubble({ room }: { room: Room }) {
  const { head } = PLACES[room];
  return head && (
    <span
      aria-hidden="true"
      data-bubble={room}
      style={{ left: percent(head[0] + 34, WIDTH), top: percent(head[1] - 30, HEIGHT) }}
      className="bubble pointer-events-none absolute whitespace-nowrap rounded-[1cqw] rounded-bl-none bg-white px-[.8cqw] py-[.3cqw] text-[max(9px,1.4cqw)] font-bold leading-tight text-night shadow-lg"
    >
      I need you
    </span>
  );
}

type Props = { next: Room | null; /** How much only the owner can do, in each room. */ needs: Partial<Record<Room, number>>; onOpen: (room: Room) => void };

/** The office. Only rooms that need the owner have a number and somebody who moves. */
export function Office({ next, needs, onOpen }: Props) {
  const busy = ROOMS.filter((room) => needs[room]);
  return (
    <div className="relative overflow-hidden rounded-2xl [container-type:inline-size]">
      <img src={picture} width={WIDTH} height={HEIGHT} alt="The office from above: eight rooms around the long table of the Strategy room" className="block h-auto w-full dark:brightness-[.8]" />
      {/* Under the shade of the sign, so that a head in a dim room is dim too. */}
      <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} className="pointer-events-none absolute inset-0 h-full w-full dark:brightness-[.8]" aria-hidden="true">
        {busy.map((room) => <Head key={room} room={room} />)}
      </svg>
      {next && <Sign room={next} />}
      {ROOMS.map((room) => (
        <RoomButton key={room} room={room} needs={needs[room] ?? 0} isNext={room === next} onOpen={() => onOpen(room)} />
      ))}
      {next && <Bubble room={next} />}
    </div>
  );
}
