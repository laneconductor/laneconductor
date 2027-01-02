// The two functions as Firebase runs them, reached through Hosting's rewrites, with a Postgres database of this computer behind them.
// Run by `npm run test:emulators`, which starts the emulators and the stand-in for GitHub (scripts/emulators.ts).
import assert from 'node:assert/strict';
import { after, before, describe, test } from 'node:test';
import pg from 'pg';
import app from '../../app.json' with { type: 'json' };
import { DATABASE, prepare } from './database.js';

const PAGE = 'http://127.0.0.1:5392';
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

/** The rows of an account, as they lie in the database. */
const db = new pg.Client({ connectionString: DATABASE });
const rows = async (id) => (await db.query('SELECT position, name FROM my_projects WHERE account_id = $1 ORDER BY position', [id])).rows;

describe('in the emulators', () => {
  before(async () => {
    await prepare();
    await db.connect();
    await db.query('TRUNCATE my_projects');
  });
  after(() => db.end());

  test('a sign-in is traded for a token, and an account that is not listed is refused', async () => {
    const signIn = (code) => ask('/api/token', { method: 'POST', body: { code, verifier: 'v'.repeat(43) } });
    assert.deepEqual((await signIn('owner')).body, { token: OWNER, expiresIn: 28800, login: 'owner' });
    assert.deepEqual(await signIn('stranger'), { status: 403, body: { error: 'not_listed', login: 'stranger' }, cache: 'no-store' });
  });

  test('TC-4: a list is kept in the database, under the account’s number, and holds the names only', async () => {
    assert.deepEqual(await save(OWNER, ['owner/repo', 'owner/second']), { status: 200, body: { names: ['owner/repo', 'owner/second'] }, cache: 'no-store' });
    assert.deepEqual((await list(OWNER)).body, { names: ['owner/repo', 'owner/second'] });
    assert.deepEqual(await rows(7), [{ position: 1, name: 'owner/repo' }, { position: 2, name: 'owner/second' }]);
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
    assert.deepEqual(await rows(7), []);
  });

  test('two saves at once leave one of the two lists, whole', async () => {
    const lists = [['owner/a', 'owner/b', 'owner/c'], ['owner/c', 'owner/d']];
    for (let round = 0; round < 5; round += 1) {
      assert.deepEqual((await Promise.all(lists.map((names) => save(OWNER, names)))).map((r) => r.status), [200, 200]);
      const kept = (await list(OWNER)).body.names;
      assert.ok(lists.some((names) => names.join() === kept.join()), kept.join());
    }
  });
});
