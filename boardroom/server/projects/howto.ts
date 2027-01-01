import type { ReadyText, Step } from '../../shared/api.ts';
import { readText } from './text.ts';

/** `fence` is null outside a code block; `edge` is the line that opens or closes one. */
type Line = { text: string; fence: 'edge' | 'inside' | null };
type Section = { level: number; title: string; lines: Line[]; /** A code block in this file is never closed, so nobody knows where one ends. */ isBroken: boolean };

const plain = (text: string) => text.replace(/\*\*|`/g, '').replace(/\s+/g, ' ').trim();

/** The lines, and which of them stand in a code block. One closes with the sign that opened it, at least as many times. */
function linesOf(text: string): { lines: Line[]; isBroken: boolean } {
  let open: string | null = null;
  const lines = text.split(/\r?\n/).map((line): Line => {
    const [, sign, after] = /^\s*(`{3,}|~{3,})(.*)$/.exec(line) ?? [];
    if (open === null) {
      if (!sign) return { text: line, fence: null };
      open = sign;
      return { text: line, fence: 'edge' };
    }
    if (!sign?.startsWith(open) || after!.trim()) return { text: line, fence: 'inside' };
    open = null;
    return { text: line, fence: 'edge' };
  });
  return { lines, isBroken: open !== null };
}

