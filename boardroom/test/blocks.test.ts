import { describe, expect, it } from 'vitest';
import { blocksOf } from '../shared/read/blocks.ts';

describe('a track file, cut into parts', () => {
  it('tells headings, tasks, points and numbers apart', () => {
    expect(blocksOf('## Phase 1\n- [x] Done thing\n- [ ] Open thing\n  - a point\n2. second')).toEqual([
      { is: 'heading', level: 2, text: 'Phase 1' },
      { is: 'item', depth: 0, mark: 'done', text: 'Done thing' },
      { is: 'item', depth: 0, mark: 'open', text: 'Open thing' },
      { is: 'item', depth: 1, mark: 'point', text: 'a point' },
      { is: 'item', depth: 0, mark: 'number', number: '2.', text: 'second' },
    ]);
  });

  it('joins the lines of one paragraph or point, and keeps marker lines apart', () => {
    expect(blocksOf('**Lane**: plan\n**Type**: dev\n\nOne\ntwo\n\n- a\n  b\n\n> c\n> d')).toEqual([
      { is: 'text', text: '**Lane**: plan', quoted: false },
      { is: 'text', text: '**Type**: dev', quoted: false },
      { is: 'text', text: 'One two', quoted: false },
      { is: 'item', depth: 0, mark: 'point', text: 'a b' },
      { is: 'text', text: 'c d', quoted: true },
    ]);
  });

  it('keeps code and tables as they are written, also when the code block never ends', () => {
    expect(blocksOf('```\n- not a task\n```\n| a | b |\n|---|---|\nafter\n```\n# x')).toEqual([
      { is: 'code', text: '- not a task' },
      { is: 'code', text: '| a | b |\n|---|---|' },
      { is: 'text', text: 'after', quoted: false },
      { is: 'code', text: '# x' },
    ]);
  });
});
