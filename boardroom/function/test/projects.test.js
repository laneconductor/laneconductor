import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { reach } from '../github.js';
import { logger } from '../log.js';
import { projects } from '../projects.js';

const ORIGIN = 'https://app.laneconductor.com';
const SECRET = 'client-secret-value';
const TOKEN = 'ghu_token_value';
const OTHER = 'ghu_token_of_another';
const ACCOUNTS = { [TOKEN]: 7, [OTHER]: 9, ghu_unlisted: 8 };

/** GitHub's check of a token, and a database in memory. */
function world({ status, store } = {}) {
  const calls = [];
  const lists = new Map();
  const lines = [];
  const fetch = async (url, init) => {
    calls.push({ url, ...init, body: JSON.parse(init.body) });
    if (status) return new Response(null, { status });
    const id = ACCOUNTS[JSON.parse(init.body).access_token];
    return id ? Response.json({ user: { id, login: 'somebody' } }) : new Response(null, { status: 404 });
  };
  const settings = {
    clientId: 'Iv1.client', clientSecret: SECRET, allowedIds: [7, 9], origin: ORIGIN, fetch,
    store: store ?? { read: async (id) => lists.get(id) ?? [], write: async (id, names) => { if (names.length) lists.set(id, names); else lists.delete(id); } },
    log: logger({ write: (line) => lines.push(line) }),
  };
  return { settings, calls, lists, lines };
}

const get = (over = {}) => ({ method: 'GET', path: '/api/projects', site: 'same-origin', authorization: `Bearer ${TOKEN}`, ...over });
const put = (names, over = {}) => ({ method: 'PUT', path: '/api/projects', origin: ORIGIN, type: 'application/json', size: 100, body: { names }, authorization: `Bearer ${TOKEN}`, ...over });

