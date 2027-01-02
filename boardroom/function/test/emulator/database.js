// The Postgres database that the tests and `npm run emulators` use: one on this computer, never a real one.
import fs from 'node:fs/promises';
import pg from 'pg';

export const DATABASE = process.env.BOARDROOM_TEST_DATABASE_URL ?? 'postgres://postgres:postgres@127.0.0.1:5432/boardroom_test';

/** Makes the database when it is not there, and its table. */
export async function prepare() {
  const name = new URL(DATABASE).pathname.slice(1);
  // What is here is emptied by the tests, so only a database that says it is for tests will do.
  if (!/^[a-z0-9_]+_test$/.test(name)) throw new Error('the test database must have a name that ends in _test');
  const server = new URL(DATABASE);
  server.pathname = '/postgres';
  const admin = new pg.Client({ connectionString: server.href });
  await admin.connect();
  const { rowCount } = await admin.query('SELECT 1 FROM pg_database WHERE datname = $1', [name]);
  if (rowCount === 0) await admin.query(`CREATE DATABASE ${name}`);
  await admin.end();
  const db = new pg.Client({ connectionString: DATABASE });
  await db.connect();
  await db.query(await fs.readFile(new URL('../../schema.sql', import.meta.url), 'utf8'));
  await db.end();
}
