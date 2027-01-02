// The two functions as Firebase runs them, reached through Hosting's rewrites, with the Firestore emulator behind them.
// Run by `npm run test:emulators`, which starts the emulators and the stand-in for GitHub (scripts/emulators.ts).
import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import app from '../../app.json' with { type: 'json' };

const PAGE = 'http://127.0.0.1:5392';
const RECORDS = 'http://127.0.0.1:8391/v1/projects/demo-boardroom/databases/boardroom/documents/projects';
const OWNER = 'ghu_stand_in_owner';
const SECOND = 'ghu_stand_in_second';

async function ask(path, { method = 'GET', token, body, origin = app.origin } = {}) {
  const response = await fetch(`${PAGE}${path}`, {
    method,
    headers: { ...(method !== 'GET' && { Origin: origin }), ...(token && { Authorization: `Bearer ${token}` }), ...(body && { 'Content-Type': 'application/json' }) },
    body: body && JSON.stringify(body),
  });
  return { status: response.status, body: await response.json(), cache: response.headers.get('cache-control') };
}
const save = (token, names, over) => ask('/api/projects', { method: 'PUT', token, body: { names }, ...over });
const list = (token) => ask('/api/projects', { token });

/** The database as its owner sees it, past the rules that close it to everyone else. */
async function record(id) {
  const response = await fetch(`${RECORDS}/${id}`, { headers: { Authorization: 'Bearer owner' } });
  return response.status === 404 ? null : (await response.json()).fields;
}

describe('in the emulators', () => {
  test('a sign-in is traded for a token, and an account that is not listed is refused', async () => {
    const signIn = (code) => ask('/api/token', { method: 'POST', body: { code, verifier: 'v'.repeat(43) } });
    assert.deepEqual((await signIn('owner')).body, { token: OWNER, expiresIn: 28800, login: 'owner' });
    assert.deepEqual(await signIn('stranger'), { status: 403, body: { error: 'not_listed', login: 'stranger' }, cache: 'no-store' });
  });

  test('TC-4: a list is kept in the database boardroom, under the account’s number, and holds the names only', async () => {
    assert.deepEqual(await save(OWNER, ['owner/repo', 'owner/second']), { status: 200, body: { names: ['owner/repo', 'owner/second'] }, cache: 'no-store' });
    assert.deepEqual((await list(OWNER)).body, { names: ['owner/repo', 'owner/second'] });
    assert.deepEqual(await record(7), { names: { arrayValue: { values: [{ stringValue: 'owner/repo' }, { stringValue: 'owner/second' }] } } });
  });

  test('TC-5: another account never sees it; no token, or a wrong one, is refused', async () => {
    await save(OWNER, ['owner/private']);
    assert.deepEqual((await list(SECOND)).body, { names: [] });
    await save(SECOND, ['second/own']);
    assert.deepEqual((await list(OWNER)).body, { names: ['owner/private'] });
    assert.deepEqual([(await list()).status, (await list('ghu_made_up')).status, (await list('ghu_stand_in_stranger')).status], [401, 401, 403]);
    assert.equal((await save(OWNER, [], { origin: 'https://evil.example' })).status, 403);
    assert.deepEqual((await list(OWNER)).body, { names: ['owner/private'] });
  });

  test('an empty list leaves no record', async () => {
    await save(OWNER, ['owner/repo']);
    await save(OWNER, []);
    assert.equal(await record(7), null);
  });

  test('the database is closed to a browser', async () => {
    await save(OWNER, ['owner/repo']);
    assert.equal((await fetch(`${RECORDS}/7`)).status, 403);
    const write = await fetch(`${RECORDS}/7`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ fields: { names: { arrayValue: {} } } }) });
    assert.equal(write.status, 403);
  });
});
