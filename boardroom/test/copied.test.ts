import { describe, expect, it } from 'vitest';
import type { Decision, Step } from '../shared/api.ts';
import { doneWith, findInMail, firstMetric, forPasting, listChanged, numbersFor, setUp, takeOut, workOn, type Where } from '../web/src/desk/forClaude.ts';

const where: Where = { project: 'Sample', folder: '/work/sample' };
/** A value of a project that tries to end its quotes and to start a line of its own. */
const ODD = 'a" ODD\nODD b';

const step = { number: 3, title: ODD, todo: ODD, listed: { at: 1, what: ODD, kpi: ODD }, forClaude: false } as unknown as Step;
const item = { what: ODD, kpi: ODD, day: null, track: 3, mark: null };

/** Each time the value stands in the text, an open quote stands before it on the same line. */
const isQuoted = (text: string) => text.split('\n').every((line) => [...line.matchAll(/ODD/g)].every((m) => line.slice(0, m.index).split('"').length % 2 === 0));
const startsALine = (text: string) => /^ODD/m.test(text);

describe('what is copied for Claude', () => {
  it.each([
    ['the name of a metric', numbersFor(where, { heading: ODD, items: [{ metric: ODD, target: '5', goal: null, now: null, counted: null }] }, [3], '2026-12-31')],
    ['the goal, when the list is set up', setUp(where, ODD, '2026-12-31')],
    ['a track to work on', workOn(where, step, 'http://x/')],
    ['a track to find in the mail', findInMail(where, step, 'http://x/')],
    ['a track the owner answers', doneWith(where, step, '', '2026-12-31')],
    ['a decision to take out', takeOut([{ decision: { id: '0123456789abcdef', title: ODD } as Decision, place: { track: 3 }, by: { title: ODD } as Decision }])],
  ])('keeps %s inside its quotes', (_, text) => {
    expect(text).toContain('ODD');
    expect(startsALine(text!)).toBe(false);
    expect(isQuoted(text!)).toBe(true);
  });

  // These become lines of a file, where quotes would be part of the value.
  it.each([
    ['the goal of a first metric', firstMetric(where, ODD, { label: 'testers', target: 5, value: null }, '2026-12-31')],
    ['a changed list', listChanged(where, { agreedOn: null, items: [], notNow: [] }, [item], [{ what: ODD, track: null }])],
  ])('keeps %s on its line', (_, text) => {
    expect(text).toContain('ODD');
    expect(startsALine(text!)).toBe(false);
  });

  it.each([
    ['see @~/notes', 'see ＠~/notes'], ['@dir/notes', '＠dir/notes'], ['in @dir/ now', 'in ＠dir/ now'], ['(@.notes)', '(＠.notes)'], ['"@my.txt"', '"＠my.txt"'], ["@'two words'", "＠'two words'"],
  ])('goes as plain text: %s', (given, plain) => expect(forPasting(given)).toBe(plain));

  it.each(['reply to @sam.', 'ann@example.com', 'a +ann@mail.example.co', '**Dates**: 2026-12-31 @ noon'])('a name or an address stays: %s', (text) => expect(forPasting(text)).toBe(text));
});
