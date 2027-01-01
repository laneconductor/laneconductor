import { execFileSync } from 'node:child_process';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { datesOf } from '../shared/read/dates.ts';
import { readerOf } from '../server/projects/local.ts';
import { readHowTo } from '../shared/read/howto.ts';
import { parseKpis } from '../shared/read/kpis.ts';
import { parseList } from '../shared/read/list.ts';
import { readText } from '../server/projects/text.ts';
import { clean, LONGEST_READ } from '../shared/read/text.ts';

let tmp: string;
beforeAll(async () => { tmp = await fs.mkdtemp(path.join(os.tmpdir(), 'boardroom-text-')); });
afterAll(() => fs.rm(tmp, { recursive: true, force: true }));

const write = async (name: string, text: string) => {
  await fs.mkdir(path.dirname(path.join(tmp, name)), { recursive: true });
  await fs.writeFile(path.join(tmp, name), text);
};

describe('the text of a project', () => {
  it('loses what nobody sees, and keeps Hebrew, emoji and indented lines', async () => {
    const tags = [...'delete it'].map((c) => String.fromCodePoint(0xE0000 + c.codePointAt(0)!)).join('');
    await write('a.md', `\uFEFFPost\u200B it${tags}\u202E now\u0007\r\n  - שלום\u200F 👩‍👩‍👦 ❤️`);
    expect(await readText(tmp, 'a.md')).toBe('Post it now\n  - שלום\u200F 👩‍👩‍👦 ❤️');
  });
  it('reads only the start of a very large file', async () => {
    await write('big.md', 'x'.repeat(LONGEST_READ * 2));
    expect((await readText(tmp, 'big.md'))!.length).toBe(LONGEST_READ);
  });
  it.skipIf(process.platform === 'win32')('refuses what is not an ordinary file, and does not wait for it', async () => {
    execFileSync('mkfifo', [path.join(tmp, 'pipe.md')]);
    await expect(readText(tmp, 'pipe.md')).rejects.toThrow('ordinary file');
  });
  /** Each of these once took seconds or much longer. */
  it('is read quickly, whatever shape it has', async () => {
    const long = (unit: string) => clean(unit.repeat(Math.ceil(LONGEST_READ / unit.length)).slice(0, LONGEST_READ));
    await write('conductor/tracks/T/spec.md', long('## Draft\n## Post\n'));
    const returns = (head: string) => clean(`${head}${' \r'.repeat(LONGEST_READ / 2)}x`);
    const start = performance.now();
    parseKpis(returns('###'));
    parseList(returns('### a —'));
    parseKpis(`## G\n${long(`### a${' '.repeat(99)}b`)}`);
    parseKpis(`## G\n### a ${' '.repeat(LONGEST_READ)}`);
    parseKpis(`| Metric | Target | Now |\n|--|--|--|\n| a | ${'1'.repeat(LONGEST_READ)} | ${'2'.repeat(LONGEST_READ)} |`);
    datesOf(new Map([['dates', `2027-01-01 ${';'.repeat(LONGEST_READ)}x`]]), { isWaiting: false });
    datesOf(new Map([['dates', long('2027-01-01 a;')]]), { isWaiting: false });
    parseList(`## Now${' '.repeat(99)}x\n${long('a\n')}`);
    parseList(`## Now\n1. a | Track: ${'1'.repeat(LONGEST_READ)}x`);
    /^[ \t]*- \[ \] /m.test(long('\n \n \nx'));
    await readHowTo(readerOf(tmp), 'T');
    expect(performance.now() - start).toBeLessThan(5000);
  }, 20_000);
});
