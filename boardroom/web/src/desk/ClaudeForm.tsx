import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { Copy, MainButton, SideButton } from '../parts.tsx';
import { forPasting } from './forClaude.ts';

/** A form whose last step is a text to paste in Claude, because only Claude writes into a project. */
export function ClaudeForm({ children, then, textFrom, onClose }: { children: ReactNode; /** What happens here once Claude has done it. */ then: string; /** null when there is nothing to write. */ textFrom: (data: FormData) => string | null; onClose: () => void }) {
  const [text, setText] = useState<string | null>(null);
  const next = useRef<HTMLParagraphElement>(null);
  useEffect(() => next.current?.focus(), [text]);
  if (text !== null) {
    return (
      <div className="mt-4 flex flex-col items-start gap-4">
        <p ref={next} tabIndex={-1} className="outline-none">Copy this and paste it in Claude. {then}</p>
        <p className="max-h-60 w-full overflow-y-auto whitespace-pre-wrap break-words rounded-xl bg-ground px-4 py-3 text-sm" tabIndex={0} role="region" aria-label="For Claude" dir="auto">{forPasting(text)}</p>
        <div className="flex flex-wrap gap-3"><Copy main isShown text={text} /><SideButton onClick={onClose}>Close</SideButton></div>
      </div>
    );
  }
  const go = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const made = textFrom(new FormData(event.currentTarget));
    if (made === null) onClose(); else setText(made);
  };
  return (
    <form onSubmit={go} className="mt-4 flex flex-col gap-4">
      {children}
      <div className="flex flex-wrap gap-3"><MainButton type="submit">Next</MainButton><SideButton onClick={onClose}>Cancel</SideButton></div>
    </form>
  );
}
