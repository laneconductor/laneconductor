import { spawn } from 'node:child_process';
import fs from 'node:fs/promises';
import http from 'node:http';
import net, { type AddressInfo } from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import { createServer, listen, type Routes } from '../server/http.ts';
import { createRoutes } from '../server/routes.ts';
import { Store } from '../server/store.ts';

const root = path.join(import.meta.dirname, '..');
const fixtures = path.join(import.meta.dirname, 'fixtures');
const sample = path.join(fixtures, 'sample-project');
const script = (name: string) => path.join(fixtures, 'scripts', `${name}.mjs`);
const key = 'k'.repeat(43);

type Answer = { status: number; headers: http.IncomingHttpHeaders; body: string };
const ask = (port: number, url: string, headers: Record<string, string> = {}, method = 'GET', sent?: string) => new Promise<Answer>((resolve, reject) => {
  const req = http.request({ host: '127.0.0.1', port, path: url, method, headers }, (res) => {
    let body = '';
    res.on('data', (d) => { body += d; });
    res.on('end', () => resolve({ status: res.statusCode!, headers: res.headers, body }));
  });
  req.on('error', reject);
  req.end(sent);
});

let tmp: string;
let pageDir: string;
let server: http.Server;
let port: number;
const routesFor = (names: string[], folder = sample, name = 'good'): Routes => createRoutes({
  config: { projects: names.map((n) => ({ name: n, path: folder })), boardScript: script(name) },
  configFile: path.join(tmp, 'settings.json'), store: new Store(path.join(tmp, 'state.json')), ask: () => Promise.reject(new Error('no Claude here')),
});
const withKey = { 'x-boardroom-key': key };

beforeAll(async () => {
  tmp = await fs.mkdtemp(path.join(os.tmpdir(), 'boardroom-'));
  pageDir = path.join(tmp, 'page');
  await fs.mkdir(pageDir);
  await fs.writeFile(path.join(pageDir, 'index.html'), '<title>page</title>');
  await fs.writeFile(path.join(tmp, 'secret.html'), 'secret');
  await fs.mkdir(path.join(tmp, 'page-next-door'));
  await fs.writeFile(path.join(tmp, 'page-next-door', 'x.html'), 'secret');
  server = createServer({ key, pageDir, routes: routesFor(['Sample', 'Other & more']) });
  port = await listen(server);
});
afterAll(async () => { server.close(); await fs.rm(tmp, { recursive: true, force: true }); });

