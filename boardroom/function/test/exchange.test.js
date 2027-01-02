import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { exchange } from '../exchange.js';
import { logger } from '../log.js';

const ORIGIN = 'https://app.laneconductor.com';
const CODE = 'abc123';
const VERIFIER = 'v'.repeat(43);
const SECRET = 'client-secret-value';
const TOKEN = 'ghu_token_value';

/** GitHub as far as the function asks it. */
function github({ user = { id: 7, login: 'owner' }, token = { access_token: TOKEN, expires_in: 28800, refresh_token: 'ghr_refresh_value' }, userStatus = 200, revokeFails = false } = {}) {
  const calls = [];
  const fetch = async (url, init = {}) => {
    calls.push({ url, method: init.method ?? 'GET', headers: init.headers, body: init.body && JSON.parse(init.body) });
    if (url === 'https://github.com/login/oauth/access_token') return Response.json(token);
    if (url === 'https://api.github.com/user') return Response.json(user, { status: userStatus });
    if (revokeFails) throw new Error('down');
    return new Response(null, { status: 204 });
  };
  return { fetch, calls };
}

const request = (over = {}) => ({ method: 'POST', path: '/api/token', origin: ORIGIN, type: 'application/json', size: 100, body: { code: CODE, verifier: VERIFIER }, ...over });
const settings = (fetch) => ({ clientId: 'Iv1.client', clientSecret: SECRET, allowedIds: [7], origin: ORIGIN, fetch });
const revoked = (calls) => calls.filter((c) => c.method === 'DELETE');

describe('the sign-in function', () => {
  test('TC-1: a good code of a listed account gives the access token only', async () => {
    const gh = github();
    const answer = await exchange(request(), settings(gh.fetch));
    assert.deepEqual(answer, { status: 200, body: { token: TOKEN, expiresIn: 28800, login: 'owner' } });
    assert.deepEqual(gh.calls[0].body, { client_id: 'Iv1.client', client_secret: SECRET, code: CODE, redirect_uri: `${ORIGIN}/`, code_verifier: VERIFIER });
    assert.ok(!JSON.stringify(answer).includes('ghr_'));
    assert.equal(revoked(gh.calls).length, 0);
  });

  test('TC-2: an account that is not listed is refused, and its token revoked', async () => {
    const gh = github({ user: { id: 8, login: 'somebody' } });
    const answer = await exchange(request(), settings(gh.fetch));
    assert.deepEqual(answer, { status: 403, body: { error: 'not_listed', login: 'somebody' } });
    assert.equal(revoked(gh.calls).length, 1);
    assert.equal(revoked(gh.calls)[0].url, 'https://api.github.com/applications/Iv1.client/token');
    assert.deepEqual(revoked(gh.calls)[0].body, { access_token: TOKEN });
    assert.equal(revoked(gh.calls)[0].headers.Authorization, `Basic ${Buffer.from(`Iv1.client:${SECRET}`).toString('base64')}`);
  });

  test('TC-2: it is refused also when revoking fails, or when who it is cannot be read', async () => {
    const down = github({ user: { id: 8, login: 'somebody' }, revokeFails: true });
    assert.equal((await exchange(request(), settings(down.fetch))).status, 403);
    const blind = github({ userStatus: 500 });
    const answer = await exchange(request(), settings(blind.fetch));
    assert.equal(answer.status, 502);
    assert.ok(!JSON.stringify(answer).includes(TOKEN));
    assert.equal(revoked(blind.calls).length, 1);
  });

  test('TC-3: what is wrong in itself is refused before GitHub is asked', async () => {
    const cases = [
      [405, { method: 'GET' }], [404, { path: '/' }], [404, { path: '/api/token/x' }], [403, { origin: 'https://evil.example' }], [403, { origin: undefined }],
      [415, { type: 'text/plain' }], [413, { size: 5000 }], [413, { size: undefined }], [400, { body: {} }], [400, { body: null }],
      [400, { body: { code: 'a b', verifier: VERIFIER } }], [400, { body: { code: CODE, verifier: 'short' } }], [400, { body: { code: [CODE], verifier: VERIFIER } }],
    ];
    for (const [status, over] of cases) {
      const gh = github();
      assert.equal((await exchange(request(over), settings(gh.fetch))).status, status, JSON.stringify(over));
      assert.equal(gh.calls.length, 0);
    }
  });

  test('TC-3: a code or verifier that GitHub does not accept gets no token', async () => {
    const gh = github({ token: { error: 'bad_verification_code' } });
    assert.deepEqual(await exchange(request(), settings(gh.fetch)), { status: 401, body: { error: 'refused' } });
    assert.equal(gh.calls.length, 1);
  });

  test('without its settings it answers nobody', async () => {
    for (const over of [{ clientId: '' }, { clientSecret: '' }, { allowedIds: [] }]) {
      const gh = github();
      assert.equal((await exchange(request(), { ...settings(gh.fetch), ...over })).status, 503);
      assert.equal(gh.calls.length, 0);
    }
  });

  test('TC-6: one line for each answer, with an outcome and a reason, and nothing that names anybody', async (t) => {
    const spies = ['log', 'info', 'warn', 'error', 'debug'].map((name) => t.mock.method(console, name, () => {}));
    const lines = [];
    const log = logger({ write: (line) => lines.push(line) });
    const runs = [
      [{}, {}], [{ user: { id: 1234567, login: 'somebody-else' }, revokeFails: true }, {}], [{ userStatus: 500 }, {}],
      [{ token: { error: 'no' } }, {}], [{}, { origin: 'https://evil.example' }],
    ];
    for (const [options, over] of runs) await exchange(request(over), { ...settings(github(options).fetch), log });
    assert.deepEqual(lines.map((line) => JSON.parse(line)).map(({ severity, event, outcome, reason, status }) => [severity, event, outcome, reason, status]), [
      ['INFO', 'sign_in', 'ok', 'ok', 200],
      ['WARNING', 'sign_in', 'refused', 'not_listed', 403],
      ['ERROR', 'sign_in', 'failed', 'github', 502],
      ['WARNING', 'sign_in', 'refused', 'refused', 401],
      ['WARNING', 'sign_in', 'refused', 'origin', 403],
    ]);
    for (const secret of [CODE, VERIFIER, SECRET, TOKEN, 'ghr_', 'owner', 'somebody', '1234567', 'evil']) assert.ok(!lines.join('').includes(secret), secret);
    assert.equal(spies.reduce((sum, s) => sum + s.mock.callCount(), 0), 0);
  });

  test('a secret that is handed to the logger by mistake is blotted out', () => {
    const lines = [];
    logger({ write: (line) => lines.push(line) }).info({ token: TOKEN, code: CODE, given: { login: 'owner', access_token: TOKEN } }, 'slip');
    for (const secret of [TOKEN, CODE, 'owner']) assert.ok(!lines[0].includes(secret), secret);
  });
});
