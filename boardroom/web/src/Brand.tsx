import mark from './mark.png';

/** Whose page this is: LaneConductor's mark with the name beside it. Online it leads to the choosing page. */
export function Brand({ href, className = 'mb-6' }: { href?: string; className?: string }) {
  const Frame = href ? 'a' : 'div';
  return (
    <Frame href={href} data-brand className={`flex w-fit items-center gap-2 ${className}`}>
      <img src={mark} width={36} height={36} alt="" className="h-9 w-9 shrink-0 rounded-lg" />
      <span className="whitespace-nowrap text-lg font-extrabold">LC Boardroom</span>
    </Frame>
  );
}
