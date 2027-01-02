// Where My projects lies: one table of a Postgres database (schema.sql), a row for each project of an account, under its
// GitHub number. Only the function has the database's address.

import pg from 'pg';

/** @param address gives the connection string, asked for when first needed. */
export function postgresStore(address) {
  let pool;
  const db = () => {
    if (!pool) {
      // One connection is enough for a few instances. A lost idle one is replaced at the next question.
      pool = new pg.Pool({ connectionString: address().trim(), max: 1, connectionTimeoutMillis: 10_000, idleTimeoutMillis: 10_000 });
      pool.on('error', () => {});
    }
    return pool;
  };
  return {
    async read(id) {
      const { rows } = await db().query('SELECT name FROM my_projects WHERE account_id = $1 ORDER BY position', [id]);
      return rows.map((row) => row.name);
    },
    /** Replaces the account's list as a whole: an empty one leaves no row behind. */
    async write(id, names) {
      const client = await db().connect();
      try {
        await client.query('BEGIN');
        // Two devices of one account save one after the other.
        await client.query('SELECT pg_advisory_xact_lock($1)', [id]);
        await client.query('DELETE FROM my_projects WHERE account_id = $1', [id]);
        await client.query('INSERT INTO my_projects (account_id, position, name) SELECT $1, position, name FROM unnest($2::text[]) WITH ORDINALITY AS given(name, position)', [id, names]);
        await client.query('COMMIT');
      } catch (error) {
        await client.query('ROLLBACK').catch(() => {});
        throw error;
      } finally {
        client.release();
      }
    },
  };
}
