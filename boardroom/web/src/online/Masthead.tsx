import type { ReactNode } from 'react';
import picture from '../office/office.webp';

/** What the page is, for someone who came by a link, under the bar that names it. `withOffice`: where the office itself is not on the page. */
export function Masthead({ children, withOffice = false }: { children?: ReactNode; withOffice?: boolean }) {
  // One page has one first heading: above a project's board, that is the project's name.
  const Name = withOffice ? 'h1' : 'p';
  return (
    <header className={withOffice ? 'grid items-center gap-8 border-b-4 border-night pb-8 lg:grid-cols-[1fr_1.2fr] dark:border-lampEdge' : 'border-b-4 border-night pb-6 dark:border-lampEdge'}>
      <div>
        <Name className={`font-extrabold tracking-tight ${withOffice ? 'text-3xl sm:text-4xl' : 'text-2xl'}`}>Run your business like a game</Name>
        <p className="mt-3 max-w-prose text-lg">For one person or a small team. Your LaneConductor tracks become an office that shows what needs you, room by room, and a board meeting brings opinions you did not think of. The talking happens in Claude.</p>
        <p className="mt-2"><a className="font-semibold underline underline-offset-4" href="https://laneconductor.com/#boardroom">Watch the 45-second film</a></p>
        {children}
      </div>
      {withOffice && (
        <div className="rotate-1 rounded-3xl border-2 border-night bg-card p-2 shadow-[0_18px_40px_rgb(59_31_12/0.28)] sm:p-3 dark:border-lampEdge">
          <img src={picture} width={2240} height={1260} alt="The office from above: rooms around a long table" className="block h-auto w-full rounded-2xl dark:brightness-[.85]" />
        </div>
      )}
    </header>
  );
}
