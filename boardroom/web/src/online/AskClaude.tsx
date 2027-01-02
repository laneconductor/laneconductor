import { useState } from 'react';
import { useAway } from '../away.ts';
import { Copy, MainButton, SideButton, SideLink, SmallButton } from '../parts.tsx';
import { claudeWebLink } from './messages.ts';

type Props = { message: string; label: string; /** For a screen reader, when the label is not enough. */ name?: string; main?: boolean; small?: boolean };

/** Opens Claude on the web with the repository chosen and the message filled in, and offers the message to copy. */
export function AskClaude({ message, label, name, main = false, small = false }: Props) {
  const repo = useAway()?.repo ?? null;
  const [isShown, setShown] = useState(false);
  const what = name ?? label;
  if (repo === null) {
    const Button = main ? MainButton : small ? SmallButton : SideButton;
    return (
      <>
        <Button onClick={() => setShown(!isShown)} aria-expanded={isShown} aria-label={name}>{label}</Button>
        {isShown && (
          <div className="order-last flex w-full min-w-0 basis-full flex-col items-start gap-2 break-words rounded-xl bg-ground px-4 py-3 text-sm text-ink" role="region" aria-label="The message for Claude">
            <p>In your own project this opens Claude with your repository and this message: {message}</p>
            <Copy small asIs text={message} label="Copy the message" done="Copied, paste it in Claude" name={`Copy the message: ${what}`} />
          </div>
        )}
      </>
    );
  }
  return (
    <>
      <SideLink main={main} small={small} href={claudeWebLink(repo, message)} target="_blank" rel="noreferrer" aria-label={name}>{label}</SideLink>
      <Copy small={small} asIs text={message} label="Copy the message" done="Copied, paste it in Claude" name={`Copy the message: ${what}`} />
    </>
  );
}

/** Stands beside the buttons: Claude reads the files that the buttons point at. */
export function Trust() {
  const repo = useAway()?.repo;
  return repo ? <p className="text-sm text-ink/80">Claude will read the files of {repo}, so open it only for a repository you trust. It works on a branch of its own: merge that on GitHub, then press Refresh here.</p> : null;
}