describe('My projects on the server', () => {
  test('TC-4: what an account saves, it reads again', async () => {
    const { settings, calls } = world();
    assert.deepEqual(await projects(get(), settings), { status: 200, body: { names: [] } });
    assert.deepEqual(await projects(put(['owner/repo', 'Owner/Repo', 'o/other.js']), settings), { status: 200, body: { names: ['Owner/Repo', 'o/other.js'] } });
    assert.deepEqual(await projects(get(), settings), { status: 200, body: { names: ['Owner/Repo', 'o/other.js'] } });
    // GitHub is asked about the token as the app, with its secret.
    assert.equal(calls[0].url, 'https://api.github.com/applications/Iv1.client/token');
    assert.equal(calls[0].method, 'POST');
    assert.deepEqual(calls[0].body, { access_token: TOKEN });
    assert.equal(calls[0].headers.Authorization, `Basic ${Buffer.from(`Iv1.client:${SECRET}`).toString('base64')}`);
  });

  test('TC-5: another account never sees that list, and an empty list leaves no record', async () => {
    const { settings, lists } = world();
    await projects(put(['owner/private']), settings);
    assert.deepEqual((await projects(get({ authorization: `Bearer ${OTHER}` }), settings)).body, { names: [] });
    await projects(put([], { authorization: `Bearer ${OTHER}` }), settings);
    assert.deepEqual([...lists], [[7, ['owner/private']]]);
    await projects(put([]), settings);
    assert.equal(lists.size, 0);
  });

  test('TC-5: no token, one that is not this app’s, and an account that is not listed are refused', async () => {
    for (const [authorization, status, error] of [[undefined, 401, 'token'], ['Basic abc', 401, 'token'], ['Bearer gho_of_another_app', 401, 'token'], ['Bearer ghu_unlisted', 403, 'not_listed']]) {
      const { settings, lists } = world();
      lists.set(8, ['owner/repo']);
      assert.deepEqual(await projects(get({ authorization }), settings), { status, body: { error } }, String(authorization));
      assert.equal((await projects(put(['owner/repo'], { authorization }), settings)).status, status);
      assert.deepEqual([...lists], [[8, ['owner/repo']]]);
    }
  });

  test('what is wrong in itself is refused before GitHub is asked', async () => {
    const cases = [
      [405, get({ method: 'POST' })], [405, get({ method: 'DELETE' })], [404, get({ path: '/' })], [404, get({ path: '/api/projects/7' })],
      [403, get({ origin: 'https://evil.example' })], [403, get({ site: 'cross-site' })], [403, put([], { origin: undefined })], [403, put([], { origin: 'https://evil.example' })],
      [415, put([], { type: 'text/plain' })], [413, put([], { size: 20_000 })], [413, put([], { size: undefined })],
      [400, put(undefined)], [400, put([], { body: null })], [400, put('owner/repo')], [400, put([7])], [400, put(['owner'])], [400, put(['owner/..'])], [400, put(['a/b/c'])],
      [400, put(['owner/<img>'])], [400, put(Array.from({ length: 51 }, (_, i) => `o/r${i}`))],
    ];
    for (const [status, request] of cases) {
      const { settings, calls } = world();
      assert.equal((await projects(request, settings)).status, status, JSON.stringify(request));
      assert.equal(calls.length, 0);
    }
    assert.equal((await projects(put(Array.from({ length: 50 }, (_, i) => `o/r${i}`)), world().settings)).status, 200);
    // An older browser says neither where a GET comes from nor what kind of request it is.
    assert.equal((await projects(get({ site: undefined }), world().settings)).status, 200);
  });

  test('GitHub or the database not answering is said, and the log says which', async () => {
    for (const status of [401, 422, 500]) assert.deepEqual(await projects(get(), world({ status }).settings), { status: 502, body: { error: 'github' } }, String(status));
    const broken = world({ store: { read: async () => { throw Object.assign(new Error('password of account 7'), { code: '28P01' }); } } });
    assert.deepEqual(await projects(get(), broken.settings), { status: 502, body: { error: 'store' } });
    const line = JSON.parse(broken.lines[0]);
    assert.deepEqual([line.severity, line.event, line.outcome, line.reason, line.detail], ['ERROR', 'projects_read', 'failed', 'store', '28P01']);
    assert.ok(!broken.lines[0].includes('projects/7'));
  });

  test('TC-6: the lines name no token, account or repository', async () => {
    const { settings, lines } = world();
    await projects(put(['secretowner/secretrepo']), settings);
    await projects(get(), settings);
    await projects(get({ authorization: 'Bearer ghu_unlisted' }), settings);
    assert.deepEqual(lines.map((l) => JSON.parse(l)).map(({ event, outcome, reason }) => [event, outcome, reason]), [['projects_saved', 'ok', 'ok'], ['projects_read', 'ok', 'ok'], ['projects_read', 'refused', 'not_listed']]);
    for (const secret of [TOKEN, SECRET, 'secretowner', 'secretrepo', 'somebody', 'ghu_']) assert.ok(!lines.join('').includes(secret), secret);
  });

  test('a stand-in takes GitHub’s place in the emulator only', async () => {
    const asked = [];
    const fetch = async (url) => { asked.push(url); };
    const standIn = 'http://127.0.0.1:5393';
    for (const env of [{ BOARDROOM_GITHUB_STANDIN: standIn }, { BOARDROOM_GITHUB_STANDIN: standIn, FUNCTIONS_EMULATOR: 'false' }, { FUNCTIONS_EMULATOR: 'true' }]) await reach(env, fetch)('https://api.github.com/user');
    assert.deepEqual(asked.splice(0), Array(3).fill('https://api.github.com/user'));
    const emulated = reach({ BOARDROOM_GITHUB_STANDIN: standIn, FUNCTIONS_EMULATOR: 'true' }, fetch);
    await emulated('https://api.github.com/user');
    await emulated('https://github.com/login/oauth/access_token');
    assert.deepEqual(asked, [`${standIn}/user`, `${standIn}/login/oauth/access_token`]);
  });
});
