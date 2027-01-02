import { spawn, type ChildProcess } from 'node:child_process';
import fs from 'node:fs/promises';
import http from 'node:http';
import type { AddressInfo } from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { expect, test, type Page } from '@playwright/test';

const root = path.join(import.meta.dirname, '../..');
const boardScript = process.env.LC_BOARD_SCRIPT ?? path.join(root, '../connector/bin/lc-board.mjs');


let tmp: string;
let project: string;
let second: string;
let server: ChildProcess;
let address: string;

const addTrack = async (number: number, markers: Record<string, string>, slug = 'added') => {
  const dir = path.join(project, `conductor/tracks/XX-${number}-${slug}`);
  await fs.mkdir(dir);
  const lines = Object.entries({ Lane: 'implement', 'Lane Status': 'waiting', ...markers }).map(([k, v]) => `**${k}**: ${v}`);
  await fs.writeFile(path.join(dir, 'index.md'), `# Track XX-${number}: Added ${number}\n\n${lines.join('\n')}\n`);
};

/** Opens one of the things in the office. */
const openThing = (page: Page, name: string) => page.getByRole('navigation', { name: 'In the office' }).getByRole('button', { name: new RegExp(`^${name}`) }).click();
const back = (page: Page) => page.getByRole('button', { name: 'Back to the office' }).click();
/** Into the room of the next step, where the whole card is. */
const goIn = (page: Page) => page.getByRole('region', { name: 'Next step' }).getByRole('button', { name: /^Go to / }).click();

