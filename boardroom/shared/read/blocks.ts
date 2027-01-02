/** A track's file cut into the parts it is shown in. Only text comes out, so nothing of a file can become part of the page. */
export type Block =
  | { is: 'heading'; level: number; text: string }
  | { is: 'item'; depth: number; mark: 'point' | 'done' | 'open' | 'number'; number?: string; text: string }
  | { is: 'code'; text: string }
  | { is: 'text'; text: string; quoted: boolean };

export function blocksOf(file: string): Block[] {
  const blocks: Block[] = [];
  let fence: string[] | null = null;
  let table: string[] = [];
  /** The part that a following line goes on. */
  let open: Extract<Block, { is: 'item' | 'text' }> | null = null;
  const add = (block: Block) => {
    blocks.push(block);
    open = block.is === 'item' || block.is === 'text' ? block : null;
  };
  const endTable = () => {
    if (table.length > 0) add({ is: 'code', text: table.join('\n') });
    table = [];
  };

  for (const line of file.split(/\r?\n/)) {
    const isFence = /^\s*```/.test(line);
    if (fence) {
      if (!isFence) fence.push(line);
      else { add({ is: 'code', text: fence.join('\n') }); fence = null; }
      continue;
    }
    if (/^\s*\|/.test(line)) { table.push(line.trim()); open = null; continue; }
    endTable();
    if (isFence) { fence = []; open = null; continue; }
    if (!line.trim() || /^\s*(-{3,}|\*{3,})\s*$/.test(line)) { open = null; continue; }

    const heading = /^(#{1,6})\s+(.*)$/.exec(line);
    const item = /^(\s*)([-*+]|\d{1,9}[.)])\s+(?:\[([ xX])\](?:\s+|$))?(.*)$/.exec(line);
    const quote = /^\s*>\s?(.*)$/.exec(line);
    if (heading) add({ is: 'heading', level: heading[1]!.length, text: heading[2]! });
    else if (item) {
      const [, indent = '', bullet = '', box, text = ''] = item;
      const depth = Math.min(3, Math.floor(indent.length / 2));
      if (box !== undefined) add({ is: 'item', depth, mark: box === ' ' ? 'open' : 'done', text });
      else if (/\d/.test(bullet)) add({ is: 'item', depth, mark: 'number', number: bullet, text });
      else add({ is: 'item', depth, mark: 'point', text });
    } else if (quote) {
      const last = open as Block | null;
      if (last?.is === 'text' && last.quoted) last.text += ` ${quote[1]}`;
      else add({ is: 'text', text: quote[1]!, quoted: true });
    } else if (open && !/^\*\*[^*]+\*\*:/.test(line)) (open as { text: string }).text += ` ${line.trim()}`;
    else add({ is: 'text', text: line.trim(), quoted: false });
  }
  if (fence) add({ is: 'code', text: fence.join('\n') });
  endTable();
  return blocks;
}
