import {database, migrate} from '../src/adapters/postgres/connection.js';
if (!process.env.DATABASE_URL) throw new Error('Informe DATABASE_URL para migrar um PostgreSQL externo.');
const db = await database({url:process.env.DATABASE_URL});
try {
  await migrate(db);
  console.log('Esquema batata instalado sem eventos de demonstração.');
} finally { await db.close(); }
