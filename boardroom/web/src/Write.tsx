import { useEffect, useId, useRef, useState, type ReactNode, type Ref, type TextareaHTMLAttributes } from 'react';
import { input } from './parts.tsx';

/** What we use of the browser's own speech recognition; TypeScript does not know it yet. */
type Recognition = {
  lang: string; continuous: boolean; interimResults: boolean;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start(): void; stop(): void; abort(): void;
};
const browser = window as { SpeechRecognition?: new () => Recognition; webkitSpeechRecognition?: new () => Recognition };
const Speech = browser.SpeechRecognition ?? browser.webkitSpeechRecognition;

const STORED = 'boardroom-speaks';
const nameOf = (code: string) => new Intl.DisplayNames([code], { type: 'language' }).of(code.split('-')[0]!) ?? code;
/** The browser's own languages first, one of each, and always English and Hebrew. */
const LANGUAGES = [...navigator.languages, 'en-US', 'he-IL'].filter((code, i, all) => all.findIndex((c) => c.split('-')[0] === code.split('-')[0]) === i);

const WHY: Record<string, string | undefined> = {
  'not-allowed': 'The browser does not let this page use the microphone. Allow it beside the address, and press again.',
  'audio-capture': 'No microphone was found.',
  'network': 'This browser could not turn the speech into text. Chrome and Edge can, with an internet connection.',
  'service-not-allowed': 'This browser cannot turn speech into text. Chrome and Edge can.',
  'language-not-supported': 'This browser does not know that language.',
};

type Props = TextareaHTMLAttributes<HTMLTextAreaElement> & { label: ReactNode; ref?: Ref<HTMLTextAreaElement> };

/** A field to write in, or to speak into where the browser can. What was said stands there to be read before it is sent. */
export function Write({ label, ref, className = '', ...props }: Props) {
  const id = useId();
  const box = useRef<HTMLDivElement>(null);
  const running = useRef<Recognition | null>(null);
  const [listens, setListens] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const [language, setLanguage] = useState(() => LANGUAGES.find((l) => l === localStorage.getItem(STORED)) ?? LANGUAGES[0]!);
  useEffect(() => () => running.current?.abort(), []);

  const speak = () => {
    const field = box.current!.querySelector('textarea')!;
    const before = field.value && !/\s$/.test(field.value) ? `${field.value} ` : field.value;
    let written = field.value;
    const heard = new Speech!();
    Object.assign(heard, { lang: language, continuous: true, interimResults: true });
    heard.onresult = ({ results }) => {
      if (running.current !== heard) return;
      // The owner sent it or went on by hand, so what is there now is theirs.
      if (field.value !== written) { heard.abort(); return; }
      const said = Array.from(results, (r) => r[0]!.transcript.trim()).filter(Boolean).join(' ');
      // Set like typing, so that React hears of it.
      Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value')!.set!.call(field, (before + said).slice(0, props.maxLength));
      written = field.value;
      field.dispatchEvent(new Event('input', { bubbles: true }));
      field.scrollTop = field.scrollHeight;
    };
    heard.onerror = ({ error }) => setProblem(WHY[error] ?? null);
    heard.onend = () => {
      if (running.current !== heard) return;
      running.current = null;
      setListens(false);
    };
    running.current?.abort();
    running.current = heard;
    setProblem(null);
    setListens(true);
    heard.start();
  };

  return (
    <div ref={box} className="min-w-0">
      <div className="relative">
        <label htmlFor={id} className="block font-semibold">{label}</label>
        <textarea id={id} ref={ref} dir="auto" rows={2} {...props} className={`mt-1 block ${Speech ? 'min-h-[6.75rem] pb-12' : ''} ${input} ${className}`} />
        {Speech && (
          <div className="absolute inset-x-3 bottom-2 flex items-center justify-end gap-2 bg-card">
            <p className="min-w-0 grow truncate text-sm">{listens && 'Listening'}</p>
            <select aria-label="The language you speak" value={language} disabled={listens} onChange={(e) => { setLanguage(e.target.value); localStorage.setItem(STORED, e.target.value); }} className="rounded bg-card py-1 text-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-ink">
              {LANGUAGES.map((l) => <option key={l} value={l}>{nameOf(l)}</option>)}
            </select>
            <button
              type="button"
              aria-pressed={listens}
              title="Your browser turns the speech into text. Chrome sends the sound to Google for that."
              onClick={listens ? () => running.current?.stop() : speak}
              className="flex items-center gap-2 rounded-lg border-2 border-ink px-3 py-1 text-sm font-semibold hover:bg-ground focus-visible:outline focus-visible:outline-4 focus-visible:outline-ink aria-pressed:border-lamp aria-pressed:bg-lamp aria-pressed:text-night"
            >
              <svg viewBox="0 0 24 24" aria-hidden className="h-4 w-4 fill-none stroke-current stroke-2"><rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5 11a7 7 0 0 0 14 0M12 18v3" /></svg>
              {listens ? 'Stop' : 'Speak'}
            </button>
          </div>
        )}
      </div>
      {problem && <p role="alert" className="mt-2 font-semibold">{problem}</p>}
    </div>
  );
}
