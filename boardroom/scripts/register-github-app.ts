// Registers the Boardroom's GitHub app from a ready-made description, so nobody types its settings or copies a secret.
// GitHub makes the client secret. It goes from GitHub straight into Secret Manager: it is not printed and not written
// to a file. The private key and webhook secret that GitHub sends with it are not used and are dropped.

import { spawn } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { createInterface } from 'node:readline/promises';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const PROJECT = 'laneconductor-site';
const SECRET = 'BOARDROOM_GITHUB_CLIENT_SECRET';

export interface Registration { clientId: string; slug: string; ownerId: number }
export interface Created extends Registration { secret: string }

const settingsPage = (slug: string) => `https://github.com/settings/apps/${slug}`;

export const manifest = (origin: string, redirectUrl: string) => ({
  name: 'LaneConductor Boardroom',
  url: origin,
  description: 'Reads the tracks of the repositories you install it on. It cannot write.',
  redirect_url: redirectUrl,
  callback_urls: [`${origin}/`],
  setup_url: `${origin}/?choose`,
  public: true,
  default_permissions: { contents: 'read', metadata: 'read' },
  request_oauth_on_install: false,
});

/** Runs a command outside the repository, so that a debug log it leaves goes away with the folder. */
function run(command: string, args: string[], input = ''): Promise<{ code: number; output: string }> {
  const folder = mkdtempSync(join(tmpdir(), 'lc-boardroom-'));
  return new Promise<{ code: number; output: string }>((resolve, reject) => {
    const child = spawn(command, args, { cwd: folder });
    let output = '';
    child.stdout.on('data', (part) => { output += part; });
    child.stderr.on('data', (part) => { output += part; });
    child.on('error', reject);
    child.on('close', (code) => resolve({ code: code ?? 1, output }));
    child.stdin.on('error', () => {});
    child.stdin.end(input);
  }).finally(() => rmSync(folder, { recursive: true, force: true }));
}

export async function toSecretManager(secret: string, command = 'firebase'): Promise<void> {
  const { code, output } = await run(command, ['functions:secrets:set', SECRET, '--project', PROJECT, '--data-file', '-'], secret);
  if (code === 0) return;
  const shown = output.replaceAll(secret, '[secret]').replaceAll(Buffer.from(secret).toString('base64'), '[secret]');
  throw new Error(`The secret was not saved. firebase said:\n${shown.trim().slice(-600)}`);
}

/** Takes the new app from GitHub, in exchange for the code it sent back. */
export async function take(code: string, request: typeof fetch): Promise<Created> {
  if (!/^[A-Za-z0-9_-]{1,200}$/.test(code)) throw new Error('GitHub sent back no usable code.');
  const answer = await request(`https://api.github.com/app-manifests/${code}/conversions`, {
    method: 'POST',
    headers: { accept: 'application/vnd.github+json', 'user-agent': 'lc-boardroom-setup', 'x-github-api-version': '2022-11-28' },
  });
  // The answer holds secrets, so no part of it goes into an error.
  if (!answer.ok) throw new Error(`GitHub answered ${answer.status} when asked for the new app.`);
  const app = await answer.json() as { client_id?: string; client_secret?: string; slug?: string; owner?: { id?: number } };
  if (!app.client_id || !app.client_secret || !app.slug || !app.owner?.id) throw new Error('GitHub’s answer was missing a part of the app.');
  return { clientId: app.client_id, slug: app.slug, ownerId: app.owner.id, secret: app.client_secret };
}

/** GitHub gives a secret only once, so it stays in memory until it is saved or the person gives up. */
export async function keep(secret: string, store: (secret: string) => Promise<void>, again: (problem: string) => Promise<boolean>): Promise<boolean> {
  for (;;) {
    try {
      await store(secret);
      return true;
    } catch (error) {
      if (!await again(error instanceof Error ? error.message : String(error))) return false;
    }
  }
}

/** Writes what is public into app.json, and the first account on the sign-in list into a file git ignores. */
export function save(folder: string, done: Registration): { listWritten: boolean } {
  const appFile = join(folder, 'app.json');
  const app = JSON.parse(readFileSync(appFile, 'utf8')) as object;
  writeFileSync(appFile, `${JSON.stringify({ ...app, clientId: done.clientId, slug: done.slug }, null, 2)}\n`);
  const list = join(folder, `.env.${PROJECT}`);
  if (existsSync(list)) return { listWritten: false };
  writeFileSync(list, `BOARDROOM_ALLOWED_IDS=${done.ownerId}\n`);
  return { listWritten: true };
}

const text = (value: string) => value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
const htmlPage = (body: string) => `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width">
<title>Boardroom setup</title><body style="font:18px system-ui;max-width:34rem;margin:3rem auto;padding:0 1rem">${body}`;