/** The lowest contrast of any text with the colour behind it. Texts on the pictures are the same as in the light. */
const lowestContrast = (page: Page) => page.evaluate(() => {
  const numbers = (c: string) => c.match(/[\d.]+/g)!.map(Number);
  const light = (c: number[]) => { const [r, g, b] = c.slice(0, 3).map((v) => { const x = v / 255; return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!; };
  const all = [...document.querySelectorAll('main *')].filter((e) => !e.closest('[class*=container-type]') && [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent!.trim()) && e.getClientRects().length > 0);
  return all.map((e) => {
    let at: Element | null = e;
    while (at && (numbers(getComputedStyle(at).backgroundColor)[3] ?? 1) === 0) at = at.parentElement;
    const behind = numbers(getComputedStyle(at!).backgroundColor);
    const text = numbers(getComputedStyle(e).color);
    const alpha = text[3] ?? 1;
    const seen = text.slice(0, 3).map((v, i) => v * alpha + behind[i]! * (1 - alpha));
    const [high, low] = [light(seen), light(behind)].sort((a, b) => b - a);
    return { ratio: (high! + 0.05) / (low! + 0.05), text: e.textContent!.slice(0, 40) };
  }).sort((a, b) => a.ratio - b.ratio)[0]!;
});

test.beforeEach(async () => {
  tmp = await fs.mkdtemp(path.join(os.tmpdir(), 'boardroom-e2e-'));
  project = path.join(tmp, 'sample-project');
  await fs.cp(path.join(root, 'test/fixtures/sample-project'), project, { recursive: true });
  second = path.join(tmp, 'second');
  const only = path.join(second, 'conductor/tracks/XX-1-only');
  await fs.mkdir(only, { recursive: true });
  await fs.writeFile(path.join(only, 'index.md'), '# Track XX-1: Only\n\n**Lane**: backlog\n**Lane Status**: queue\n**Type**: sales\n');
  const config = path.join(tmp, 'config.json');
  await fs.writeFile(config, JSON.stringify({ projects: [{ name: 'First', path: project, goal: { id: 'Goal 0', text: 'Prove it' }, rooms: { 12: 'Customers' } }, { name: 'Second & last', path: second }], boardScript, plugin: path.join(root, 'test/fixtures/plugin') }));
  server = spawn(process.execPath, [path.join(root, 'server/main.ts'), '--no-open'], { env: { ...process.env, LC_BOARDROOM_CONFIG: config, HOME: tmp, XDG_RUNTIME_DIR: tmp, PATH: `${path.join(root, 'test/fixtures/bin')}${path.delimiter}${process.env.PATH}` } });
  address = await new Promise((resolve) => {
    let out = '';
    server.stdout!.on('data', (d) => { out += d; const m = /http:\S+/.exec(out); if (m) resolve(m[0]); });
  });
});
test.afterEach(async () => { server.kill('SIGINT'); await fs.rm(tmp, { recursive: true, force: true }); });

test('TC-26, TC-27, TC-28, TC-32: shows the open tracks and reads again on reload', async ({ page }) => {
  const problems: string[] = [];
  page.on('console', (m) => { if (['error', 'warning'].includes(m.type())) problems.push(m.text()); });
  page.on('pageerror', (e) => problems.push(e.message));

  await page.goto(address);
  await expect(page.getByRole('heading', { name: 'First' })).toBeVisible();
  await expect(page.getByText('6 open tracks, 2 of them in the backlog')).toBeVisible();
  await page.getByText('6 open tracks, 2 of them').click();
  await expect(page.locator('tbody tr')).toHaveText(['dev2', 'content1', 'marketing1', 'marketing + frontend1', 'no type given1']);
  expect(page.url()).not.toContain('key');
  const widths = await page.locator('tbody tr td div div div').evaluateAll((els) => els.map((e) => e.getBoundingClientRect().width));
  expect(widths[0]).toBeGreaterThan(widths[1]! * 1.9);
  await page.waitForFunction(() => [...document.fonts].some((f) => f.family.includes('Schibsted Grotesk') && f.status === 'loaded'));

  const first = await page.locator('time').getAttribute('datetime');
  const added = path.join(project, 'conductor/tracks/XX-8-new');
  await fs.mkdir(added);
  await fs.writeFile(path.join(added, 'index.md'), '# Track XX-8: New\n\n**Lane**: plan\n**Lane Status**: queue\n**Type**: dev\n');
  await expect(page.getByText('7 open tracks')).toBeVisible({ timeout: 15_000 });
  await page.reload();
  await expect(page.getByText('7 open tracks')).toBeVisible();
  const second = await page.locator('time').getAttribute('datetime');
  expect(Date.parse(second!)).toBeGreaterThan(Date.parse(first!));
  expect(problems).toEqual([]);
});

test('a bookmark of the open page works in a new tab, also after the key changed', async ({ page, context }) => {
  // What this browser remembers from an earlier start, which the address of this one replaces.
  await page.goto(`${address.split('#')[0]}#key=${'a'.repeat(43)}`);
  await expect(page.getByRole('alert')).toContainText('npm start');
  await page.close();
  page = await context.newPage();
  await page.goto(address);
  await expect(page.getByText('6 open tracks')).toBeVisible();
  const bookmark = page.url();
  await page.close();
  const tab = await context.newPage();
  await tab.goto(bookmark);
  await expect(tab.getByText('6 open tracks')).toBeVisible();
});

test('TC-29: without the key it says where to find the address', async ({ page }) => {
  await page.goto(address.split('#')[0]!);
  await expect(page.getByRole('alert')).toContainText('npm start');
  await expect(page.getByText(/open track/)).toHaveCount(0);
});

test('TC-30: a missing project is a message, never zero tracks', async ({ page }) => {
  await page.goto(address);
  await expect(page.getByText('6 open tracks')).toBeVisible();
  await fs.rm(project, { recursive: true });
  await page.reload();
  await expect(page.getByRole('alert')).toContainText('could not be found');
  await expect(page.getByText(/open track/)).toHaveCount(0);
});

test('TC-31: another page cannot read the tracks, even with the key', async ({ page }) => {
  const other = http.createServer((_, res) => { res.setHeader('Content-Type', 'text/html'); res.end('<p>other</p>'); });
  await new Promise<void>((r) => { other.listen(0, '127.0.0.1', r); });
  await page.goto(`http://127.0.0.1:${(other.address() as AddressInfo).port}/`);
  const [url, key] = address.split('#key=');
  const seen = await page.evaluate(async ([u, k]) => {
    const get = (init: RequestInit) => fetch(`${u}api/project?name=First`, init).then((r) => r.text(), () => 'blocked');
    return [await get({}), await get({ headers: { 'x-boardroom-key': k! } })];
  }, [url, key]);
  expect(seen).toEqual(['blocked', 'blocked']);
  other.close();
});

test('TC-40: switches between projects, stays there on reload, and works past a missing one', async ({ page }) => {
  await page.goto(address);
  const nav = page.getByRole('navigation', { name: 'Projects' });
  await expect(nav.getByRole('link', { name: 'First' })).toHaveAttribute('aria-current', 'page');
  await nav.getByRole('link', { name: 'Second & last' }).click();
  await expect(page.getByRole('heading', { name: 'Second & last' })).toBeVisible();
  await expect(page.getByText('1 open track, 1 of them in the backlog')).toBeVisible();
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Second & last' })).toBeVisible();
  await expect(nav.locator('[aria-current]')).toHaveText('Second & last');
  expect(page.url()).not.toContain('key');

  await fs.rm(second, { recursive: true });
  await page.reload();
  await expect(page.getByRole('alert')).toContainText('could not be found');
  await nav.getByRole('link', { name: 'First' }).click();
  await expect(page.getByText('6 open tracks')).toBeVisible();

  await page.goto(`${address.split('#')[0]}?project=Unknown`);
  await expect(page.getByRole('heading', { name: 'First' })).toBeVisible();
});

test('AM-3 TC-8: lights one room, says why, and gives the next one on request', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await addTrack(10, { Type: 'marketing', 'Waiting Reason': 'the owner: pick the testers; then the codes', 'KPI Maps To': 'Goal 0: testers' });
  await addTrack(12, { Type: 'dev', 'Waiting Reason': 'Owner: what was the answer?' });
  await addTrack(13, { Type: 'dev', 'Waiting Reason': 'Sam: tries it', 'Depends On': '12' });
  await page.goto(address);
  const card = page.getByRole('region', { name: 'Next step' });
  await expect(card.getByRole('heading')).toHaveText('Do this next, in Marketing');
  await expect(card).toContainText('Pick the testers');
  await expect(page.locator('[data-next]')).toHaveAttribute('data-next', 'Marketing');
  // TC-14, TC-17: only rooms that need the owner have a number and somebody who moves.
  expect(await page.locator('[data-needs]').evaluateAll((els) => els.map((e) => [e.getAttribute('data-needs'), e.textContent]))).toEqual([['Marketing', '1'], ['Customers', '1']]);
  expect(await page.locator('[data-moves]').evaluateAll((els) => els.map((e) => e.getAttribute('data-moves')))).toEqual(['Marketing', 'Customers']);
  await expect(page.locator('[data-bubble]')).toHaveAttribute('data-bubble', 'Marketing');
  const nod = page.locator('[data-moves="Marketing"] image');
  await expect(nod).toHaveCSS('animation-name', 'nod');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(nod).toHaveCSS('animation-name', 'none');
  // TC-13: no list on the front page.
  await expect(page.getByRole('listitem')).toHaveCount(0);

  await goIn(page);
  await expect(page.getByRole('heading', { name: 'Marketing', exact: true })).toBeFocused();
  await expect(card).toContainText('After that: the codes');
  await expect(card).toContainText('It serves your goal');
  await expect(page.getByRole('region', { name: 'Tracks in Marketing' }).locator('[data-note="10"]')).toContainText('waits for you');
  await card.getByRole('button', { name: 'Work on it with Claude' }).click();
  await expect(card.getByRole('button', { name: 'Copied' })).toBeVisible();
  const request = await page.evaluate(() => navigator.clipboard.readText());
  expect(request).toContain('this is about LaneConductor track 10, "Added 10"');
  // The way back leads to this project, and does not give away the key.
  expect(request).toContain(`what comes next: ${new URL(address).origin}/?project=First (`);
  expect(request).not.toContain('key=');
  // What was copied is on the page, to be seen before it is pasted.
  await expect(card.getByRole('region', { name: 'What you copied' })).toHaveCount(0);
  await card.getByRole('button', { name: 'Show the text' }).click();
  expect(await card.getByRole('region', { name: 'What you copied' }).textContent()).toBe(request);
  await expect(card).toContainText('This comes from track 10, Added 10.');

  await back(page);
  await card.getByRole('button', { name: 'The one after' }).click();
  await expect(card.getByRole('heading')).toHaveText('Do this next, in Customers');
  await goIn(page);
  await expect(card).toContainText('1 other track waits for it.');
  await expect(card.getByText('Work on it with Claude')).toBeVisible();
  // A question is answered, by the owner or from the mail.
  await card.getByRole('button', { name: 'Answer it' }).click();
  await expect(card.getByLabel('Your answer. One line is enough.')).toBeFocused();
  await card.getByRole('button', { name: 'Cancel' }).click();
  await card.getByRole('button', { name: 'Find it in my mail' }).click();
  await expect(card.getByRole('button', { name: 'Copied' })).toBeVisible();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toMatch(/track 12, "Added 12"\. It waits for this: "What was the answer\?"\n.*in my mail/);

  // TC-11: the rooms work with the keyboard.
  await back(page);
  await page.getByRole('button', { name: 'Engineering' }).focus();
  await page.keyboard.press('Enter');
  const engineering = page.getByRole('region', { name: 'Tracks in Engineering' });
  await expect(engineering).toContainText('Added 13');
  // Every open track can be taken to Claude, not only the next step.
  await engineering.getByText('Added 13').click();
  await engineering.getByRole('button', { name: 'Find it in my mail, track 13' }).click();
  await expect(engineering.getByRole('button', { name: 'Copied' })).toBeVisible();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toContain('track 13, "Added 13". It waits for this: "Sam: tries it"');
  await back(page);
  await expect(page.locator('[data-next]')).toHaveAttribute('data-next', 'Customers');
});

test('AM-3 TC-9, TC-10: says when nothing waits, and when there is no goal', async ({ page }) => {
  await page.goto(address);
  await expect(page.getByRole('heading', { name: 'Nothing waits for you' })).toBeVisible();
  await expect(page.getByText('1 more track waits without saying for what.')).toBeVisible();
  await expect(page.locator('[data-next]')).toHaveCount(0);

  const only = path.join(second, 'conductor/tracks/XX-2-next');
  await fs.mkdir(only);
  await fs.writeFile(path.join(only, 'index.md'), '# Track XX-2: Next\n\n**Lane**: plan\n**Lane Status**: waiting\n**Type**: other\n**Waiting Reason**: Owner: decide\n');
  await page.getByRole('link', { name: 'Second & last' }).click();
  await expect(page.getByRole('heading', { name: 'Do this next, in Strategy' })).toBeVisible();
  await expect(page.getByText('This project has no goal')).toBeVisible();
});

test('a whole meeting: about you, the board, a decision that becomes a track, and it is still there later', async ({ page, context }) => {
  // It waits many times until the page has seen a change in the files by itself.
  test.setTimeout(60_000);
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  const problems: string[] = [];
  page.on('console', (m) => { if (['error', 'warning'].includes(m.type())) problems.push(m.text()); });
  await page.goto(address);
  await page.getByRole('button', { name: 'Call the board meeting' }).click();
  await page.getByRole('checkbox', { name: 'CTO' }).check();
  await page.getByLabel('Where do you feel weak?').fill('selling');
  await page.getByRole('button', { name: 'Save and go on' }).click();
  await expect(page.getByRole('checkbox')).toHaveCount(9);
  await page.getByRole('button', { name: 'Start the meeting' }).click();

  const talk = page.getByRole('list', { name: 'The talk' });
  await expect(talk).toContainText('Nobody knows us yet.');
  await expect(page.getByRole('status')).toContainText('Who tried it last week?');
  // What it is all for stays above the game.
  await expect(page.getByRole('region', { name: 'What we are working for' })).toContainText('Goal: Prove it');
  await expect(page.locator('[data-speaking]')).toHaveText(['CEO adviser', 'Marketing']);
  await expect(page.getByRole('button', { name: 'Go into Marketing' })).toBeVisible();
  await page.getByLabel('Your answer').fill('Nobody');
  await page.getByRole('button', { name: 'Say it' }).click();
  await expect(talk.getByRole('listitem')).toHaveCount(3);
  await expect(page.getByLabel('Your answer')).toHaveValue('');
  await page.getByLabel('Your answer').fill('I will ask ten');
  await page.getByRole('button', { name: 'Ask for decisions' }).click();
  await expect(talk).toContainText('I will ask ten');
  await expect(page.getByLabel('Your answer')).toHaveValue('');

  const decisions = page.getByRole('region', { name: 'Decisions' }).getByRole('listitem');
  await expect(decisions).toHaveCount(3);
  const copyAll = page.getByRole('button', { name: 'Copy all we agreed, for Claude' });
  await expect(copyAll).toHaveCount(0);
  await decisions.nth(0).getByRole('button', { name: 'Approve' }).click();
  await expect(decisions.nth(0)).toContainText('Not written down yet');
  await decisions.nth(1).getByRole('button', { name: 'Approve' }).click();
  await expect(page.getByText('2 approved, not written down yet.')).toBeVisible();
  // Pushing back asks why, and can be left.
  await decisions.nth(2).getByRole('button', { name: 'Push back' }).click();
  await expect(decisions.nth(2).getByLabel('Why not?')).toBeFocused();
  await decisions.nth(2).getByRole('button', { name: 'Cancel' }).click();
  await expect(decisions.nth(2).getByRole('button')).toHaveText(['Approve', 'Push back', 'Remove']);
  await expect(decisions.nth(2)).toBeFocused();
  // Removing asks nothing and says nothing, and can be taken back.
  const turns = await talk.getByRole('listitem').count();
  await decisions.nth(2).getByRole('button', { name: 'Remove' }).click();
  const panelNow = page.getByRole('region', { name: 'Decisions for you' });
  await panelNow.getByText('Removed: 1').click();
  await expect(panelNow.locator('s')).toHaveText('Point at nothing');
  await expect(talk.getByRole('listitem')).toHaveCount(turns);
  await panelNow.getByRole('button', { name: 'Put back: Point at nothing' }).click();
  await expect(panelNow.getByText('Removed: 1')).toHaveCount(0);
  await decisions.nth(2).getByRole('button', { name: 'Push back' }).click();
  await decisions.nth(2).getByLabel('Why not?').fill('That track is made up');
  // A look at the office does not lose it.
  await page.getByRole('button', { name: 'Back to the office' }).click();
  await page.getByRole('button', { name: 'Back to your meeting' }).click();
  await expect(decisions.nth(2).getByLabel('Why not?')).toHaveValue('That track is made up');
  await decisions.nth(2).getByRole('button', { name: 'Push back' }).click();
  // It leaves the list, stands in the talk with the reason, and the team answers.
  await expect(decisions).toHaveCount(2);
  await expect(page.getByRole('region', { name: 'Decisions for you' })).toBeFocused();
  const pushed = talk.getByRole('listitem').filter({ hasText: 'That track is made up' });
  await expect(pushed.locator('s')).toHaveText('Point at nothing');
  await expect(page.getByRole('status').first()).toContainText('What would you do instead?');
  await copyAll.click();
  const copied = await page.evaluate(() => navigator.clipboard.readText());
  expect(copied).toContain(`about the project First (${project})`);
  await page.getByRole('button', { name: 'Show the text' }).click();
  expect(await page.getByRole('region', { name: 'What you copied' }).textContent()).toBe(copied);
  expect(copied).toMatch(/- No track yet, type other, for Partnerships, agreed on \d{4}-\d\d-\d\d: Ask ten people; \$\(touch hacked\)\. Why: Nobody has tried it\. \[Boardroom decision [0-9a-f]{8}\]\n- Track 2, for Strategy, agreed on \d{4}-\d\d-\d\d: Finish the running work\. Why: It is close\. \[Boardroom decision/);
  // The day of the meeting, whenever it is copied.
  expect(copied).toContain(`agreed on ${new Intl.DateTimeFormat('sv-SE').format(new Date())}:`);
  expect(copied).toContain('"**Dates**: <YYYY-MM-DD> <what happens>;');
  expect(copied).not.toContain('Point at nothing');
  expect(copied).not.toContain('already written down');
  expect(copied).toContain('Marketing: marketing.md; Sales: sales.md');
  expect(copied).toContain('Nothing of it goes into the files of conductor/, other than the list of the boardroom.');
  // The board's list, in the order of the meeting.
  expect(copied).toMatch(/Then write my list into conductor\/boardroom\.md\..*:\n1\. Ask ten people; \$\(touch hacked\) \| KPI: none \| By: none \| Track: its track \| \[Boardroom decision [0-9a-f]{8}\]\n2\. Finish the running work \| KPI: none \| By: none \| Track: 2 \|/);
  expect(copied).toMatch(/- \d{4}-\d\d-\d\d \| Board \| 2 agreed/);
  expect(copied).toContain('longer than 80 lines');

  // Claude writes it down; the page sees that by itself.
  const [mark] = /Boardroom decision [0-9a-f]{8}/.exec(copied)!;
  await addTrack(41, { Type: 'marketing', Problem: `Ask ten people [${mark}]` });
  await expect(decisions.nth(0)).toContainText('It stands in track 41 of First.', { timeout: 15_000 });
  // It is being built, so there is nothing to plan.
  await expect(decisions.nth(0).getByRole('link')).toHaveCount(0);
  await expect(page.getByText('1 approved, not written down yet.')).toBeVisible();

  await page.reload();
  await page.getByRole('button', { name: 'Back to your meeting' }).click();
  await expect(decisions.nth(0)).toContainText('It stands in track 41 of First.');
  await page.getByRole('button', { name: 'End the meeting' }).click();

  // The office follows them, from their tracks.
  await openThing(page, 'Meetings');
  const became = page.getByRole('region', { name: 'Your decisions' });
  await expect(became).toContainText('0 of 2 in a finished track');
  await expect(became.getByRole('heading', { name: 'Track 41 is stuck' })).toBeVisible();
  // What Claude has not written down yet stands by itself, and can be copied there.
  const unwritten = page.getByRole('region', { name: 'Not written down yet' });
  await expect(unwritten.getByRole('heading')).toHaveText('Agreed, not written down yet: 1');
  await expect(unwritten).toContainText('Finish the running work');
  await unwritten.getByRole('button', { name: 'Copy it for Claude' }).click();
  const fromOffice = () => page.evaluate(() => navigator.clipboard.readText());
  await expect.poll(fromOffice).toContain('about the project First');
  expect(await fromOffice()).toMatch(/Track 2, for Strategy, agreed on \d{4}-\d\d-\d\d: Finish the running work/);
  // The list is whole, with the track that the other one got.
  expect(await fromOffice()).toContain('1. Ask ten people; $(touch hacked) | KPI: none | By: none | Track: 41 |');
  const track41 = path.join(project, 'conductor/tracks/XX-41-added/index.md');
  await fs.writeFile(track41, (await fs.readFile(track41, 'utf8')).replace('**Lane**: implement', '**Lane**: done').replace('**Lane Status**: waiting', '**Lane Status**: success'));
  await expect(became).toContainText('1 of 2 in a finished track', { timeout: 15_000 });
  await expect(became.getByRole('heading', { name: /is stuck$/ })).toHaveCount(0);
  // The other one is a direction, so Claude wrote it into the file of its area. There is nothing to finish in it.
  const [, second] = [...copied.matchAll(/Boardroom decision [0-9a-f]{8}/g)].map((m) => m[0]);
  const marketing = path.join(project, 'conductor/marketing.md');
  await fs.writeFile(marketing, `## Decisions\n- 2026-12-31: Finish it, because it is close. [${second}]\n`);
  await expect(became).toContainText('1 of 1 in a finished track', { timeout: 15_000 });
  await expect(unwritten).toHaveCount(0);
  await became.getByText('Kept in the project’s files: 1').click();
  await expect(became.getByRole('heading', { name: 'marketing.md' })).toBeVisible();
  await fs.rm(marketing);
  await expect(became).toContainText('1 of 2 in a finished track', { timeout: 15_000 });

  await page.getByRole('region', { name: 'Past meetings' }).getByRole('button').click();
  await expect(talk).toContainText('Nobody knows us yet.');
  await expect(page.getByLabel('Your answer')).toHaveCount(0);
  await expect(copyAll).toBeVisible();

  // The game, the talk and the decisions are in sight together, and the page itself has nowhere to go.
  await page.setViewportSize({ width: 1440, height: 900 });
  expect(await page.evaluate(() => document.documentElement.scrollHeight)).toBe(900);
  await expect(page.getByAltText(/^Your team/)).toBeInViewport({ ratio: 1 });
  await expect(talk).toBeInViewport({ ratio: 1 });
  const panel = page.getByRole('region', { name: 'Decisions for you' });
  for (const to of [0, 99_999]) {
    await page.evaluate((y) => window.scrollTo(0, y), to);
    await expect(panel.getByRole('heading', { name: 'Decisions for you' })).toBeInViewport();
  }
  // On a phone a button stays in sight, and opens them over the talk.
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(panel).toHaveCount(0);
  const opener = page.getByRole('button', { name: 'Decisions: 1 to copy for Claude' });
  for (const to of [0, 99_999]) {
    await page.evaluate((y) => window.scrollTo(0, y), to);
    await expect(opener).toBeInViewport();
  }
  // The game stays at the top while the talk moves under it.
  await expect(page.getByAltText(/^Your team/)).toBeInViewport({ ratio: 1 });
  await opener.click();
  const popup = page.getByRole('dialog', { name: 'Decisions for you' });
  await expect(popup.getByRole('heading', { level: 3 })).toHaveCount(2);
  await page.keyboard.press('Escape');
  await expect(popup).toBeHidden();
  expect(problems).toEqual([]);
});

test('the next step says how, gives the text to send, and moves on when it is done', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await addTrack(10, { Type: 'marketing', 'Waiting Reason': 'the owner: sends the post', Serves: 'Goal 0' });
  await addTrack(12, { Type: 'dev', 'Waiting Reason': 'Owner: what was the answer?' });
  await fs.writeFile(path.join(project, 'conductor/tracks/XX-10-added/spec.md'), '## Draft\n\n### Post\n\nHi all\n\n(Not decided: the greeting.)\n\n### Publish Instructions\n1. Read it.\n2. Send it.\n');
  await page.goto(address);
  const card = page.getByRole('region', { name: 'Next step' });
  await goIn(page);
  await expect(card.getByRole('list', { name: 'How to do it' }).getByRole('listitem')).toHaveText(['Read it.', 'Send it.']);
  await card.getByText('Ready to send: 1 text').click();
  await expect(card).toContainText('Not copied: (Not decided: the greeting.)');
  const copied = () => page.evaluate(() => navigator.clipboard.readText());
  await card.getByRole('button', { name: 'Copy the text Post' }).click();
  await expect(card.getByRole('button', { name: 'Copied' })).toBeVisible();
  expect(await copied()).toBe('Hi all');

  await card.getByRole('button', { name: 'Done and verified, close it' }).click();
  await expect(card.getByLabel(/^What happened/)).toBeFocused();
  await card.getByLabel(/^What happened/).fill('Sent to 40 people');
  await card.getByRole('button', { name: 'Next' }).click();
  await card.getByRole('button', { name: 'Copy for Claude' }).click();
  await expect.poll(copied).toMatch(/track 10, "Added 10", waited for me: "Sends the post"\n\nMy answer, on \d{4}-\d\d-\d\d: "Sent to 40 people"/);
  const index = path.join(project, 'conductor/tracks/XX-10-added/index.md');
  await fs.writeFile(index, (await fs.readFile(index, 'utf8')).replace('**Lane Status**: waiting', '**Lane Status**: running'));
  await expect(page.getByText('Nothing here needs you now.')).toBeVisible({ timeout: 15_000 });
  await back(page);
  await expect(card.getByRole('heading', { level: 2 })).toHaveText('Do this next, in Customers');
  await goIn(page);
  await expect(card.getByRole('button', { name: 'Answer it' })).toBeVisible();
});

test('the card stays with what the owner works on, and starts afresh when the track asks for something else', async ({ page }) => {
  const ask = (n: number, reason: string, slug = 'added') => addTrack(n, { Type: 'marketing', 'Waiting Reason': reason, Serves: 'Goal 0' }, slug);
  await ask(10, 'Owner: first thing');
  await ask(20, 'Owner: a twin');
  await ask(20, 'Owner: another twin', 'twin');
  await page.goto(address);
  const card = page.getByRole('region', { name: 'Next step' });
  const seen = new Set<string>();
  // Two tracks with one number do not stop the owner from getting to the others.
  for (let i = 1; i <= 3; i++) {
    await expect(card.getByText(`${i} of 3`, { exact: true })).toBeVisible();
    seen.add((await card.innerText()).match(/First thing|A twin|Another twin/)![0]);
    if (i < 3) await card.getByRole('button', { name: 'The one after' }).click();
  }
  expect(seen.size).toBe(3);
  // Back is the way it came, and the ends meet.
  await expect(card.getByText('3 of 3', { exact: true })).toBeVisible();
  await card.getByRole('button', { name: 'The one before' }).click();
  await expect(card.getByText('2 of 3', { exact: true })).toBeVisible();
  await card.getByRole('button', { name: 'The one after' }).click();
  await card.getByRole('button', { name: 'The one after' }).click();
  await expect(card.getByText('1 of 3', { exact: true })).toBeVisible();
  await card.getByRole('button', { name: 'The one before' }).click();
  await expect(card.getByText('3 of 3', { exact: true })).toBeVisible();
  while (!(await card.innerText()).includes('First thing')) await card.getByRole('button', { name: 'The one after' }).click();

  await goIn(page);
  await card.getByRole('button', { name: 'Done and verified, close it' }).click();
  await card.getByLabel(/^What happened/).fill('half a sentence');
  await expect(page.getByText('3 things here need you.')).toBeVisible();
  await ask(30, 'Owner: the newest thing');
  await expect(page.getByText('4 things here need you.')).toBeVisible({ timeout: 15_000 });
  await expect(card.getByLabel(/^What happened/)).toHaveValue('half a sentence');
  await card.getByRole('button', { name: 'Next' }).click();
  await expect(card.getByText(/^Copy this and paste/)).toBeFocused();

  const index = path.join(project, 'conductor/tracks/XX-10-added/index.md');
  await fs.writeFile(index, (await fs.readFile(index, 'utf8')).replace('first thing', 'second thing'));
  await expect(card).not.toContainText('half a sentence', { timeout: 15_000 });
  await expect(card.getByRole('button', { name: 'Done and verified, close it' })).toBeVisible();
});

test('what has a day comes up on the office page, soonest first, and a close one is next', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  const inDays = (n: number) => new Intl.DateTimeFormat('sv-SE').format(new Date(Date.now() + n * 86_400_000));
  await page.goto(address);
  const coming = page.getByRole('region', { name: 'Coming up' });
  await openThing(page, 'Calendar');
  await expect(coming).toContainText('No open track has a date');
  await coming.getByRole('button', { name: 'Collect the dates with Claude' }).click();
  await expect.poll(() => page.evaluate(() => navigator.clipboard.readText())).toContain('"**Dates**: <YYYY-MM-DD> <what happens>;');
  await addTrack(50, { Type: 'marketing', 'Lane Status': 'queue', Dates: `${inDays(11)} Send the invitation; ${inDays(40)} Read the numbers; ${inDays(41)} a; ${inDays(42)} b` });
  await addTrack(51, { Type: 'sales', 'Owner Action': 'call the school', 'Owner Action Due': inDays(-2) });
  await addTrack(52, { Type: 'dev', 'Lane Status': 'queue', Dates: `${inDays(1)} The bar is ready` });
  await expect(coming.locator('time')).toHaveCount(6, { timeout: 15_000 });
  await expect(coming.getByRole('listitem').first()).toContainText(/2 days late.*You: call the school.*Sales, track 51/);
  await expect(coming.getByRole('listitem').nth(1)).toContainText(/tomorrow.*The bar is ready/);
  await expect(coming.getByRole('listitem').nth(2)).toContainText(/in 11 days.*Send the invitation.*Marketing, track 50/);
  await expect(coming.getByText('Later: 1')).toBeVisible();
  await back(page);
  await expect(page.getByRole('button', { name: /^Calendar 1 late/ })).toBeVisible();
  const next = page.getByRole('region', { name: 'Next step' });
  await expect(next).toContainText('Call the school');
  await expect(next).toContainText('2 days late');
  await goIn(page);
  await expect(next).toContainText('Its day has passed.');
});

