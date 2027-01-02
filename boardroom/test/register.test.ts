// Registering the GitHub app, against a made-up GitHub and a made-up firebase command.

import { chmodSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import type { AddressInfo } from 'node:net';
import { request as httpRequest } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import { manifest, register, save, setupServer, toSecretManager, type Registration } from '../scripts/register-github-app.ts';

const SECRET = 'made-up-client-secret';
const answerOf = (status: number, body: unknown) => (async () => new Response(JSON.stringify(body), { status })) as unknown as typeof fetch;
const app = { client_id: 'Iv1.test', client_secret: SECRET, slug: 'test-app', pem: 'PRIVATE', webhook_secret: 'HOOK', html_url: 'https://github.com/apps/test-app', owner: { id: 42 } };
const folder = mkdtempSync(join(tmpdir(), 'lc-register-'));
afterAll(() => rmSync(folder, { recursive: true, force: true }));

describe('the description given to GitHub', () => {
  it('asks to read and nothing else, and sends people back to the app’s own address', () => {
    const made = manifest('https://app.example.com', 'http://127.0.0.1:1/created');
    expect(made.default_permissions).toEqual({ contents: 'read', metadata: 'read' });
    expect(made.callback_urls).toEqual(['https://app.example.com/']);
    expect(made.setup_url).toBe('https://app.example.com/?choose');
    expect(made.request_oauth_on_install).toBe(false);
    expect(made).not.toHaveProperty('hook_attributes');
    expect(made).not.toHaveProperty('default_events');
  });
});

describe('taking the new app from GitHub', () => {
  it('stores the secret and gives back only what is public', async () => {
    const stored: string[] = [];
    const done = await register('abc123', { request: answerOf(201, app), store: async (s) => { stored.push(s); } });
    expect(stored).toEqual([SECRET]);
    expect(done).toEqual({ clientId: 'Iv1.test', slug: 'test-app', ownerId: 42, page: app.html_url });
  });

  it('says nothing of GitHub’s answer when it fails, and stores nothing', async () => {
    const stored: string[] = [];
    const doors = { request: answerOf(422, app), store: async (s: string) => { stored.push(s); } };
    await expect(register('abc123', doors)).rejects.toThrow('GitHub answered 422');
    await expect(register('../../user', doors)).rejects.toThrow('no usable code');
    expect(stored).toEqual([]);
  });
});

describe('giving the secret to firebase', () => {
  const fake = (name: string, body: string) => {
    const file = join(folder, name);
    writeFileSync(file, `#!/bin/sh\n${body}\n`);
    chmodSync(file, 0o755);
    return file;
  };

  it('sends it on the input, exactly, and not as an argument', async () => {
    const seen = join(folder, 'seen');
    await toSecretManager(SECRET, fake('ok', `printf '%s\\n' "$*" > ${seen}.args; cat > ${seen}`));
    expect(readFileSync(seen, 'utf8')).toBe(SECRET);
    expect(readFileSync(`${seen}.args`, 'utf8')).toContain('functions:secrets:set BOARDROOM_GITHUB_CLIENT_SECRET --project laneconductor-site --data-file -');
    expect(readFileSync(`${seen}.args`, 'utf8')).not.toContain(SECRET);
  });

  it('keeps it out of the error when firebase fails', async () => {
    const failure = await toSecretManager(SECRET, fake('bad', 'echo "refused: $(cat)"; exit 1')).catch((e: Error) => e.message);
    expect(failure).toContain('refused: [secret]');
    expect(failure).not.toContain(SECRET);
  });
});

describe('writing what is left', () => {
  const done: Registration = { clientId: 'Iv1.test', slug: 'test-app', ownerId: 42, page: '' };

  it('fills app.json and starts the sign-in list, without replacing one that exists', () => {
    writeFileSync(join(folder, 'app.json'), '{"clientId":"","slug":"","origin":"https://app.example.com"}');
    expect(save(folder, done)).toEqual({ listWritten: true });
    expect(JSON.parse(readFileSync(join(folder, 'app.json'), 'utf8'))).toEqual({ clientId: 'Iv1.test', slug: 'test-app', origin: 'https://app.example.com' });
    expect(save(folder, { ...done, ownerId: 7 })).toEqual({ listWritten: false });
    expect(readFileSync(join(folder, '.env.laneconductor-site'), 'utf8')).toBe('BOARDROOM_ALLOWED_IDS=42\n');
  });
});

describe('the page on this computer', () => {
  it('answers GitHub’s return only with its own state, once, and only at its own address', async () => {
    const results: (Registration | Error)[] = [];
    const server = setupServer('https://app.example.com', { request: answerOf(201, app), store: async () => {} }, (r) => results.push(r));
    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
    const { port } = server.address() as AddressInfo;
    const at = `http://127.0.0.1:${port}`;
    try {
      const page = await (await fetch(`${at}/`)).text();
      const state = /apps\/new\?state=([0-9a-f]+)/.exec(page)?.[1];
      expect(state).toBeTruthy();
      expect(page).toContain(`http://127.0.0.1:${port}/created`);
      expect((await fetch(`${at}/created?code=abc&state=wrong`)).status).toBe(400);
      expect(results).toEqual([]);
      const otherName = await new Promise<number>((resolve) => {
        httpRequest({ host: '127.0.0.1', port, path: '/', headers: { host: `evil.example:${port}` } }, (r) => { r.resume(); resolve(r.statusCode ?? 0); }).end();
      });
      expect(otherName).toBe(403);
      const back = await fetch(`${at}/created?code=abc&state=${state}`);
      expect(back.status).toBe(200);
      expect(await back.text()).not.toContain(SECRET);
      expect((await fetch(`${at}/created?code=abc&state=${state}`)).status).toBe(400);
      expect(results).toHaveLength(1);
    } finally {
      server.close();
      server.closeAllConnections();
    }
  });
});
