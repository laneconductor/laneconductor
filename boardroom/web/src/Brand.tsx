import logo from './logo.webp';

/** LaneConductor's logo: the lanes, with its name written under them in the picture itself. */
export function Logo({ className }: { className: string }) {
  return <img src={logo} width={400} height={288} alt="LaneConductor" className={`w-auto rounded-2xl ${className}`} />;
}

/** Whose page this is, above a page that has no masthead. Online it leads to the choosing page. */
export function Brand({ href, className = 'mb-6' }: { href?: string; className?: string }) {
  const Frame = href ? 'a' : 'div';
  return (
    <Frame href={href} data-brand className={`flex w-fit items-center gap-4 ${className}`}>
      <Logo className="h-20" />
      <span className="text-2xl font-black">LC Boardroom</span>
    </Frame>
  );
}
