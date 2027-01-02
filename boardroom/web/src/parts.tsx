import { useEffect, useRef, useState, type AnchorHTMLAttributes, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { LONGEST_FILE, type ProjectFile } from '../../shared/api.ts';
import { forPasting } from './desk/forClaude.ts';

const focus = 'focus-visible:outline focus-visible:outline-4 focus-visible:outline-ink disabled:opacity-50';
/** A button stands up from the page, and goes down when it is pressed. */
const main = 'rounded-2xl border-b-[5px] border-lampEdge bg-lamp text-night px-6 py-3 text-lg font-extrabold enabled:active:translate-y-[3px] enabled:active:border-b-2';

export function MainButton({ className = '', ...props }: ButtonHTMLAttributes<HTMLButtonElement>) {
  return <button type="button" {...props} className={`${main} enabled:hover:brightness-105 ${focus} ${className}`} />;
}

const side = `rounded-2xl border-2 border-b-[5px] border-ink bg-card px-5 py-2 font-bold active:translate-y-[3px] active:border-b-2 ${focus}`;
/** For a note on a room's board, in its own colour of text. */
const small = `rounded-lg border border-current px-2.5 py-0.5 text-sm font-semibold ${focus}`;

export function SideButton(props: ButtonHTMLAttributes<HTMLButtonElement>) {
  return <button type="button" {...props} className={`${side} enabled:hover:bg-ground`} />;
}

export function SmallButton(props: ButtonHTMLAttributes<HTMLButtonElement>) {
  return <button type="button" {...props} className={small} />;
}

/** For what is possible but not the thing to do here. */
export function QuietButton(props: ButtonHTMLAttributes<HTMLButtonElement>) {
  return <button type="button" {...props} className={`rounded underline underline-offset-4 ${focus}`} />;
}

export function SideLink({ small: isSmall = false, main = false, ...props }: AnchorHTMLAttributes<HTMLAnchorElement> & { small?: boolean; /** The next thing to do here. */ main?: boolean }) {
  return <a {...props} className={main ? `rounded-2xl border-b-[5px] border-lampEdge bg-lamp text-night px-6 py-3 text-lg font-extrabold hover:brightness-105 active:translate-y-[3px] active:border-b-2 ${focus}` : isSmall ? small : `${side} hover:bg-ground`} />;
}

/**
 * Copies a text. One with text of a project in it can be looked at afterwards, before it is pasted; it is also shown when the
 * browser refuses to copy. `isShown`: the page shows it already. `asIs`: copied exactly, as it holds no text of a project.
 */
export function Copy({ text, label = 'Copy for Claude', done = 'Copied, paste it in Claude', name, main = false, small: isSmall = false, isShown = false, asIs = false }: { text: string; small?: boolean; /** The next thing to do here. */ main?: boolean; label?: string; done?: string; /** For a screen reader, when the label is not enough. */ name?: string; isShown?: boolean; asIs?: boolean }) {
  const given = asIs ? text : forPasting(text);
  // What was said about another text does not hold for this one.
  const [copied, setCopied] = useState<{ text: string; said: string } | null>(null);
  const said = copied?.text === given ? copied.said : label;
  const [isOpen, setOpen] = useState(false);
  const failed = said === 'Could not copy';
  const canLook = said === done && !asIs;
  const copy = () => navigator.clipboard.writeText(given).then(() => setCopied({ text: given, said: done }), () => setCopied({ text: given, said: 'Could not copy' }));
  const Button = main ? MainButton : isSmall ? SmallButton : SideButton;
  return (
    <>
      <Button onClick={copy} aria-label={said === label ? name : undefined}><span aria-live="polite">{said}</span></Button>
      {canLook && !isShown && <QuietButton onClick={() => setOpen(!isOpen)} aria-expanded={isOpen}>{isOpen ? 'Hide it' : 'Show the text'}</QuietButton>}
      {!isShown && (failed || (canLook && isOpen)) && (
        // After its neighbours in a row, on a line of its own.
        <p className="order-last max-h-60 w-full min-w-0 basis-full overflow-y-auto whitespace-pre-wrap break-words rounded-xl bg-ground px-4 py-3 text-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-ink" tabIndex={0} role="region" aria-label="What you copied" dir="auto">{given}</p>
      )}
    </>
  );
}

export const input = 'w-full rounded-xl border-2 border-ink bg-card px-4 py-2 focus-visible:outline focus-visible:outline-4 focus-visible:outline-lamp';

/** The heading of a new view. It takes the focus, so that a keyboard and a screen reader go on from there. */
export function ViewTitle({ children }: { children: ReactNode }) {
  const title = useRef<HTMLHeadingElement>(null);
  useEffect(() => title.current?.focus({ preventScroll: true }), []);
  return <h2 ref={title} tabIndex={-1} className="text-3xl font-extrabold outline-none">{children}</h2>;
}

const dayFormat = (timeZone?: string) => new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone });
const [ownDay, writtenDay] = [dayFormat(), dayFormat('UTC')];
/** A moment falls on the owner's own day; a date like 2026-12-31 is that day everywhere. */
export const day = (iso: string) => (iso.length === 10 ? writtenDay : ownDay).format(new Date(iso));

const moment = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
/** For work that a closed session left behind as running. */
export const runsTooLong = (since: string) => `Its track says that Claude has been at work since ${moment.format(new Date(since))}. Is that still so?`;

export function Problem({ children }: { children: string | null }) {
  return children && <p role="alert" className="rounded-xl bg-card px-5 py-3 font-semibold">{children}</p>;
}

/** Something to look up, not to do: closed until the owner opens it. */
export function Fold({ title, open, children }: { title: string; open?: boolean; children: ReactNode }) {
  return (
    <details open={open}>
      <summary className="cursor-pointer text-xl font-bold focus-visible:outline focus-visible:outline-2 focus-visible:outline-ink">{title}</summary>
      {children}
    </details>
  );
}

/** Files to open one by one, shown as they are written. */
export function FileList({ files }: { files: ProjectFile[] }) {
  return (
    <div className="divide-y-2 divide-ground">
      {files.filter((f) => f.text !== null).map(({ name, title, text }) => (
        <details key={name} className="py-3">
          <summary className="cursor-pointer font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:outline-ink">
            {title} <span className="font-normal text-ink/80">{name}</span>
          </summary>
          <div className="mt-3 max-h-[32rem] overflow-y-auto whitespace-pre-wrap break-words" tabIndex={0} role="region" aria-label={name} dir="auto">{text}</div>
          {text!.length > LONGEST_FILE && <p className="mt-2 text-ink/80">This file is very long. A meeting gets only its first {LONGEST_FILE.toLocaleString('en-GB')} characters.</p>}
        </details>
      ))}
    </div>
  );
}
