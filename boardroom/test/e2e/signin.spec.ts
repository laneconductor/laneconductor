/** Signing in on the page that is put online: the built files under the hosting's headers, the two real functions, and GitHub made up. */
import fs from 'node:fs/promises';
import http from 'node:http';
import type { AddressInfo } from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { expect, test, type Page } from '@playwright/test';
// @ts-expect-error The function is plain JavaScript.
import { exchange } from '../../function/exchange.js';
// @ts-expect-error The function is plain JavaScript.
import { logger } from '../../function/log.js';
// @ts-expect-error The function is plain JavaScript.
import { projects } from '../../function/projects.js';
import { fakeGitHub } from '../fake-github.ts';

const root = path.join(import.meta.dirname, '../..');
const hosting = (JSON.parse(await fs.readFile(path.join(root, '../firebase.json'), 'utf8')) as {
  hosting: { target: string; headers: { source: string; headers: { key: string; value: string }[] }[] }[];
}).hosting.find((h) => h.target === 'app')!;
const headers = Object.fromEntries(hosting.headers.find((h) => h.source === '**')!.headers.map((h) => [h.key, h.value]));
const TYPES: Record<string, string> = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.woff2': 'font/woff2' };

const TOKEN = 'ghu_token_of_the_browser_test';
const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, content-type, accept' };

let server: http.Server;
let address: string;
let tmp: string;
let problems: string[];
let asked: string[];
/** Set to build the page for another address than the one it is served at. */
let otherOrigin: string | null = null;
/** Who GitHub says has signed in. */
let user = { id: 7, login: 'owner-of-test' };
let calls: string[];
/** The database: the list of each account, by its number. */
let lists: Map<number, string[]>;
/** What the functions logged. */
let lines: string[];
/** Set to have the function for the active repositories not answer. */
let isListDown = false;

type Function = (...args: unknown[]) => Promise<{ status: number; body: unknown }>;
const log = (logger as (to: { write: (line: string) => void }) => unknown)({ write: (line) => lines.push(line) });
const settings = () => ({
  clientId: 'Iv1.test', clientSecret: 'secret-of-the-test', allowedIds: [7, 9], origin: address, fetch: githubForFunction, log,
  store: { read: async (id: number) => lists.get(id) ?? [], write: async (id: number, names: string[]) => { if (names.length) lists.set(id, names); else lists.delete(id); } },
});

/** The function's GitHub: it answers the exchange as for the code the fake page of GitHub gives. */
const githubForFunction = async (url: string, init?: RequestInit) => {
  if (url === 'https://github.com/login/oauth/access_token') return Response.json({ access_token: TOKEN, expires_in: 28800 });
  if (url === 'https://api.github.com/user') return Response.json(user);
  // GitHub's check of a token, which only this app may ask.
  if (url === 'https://api.github.com/applications/Iv1.test/token' && init?.method === 'POST') return Response.json({ user });
  return new Response(null, { status: 204 });
};

test.beforeAll(async () => {
  server = http.createServer(async (request, response) => {
    const { pathname } = new URL(request.url!, 'http://localhost');
    if (pathname === '/api/token' || pathname === '/api/projects') {
      if (pathname === '/api/token') calls.push(request.method!);
      let body = '';
      for await (const part of request) body += part;
      if (pathname === '/api/projects' && isListDown) return response.writeHead(503).end();
      const asked = { method: request.method, path: pathname, origin: request.headers.origin, site: request.headers['sec-fetch-site'], authorization: request.headers.authorization, type: request.headers['content-type'], size: Buffer.byteLength(body), body: JSON.parse(body || '{}') };
      const answer = await ((pathname === '/api/token' ? exchange : projects) as Function)(asked, settings());
      response.writeHead(answer.status, { 'Content-Type': 'application/json' });
      return response.end(JSON.stringify(answer.body));
    }
    const dist = path.join(root, 'dist-online');
    const file = path.join(dist, pathname);
    const found = pathname !== '/' && await fs.stat(file).then((s) => s.isFile(), () => false);
    const served = found ? file : path.join(dist, 'index.html');
    let content: Buffer | string = await fs.readFile(served);
    // As built for a GitHub app that is set up.
    if (served.endsWith('index.html')) content = content.toString().replace(/<meta name="github-app"[^>]*>/, `<meta name="github-app" data-client-id="Iv1.test" data-slug="lc-boardroom-test" data-origin="${otherOrigin ?? address}">`);
    response.writeHead(200, { ...headers, 'Content-Type': TYPES[path.extname(served)] ?? 'application/octet-stream' });
    response.end(content);
  });
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  address = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});
test.afterAll(() => { server.close(); });