describe('the guarded server', () => {
  it('TC-14, TC-18: answers with the key, and needs no Origin', async () => {
    const answer = await ask(port, '/api/project?name=Sample', withKey);
    expect(answer.status).toBe(200);
    expect(JSON.parse(answer.body)).toMatchObject({ project: 'Sample', open: 6 });
    expect(answer.headers['cache-control']).toBe('no-store');
    expect(answer.headers['x-content-type-options']).toBe('nosniff');
    const policy = (await ask(port, '/')).headers['content-security-policy'];
    for (const rule of ["default-src 'none'", "script-src 'self'", "connect-src 'self'", "frame-ancestors 'none'"]) expect(policy).toContain(rule);
    expect((await ask(port, '/api/project?name=Sample', { ...withKey, origin: `http://127.0.0.1:${port}` })).status).toBe(200);
  });

  it('TC-38: lists the project names, with the key only, and no paths', async () => {
    const answer = await ask(port, '/api/projects', withKey);
    expect(JSON.parse(answer.body)).toMatchObject({ projects: ['Sample', 'Other & more'] });
    expect(answer.body).not.toContain(path.sep);
    expect((await ask(port, '/api/projects')).status).toBe(401);
  });

  it('TC-39: reads only a project from the settings', async () => {
    const other = await ask(port, '/api/project?name=Other+%26+more', withKey);
    expect(JSON.parse(other.body).project).toBe('Other & more');
    for (const query of ['', '?name=', '?name=sample', `?name=${encodeURIComponent(sample)}`, '?name=../x', '?name=%']) {
      const answer = await ask(port, `/api/project${query}`, withKey);
      expect([query, answer.status, JSON.parse(answer.body).error.code]).toEqual([query, 404, 'unknown_project']);
    }
  });

  it('reads a track’s own files, and nothing outside its folder', async () => {
    const answer = await ask(port, '/api/track?name=Sample&id=XX-1-dev-in-plan', withKey);
    expect(JSON.parse(answer.body).files.map((f: { name: string }) => f.name)).toEqual(['plan.md', 'spec.md', 'test.md', 'index.md']);
    expect(JSON.parse(answer.body).files[3].text).toContain('**Lane**');
    for (const id of ['', '..', '.', '../..', 'a/b', 'a\\b', '%00']) {
      const refused = await ask(port, `/api/track?name=Sample&id=${encodeURIComponent(id)}`, withKey);
      expect([id, refused.status === 200 && id !== '%00']).toEqual([id, false]);
    }
    expect((await ask(port, '/api/track?name=Sample&id=XX-1-dev-in-plan')).status).toBe(401);
  });

  it.each([undefined, 'x'.repeat(43), 'k', ''])('TC-15: refuses the key %s', async (given) => {
    const answer = await ask(port, '/api/project?name=Sample', given === undefined ? {} : { 'x-boardroom-key': given });
    expect(answer.status).toBe(401);
    expect(answer.body).not.toMatch(/sample/i);
  });

  it('does not take the key from the address', async () => {
    expect((await ask(port, `/api/project?name=Sample&key=${key}`)).status).toBe(401);
  });

  it('TC-16: refuses another Host, for the page too', async () => {
    for (const host of ['evil.example', `localhost:${port}`, '127.0.0.1:1', '127.0.0.1']) {
      expect((await ask(port, '/api/project?name=Sample', { ...withKey, host })).status).toBe(403);
      expect((await ask(port, '/', { host })).status).toBe(403);
    }
  });

  it('TC-17: refuses another Origin, for the page too', async () => {
    for (const origin of ['https://evil.example', 'null', `http://localhost:${port}`]) {
      expect((await ask(port, '/api/project?name=Sample', { ...withKey, origin })).status).toBe(403);
      expect((await ask(port, '/', { origin })).status).toBe(403);
    }
  });

  it('TC-19: knows two methods only, and lets no other site in', async () => {
    for (const method of ['PUT', 'DELETE', 'OPTIONS', 'PATCH']) {
      const answer = await ask(port, '/api/owner', { ...withKey, origin: `http://127.0.0.1:${port}` }, method);
      expect(answer.status).toBe(405);
      expect(Object.keys(answer.headers).filter((h) => h.startsWith('access-control'))).toEqual([]);
    }
    expect((await ask(port, '/', { origin: `http://127.0.0.1:${port}` }, 'POST')).status).toBe(405);
  });

  it('changes something only for its own page: key and Origin, a known action, and text it understands', async () => {
    const good = JSON.stringify({ name: 'Sample', holds: ['Engineering'], strong: '', weak: '' });
    const own = { ...withKey, origin: `http://127.0.0.1:${port}` };
    const post = async (headers: Record<string, string>, body = good, url = '/api/owner') => (await ask(port, url, headers, 'POST', body)).status;
    expect(await post(withKey)).toBe(403);
    expect(await post({ ...withKey, origin: 'https://evil.example' })).toBe(403);
    expect(await post({ origin: own.origin })).toBe(401);
    expect(await post(own, good, '/api/run')).toBe(404);
    expect(await post(own, good, '/api/project')).toBe(404);
    expect(await post(own, 'no json')).toBe(400);
    expect(await post(own, '[]')).toBe(400);
    expect(await post(own, JSON.stringify({ name: 'x'.repeat(70_000) }))).toBe(413);
    expect(JSON.parse((await ask(port, '/api/desk?name=Sample', withKey)).body).owner).toBeNull();
    expect(await post(own)).toBe(200);
  });

  it('TC-20: listens on 127.0.0.1', () => {
    expect((server.address() as AddressInfo).address).toBe('127.0.0.1');
  });

  const outside = Object.values(os.networkInterfaces()).flat().find((a) => a && a.family === 'IPv4' && !a.internal)?.address;
  it.skipIf(!outside)('TC-21: is not there on the network address', async () => {
    const code = await new Promise((resolve) => {
      const socket = net.connect({ host: outside!, port }, () => { socket.destroy(); resolve('connected'); });
      socket.on('error', (e: NodeJS.ErrnoException) => resolve(e.code));
    });
    expect(code).toBe('ECONNREFUSED');
  });

  it('TC-22: serves the page and nothing outside its folder', async () => {
    expect((await ask(port, '/')).body).toContain('page');
    for (const url of ['/../secret.html', '/%2e%2e/secret.html', '/..%2fsecret.html', '/..%2Fpage-next-door%2Fx.html', '/%00', '/%', '//secret.html', '/nothing.js', '/api/nothing']) {
      const answer = await ask(port, url, withKey);
      expect([url, answer.status]).toEqual([url, 404]);
      expect(answer.body).not.toContain('secret');
    }
  });

  it.each([
    ['project_missing', 503, path.join(sample, 'no'), 'good'],
    ['script_missing', 503, sample, 'nothing-here'],
    ['script_failed', 502, sample, 'fails'],
  ])('TC-24: %s', async (code, status, project, name) => {
    const logged: unknown[] = [];
    const broken = createServer({ key, pageDir, routes: routesFor(['Sample'], project, name), log: (e) => logged.push(e) });
    const at = await listen(broken);
    const answer = await ask(at, '/api/project?name=Sample', withKey);
    // The page asks again and again; the terminal tells it once.
    await ask(at, '/api/project?name=Sample', withKey);
    broken.close();
    expect(answer.status).toBe(status);
    expect(JSON.parse(answer.body).error.code).toBe(code);
    expect(answer.body).not.toMatch(/secret|\/home|at .*:\d+/);
    expect(logged).toHaveLength(1);
  });

  it('answers 500 with no detail for anything unexpected', async () => {
    const broken = createServer({ key, pageDir, routes: { 'GET /api/project': () => Promise.reject(new Error('secret detail')) }, log: () => {} });
    const answer = await ask(await listen(broken), '/api/project?name=Sample', withKey);
    broken.close();
    expect(answer.status).toBe(500);
    expect(answer.body).not.toContain('secret');
  });
});