/** A page on this computer only: one button that takes the description to GitHub, and the place GitHub comes back to. */
export function setupServer(origin: string, github: typeof fetch, finished: (result: Created | Error) => void) {
  const state = randomBytes(24).toString('hex');
  let used = false;
  const server = createServer(async (request, response) => {
    const host = `127.0.0.1:${(server.address() as AddressInfo).port}`;
    const send = (status: number, body: string) => response.writeHead(status, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' }).end(htmlPage(body));
    if (request.headers.host !== host) return send(403, 'Wrong address.');
    const url = new URL(request.url ?? '/', `http://${host}`);
    if (url.pathname === '/') {
      return send(200, `<h1>Create the Boardroom's GitHub app</h1><p>It can only read, and only the repositories you install it on.</p>
<form method="post" action="https://github.com/settings/apps/new?state=${state}">
<input type="hidden" name="manifest" value="${text(JSON.stringify(manifest(origin, `http://${host}/created`)))}">
<button style="font:inherit;padding:.6rem 1rem">Continue to GitHub</button></form>`);
    }
    if (url.pathname !== '/created') return send(404, 'Not here.');
    if (url.searchParams.get('state') !== state || used) return send(400, 'This is not the sign-up that this window started.');
    used = true;
    try {
      const done = await take(url.searchParams.get('code') ?? '', github);
      send(200, '<h1>The app exists</h1><p>Go back to the terminal, which now saves its secret. You can close this tab.</p>');
      finished(done);
    } catch (error) {
      const failure = error instanceof Error ? error : new Error(String(error));
      send(500, `<h1>It did not finish</h1><p>${text(failure.message)}</p>`);
      finished(failure);
    }
  });
  return server;
}

async function main() {
  const folder = fileURLToPath(new URL('../function/', import.meta.url));
  const app = JSON.parse(readFileSync(join(folder, 'app.json'), 'utf8')) as { origin: string; clientId: string };
  if (app.clientId && !process.argv.includes('--again')) throw new Error('function/app.json already names an app. To register another, add --again.');
  // Found out now, and not after the app exists: GitHub gives its secret only once.
  const signedIn = await run('firebase', ['projects:list']).catch(() => ({ code: 1, output: '' }));
  if (signedIn.code !== 0 || !signedIn.output.includes(PROJECT)) throw new Error(`firebase cannot see ${PROJECT}. Run "firebase login" first.`);

  let stop: (result: Created | Error) => void = () => {};
  const result = new Promise<Created | Error>((resolve) => { stop = resolve; });
  const server = setupServer(app.origin, fetch, stop);
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const address = `http://127.0.0.1:${(server.address() as AddressInfo).port}/`;
  console.log(`\nOpen this in the browser where you are signed in to GitHub (it should open by itself):\n\n  ${address}\n\nIf GitHub shows an error instead, nothing was created: copy its text to Claude. Press Ctrl+C to stop.`);
  spawn('xdg-open', [address], { stdio: 'ignore', detached: true }).on('error', () => {}).unref();

  const late = setTimeout(() => stop(new Error('GitHub allows one hour for this. Run it again.')), 60 * 60 * 1000);
  const done = await result;
  clearTimeout(late);
  server.close();
  server.closeIdleConnections();
  if (done instanceof Error) throw done;

  console.log('\nThe app exists. Saving its secret in Secret Manager…');
  const saved = await keep(done.secret, toSecretManager, async (problem) => {
    const terminal = createInterface({ input: process.stdin, output: process.stdout });
    const answer = await terminal.question(`\n${problem}\n\nFix that, then press Enter to try again (or type q to give up): `).catch(() => 'q');
    terminal.close();
    return answer.trim().toLowerCase() !== 'q';
  });
  if (!saved) {
    throw new Error(`The app exists (client ID ${done.clientId}, slug ${done.slug}) but its secret was not saved, and GitHub will not show it again.
On ${settingsPage(done.slug)} either delete the app (Advanced) and run this again, or generate a new client secret and tell Claude.`);
  }
  const { listWritten } = save(folder, done);
  console.log(`\nDone. The secret is in Secret Manager.
Client ID: ${done.clientId}
Slug: ${done.slug}
Sign-in list: ${listWritten ? `your GitHub account (${done.ownerId})` : `left as it was; check function/.env.${PROJECT}`}

Check on ${settingsPage(done.slug)}: "Expire user authorization tokens" on, "Device Flow" off, webhook "Active" off.
Then tell Claude it is done.`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((error: Error) => { console.error(`\n${error.message}`); process.exitCode = 1; });
}