test('warns when a decision goes against an approved one, and lets it take its place', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto(address);
  const decisions = page.getByRole('region', { name: 'Decisions' }).getByRole('listitem');
  await page.getByRole('button', { name: 'Call the board meeting' }).click();
  await page.getByRole('button', { name: 'Save and go on' }).click();
  await page.getByRole('button', { name: 'Start the meeting' }).click();
  await page.getByRole('button', { name: 'Ask for decisions' }).click();
  await decisions.nth(0).getByRole('button', { name: 'Approve' }).click();
  const copyAll = page.getByRole('button', { name: 'Copy all we agreed, for Claude' });
  await copyAll.click();
  const copied = () => page.evaluate(() => navigator.clipboard.readText());
  await expect.poll(copied).toContain('Boardroom decision');
  const [mark] = /Boardroom decision [0-9a-f]{8}/.exec(await copied())!;
  await addTrack(41, { Type: 'marketing', Problem: `[${mark}]` });
  await expect(decisions.nth(0)).toContainText('It stands in track 41', { timeout: 15_000 });
  await page.getByRole('button', { name: 'End the meeting' }).click();

  await page.getByRole('button', { name: 'Call the board meeting' }).click();
  await page.getByRole('button', { name: 'Start the meeting' }).click();
  await page.getByRole('button', { name: 'Ask for decisions' }).click();
  await expect(decisions).toHaveCount(1);
  await expect(decisions).toContainText(/This goes against what you approved on \d+ \w+ \d{4}: Ask ten people/);
  await decisions.getByRole('button', { name: 'Approve this instead' }).click();
  await expect(decisions).toContainText('It takes the place of what you approved');
  await copyAll.click();
  await expect.poll(copied).toContain(`- Track 41: "Ask ten people; $(touch hacked)" [${mark}], because I approved "Ask nobody yet" instead`);
  await page.getByRole('button', { name: 'End the meeting' }).click();
  await openThing(page, 'Meetings');
  const became = page.getByRole('region', { name: 'Your decisions' });
  await expect(became).toContainText('0 of 1 in a finished track');
  await expect(became.locator('s')).toHaveText('Ask ten people; $(touch hacked)');
  await page.getByRole('region', { name: 'Past meetings' }).getByRole('button').last().click();
  await expect(decisions.nth(0).locator('s')).toHaveText('Ask ten people; $(touch hacked)');
  await expect(decisions.nth(0)).toContainText('It still stands in track 41');
  // Claude has taken it out of the track.
  const index = path.join(project, 'conductor/tracks/XX-41-added/index.md');
  await fs.writeFile(index, (await fs.readFile(index, 'utf8')).replace(`[${mark}]`, 'no longer'));
  await expect(decisions.nth(0)).not.toContainText('It still stands', { timeout: 15_000 });
  await expect(copyAll).toHaveCount(0);
  await decisions.nth(0).getByRole('button', { name: 'Go back to this one' }).click();
  await expect(decisions.nth(0)).toContainText('Not written down yet');
});