describe('the start command', () => {
  async function start(args: string[], env: NodeJS.ProcessEnv) {
    const child = spawn(process.execPath, [path.join(root, 'server/main.ts'), ...args], { env: { ...process.env, XDG_RUNTIME_DIR: tmp, ...env } });
    let out = '';
    child.stdout.on('data', (d) => { out += d; });
    child.stderr.on('data', (d) => { out += d; });
    const until = async (pattern: RegExp) => {
      for (let i = 0; i < 100 && !pattern.test(out); i++) await new Promise((r) => setTimeout(r, 50));
      const match = pattern.exec(out);
      if (!match) throw new Error(`never said ${pattern}: ${out}`);
      return match;
    };
    started.push(child);
    return { child, until, out: () => out };
  }
  const started: ReturnType<typeof spawn>[] = [];
  // A test that fails must leave no Boardroom running.
  afterEach(() => { for (const child of started.splice(0)) child.kill(); });
  const config = async (name = 'config') => {
    const file = path.join(tmp, `${name}.json`);
    await fs.writeFile(file, JSON.stringify({ projects: [{ name: 'Sample', path: sample }], boardScript: script('good') }));
    return { LC_BOARDROOM_CONFIG: file };
  };
  const ADDRESS = /http:\/\/127\.0\.0\.1:(\d+)\/#key=([\w-]{43})/;

  const stop = async ({ child }: Awaited<ReturnType<typeof start>>) => {
    const gone = new Promise((resolve) => child.on('exit', resolve));
    child.kill('SIGINT');
    await gone;
  };

  it('TC-23: keeps its port between starts, has a new key each time, and writes no key down', async () => {
    const env = await config();
    const file = path.join(tmp, 'address.json');
    const saved = async () => JSON.parse(await fs.readFile(file, 'utf8'));
    await fs.rm(file, { force: true });
    const one = await start(['--no-open'], env);
    const [, port, key] = await one.until(ADDRESS);
    expect((await fs.stat(file)).mode & 0o777).toBe(0o600);
    expect(await saved()).toEqual({ port: Number(port) });
    await stop(one);
    const two = await start(['--no-open'], env);
    const [, samePort, secondKey] = await two.until(ADDRESS);
    expect(samePort).toBe(port);
    expect(secondKey).not.toBe(key);
    expect((await ask(Number(port), '/api/project?name=Sample', { 'x-boardroom-key': key! })).status).toBe(401);
    expect((await ask(Number(port), '/api/project?name=Sample', { 'x-boardroom-key': secondKey! })).status).toBe(200);
    await stop(two);
    // A file of an earlier version holds a key too: it is not used, and goes from the file.
    const kept = 'a'.repeat(43);
    await fs.writeFile(file, JSON.stringify({ port: Number(port), key: kept }));
    const three = await start(['--no-open'], env);
    const [, thirdPort, thirdKey] = await three.until(ADDRESS);
    expect(thirdPort).toBe(port);
    expect(thirdKey).not.toBe(kept);
    expect(await saved()).toEqual({ port: Number(port) });
    await stop(three);
    // One that cannot be used is replaced.
    await fs.writeFile(file, '{"port":80}');
    const four = await start(['--no-open'], env);
    const [, newPort] = await four.until(ADDRESS);
    expect(await saved()).toEqual({ port: Number(newPort) });
    await stop(four);
  });

  it('takes another port when a program has the usual one, and comes back to it', async () => {
    const env = await config();
    const file = path.join(tmp, 'address.json');
    await fs.rm(file, { force: true });
    const one = await start(['--no-open'], env);
    const [, port, key] = await one.until(ADDRESS);
    await stop(one);
    const other = http.createServer().listen(Number(port), '127.0.0.1');
    await new Promise((resolve) => other.once('listening', resolve));
    const two = await start(['--no-open'], env);
    const [, secondPort, secondKey] = await two.until(ADDRESS);
    await two.until(/Another program uses the usual port/);
    expect(secondPort).not.toBe(port);
    expect((await ask(Number(secondPort), '/api/project?name=Sample', { 'x-boardroom-key': key! })).status).toBe(401);
    expect((await ask(Number(secondPort), '/api/project?name=Sample', { 'x-boardroom-key': secondKey! })).status).toBe(200);
    await stop(two);
    await new Promise((resolve) => other.close(resolve));
    // The usual port again.
    const three = await start(['--no-open'], env);
    const [, thirdPort, thirdKey] = await three.until(ADDRESS);
    expect(thirdPort).toBe(port);
    expect([key, secondKey]).not.toContain(thirdKey);
    await stop(three);
  });

  it.skipIf(process.platform === 'win32')('opens the browser without the key in the program’s arguments', async () => {
    const env = await config('open');
    const bin = path.join(tmp, 'bin');
    const seen = path.join(tmp, 'opened');
    await fs.mkdir(bin, { recursive: true });
    // Stands for the program that opens the browser, and writes down what it was given.
    for (const name of ['xdg-open', 'open']) await fs.writeFile(path.join(bin, name), `#!/bin/sh\nprintf '%s' "$*" > "${seen}"\n`, { mode: 0o755 });
    const app = await start([], { ...env, PATH: `${bin}${path.delimiter}${process.env.PATH}` });
    const [address, , key] = await app.until(ADDRESS);
    let given = '';
    for (let i = 0; i < 100 && !given; i++) {
      await new Promise((r) => setTimeout(r, 50));
      given = await fs.readFile(seen, 'utf8').catch(() => '');
    }
    expect(given).not.toContain(key);
    expect((await fs.stat(given)).mode & 0o777).toBe(0o600);
    expect(await fs.readFile(given, 'utf8')).toContain(address);
    await stop(app);
  });

  it.runIf(process.platform === 'linux')('without a private folder of the system, the lock is beside the settings', async () => {
    const dir = path.join(tmp, 'own');
    await fs.mkdir(dir, { recursive: true });
    const env = { ...await config('own/config'), XDG_RUNTIME_DIR: '' };
    const one = await start(['--no-open'], env);
    await one.until(ADDRESS);
    expect((await fs.readdir(dir)).filter((name) => name.endsWith('.sock'))).toHaveLength(1);
    const two = await start(['--no-open'], env);
    await two.until(/already running/);
    await stop(one);
  });

  it('does not run twice on one settings file, and starts again after a crash', async () => {
    const env = await config('only');
    const one = await start(['--no-open'], env);
    await one.until(ADDRESS);
    const two = await start(['--no-open'], env);
    await two.until(/already running/);
    const gone = new Promise((resolve) => one.child.on('exit', resolve));
    one.child.kill('SIGKILL');
    await gone;
    // Two at once find what the crash left; one of them runs.
    const both = await Promise.all([start(['--no-open'], env), start(['--no-open'], env)]);
    const said = await Promise.all(both.map((s) => s.until(/key=|already running/).then(([word]) => word)));
    expect(said.sort()).toEqual(['already running', 'key=']);
    const locks = async () => (await fs.readdir(tmp)).filter((n) => n.includes('.sock'));
    expect(await locks()).toHaveLength(1);
    const left = both.map(({ child }) => child.exitCode !== null ? null : new Promise((resolve) => child.on('exit', resolve)));
    for (const { child } of both) child.kill('SIGINT');
    await Promise.all(left);
    expect(await locks()).toEqual([]);
  });

  it('TC-25: runs when no browser can be opened', async () => {
    const run = await start([], { ...(await config()), PATH: path.join(tmp, 'no-programs') });
    const [, p] = await run.until(ADDRESS);
    await run.until(/No browser could be opened/);
    expect((await ask(Number(p), '/api/project?name=Sample')).status).toBe(401);
    run.child.kill('SIGINT');
  });

  it('TC-13: stops with code 1 and an example when the settings are missing', async () => {
    const run = await start(['--no-open'], { LC_BOARDROOM_CONFIG: path.join(tmp, 'none.json') });
    const code = await new Promise((resolve) => run.child.on('exit', resolve));
    expect(code).toBe(1);
    expect(run.out()).toContain('none.json');
    expect(run.out()).not.toContain('at loadConfig');
  });
});
