import type { ReactNode } from 'react';
import { Brand, Logo } from '../Brand.tsx';
import picture from '../office/office.webp';

/**
 * The name and what it is, for someone who came by a link. `withOffice`: where the office itself is not on the page.
 * `isBack`: for someone who came before, the name only, so that their own projects are on the first screen.
 */
export function Masthead({ children, withOffice = false, isBack = false }: { children?: ReactNode; withOffice?: boolean; isBack?: boolean }) {
  if (isBack) return <header className="border-b-4 border-night pb-4 dark:border-lampEdge"><h1><Brand className="" /></h1></header>;
  // One page has one first heading: above a project's board, that is the project's name.
  const Name = withOffice ? 'h1' : 'p';
  return (
    <header className={withOffice ? 'grid items-center gap-8 border-b-4 border-night pb-8 lg:grid-cols-[1fr_1.2fr] dark:border-lampEdge' : 'border-b-4 border-night pb-6 dark:border-lampEdge'}>
      <div>
        <Logo className="mb-4 h-28" />
        <Name className={`font-black tracking-tight ${withOffice ? 'text-5xl sm:text-6xl' : 'text-4xl sm:text-5xl'}`}>LC Boardroom</Name>
        <p className={`mt-3 max-w-prose text-xl ${withOffice ? 'sm:text-2xl' : ''}`}>Your LaneConductor tracks as an office: what needs you, room by room. The talking happens in Claude.</p>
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