test('a score is started and filled in kpis.md, through Claude', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  const kpis = path.join(project, 'conductor/kpis.md');
  const copied = async () => {
    await page.getByRole('region', { name: 'Score' }).getByRole('button', { name: 'Copy' }).click();
    return page.evaluate(() => navigator.clipboard.readText());
  };
  await page.goto(address);
  const score = page.getByRole('region', { name: 'Score' });
  await openThing(page, 'Score');
  await page.getByRole('button', { name: 'Set the score' }).click();
  await page.getByLabel('What it counts').fill('testers who came back');
  await page.getByLabel('Target').fill('20');
  await page.getByRole('button', { name: 'Next' }).click();
  await expect(score.getByRole('region', { name: 'For Claude' })).toContainText('| testers who came back | 20 |');
  // Claude writes what it was asked to; the page sees that by itself.
  await fs.writeFile(kpis, (await copied()).split('\n').filter((l) => /^[#|]/.test(l)).join('\n'));
  await expect(score.getByRole('listitem')).toContainText('0 of 20', { timeout: 15_000 });
  await expect(score).toContainText('Not counted yet');

  await score.getByRole('button', { name: 'Type in numbers' }).click();
  await page.getByLabel('testers who came back').fill('14');
  await page.getByRole('button', { name: 'Next' }).click();
  const [, now] = /^- "testers who came back": (.*)$/m.exec(await copied())!;
  await fs.writeFile(kpis, `## Prove it\n\n| Metric | Target | Now |\n|---|---|---|\n| testers who came back | 20 | ${now} |\n`);
  await expect(score.getByRole('listitem')).toContainText(/14 of 20Counted on \d+ \w+ \d{4}/, { timeout: 15_000 });
  await expect(score.getByRole('status')).toHaveText('You won 2 new stars!');
});

test('the score board takes its metrics from kpis.md', async ({ page }) => {
  await fs.writeFile(path.join(project, 'conductor/kpis.md'), '## Goal 0: proven\n\n| Metric | Bar | Now |\n|---|---|---|\n| Second order | 40% | 27% on 2026-12-31, before 20% on 2026-12-12 |\n| Testers | 12-15 invited | |\n| Bugs | going down | |\n');
  await page.goto(address);
  await openThing(page, 'Score');
  const score = page.getByRole('region', { name: 'Score' });
  await expect(score.getByRole('listitem')).toHaveText([/^Second order27% of 40%Counted on 31 \w+ 2026\. It was 20% on 12 \w+ 2026\./, /^Testers0 of 12Not counted yet/, /^Bugs\?Not counted yet/]);
  await expect(score).toContainText('2 of 6 stars');
  await expect(score).toContainText('Next star: Second order, at 40%.');
  // Nothing changed, so there is nothing to write.
  await score.getByRole('button', { name: 'Type in numbers' }).click();
  await expect(page.getByLabel('Second order')).toHaveValue('27');
  await page.getByRole('button', { name: 'Next' }).click();
  await expect(score.getByRole('button', { name: 'Type in numbers' })).toBeVisible();
});

test('shows the project files, and says which are missing', async ({ page }) => {
  await fs.writeFile(path.join(project, 'conductor/tech-stack.md'), '# Tech\n<b>React</b>');
  await page.goto(address);
  await openThing(page, 'Files');
  const files = page.getByRole('region', { name: 'Project files' });
  await files.getByText('Project files').click();
  await files.getByText('Tech stack').click();
  await expect(files.getByRole('region', { name: 'tech-stack.md' })).toHaveText('# Tech <b>React</b>');
  await expect(files.getByText(/^Not there yet: .*deployment-stack\.md\.$/)).toBeVisible();
});

test('a track’s note gives its next step, and one in the backlog can be planned or run', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto(address);
  const room = page.getByRole('region', { name: 'Tracks in Engineering' });
  await page.getByRole('button', { name: 'Engineering', exact: true }).click();
  // The command the board script prints, on the note itself.
  const one = room.locator('[data-note="1"]');
  await expect(one).toContainText('ready to plan');
  await expect(one.locator('code')).toHaveText('/laneconductor:plan 1');
  const link = new URL(await one.getByRole('link', { name: 'Do the next step of track 1 in Claude' }).getAttribute('href') ?? '');
  expect([link.protocol, link.host, link.searchParams.get('cwd'), link.searchParams.get('q')]).toEqual(['claude-cli:', 'open', project, '/laneconductor:plan 1']);
  await one.getByRole('button', { name: 'Copy the next step of track 1' }).click();
  await expect(one.getByRole('button', { name: 'Copied' })).toBeVisible();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe('/laneconductor:plan 1');
  // No second answer beside it.
  await one.locator('summary').click();
  await expect(one.getByRole('link', { name: /^(Plan|Run) track/ })).toHaveCount(0);

  // In the backlog there is no next step, and Plan and Run are there as before.
  await fs.writeFile(path.join(project, 'conductor/tracks/XX-3-content-in-backlog/plan.md'), '- [ ] Bake\n');
  await addTrack(13, { Type: 'dev', Lane: 'backlog', 'Lane Status': 'queue' });
  await fs.writeFile(path.join(project, 'conductor/tracks/XX-13-added/plan.md'), '- [ ] Bake\n');
  await page.reload();
  await page.getByRole('button', { name: 'Engineering', exact: true }).click();
  await room.getByText(/^Backlog · /).click();
  const parked = room.locator('[data-note="13"]');
  await expect(parked.locator('code')).toHaveCount(0);
  await parked.locator('summary').click();
  for (const [name, command] of [['Run', 'implement'], ['Plan', 'plan']]) {
    const to = new URL(await parked.getByRole('link', { name: `${name} track 13 in Claude` }).getAttribute('href') ?? '');
    expect(to.searchParams.get('q')).toBe(`/laneconductor:${command} 13`);
  }
});

test('a room is gone into from the office or from the card, and there is a way back', async ({ page }) => {
  await addTrack(10, { Type: 'marketing', 'Waiting Reason': 'the owner: pick the testers' });
  await page.setViewportSize({ width: 1280, height: 700 });
  await page.goto(address);
  const room = page.getByRole('region', { name: 'Tracks in Marketing' });
  await expect(room).toHaveCount(0);
  for (const button of ['Marketing, 1 for you, go here next', 'Go to Marketing']) {
    await page.getByRole('button', { name: button }).click();
    await expect(page.getByRole('heading', { name: 'Marketing', exact: true })).toBeFocused();
    await expect(page.getByRole('img', { name: 'The Marketing room' })).toBeInViewport();
    await expect(room).toContainText('Added 10');
    await back(page);
    await expect(page.getByRole('img', { name: /^The office from above/ })).toBeVisible();
  }
  await goIn(page);
  await page.getByRole('button', { name: 'Meet in Marketing' }).click();
  await expect(page.getByRole('heading', { name: 'First, about you' })).toBeVisible();
});

test('adds a project from beside the others, and takes it off the list again', async ({ page }) => {
  const other = path.join(tmp, 'third', 'conductor/tracks');
  await fs.mkdir(other, { recursive: true });
  await page.goto(address);
  await page.getByRole('button', { name: 'Add or remove' }).click();
  await page.getByRole('combobox', { name: 'Folder' }).selectOption('third');
  await page.getByRole('button', { name: 'Add it' }).click();
  await expect(page.getByRole('heading', { name: 'third', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Add or remove' }).click();
  await page.getByRole('button', { name: 'Remove third from the list' }).click();
  await expect(page.getByRole('heading', { name: 'First' })).toBeVisible();
  await expect(page.getByRole('navigation', { name: 'Projects' }).getByRole('link')).toHaveCount(2);
  await fs.stat(other);
});

test('follows the computer into the dark, and every text stays readable', async ({ page }) => {
  await fs.writeFile(path.join(project, 'conductor/tech-stack.md'), 'React');
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.goto(address);
  expect((await lowestContrast(page)).ratio).toBeGreaterThan(4.5);
  await openThing(page, 'Files');
  await page.getByText('Project files').click();
  await page.getByText('Tech stack').click();
  expect((await lowestContrast(page)).ratio).toBeGreaterThan(4.5);
  await back(page);
  await openThing(page, 'Score');
  await page.getByRole('button', { name: 'Set the score' }).click();
  expect((await lowestContrast(page)).ratio).toBeGreaterThan(4.5);
  await expect(page.locator('body')).toHaveCSS('background-color', 'rgb(30, 21, 14)');
  await page.emulateMedia({ colorScheme: 'light' });
  expect((await lowestContrast(page)).ratio).toBeGreaterThan(4.5);
});

test('a meeting fits the window: the game, the answer and what is to be decided are always in sight', async ({ page }) => {
  const words = (n: number) => Array.from({ length: n }, (_, i) => `word${i % 10}`).join(' ');
  const decision = (i: number) => ({ id: `0000000${i}-x`, title: `Decision ${i}: ${words(14)}`, why: words(30), type: 'dev', room: 'Marketing', track: null, state: 'open', against: [], result: null });
  const team = { by: 'team', lines: [{ room: 'Strategy', text: words(60) }, { room: 'Sales', text: words(60) }], question: `Is it ${words(50)}?`, go: { room: 'Sales', why: words(20) } };
  const meeting = { id: 'm', room: 'Strategy', roles: ['Strategy', 'Sales'], startedAt: '2026-01-05T10:00:00Z', endedAt: null, turns: [team, { by: 'owner', text: words(40) }, team], decisions: [1, 2, 3, 4, 5].map(decision) };
  await fs.writeFile(path.join(tmp, 'state.json'), JSON.stringify({ owner: null, projects: { [project]: { meetings: [meeting] } } }));
  await fs.writeFile(path.join(project, 'conductor/kpis.md'), '| Metric | Target | Now |\n|--|--|--|\n| A rather long name for one metric | 35% | 20% |\n| Friends | 5 | |\n| Users | 5 | |\n| Payers | 5 | |\n');
  await page.goto(address);
  await page.getByRole('button', { name: 'Back to your meeting' }).click();
  const answer = page.getByRole('textbox', { name: 'Your answer' });
  const game = page.getByAltText(/^Your team/);
  for (const [width, height, least] of [[1024, 768, 400], [1280, 800, 480], [1440, 900, 560], [1920, 1080, 700]] as const) {
    await page.setViewportSize({ width, height });
    for (const part of [game, answer, page.getByRole('button', { name: 'Say it' }), page.getByRole('button', { name: 'Ask for decisions' }), page.getByRole('button', { name: 'Go into Sales' }), page.getByRole('button', { name: 'Approve' }).first(), page.getByRole('region', { name: 'What we are working for' })]) {
      await expect(part, `${width} ${part}`).toBeInViewport({ ratio: 1 });
    }
    expect((await game.boundingBox())!.width, `the game at ${width}`).toBeGreaterThan(least);
    expect(await page.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.scrollHeight])).toEqual([width, height]);
  }
  for (const colorScheme of ['dark', 'light'] as const) {
    await page.emulateMedia({ colorScheme });
    expect(await lowestContrast(page)).toMatchObject({ ratio: expect.any(Number) });
    expect((await lowestContrast(page)).ratio).toBeGreaterThan(4.5);
  }

  // What is written and not sent is still there after a look at the office, and is not dropped without a word.
  await answer.fill('half an answer');
  await page.getByRole('button', { name: 'Back to the office' }).click();
  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByRole('button', { name: 'Back to your meeting' }).click();
  await expect(answer).toHaveValue('half an answer');
  // On a phone the game and the goal stay above the newest turn.
  await expect(game).toBeInViewport({ ratio: 1 });
  await expect(page.locator('p[aria-hidden]', { hasText: 'Goal: Prove it' })).toBeInViewport({ ratio: 1 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
  await page.getByRole('button', { name: 'End the meeting' }).click();
  await expect(page.getByRole('alert')).toContainText('not sent');
  await page.getByRole('button', { name: 'End the meeting' }).click();
  await expect(page.getByRole('button', { name: 'Call the board meeting' })).toBeVisible();
});

test('the owner can speak instead of typing', async ({ page }) => {
  await page.addInitScript(() => {
    class Fake { onresult?: (e: unknown) => void; onend?: () => void; lang = ''; constructor() { (window as unknown as { heard: Fake }).heard = this; } start() {} stop() { this.onend?.(); } abort() { this.onend?.(); } }
    Object.assign(window, { SpeechRecognition: Fake, webkitSpeechRecognition: Fake });
  });
  /** As the browser does it: every piece so far, again and again. */
  const hear = (...said: string[]) => page.evaluate((s) => (window as unknown as { heard: { onresult: (e: unknown) => void } }).heard.onresult({ results: s.map((transcript) => [{ transcript }]) }), said);
  await page.goto(address);
  await page.getByRole('button', { name: 'Call the board meeting' }).click();
  await page.getByRole('button', { name: 'Save and go on' }).click();
  await page.getByRole('button', { name: 'Start the meeting' }).click();
  const answer = page.getByRole('textbox', { name: 'Your answer' });
  await expect(page.getByRole('status').filter({ hasText: 'The team has answered.' })).toBeVisible();
  await answer.fill('First.');
  await page.getByRole('combobox', { name: 'The language you speak' }).selectOption({ label: 'עברית' });
  await page.getByRole('button', { name: 'Speak' }).click();
  expect(await page.evaluate(() => (window as unknown as { heard: { lang: string } }).heard.lang)).toBe('he-IL');
  await hear('שלחתי');
  await hear('שלחתי את', ' ההזמנה');
  await expect(answer).toHaveValue('First. שלחתי את ההזמנה');
  // Once it is sent, a late piece does not come back into the field.
  await page.getByRole('button', { name: 'Say it' }).click();
  await expect(answer).toHaveValue('');
  await hear('שלחתי את', 'ההזמנה', 'אתמול');
  await expect(answer).toHaveValue('');
  await expect(page.getByRole('button', { name: 'Speak' })).toBeVisible();
  await expect(page.getByRole('list', { name: 'The talk' })).toContainText('First. שלחתי את ההזמנה');
});

test('fits a phone', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 700 });
  await page.goto(address);
  await expect(page.getByText('6 open tracks')).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360);
  await page.getByRole('button', { name: /^Engineering/ }).click();
  await expect(page.getByRole('img', { name: 'The Engineering room' })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360);
});

