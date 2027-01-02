import type { ReactNode } from 'react';
import { blocksOf, type Block } from '../../../shared/read/blocks.ts';

const INLINE = /(`[^`]+`|\*\*[^*]+\*\*)/;
const INDENT = ['', 'ml-6', 'ml-12', 'ml-16'];

/** A line with its code and bold parts. A link stays text: a file of a repository would decide where it leads. */
const inline = (text: string): ReactNode[] => text.split(INLINE).map((part, i) => {
  if (i % 2 === 0) return part.replace(/\[([^[\]]*)\]\(([^()\s]+)\)/g, '$1 ($2)');
  return part.startsWith('`')
    ? <code key={i} className="rounded bg-ground px-1 text-[0.9em]">{part.slice(1, -1)}</code>
    : <strong key={i}>{part.slice(2, -2)}</strong>;
});

function Mark({ item }: { item: Extract<Block, { is: 'item' }> }) {
  if (item.mark === 'done' || item.mark === 'open') {
    return <span role="img" aria-label={item.mark === 'done' ? 'Done' : 'Not done'} className="shrink-0">{item.mark === 'done' ? '☑' : '☐'}</span>;
  }
  return <span aria-hidden="true" className="shrink-0 tabular-nums">{item.mark === 'number' ? item.number : '•'}</span>;
}

/** A file of a track, made readable. It is never taken as a page: every part of it is shown as text. */
export function Doc({ text }: { text: string }) {
  return (
    <div className="flex flex-col gap-2 break-words">
      {blocksOf(text).map((b, i) => {
        if (b.is === 'heading') {
          const Heading = b.level <= 2 ? 'h3' : 'h4';
          return <Heading key={i} dir="auto" className={`mt-2 font-extrabold ${b.level === 1 ? 'text-xl' : b.level === 2 ? 'text-lg' : ''}`}>{inline(b.text)}</Heading>;
        }
        if (b.is === 'code') return <pre key={i} tabIndex={0} className="overflow-x-auto rounded-lg bg-ground p-3 text-sm">{b.text}</pre>;
        if (b.is === 'item') return <p key={i} dir="auto" className={`flex gap-2 ${INDENT[b.depth]}`}><Mark item={b} /><span className="min-w-0">{inline(b.text)}</span></p>;
        return <p key={i} dir="auto" className={b.quoted ? 'border-l-4 border-ground pl-3' : ''}>{inline(b.text)}</p>;
      })}
    </div>
  );
}