test.beforeEach(async ({ page }) => {
  tmp = await fs.mkdtemp(path.join(os.tmpdir(), 'boardroom-signin-'));
  await fs.cp(path.join(root, 'test/fixtures/sample-project'), path.join(tmp, 'main'), { recursive: true });
  user = { id: 7, login: 'owner-of-test' };
  otherOrigin = null;
  problems = [];
  asked = [];
  calls = [];
  lists = new Map();
  lines = [];
  isListDown = false;
  page.on('console', (m) => { if (['error', 'warning'].includes(m.type())) problems.push(m.text()); });
  page.on('pageerror', (e) => problems.push(e.message));
  page.on('request', (r) => { if (!r.url().startsWith(address) && !r.url().startsWith('data:')) asked.push(r.url()); });
});
test.afterEach(async () => { await fs.rm(tmp, { recursive: true, force: true }); });

/** GitHub for the browser: its sign-in page, which sends straight back, and its API for one private repository. */
async function github(page: Page, branches: { name: string; dir: string; at: string }[] = []) {
  const fake = await fakeGitHub(path.join(tmp, 'main'), { token: TOKEN, branches });
  const authorize: URLSearchParams[] = [];
  await page.route(/^https:\/\/github\.com\/login\/oauth\/authorize/, async (route) => {
    const query = new URL(route.request().url()).searchParams;
    authorize.push(query);
    const back = `${query.get('redirect_uri')}?code=code-of-the-test&state=${query.get('state')}`;
    await route.fulfill({ contentType: 'text/html', body: `<meta http-equiv="refresh" content="0;url=${back}">` });
  });
  await page.route(/^https:\/\/(api\.github\.com|raw\.githubusercontent\.com)\//, async (route) => {
    const request = route.request();
    if (request.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: CORS });
    const url = request.url();
    const { pathname } = new URL(url);
    if (pathname === '/user/installations') return route.fulfill({ headers: CORS, json: { installations: [{ id: 5 }] } });
    if (pathname === '/user/installations/5/repositories') return route.fulfill({ headers: CORS, json: { repositories: [{ full_name: 'owner/repo', private: true, pushed_at: '2027-01-02T00:00:00Z' }] } });
    const answer = await fake.fetch(url, { headers: request.headers(), body: request.postData() ?? undefined });
    await route.fulfill({ status: answer.status, headers: CORS, body: Buffer.from(await answer.arrayBuffer()) });
  });
  return { fake, authorize };
}

const kept = (page: Page) => page.evaluate(async () => ({
  session: Object.entries(sessionStorage),
  local: Object.entries(localStorage),
  caches: (await Promise.all((await caches.keys()).map(async (name) => (await (await caches.open(name)).keys()).length))).reduce((a, b) => a + b, 0),
}));

async function signIn(page: Page) {
  await page.goto(`${address}/?choose`);
  await page.getByRole('button', { name: 'Sign in with GitHub' }).click();
  await expect(page.getByText('Signed in as owner-of-test')).toBeAttached();
}

const openMenu = (page: Page) => page.getByRole('button', { name: 'Menu' }).click();
async function signOut(page: Page) {
  await openMenu(page);
  await page.getByRole('button', { name: 'Sign out' }).click();
}