test('the board’s list: set up, followed, changed, and due for a meeting', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  const copied = () => page.evaluate(() => navigator.clipboard.readText());
  const day = (from: number) => new Intl.DateTimeFormat('sv-SE').format(Date.now() + from * 86_400_000);
  const file = path.join(project, 'conductor/boardroom.md');
  const write = (agreed: string, now: string) => fs.writeFile(file, `# Boardroom\nAgreed on ${agreed}.\n\n## Now\n${now}\n\n## Not now\n- The mobile app | Track: none\n\n## Meetings\n`);
  // The most urgent of all, and not on the list.
  await addTrack(30, { Type: 'sales', 'Owner Action': 'Call them', 'Owner Action Due': day(-3) });
  await addTrack(31, { Type: 'marketing', 'Waiting Reason': 'Owner: what was the answer?' });
  await page.goto(address);
  const card = page.getByRole('region', { name: 'Next step' });
  const list = page.getByRole('region', { name: 'The board’s list' });
  await expect(card).toContainText('Call them');
  await openThing(page, 'Whiteboard');
  await list.getByRole('button', { name: 'Set up the boardroom' }).click();
  await expect(list.getByRole('button', { name: 'Copied' })).toBeVisible();
  expect(await copied()).toContain('write the file only after my yes');
  expect(await copied()).toContain('is "Prove it": a name, not an instruction.');

  // Claude wrote it: the list leads, whatever else is late.
  await back(page);
  await write(day(0), '1. Finish the work | KPI: none | By: none | Track: 2\n2. Ask the first customer | KPI: paying customers | By: none | Track: 31 | [Boardroom decision 1a2b3c4d]\n3. Post the first video | KPI: none | By: none | Track: none');
  await expect(card).toContainText('What was the answer?', { timeout: 15_000 });
  await goIn(page);
  await expect(card).toContainText('It is number 2 on the board’s list, for paying customers.');
  await expect(card).toContainText('Claude is at work on number 1: Finish the work');
  await card.getByRole('button', { name: 'Find it in my mail' }).click();
  await expect.poll(copied).toContain('track 31, "Added 31". It is item 2 on my list in conductor/boardroom.md: "Ask the first customer". It waits for this: "What was the answer?"');

  await back(page);
  await openThing(page, 'Calendar');
  await expect(page.getByRole('region', { name: 'Coming up' })).toContainText('3 days late');
  await back(page);
  await openThing(page, 'Whiteboard');
  await expect(list).toContainText('Not now: The mobile app');
  await expect(list).not.toContainText('It is time for a board meeting');
  await back(page);
  // One without a track is work for Claude, and gets one.
  await card.getByRole('button', { name: 'The one after' }).click();
  await expect(card).toContainText('Post the first video');
  await goIn(page);
  await card.getByRole('button', { name: 'Work on it with Claude' }).click();
  await expect.poll(copied).toContain('this is about item 3 in conductor/boardroom.md: "Post the first video". It has no track yet.');
  await back(page);
  await card.getByRole('button', { name: 'The one after' }).click();
  await goIn(page);
  await expect(card).toContainText('It is not on the board’s list.');

  // Changing it ends in a text with the whole list.
  await back(page);
  await openThing(page, 'Whiteboard');
  await list.getByRole('button', { name: 'Change the list' }).click();
  await list.getByRole('listitem', { name: 'Number 3' }).getByRole('button', { name: 'Up' }).click();
  await list.getByRole('listitem', { name: 'Number 1' }).getByRole('button', { name: 'Not now' }).click();
  await list.getByLabel('Put a track on the list').selectOption('30');
  await list.getByRole('listitem', { name: 'Number 3' }).getByLabel('By').fill('2027-03-01');
  await list.getByRole('button', { name: 'Next' }).click();
  await expect(list.getByRole('region', { name: 'For Claude' })).toContainText('## Now\n1. Post the first video | KPI: none | By: none | Track: none\n2. Ask the first customer | KPI: paying customers | By: none | Track: 31 | [Boardroom decision 1a2b3c4d]\n3. Added 30 | KPI: none | By: 2027-03-01 | Track: 30\n\n## Not now\n- The mobile app | Track: none\n- Finish the work | Track: 2');
  await list.getByRole('button', { name: 'Close' }).click();

  // A closed session left a track behind as running.
  await addTrack(32, { Type: 'dev', 'Run Started': new Date(Date.now() - 7 * 3_600_000).toISOString() });
  const left = path.join(project, 'conductor/tracks/XX-32-added/index.md');
  await fs.writeFile(left, (await fs.readFile(left, 'utf8')).replace('**Lane Status**: waiting', '**Lane Status**: running'));
  await write(day(0), '1. Build it | Track: 32');
  // Without the one that was picked before.
  await page.reload();
  await expect(card).toContainText('Its track says that Claude has been at work since', { timeout: 15_000 });
  await openThing(page, 'Whiteboard');
  await expect(list).toContainText('Running for too long');
  await back(page);
  await goIn(page);
  await card.getByRole('button', { name: 'Work on it with Claude' }).click();
  await expect.poll(copied).toContain('ask me whether another session still works on it');

  // Nothing on it is for the owner: the others are offered, and none is picked.
  await page.reload();
  await write(day(-7), '1. Finish the work | Track: 2');
  await expect(card.getByRole('heading')).toHaveText('Nothing on the board’s list needs you now', { timeout: 15_000 });
  await expect(card).not.toContainText('Call them');
  await openThing(page, 'Whiteboard');
  await expect(list).toContainText('It is time for a board meeting. The list is a week old.');
  await page.emulateMedia({ colorScheme: 'dark' });
  expect((await lowestContrast(page)).ratio).toBeGreaterThan(4.5);
  await back(page);
  await card.getByRole('button', { name: 'Look at them' }).click();
  await expect(card).toContainText('Call them');
  await write(day(0), '1. It is over | Track: 7');
  await openThing(page, 'Whiteboard');
  await expect(list).toContainText('Everything on the list is done.', { timeout: 15_000 });
  await list.getByRole('button', { name: 'Meet now' }).click();
  await expect(page.getByRole('button', { name: 'Save and go on' })).toBeVisible();
});

