import { useAway } from '../away.ts';
import { AskClaude } from '../online/AskClaude.tsx';
import { commandMessage } from '../online/messages.ts';
import { Copy, SideLink } from '../parts.tsx';

const COMMAND = { Plan: 'plan', Run: 'implement' };

/** Opens a terminal with Claude in the project and the command typed in. Claude starts only when the owner presses Enter there. */
export const claudeLink = (folder: string, command: string) => `claude-cli://open?cwd=${encodeURIComponent(folder)}&q=${encodeURIComponent(command)}`;

/** The owner plans or builds a track in Claude itself, with LaneConductor's command, and sees and answers everything there. */
export function InClaude({ what, track, folder }: { what: keyof typeof COMMAND; track: number; folder: string }) {
  const command = `/laneconductor:${COMMAND[what]} ${track}`;
  if (useAway()) return <AskClaude message={commandMessage(track, command)} label={`${what} in Claude`} name={`${what} track ${track} in Claude`} />;
  return (
    <>
      <SideLink href={claudeLink(folder, command)} aria-label={`${what} track ${track} in Claude`}>{what} in Claude</SideLink>
      <Copy text={command} label="Copy" name={`Copy the ${what.toLowerCase()} command for track ${track}`} />
    </>
  );
}