/** Every heading with the lines up to the next one. A "#" inside a code block is no heading. */
function sectionsOf(text: string): Section[] {
  const { lines, isBroken } = linesOf(text);
  const sections: Section[] = [{ level: 0, title: '', lines: [], isBroken }];
  for (const line of lines) {
    const heading = line.fence || isBroken && /^\s*[`~]{3}/.test(line.text) ? null : /^(#{1,6})\s+(.*)$/.exec(line.text);
    if (heading) sections.push({ level: heading[1]!.length, title: plain(heading[2]!).slice(0, 200), lines: [], isBroken });
    else sections.at(-1)!.lines.push(line);
  }
  // No draft has more; without an end, a file of headings only would take very long.
  return sections.slice(0, 500);
}

/** The steps of a numbered list. A line that goes on below its number belongs to it. */
function numbered(lines: Line[]): string[] {
  const steps: string[][] = [];
  let goesOn = false;
  for (const { text } of lines) {
    const step = /^\s{0,3}\d+[.)]\s+(.*)$/.exec(text)?.[1];
    if (step !== undefined) steps.push([step]);
    else if (goesOn && text.trim()) steps.at(-1)!.push(text);
    goesOn = text.trim() !== '' && steps.length > 0;
  }
  return steps.map((parts) => plain(parts.join(' ')));
}

/** "Post 1", "First message", "Mail to Ann: the offer". Not "Notes on the post" or "Who gets the message". */
const NAMES_A_TEXT = /^(?:[\w-]+ ){0,2}(?:posts?|messages?|dm|e?-?mails?|title|body|follow-?up|invitation|reply|comment)(?: \d+)?(?:$|[:,]| (?:for|to|in|on) )/i;
const IS_ABOUT_IT = /\b(notes?|private|internal|who|what|why|when|how|on the|of the|about|not)\b/i;
const namesAText = (title: string) => {
  // Without a number in front, words in brackets, and signs like a tick.
  const words = title.replace(/^\d+[.)] /, '').replace(/\([^()]*\)/g, ' ').replace(/[^\p{L}\p{N}:,/'’-]+/gu, ' ').trim();
  return NAMES_A_TEXT.test(words) && !IS_ABOUT_IT.test(title.split(':')[0]!);
};

/** Takes the comments of Markdown out, which nobody sees in the finished page. */
function withoutComments(text: string): { text: string; comments: string[] } {
  const [first = '', ...parts] = text.split('<!--');
  const comments: string[] = [];
  const kept = parts.map((part) => {
    const end = part.indexOf('-->');
    comments.push(end < 0 ? part : part.slice(0, end));
    return end < 0 ? '' : part.slice(end + 3);
  });
  return { text: [first, ...kept].join(''), comments };
}

const isLabel = (text: string) => /^\*\*[^*]+\*\*:?$/.test(text);
/** A whole paragraph in brackets, or one that calls itself a note. */
const isNote = (text: string) => /^[*_]{0,2}[([][\s\S]*[)\]][*_]{0,2}$/.test(text) && !/^\[[^\]]*\]\(/.test(text) || /^[*_]{0,2}(internal\b|private\b|todo\b|note( to [^:\n]{1,40})?:)/i.test(text);
/** "[name]", "TODO": still to be filled in or decided. A link's words in brackets are not. */
const openIn = (text: string) => [...new Set(text.match(/\[[^[\]\n]{1,80}\](?!\()|\b(?:TODO|TBD)\b/g) ?? [])];

/**
 * The words to send from one section: its code blocks, or else its quotes, or else all of it. What stands around them is a note to
 * the owner. Where it is not clear which is which, `text` is null: nothing goes out by accident.
 */
function textsIn({ title, lines, isBroken }: Section, left: string[]): ReadyText[] {
  const blocks: { kind: 'fence' | 'quote' | 'words'; lines: string[] }[] = [];
  let isNew = true;
  let isOpen = false;
  for (const { text: line, fence } of lines) {
    if (fence === 'edge') {
      isOpen = !isOpen;
      if (isOpen) blocks.push({ kind: 'fence', lines: [] });
      isNew = true;
      continue;
    }
    if (!fence && (!line.trim() || /^\s*(?:-[-\s]*-[-\s]*-|\*[*\s]*\*[*\s]*\*|_[_\s]*_[_\s]*_)[-*_\s]*$/.test(line.slice(0, 200)))) { isNew = true; continue; }
    const kind = fence ? 'fence' : /^\s*>/.test(line) ? 'quote' : 'words';
    if (kind !== 'fence' && (isNew || blocks.at(-1)?.kind !== kind)) blocks.push({ kind, lines: [] });
    blocks.at(-1)!.lines.push(kind === 'quote' ? line.replace(/^\s*>\s?/, '') : line);
    isNew = false;
  }
  const comments: string[] = [];
  const made = blocks.map(({ kind, lines: own }) => {
    const raw = own.join('\n');
    if (kind === 'fence') return { kind, text: raw.trim() };
    const { text, comments: found } = withoutComments(raw);
    comments.push(...found);
    return { kind, text: text.trim() };
  }).filter((b) => b.text);

  const best = (['fence', 'quote', 'words'] as const).find((kind) => made.some((b) => b.kind === kind && (kind !== 'words' || !isNote(b.text))));
  if (!best) return [];
  const isSent = (b: (typeof made)[number]) => b.kind === best && (best !== 'words' || !isNote(b.text));
  const around = made.filter((b) => !isSent(b) && !isLabel(b.text));
  const length = (list: { text: string }[]) => list.reduce((sum, b) => sum + b.text.length, 0);
  // More words around it than in it: maybe a post with a quote or some code in it.
  const isUnclear = isBroken || comments.some((c) => c.includes('\n\n')) || best !== 'words' && length(around.filter((b) => !isNote(b.text))) > length(made.filter(isSent));
  if (isUnclear) return [{ title, text: null, note: 'It is not clear here what to send and what is a note. Read it in the track first.' }];

  const notes = [...around.map((b) => b.text), ...comments].map(plain).filter(Boolean);
  if (left.length > 0) notes.push(`What stands under ${left.map((t) => `“${t}”`).join(', ')}.`);
  const texts = best === 'words' ? [{ title, text: made.filter(isSent).map((b) => b.text).join('\n\n') }] : made.flatMap((b, i) => {
    if (!isSent(b)) return [];
    const before = made[i - 1];
    return [{ title: before && isLabel(before.text) ? `${title}: ${plain(before.text).replace(/:$/, '')}` : title, text: b.text }];
  });
  return texts.map(({ title: own, text }, i) => {
    const open = openIn(text);
    const note = [i === 0 && notes.length > 0 && `Not copied: ${notes.join(' ')}`, open.length > 0 && `Still open in the text: ${open.join(', ')}`].filter(Boolean).join(' ');
    return { title: own, text, note: note || null };
  });
}

/** The texts of a file. What stands under a smaller heading is named, not sent, unless that heading names a text itself. */
const textsOf = (sections: Section[]) => sections.flatMap((s, i) => {
  if (s.level < 2 || !namesAText(s.title)) return [];
  const end = sections.findIndex((other, j) => j > i && other.level <= s.level);
  const left = sections.slice(i + 1, end < 0 ? undefined : end).filter((below) => !namesAText(below.title)).map((below) => below.title);
  const made = textsIn(s, left);
  return made.length === 0 && left.length > 0 && left.length === sections.slice(i + 1, end < 0 ? undefined : end).length
    ? [{ title: s.title, text: null, note: 'Its words stand under smaller headings. Read it in the track first.' }] : made;
});

/** LaneConductor's own files of a track; a draft that names one of them does not mean a text to send. */
const OWN = ['index.md', 'spec.md', 'plan.md', 'test.md', 'history.md', 'conversation.md'];

/** The files of the track's own folder that the draft names. */
const namedIn = (text: string) => [...new Set(text.split(/[^\w./-]+/).filter((n) => n.length < 200).map((n) => n.replace(/\.+$/, '')))]
  .filter((n) => /^[\w-][\w.-]*\.md$/.test(n) && !OWN.includes(n)).slice(0, 10);

/** The `## Draft` of a track: how to publish it, and the texts to send, also from the files in the track's folder that it names. */
export async function readHowTo(project: string, folder: string): Promise<Pick<Step, 'howTo' | 'texts'>> {
  // One file that cannot be read must not hide the project.
  const problems: ReadyText[] = [];
  const read = (name: string) => readText(project, 'conductor', 'tracks', folder, name).catch((error: Error) => {
    problems.push({ title: name, text: null, note: error.message });
    return null;
  });
  const all = sectionsOf(await read('spec.md') ?? '');
  const from = all.findIndex((s) => s.level === 2 && /^draft$/i.test(s.title));
  if (from < 0) return { howTo: [], texts: problems };
  const end = all.findIndex((s, i) => i > from && s.level <= 2);
  const draft = all.slice(from, end < 0 ? undefined : end);

  const isHowTo = (s: Section) => /^publish instructions/i.test(s.title);
  const others = await Promise.all(namedIn(draft.flatMap((s) => s.lines).map((l) => l.text).join('\n')).map(read));
  const texts = [draft.filter((s) => !isHowTo(s)), ...others.map((text) => sectionsOf(text ?? ''))].flatMap(textsOf);
  return { howTo: numbered(draft.find(isHowTo)?.lines ?? []), texts: [...texts, ...problems] };
}