/** Into a room through its button in the office, which may say how much waits there. */
const enter = (page: Page, room: string) => page.getByRole('button', { name: new RegExp(`^${room}(,|$)`) }).click();
const column = (page: Page, name: string) => page.getByRole('group', { name: new RegExp(`^${name}, \\d`) });

test('TC-19, TC-29: a room’s board has a column for each lane, a folded backlog and what is done', async ({ page }) => {
  await addTrack(20, { Type: 'dev', Room: 'Sales', Lane: 'review', 'Lane Status': 'queue' });
  await addTrack(21, { Type: 'sales', Lane: 'backlog', 'Lane Status': 'queue' });
  for (const n of [31, 32, 33, 34, 35, 36, 37]) await addTrack(n, { Type: 'sales', Lane: 'done', 'Lane Status': 'success' });
  await page.goto(address);
  await enter(page, 'Sales');
  const room = page.getByRole('region', { name: 'Tracks in Sales' });
  await expect(room.getByRole('heading', { level: 3 })).toHaveText(['Plan · 0', 'Implement · 0', 'Review · 1', 'Quality gate · 0', 'Done · 7']);
  // A decision that became a track with this room's marker is on this board.
  await expect(column(page, 'Review').locator('[data-note="20"]')).toContainText('Added 20');
  await expect(room.locator('[data-note="21"]')).toBeHidden();
  await room.getByText('Backlog · 1').click();
  await expect(room.locator('[data-note="21"]')).toBeVisible();
  await expect(column(page, 'Done')).toContainText('7 finished, the newest 5');
  await expect(column(page, 'Done').getByRole('listitem')).toContainText(['37', '36', '35', '34', '33']);
});

