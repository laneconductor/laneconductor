import { useAway } from '../away.ts';
import { Copy } from '../parts.tsx';

type Props = { message: string; label: string; /** For a screen reader, when the label is not enough. */ name?: string; main?: boolean; small?: boolean };

/** Copies the message for Claude. The owner pastes it where the repository is open and their plugins are; nothing opens by itself. */
export function AskClaude({ message, label, name, main = false, small = false }: Props) {
  return <Copy main={main} small={small} asIs text={message} label={`Copy: ${label}`} name={name && `Copy: ${name}`} />;
}

/** Stands beside the buttons: Claude reads the files that the buttons point at. */
export function Trust() {
  const repo = useAway()?.repo;
  return repo ? <p className="text-sm text-ink/80">Paste it in Claude where {repo} is open and your plugins are. Claude will read its files, so do this only for a repository you trust. When the change is on GitHub, press Refresh here.</p> : null;
}
