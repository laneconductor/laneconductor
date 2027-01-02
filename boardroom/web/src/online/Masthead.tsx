import type { ReactNode } from 'react';
import picture from '../office/office.webp';

/** The name and what it is, for someone who came by a link. `withOffice`: where the office itself is not on the page. */
export function Masthead({ children, withOffice = false }: { children?: ReactNode; withOffice?: boolean }) {
  // One page has one first heading: above a project's board, that is the project's name.
  const Name = withOffice ? 'h1' : 'p';
  return (
    <header className={`overflow-hidden rounded-3xl border-b-8 border-lamp bg-night text-white ${withOffice ? 'lg:grid lg:grid-cols-[1fr_1.25fr] lg:items-center' : ''}`}>
      <div className="px-6 py-6 sm:px-8">
        <Name className="text-4xl font-extrabold sm:text-5xl">LC Boardroom</Name>
        <p className="mt-3 max-w-prose text-xl">Your LaneConductor tracks as an office: what needs you, room by room. The talking happens in Claude.</p>
        {children}
      </div>
      {withOffice && <img src={picture} width={2240} height={1260} alt="The office from above: rooms around a long table" className="block h-auto w-full" />}
    </header>
  );
}