test('TC-5: sign in, choose an installed repository and read it', async ({ page }) => {
  const { fake, authorize } = await github(page);
  await signIn(page);
  expect(page.url()).toBe(`${address}/?choose`);
  expect(authorize[0]!.get('client_id')).toBe('Iv1.test');
  expect(authorize[0]!.get('code_challenge_method')).toBe('S256');
  expect(authorize[0]!.get('code_challenge')).toMatch(/^[A-Za-z0-9_-]{43}$/);
  expect(authorize[0]!.get('scope')).toBeNull();

  await expect(page.getByRole('link', { name: 'Add or remove repositories on GitHub' })).toHaveAttribute('href', 'https://github.com/apps/lc-boardroom-test/installations/new');
  await page.getByRole('button', { name: 'owner/repo (private)' }).click();
  await expect(page.getByRole('button', { name: 'Call the board meeting' })).toBeVisible();
  await expect(page.getByText('Read from owner/repo')).toBeVisible();

  // TC-12: GitHub's API only, with the token, and nothing of the repository left on the disk.
  expect(asked.every((u) => u.startsWith('https://api.github.com/') || u.startsWith('https://github.com/login/oauth/authorize'))).toBe(true);
  expect(fake.raw).toEqual([]);
  const here = await kept(page);
  expect(here.caches).toBe(0);
  expect(here.local).toEqual([]);
  expect(problems).toEqual([]);
});

