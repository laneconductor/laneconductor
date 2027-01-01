export const STARS = 3;

/** One star for each third of the way. */
export const starsFor = (value: number, goal: number) => Math.min(STARS, Math.max(0, Math.floor((value / goal) * STARS + 1e-9)));

export function Stars({ won, small = false }: { won: number; small?: boolean }) {
  return (
    <span role="img" aria-label={`${won} of ${STARS} stars`} className="flex gap-1">
      {Array.from({ length: STARS }, (_, i) => (
        <svg key={i} viewBox="0 0 24 24" aria-hidden="true" strokeWidth="1.5" strokeLinejoin="round" className={`${small ? 'h-4 w-4' : 'h-6 w-6'} stroke-ink ${i < won ? 'fill-lamp' : 'fill-none opacity-50'}`}>
          <path d="M12 2.5l2.9 6.1 6.6.9-4.8 4.6 1.2 6.6L12 17.5l-5.9 3.2 1.2-6.6L2.5 9.5l6.6-.9z" />
        </svg>
      ))}
    </span>
  );
}

export function Bar({ value, goal }: { value: number; goal: number }) {
  return (
    <div className="h-4 overflow-hidden rounded-full bg-ground" aria-hidden="true">
      <div className="h-full rounded-full bg-lamp" style={{ width: `${Math.min(100, Math.max(0, (value / goal) * 100))}%` }} />
    </div>
  );
}
