import { readFile } from 'node:fs/promises';

export async function database({ url, directory, serverless=false, ca } = {}) {
  if (!url) {
    const { PGlite } = await import('@electric-sql/pglite');
    const db = new PGlite(directory);
    await db.waitReady;
    return db;
  }
  const { Pool } = await import('pg');
  const options={connectionString:url, max:serverless?2:6, allowExitOnIdle:serverless,
    idleTimeoutMillis:10000, connectionTimeoutMillis:8000};
  if(serverless) {
    if(!ca) throw Error('Configure o certificado raiz do PostgreSQL.');
    const connection=new URL(url);
    // pg pode substituir as opções TLS se sslmode também vier na URL.
    for(const param of ['sslmode','ssl','sslcert','sslca','sslrootcert','sslkey']) connection.searchParams.delete(param);
    options.connectionString=connection.href;
    options.ssl={ca,rejectUnauthorized:true};
  }
  const pool = new Pool(options);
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
  const schema = await sql('001.sql') + '\n' + await sql('../supabase/migrations/20261230151848_batatacore_31.sql') +
    '\n' + await sql('../supabase/migrations/20261230223330_batatacore_33.sql') +
    '\n' + await sql('../supabase/migrations/20261230223547_batatacore_33_catalog.sql') +
    '\n' + await sql('../supabase/migrations/20261230224141_batatacore_34.sql') +
    '\n' + await sql('../supabase/migrations/20261230232105_batatacore_35.sql') +
    '\n' + await sql('../supabase/migrations/20261231021017_batatacore_36.sql') +
    '\n' + await sql('../supabase/migrations/20261231030347_batatacore_37.sql') +
    '\n' + await sql('../supabase/migrations/20261231033153_batatacore_38.sql') +
    '\n' + await sql('../supabase/migrations/20261231071605_batatacore_39.sql') +
    '\n' + await sql('../supabase/migrations/20261231073623_batatacore_40.sql') +
    '\n' + await sql('../supabase/migrations/20261231081917_batatacore_41.sql') +
    '\n' + await sql('../supabase/migrations/20261231090151_batatacore_42.sql') +
    '\n' + await sql('../supabase/migrations/20261231140112_batatacore_43.sql') +
    '\n' + await sql('../supabase/migrations/20261231143550_batatacore_44.sql') +
    '\n' + await sql('../supabase/migrations/20261231152319_batatacore_45.sql') +
    '\n' + await sql('../supabase/migrations/20270101092018_batatacore_46.sql') +
    '\n' + await sql('../supabase/migrations/20270102121658_batatacore_49.sql');
  const fixtures = demo ? await sql('demo.sql') : '';
  await db.transaction(async tx => {
    await tx.exec(schema);
    if (demo) await tx.exec(fixtures);
  });
}
