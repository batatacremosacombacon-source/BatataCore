import { readFile } from 'node:fs/promises';

export async function database({ url, directory, serverless=false } = {}) {
  if (!url) {
    const { PGlite } = await import('@electric-sql/pglite');
    const db = new PGlite(directory);
    await db.waitReady;
    return db;
  }
  const { Pool } = await import('pg');
  const pool = new Pool({ connectionString: url, max: serverless?2:6, allowExitOnIdle:serverless, idleTimeoutMillis:10000, connectionTimeoutMillis: 8000 });
  return {
    query: (sql,args) => pool.query(sql,args),
    close: () => pool.end(),
    async transaction(work) {
      const client = await pool.connect();
      try {
        await client.query('BEGIN');
        const result = await work({ query: (sql,args) => client.query(sql,args), exec: sql => client.query(sql) });
        await client.query('COMMIT');
        return result;
      } catch (err) {
        await client.query('ROLLBACK');
        throw err;
      } finally { client.release(); }
    }
  };
}

export async function migrate(db, demo=false) {
  const sql = file => readFile(new URL('../../../db/'+file, import.meta.url),'utf8');
  const schema = await sql('001.sql');
  const fixtures = demo ? await sql('demo.sql') : '';
  await db.transaction(async tx => {
    await tx.exec(schema);
    if (demo) await tx.exec(fixtures);
  });
}
