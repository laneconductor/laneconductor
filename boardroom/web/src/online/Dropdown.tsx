import { useEffect, useId, useRef, useState, type ReactNode } from 'react';

/** One entry of what a drop-down opens, a link or a button. */
export const entry = 'block w-full rounded-xl px-4 py-3 text-left font-bold [overflow-wrap:anywhere] hover:bg-ground focus-visible:outline focus-visible:outline-2 focus-visible:outline-ink aria-[current=page]:bg-ground';

/**
 * A button and what it opens. A press elsewhere, Escape or leaving it with the keyboard closes it.
 * On a wide screen what opens hangs from its button; on a narrow one it takes the width of the bar, which is the positioned box there.
 */
export function Dropdown({ label, said, icon, className = '', children }: { label: string; /** Before the label, for a screen reader. */ said?: string; /** Shown in place of the label, which is then for a screen reader. */ icon?: ReactNode; className?: string; children: ReactNode }) {
  const [isOpen, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const id = useId();
  useEffect(() => {
    if (!isOpen) return;
    const onPress = (event: PointerEvent) => { if (!box.current?.contains(event.target as Node)) setOpen(false); };
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      setOpen(false);
      button.current?.focus();
    };
    document.addEventListener('pointerdown', onPress);
    document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('pointerdown', onPress); document.removeEventListener('keydown', onKey); };
  }, [isOpen]);
  return (
    <div ref={box} className={`sm:relative ${className}`} onBlur={(event) => { if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) setOpen(false); }}>
      <button ref={button} type="button" aria-expanded={isOpen} aria-controls={id} onClick={() => setOpen(!isOpen)}
        className="flex h-11 max-w-full items-center justify-center gap-2 rounded-xl border-2 border-ink/40 bg-card px-3 font-bold hover:bg-ground focus-visible:outline focus-visible:outline-4 focus-visible:outline-lamp">
        {said && <span className="sr-only">{said}</span>}
        {icon}
        <span className={icon ? 'sr-only' : 'truncate'}>{label}</span>
        {!icon && <span aria-hidden="true">▾</span>}
      </button>
      <div id={id} hidden={!isOpen} className="absolute right-0 top-full z-30 mt-2 max-h-[70vh] w-full overflow-y-auto sm:w-72 rounded-2xl border-2 border-night bg-card p-2 shadow-[0_18px_40px_rgb(59_31_12/0.28)] dark:border-lampEdge">{children}</div>
    </div>
  );
}