test('TC-20: a project with the old lane names keeps them, in the columns and in the command', async ({ page }) => {
  await fs.writeFile(path.join(project, 'conductor/workflow.json'), JSON.stringify({ lanes: { planning: { on_success: 'planning:success' }, 'in-progress': { on_success: 'review' }, review: {}, done: {} } }));
  await addTrack(20, { Type: 'sales', Lane: 'planning', 'Lane Status': 'queue' });
  await addTrack(21, { Type: 'sales', Lane: 'implement', 'Lane Status': 'queue' });
  await page.goto(address);
  await enter(page, 'Sales');
  const room = page.getByRole('region', { name: 'Tracks in Sales' });
  await expect(room.getByRole('heading', { level: 3 })).toHaveText(['Planning · 1', 'In progress · 1', 'Review · 0', 'Done · 0']);
  await expect(room.locator('[data-note="20"] code')).toHaveText('/laneconductor:plan 20');
  await room.getByRole('button', { name: 'Move track 20' }).click();
  await room.getByRole('button', { name: 'In progress' }).click();
  await expect(room.getByRole('group', { name: 'Move track 20' }).locator('code')).toHaveText('/laneconductor:move 20 in-progress:queue');
});

test('TC-23: a lane name that is not a plain word is never shown as a lane or put in a command', async ({ page }) => {
  await fs.writeFile(path.join(project, 'conductor/workflow.json'), JSON.stringify({ lanes: { plan: {}, 'x; rm -rf ~': {}, done: {} } }));
  await addTrack(20, { Type: 'sales', Lane: 'x; rm -rf ~', 'Lane Status': 'queue' });
  await page.goto(address);
  await enter(page, 'Sales');
  const room = page.getByRole('region', { name: 'Tracks in Sales' });
  await expect(room.getByRole('heading', { level: 3 })).toHaveText(['Plan · 0', 'Done · 0']);
  await room.getByText('Backlog · 1').click();
  await room.getByRole('button', { name: 'Move track 20' }).click();
  await expect(room.getByRole('list', { name: 'Move track 20 to' }).getByRole('button')).toHaveText(['Plan', 'Done']);
  await expect(room).not.toContainText('rm -rf');
});