test('TC-8: signing out leaves nothing', async ({ page }) => {
  await github(page);
  await signIn(page);
  await page.getByRole('button', { name: 'owner/repo (private)' }).click();
  await expect(page.getByRole('button', { name: 'Call the board meeting' })).toBeVisible();

  await signOut(page);
  await expect(page.getByRole('button', { name: 'Sign in with GitHub' })).toBeVisible();
  expect(await kept(page)).toEqual({ session: [], local: [], caches: 0 });
  await page.goto(`${address}/?repo=owner/repo`);
  await expect(page.getByRole('heading', { name: 'owner/repo could not be read' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Sign in with GitHub' })).toBeVisible();
});

test('TC-7: after the sign-in runs out, sign in again and come back to the same place', async ({ page }) => {
  await github(page);
  await signIn(page);
  await page.getByRole('button', { name: 'owner/repo (private)' }).click();
  await expect(page.getByRole('button', { name: 'Call the board meeting' })).toBeVisible();

  await page.evaluate(() => {
    const session = JSON.parse(sessionStorage.getItem('boardroom-session')!) as { until: number };
    sessionStorage.setItem('boardroom-session', JSON.stringify({ ...session, until: Date.now() - 1 }));
  });
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Your sign-in has ended' })).toBeVisible();
  await page.getByRole('button', { name: 'Sign in with GitHub' }).click();
  await expect(page.getByText('Read from owner/repo')).toBeVisible();
  expect(page.url()).toBe(`${address}/?repo=owner/repo`);
});

test('after the sign-in runs out, the menu leads to the choosing page', async ({ page }) => {
  await github(page);
  await signIn(page);
  await page.evaluate(() => {
    const session = JSON.parse(sessionStorage.getItem('boardroom-session')!) as { until: number };
    sessionStorage.setItem('boardroom-session', JSON.stringify({ ...session, until: Date.now() - 1 }));
  });
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Your sign-in has ended' })).toBeVisible();
  await openMenu(page);
  await top(page).getByRole('link', { name: 'Open a repository' }).click();
  await expect(page.getByRole('heading', { name: 'Your repositories' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Sign in with GitHub' })).toBeVisible();
});

test('TC-2: an account that is not listed is told so and gets nothing', async ({ page }) => {
  await github(page);
  user = { id: 8, login: 'somebody-else' };
  await page.goto(`${address}/?choose`);
  await page.getByRole('button', { name: 'Sign in with GitHub' }).click();
  await expect(page.getByText('The GitHub account somebody-else may not sign in here yet.')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Sign in with GitHub' })).toBeVisible();
  expect((await kept(page)).session).toEqual([]);
});

test('TC-3: a link with a code that this tab did not ask for does not reach the function', async ({ page }) => {
  await github(page);
  for (const query of ['code=someone-elses&state=made-up', 'code=without-a-state']) {
    await page.goto(`${address}/?${query}`);
    await expect(page.getByText('This sign-in did not start here.')).toBeVisible();
    expect(page.url()).toBe(`${address}/?choose`);
  }
  expect(calls).toEqual([]);
});

test('there is no sign-in button at an address GitHub would not send people back to', async ({ page }) => {
  otherOrigin = 'https://app.laneconductor.com';
  await page.goto(`${address}/?choose`);
  await expect(page.getByRole('heading', { name: 'Your LaneConductor tracks as an office' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Sign in with GitHub' })).toHaveCount(0);
});

test('TC-9: a branch with changed tracks shows as waiting, in the office and in its room', async ({ page }) => {
  const branch = path.join(tmp, 'branch');
  await fs.cp(path.join(tmp, 'main'), branch, { recursive: true });
  await fs.mkdir(path.join(branch, 'conductor/tracks/XX-99-new'));
  await fs.writeFile(path.join(branch, 'conductor/tracks/XX-99-new/index.md'), '# Track XX-99: New\n\n**Lane**: plan\n**Lane Status**: queue\n');
  await github(page, [{ name: 'claude/new-track', dir: branch, at: '2027-01-02T00:00:00Z' }]);
  await signIn(page);
  await page.getByRole('button', { name: 'owner/repo (private)' }).click();

  const waiting = page.getByRole('region', { name: 'Waiting to be merged' });
  await expect(waiting.getByText('claude/new-track')).toBeVisible();
  await expect(waiting.getByText('Track 99: new (not on the board)')).toBeVisible();
  await expect(waiting.getByRole('link')).toHaveAttribute('href', 'https://github.com/owner/repo/compare/main...claude/new-track');
  expect(problems).toEqual([]);

  await page.setViewportSize({ width: 390, height: 844 });
  await expect(waiting).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
  await page.screenshot({ path: path.join(root, 'test-results/signed-in-phone.png'), fullPage: true });
});

test('active repositories: chosen ones wait after a sign-out and a sign-in, and only for that account', async ({ page }) => {
  await github(page);
  await signIn(page);
  const mine = page.getByRole('region', { name: 'Active repositories' });
  const chosen = mine.getByRole('button', { name: 'owner/repo', exact: true });
  await page.getByRole('button', { name: 'Make owner/repo active' }).click();
  await expect(chosen).toBeVisible();
  // The choosing stays while one chooses, and from the next visit on the first page has the active ones only.
  await expect(page.getByRole('link', { name: 'Add or remove repositories on GitHub' })).toBeVisible();
  await page.reload();
  await expect(chosen).toBeVisible();
  await expect(page.getByRole('link', { name: 'Manage repositories' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'My repositories' })).toHaveCount(0);
  await expect(page.getByRole('textbox')).toHaveCount(0);

  await signOut(page);
  await expect(page.getByRole('button', { name: 'Sign in with GitHub' })).toBeVisible();
  await expect(chosen).toHaveCount(0);

  user = { id: 9, login: 'another-of-test' };
  await page.getByRole('button', { name: 'Sign in with GitHub' }).click();
  await expect(page.getByText('Signed in as another-of-test')).toBeAttached();
  await expect(page.getByText('None yet.')).toBeVisible();
  await expect(chosen).toHaveCount(0);
  await signOut(page);

  // A new tab has no sign-in: it asks for one, and has nothing to choose before it.
  const other = await page.context().newPage();
  await other.goto(`${address}/?choose`);
  await expect(other.getByRole('heading', { name: 'Your repositories' })).toBeVisible();
  await expect(other.getByText('owner/repo')).toHaveCount(0);
  await expect(other.getByRole('button', { name: 'Make active' })).toHaveCount(0);
  await other.close();

  user = { id: 7, login: 'owner-of-test' };
  await signIn(page);
  await chosen.click();
  await expect(page.getByText('Read from owner/repo')).toBeVisible();
  await page.goto(`${address}/?manage`);
  await mine.getByRole('button', { name: 'Remove owner/repo from the active ones' }).click();
  await expect(chosen).toHaveCount(0);
  await expect.poll(async () => (await kept(page)).local).toEqual([['boardroom-projects', '[]']]);
  expect(lists.size).toBe(0);
  expect(problems).toEqual([]);
});

const top = (page: Page) => page.getByRole('navigation', { name: 'Repositories and sign-in' });

test('TC-1: signed out, a first visit: the demo, with sign-in and the menu at the top', async ({ page }) => {
  await github(page);
  // The demo is a public repository, asked for without a token; the fake has one.
  const open = await fakeGitHub(path.join(tmp, 'main'));
  await page.route(/^https:\/\/(api\.github\.com|raw\.githubusercontent\.com)\/(repos\/)?laneconductor\//, async (route) => {
    const answer = await open.fetch(route.request().url().replace('/laneconductor/laneconductor/', '/owner/repo/'));
    await route.fulfill({ status: answer.status, headers: CORS, body: Buffer.from(await answer.arrayBuffer()) });
  });
  await page.goto(address);
  await expect(page.getByText('See how it works on LaneConductor’s own project')).toBeVisible();
  await expect(top(page).getByRole('button', { name: 'Menu' })).toBeVisible();
  await expect(top(page).getByRole('button', { name: 'Sign in with GitHub' })).toBeVisible();
  await page.setViewportSize({ width: 390, height: 844 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  await page.screenshot({ path: path.join(root, 'test-results/first-visit-phone.png') });
});

test('TC-2: every page has the menu and one sign-in; signing in lands on the active repositories', async ({ page }) => {
  await github(page);
  for (const at of ['/?choose', '/?manage', '/?terms', '/?demo=bakery', '/?demo', '/?repo=owner/repo', '/?repo=nonsense']) {
    await page.goto(`${address}${at}`);
    await expect(top(page).getByRole('button', { name: 'Menu' }), at).toBeVisible();
    await expect(page.getByRole('button', { name: 'Sign in with GitHub' }), at).toHaveCount(1);
  }
  await page.goto(`${address}/?demo=bakery`);
  await page.setViewportSize({ width: 375, height: 800 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
  await top(page).getByRole('button', { name: 'Sign in with GitHub' }).click();
  await expect(top(page).getByText('Signed in as owner-of-test')).toBeAttached();
  await expect(page).toHaveURL(`${address}/?choose`);
  // Their projects are what they came for: on the first screen, with the office picture out of the way.
  await expect(page.getByRole('heading', { name: 'Active repositories' })).toBeVisible();
  expect((await page.getByRole('heading', { name: 'Active repositories' }).boundingBox())!.y).toBeLessThan(400);
  await expect(page.getByRole('img', { name: /^The office from above/ })).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
});

test('a sign-in from the page of a repository comes back to it, also when the address named none', async ({ page }) => {
  await github(page);
  await page.goto(`${address}/?repo=owner/repo`);
  await top(page).getByRole('button', { name: 'Sign in with GitHub' }).click();
  await expect(page.getByText('Read from owner/repo')).toBeVisible();
  await expect(page).toHaveURL(`${address}/?repo=owner/repo`);

  await signOut(page);
  await page.evaluate(() => localStorage.setItem('boardroom-repository', 'owner/repo'));
  // The list is empty, so the last repository opens, and a sign-in there comes back to it.
  await page.goto(address);
  await top(page).getByRole('button', { name: 'Sign in with GitHub' }).click();
  await expect(page).toHaveURL(`${address}/?repo=owner/repo`);
});

test('TC-3: with projects in the list the app opens the active repositories, not the last repository', async ({ page }) => {
  await github(page);
  lists.set(7, ['owner/repo']);
  await signIn(page);
  const mine = page.getByRole('region', { name: 'Active repositories' });
  await expect(mine.getByRole('button', { name: 'owner/repo', exact: true })).toBeVisible();
  await page.evaluate(() => localStorage.setItem('boardroom-repository', 'owner/repo'));
  await page.goto(address);
  await expect(mine.getByRole('button', { name: 'owner/repo', exact: true })).toBeVisible();
  // Removing the last one does not send the person away from where they are.
  await page.goto(`${address}/?manage`);
  await mine.getByRole('button', { name: 'Remove owner/repo from the active ones' }).click();
  await expect(mine).toContainText('None yet');
  expect(problems).toEqual([]);
});

const names = (page: Page) => page.getByRole('region', { name: 'Active repositories' }).getByRole('button', { name: /^Remove / });
const listed = (page: Page, name: string) => page.getByRole('region', { name: 'Active repositories' }).getByRole('button', { name, exact: true });
const add = async (page: Page, name: string) => {
  await page.getByRole('textbox', { name: /GitHub repository/ }).fill(name);
  await page.getByRole('button', { name: 'Make active' }).click();
};

test('TC-4: a project added signed in is there in another browser with the same account, and a removal too', async ({ page, browser }) => {
  await github(page);
  await signIn(page);
  await expect(page.getByText('None yet.')).toBeVisible();
  await page.getByRole('button', { name: 'Make owner/repo active' }).click();
  await add(page, 'owner/second');
  await expect.poll(() => lists.get(7)).toEqual(['owner/repo', 'owner/second']);

  const context = await browser.newContext();
  const phone = await context.newPage();
  await github(phone);
  await signIn(phone);
  // A browser that had no list of its own: the active ones, and nothing else.
  await expect(listed(phone, 'owner/second')).toBeVisible();
  await expect(phone.getByRole('heading', { name: 'My repositories' })).toHaveCount(0);
  await phone.goto(`${address}/?manage`);
  await expect(names(phone)).toHaveCount(2);
  await expect(phone.getByRole('heading', { name: 'My repositories' })).toBeVisible();
  await phone.getByRole('button', { name: 'Remove owner/second from the active ones' }).click();
  await expect.poll(() => lists.get(7)).toEqual(['owner/repo']);
  await context.close();

  // The first browser still has both in its copy; the account's list is the one that counts.
  await page.goto(`${address}/?manage`);
  await expect(names(page)).toHaveCount(1);
  await expect(listed(page, 'owner/repo')).toBeVisible();
  await expect.poll(() => lists.get(7)).toEqual(['owner/repo']);
  expect(problems).toEqual([]);
});

test('signed out there is no list, and what nobody signed in had added joins no account', async ({ page }) => {
  await github(page);
  lists.set(7, ['owner/there']);
  await page.goto(`${address}/?choose`);
  await page.evaluate(() => localStorage.setItem('boardroom-projects', JSON.stringify([{ name: 'owner/nobody-added' }, { name: 'owner/theirs', of: 'somebody' }])));
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Your repositories' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Active repositories' })).toHaveCount(0);
  await expect(page.getByText('owner/nobody-added')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Make active' })).toHaveCount(0);

  await page.getByRole('button', { name: 'Sign in with GitHub' }).click();
  await expect(listed(page, 'owner/there')).toBeVisible();
  await expect(listed(page, 'owner/nobody-added')).toHaveCount(0);
  expect(lists.get(7)).toEqual(['owner/there']);
  expect((await kept(page)).local[0]![1]).toContain('owner/theirs');
  expect((await kept(page)).local[0]![1]).not.toContain('owner/nobody-added');
  expect(problems).toEqual([]);
});

test('signed in, the first page has the active ones only; a drop-down goes between them, and a menu has the rest', async ({ page }) => {
  await github(page);
  lists.set(7, ['owner/repo', 'owner/second']);
  await page.setViewportSize({ width: 375, height: 800 });
  await signIn(page);
  await expect(listed(page, 'owner/second')).toBeVisible();
  await expect(names(page)).toHaveCount(0);
  await expect(page.getByRole('textbox')).toHaveCount(0);

  const switcher = top(page).getByRole('button', { name: /^Active repository:/ });
  // The page that lists them needs no drop-down; a repository's page has it.
  await expect(switcher).toHaveCount(0);
  await listed(page, 'owner/repo').click();
  await expect(page.getByText('Read from owner/repo')).toBeVisible();
  await expect(switcher).toContainText('owner/repo');
  // The drop-down is filled from this browser's copy: the account's list is not asked for again.
  let reads = 0;
  page.on('request', (r) => { if (r.url().endsWith('/api/projects')) reads += 1; });
  await page.reload();
  await expect(page.getByText('Read from owner/repo')).toBeVisible();
  expect(reads).toBe(0);
  await switcher.click();
  await expect(top(page).getByRole('link', { name: 'owner/repo' })).toHaveAttribute('aria-current', 'page');

  // Escape closes it, and so does a press elsewhere.
  await page.keyboard.press('Escape');
  await expect(switcher).toHaveAttribute('aria-expanded', 'false');
  await expect(switcher).toBeFocused();
  await openMenu(page);
  await expect(top(page).getByText('Signed in as owner-of-test')).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
  await page.mouse.click(10, 700);
  await expect(top(page).getByText('Signed in as owner-of-test')).toBeHidden();

  await openMenu(page);
  await top(page).getByRole('link', { name: 'Manage repositories' }).click();
  await expect(names(page)).toHaveCount(2);
  await expect(page.getByRole('heading', { name: 'My repositories' })).toBeVisible();
  expect(problems).toEqual([]);
});

test('TC-5: another account never sees the list', async ({ page }) => {
  await github(page);
  lists.set(7, ['owner/private']);
  user = { id: 9, login: 'another-of-test' };
  await page.goto(`${address}/?choose`);
  await page.getByRole('button', { name: 'Sign in with GitHub' }).click();
  await expect(page.getByText('None yet.')).toBeVisible();
  await expect(page.getByText('owner/private')).toHaveCount(0);
  expect(problems).toEqual([]);
});

test('when the account’s list cannot be reached, the browser’s is used and that is said; it is saved next time', async ({ page }) => {
  await github(page);
  await signIn(page);
  await page.getByRole('button', { name: 'Make owner/repo active' }).click();
  await expect.poll(() => lists.get(7)).toEqual(['owner/repo']);

  isListDown = true;
  await add(page, 'owner/second');
  await expect(page.getByRole('alert')).toContainText('could not be reached');
  await page.goto(`${address}/?manage`);
  await page.getByRole('button', { name: 'Remove owner/repo from the active ones' }).click();
  await page.reload();
  await expect(page.getByRole('alert')).toContainText('could not be reached');
  await expect(names(page)).toHaveCount(1);
  await expect(listed(page, 'owner/second')).toBeVisible();

  isListDown = false;
  await page.reload();
  await expect.poll(() => lists.get(7)).toEqual(['owner/second']);
  await expect(page.getByRole('alert')).toHaveCount(0);
  await expect(names(page)).toHaveCount(1);
});

test('a token that GitHub no longer knows ends the sign-in', async ({ page }) => {
  await github(page);
  await signIn(page);
  await page.route(`${address}/api/projects`, (route) => route.fulfill({ status: 401, json: { error: 'token' } }));
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Your sign-in has ended' })).toBeVisible();
});

test('TC-6: the lines of a sign-in, a saved list and a refused sign-in name no code, token or name', async ({ page }) => {
  await github(page);
  await signIn(page);
  await page.getByRole('button', { name: 'Make owner/repo active' }).click();
  await expect.poll(() => lists.get(7)).toEqual(['owner/repo']);
  await signOut(page);
  user = { id: 8, login: 'somebody-else' };
  await page.getByRole('button', { name: 'Sign in with GitHub' }).click();
  await expect(page.getByText('may not sign in here yet')).toBeVisible();

  const said = lines.map((line) => JSON.parse(line) as { event: string; outcome: string; reason: string });
  expect(said.map((l) => `${l.event} ${l.outcome} ${l.reason}`)).toEqual(expect.arrayContaining(['sign_in ok ok', 'projects_read ok ok', 'projects_saved ok ok', 'sign_in refused not_listed']));
  for (const secret of [TOKEN, 'code-of-the-test', 'secret-of-the-test', 'owner', 'somebody']) expect(lines.join('')).not.toContain(secret);
});

test('long names fit a phone', async ({ page }) => {
  await github(page);
  lists.set(7, ['laneconductor/laneconductor', `an-organisation-with-a-long-name/${'a-very-long-repository-name-'.repeat(3)}x`]);
  await page.setViewportSize({ width: 375, height: 800 });
  await signIn(page);
  await expect(page.getByRole('region', { name: 'Active repositories' }).getByRole('button')).toHaveCount(2);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
  await page.goto(`${address}/?manage`);
  await expect(names(page)).toHaveCount(2);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
  // On such a repository's page the drop-down keeps to the screen too.
  await page.goto(`${address}/?repo=an-organisation-with-a-long-name/${'a-very-long-repository-name-'.repeat(3)}x`);
  await expect(top(page).getByRole('button', { name: /^Active repository:/ })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
  await page.screenshot({ path: path.join(root, 'test-results/long-name-phone.png') });
});
