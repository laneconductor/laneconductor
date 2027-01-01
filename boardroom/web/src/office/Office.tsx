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

/** A room as a button over its place in the picture, with its name. */
function RoomButton({ room, isNext, isOpen, onOpen }: { room: Room; isNext: boolean; isOpen: boolean; onOpen: () => void }) {
  const { floor, door } = PLACES[room];
  const isUpper = door && door[1] < CHAIR[1];
  const xs = floor.map((p) => p[0]);
  const ys = floor.map((p) => p[1]);
  const [left, right, bottom] = [Math.min(...xs), Math.max(...xs), Math.max(...ys)];
  // The names of the upper rooms are on the wall above their floor.
  const top = isUpper ? 40 : Math.min(...ys);
  const place = isUpper ? 'items-start justify-center' : door ? 'items-end justify-center pb-[1cqw]' : 'items-end justify-start pb-[3cqw] pl-[3.5cqw]';
  const color = isNext ? 'bg-lamp text-night' : isUpper ? 'text-white' : 'bg-white/85 text-night';
  return (
    <button
      type="button"
      onClick={onOpen}
      aria-pressed={isOpen}
      aria-label={isNext ? `${room}, go here next` : room}
      style={{ left: percent(left, WIDTH), top: percent(top, HEIGHT), width: percent(right - left, WIDTH), height: percent(bottom - top, HEIGHT) }}
      className={`group absolute flex focus-visible:z-10 focus-visible:outline focus-visible:outline-4 focus-visible:outline-white ${place}`}
    >
      <span className={`rounded-full px-[.9cqw] py-[.25cqw] text-center text-[max(10px,1.75cqw)] font-bold leading-tight underline-offset-4 group-hover:underline group-aria-pressed:underline ${color}`}>
        {room}
      </span>
    </button>
  );
}

export function Office({ next, open, onOpen }: { next: Room | null; open: Room; onOpen: (room: Room) => void }) {
  return (
    <div className="relative overflow-hidden rounded-2xl [container-type:inline-size]">
      <img src={picture} width={WIDTH} height={HEIGHT} alt="The office from above: eight rooms around the long table of the Strategy room" className="block h-auto w-full dark:brightness-[.8]" />
      {next && <Sign room={next} />}
      {ROOMS.map((room) => (
        <RoomButton key={room} room={room} isNext={room === next} isOpen={room === open} onOpen={() => onOpen(room)} />
      ))}
    </div>
  );
}