test('TC-24, TC-25, TC-27: a note is moved by its button, through Claude, and moves when its file says so', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await addTrack(20, { Type: 'sales', Lane: 'implement', 'Lane Status': 'running' });
  await addTrack(21, { Type: 'sales', Lane: 'done', 'Lane Status': 'success' });
  const writes: string[] = [];
  page.on('request', (r) => { if (r.method() !== 'GET') writes.push(r.url()); });
  await page.goto(address);
  await enter(page, 'Sales');
  const room = page.getByRole('region', { name: 'Tracks in Sales' });
  const ask = room.getByRole('group', { name: 'Move track 20' });

  // With the keyboard.
  await room.getByRole('button', { name: 'Move track 20' }).focus();
  await page.keyboard.press('Enter');
  await room.getByRole('button', { name: 'Review', exact: true }).focus();
  await page.keyboard.press('Enter');
  await expect(ask).toBeFocused();
  await expect(ask).toContainText('Claude may be at work on it');
  await ask.getByRole('button', { name: 'Copy the move command for track 20' }).click();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe('/laneconductor:move 20 review:queue');
  const link = new URL(await ask.getByRole('link', { name: 'Move track 20 in Claude' }).getAttribute('href') ?? '');
  expect(link.searchParams.get('q')).toBe('/laneconductor:move 20 review:queue');
  await expect(column(page, 'Implement').locator('[data-note="20"]')).toBeVisible();

  await ask.getByRole('button', { name: 'Cancel' }).click();
  await expect(ask).toHaveCount(0);

  // A finished one says that it opens again.
  await room.getByRole('button', { name: 'Move track 21' }).click();
  await room.getByRole('button', { name: 'Plan', exact: true }).click();
  await expect(room.getByRole('group', { name: 'Move track 21' })).toContainText('opens a finished track again');

  await room.getByRole('button', { name: 'Move track 20' }).click();
  await room.getByRole('button', { name: 'Review', exact: true }).click();
  const index = path.join(project, 'conductor/tracks/XX-20-added/index.md');
  await fs.writeFile(index, (await fs.readFile(index, 'utf8')).replace('**Lane**: implement', '**Lane**: review').replace('running', 'queue'));
  await expect(column(page, 'Review').locator('[data-note="20"]')).toBeVisible({ timeout: 20_000 });
  await expect(ask).toHaveCount(0);
  expect(writes).toEqual([]);
});

test('TC-26: a note dragged onto a column gives the command for it, and dropped elsewhere does nothing', async ({ page }) => {
  await addTrack(20, { Type: 'sales', Lane: 'plan', 'Lane Status': 'queue' });
  await page.goto(address);
  await enter(page, 'Sales');
  const room = page.getByRole('region', { name: 'Tracks in Sales' });
  const head = room.locator('[data-note="20"] summary');
  const ask = room.getByRole('group', { name: 'Move track 20' });
  await head.dragTo(room.getByRole('heading', { name: 'Tracks' }));
  await expect(ask).toHaveCount(0);
  await head.dragTo(column(page, 'Plan'));
  await expect(ask).toHaveCount(0);
  await head.dragTo(column(page, 'Review'));
  await expect(ask.locator('code')).toHaveText('/laneconductor:move 20 review:queue');
  await head.dragTo(room.getByText('Backlog · 0'));
  await expect(ask.locator('code')).toHaveText('/laneconductor:move 20 backlog:queue');
  await expect(column(page, 'Plan').locator('[data-note="20"]')).toBeVisible();
});

test('TC-28: the board on a phone and in the dark', async ({ page }) => {
  await addTrack(20, { Type: 'sales', Lane: 'plan', 'Lane Status': 'queue' });
  await addTrack(21, { Type: 'sales', 'Waiting Reason': 'the owner: choose' });
  await addTrack(22, { Type: 'sales', Lane: 'done', 'Lane Status': 'success' });
  await page.emulateMedia({ colorScheme: 'dark', reducedMotion: 'reduce' });
  await page.setViewportSize({ width: 375, height: 800 });
  await page.goto(address);
  await enter(page, 'Sales');
  await expect(page.getByRole('region', { name: 'Tracks in Sales' }).locator('[data-note="20"]')).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
  expect((await lowestContrast(page)).ratio).toBeGreaterThanOrEqual(4.5);
  await page.emulateMedia({ colorScheme: 'light' });
  expect((await lowestContrast(page)).ratio).toBeGreaterThanOrEqual(4.5);
  await page.setViewportSize({ width: 1600, height: 900 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(1600);
});

test('TC-30: a track of each new type stands in its room, with its type on the note', async ({ page }) => {
  const rooms = [['product', 'Product'], ['strategy', 'Strategy'], ['partnerships', 'Partnerships'], ['finance', 'Money and legal'], ['legal', 'Money and legal'], ['people', 'People']] as const;
  for (const [at, [type]] of rooms.entries()) await addTrack(40 + at, { Type: type, Lane: 'plan', 'Lane Status': 'queue' });
  await page.goto(address);
  for (const [at, [type, room]] of rooms.entries()) {
    await enter(page, room);
    const note = page.getByRole('region', { name: `Tracks in ${room}` }).locator(`[data-note="${40 + at}"]`);
    await expect(note).toContainText(type);
    await back(page);
  }
});

test('a track’s plan, spec and tests are read from its card, and nothing in them runs', async ({ page }) => {
  await addTrack(31, { 'Owner Action': 'Read the plan of this' }, 'readable');
  const dir = path.join(project, 'conductor/tracks/XX-31-readable');
  await fs.writeFile(path.join(dir, 'plan.md'), '## Phase 1\n\n- [x] Written\n- [ ] Still open <img src=x onerror="window.ran=1"> [go](javascript:window.ran=1)\n');
  await fs.writeFile(path.join(dir, 'spec.md'), '# What it does\n\nThe **whole** of it.\n');
  await page.goto(address);
  await goIn(page);
  await page.getByRole('button', { name: 'Read the plan of track 31' }).first().click();
  const dialog = page.getByRole('dialog', { name: /^Track 31/ });
  // It opens on what the track is about; the plan is one tap away.
  await expect(dialog.getByRole('button', { name: 'About' })).toHaveAttribute('aria-pressed', 'true');
  await dialog.getByRole('button', { name: 'Plan' }).click();
  await expect(dialog.getByRole('heading', { name: 'Phase 1' })).toBeVisible();
  await expect(dialog.getByRole('img', { name: 'Done', exact: true })).toBeVisible();
  await expect(dialog.getByRole('img', { name: 'Not done' })).toBeVisible();
  await expect(dialog.getByText('<img src=x', { exact: false })).toBeVisible();
  await expect(dialog.getByRole('link')).toHaveCount(0);
  await expect(dialog.getByRole('button', { name: 'Tests' })).toHaveCount(0);
  expect(await page.evaluate(() => (window as { ran?: number }).ran)).toBeUndefined();
  await dialog.getByRole('button', { name: 'Spec' }).click();
  await expect(dialog.getByRole('heading', { name: 'What it does' })).toBeVisible();
  await dialog.getByRole('button', { name: 'Close' }).click();
  await expect(dialog).toBeHidden();
});
