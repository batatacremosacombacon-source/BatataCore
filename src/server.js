import {randomBytes} from 'node:crypto';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {homedir} from 'node:os';
import {database,migrate} from './adapters/postgres/connection.js';
import {postgres} from './adapters/postgres/repository.js';
import {createApi} from './adapters/http/api.js';
import {events} from './core/eventos/servico.js';

const demo=process.argv.includes('--demo');
const port=Number(process.env.PORT||3417);
const origin=demo ? 'http://127.0.0.1:'+port : process.env.PUBLIC_ORIGIN;
const root=join(homedir(),'.batatacore','demo-v3');
let organizers;
if (demo) {
  await mkdir(root,{recursive:true,mode:0o700});
  const path=join(root,'organizadores.json');
  try { organizers=JSON.parse(await readFile(path,'utf8')); }
  catch(error) {
    if(error.code!=='ENOENT') throw error;
    const key=()=>randomBytes(32).toString('hex');
    organizers={estudio:key(),coletivo:key()};
    await writeFile(path,JSON.stringify(organizers,null,2),{mode:0o600,flag:'wx'});
  }
} else {
  if(!process.env.DATABASE_URL || !origin || new URL(origin).origin !== origin || !origin.startsWith('https://'))
    throw new Error('Configure DATABASE_URL e PUBLIC_ORIGIN (HTTPS sem barra final). Para o ensaio local use npm run demo.');
  organizers=JSON.parse(process.env.BC_ORGANIZERS||'{}');
  if(!Object.keys(organizers).length) throw new Error('Configure as chaves das organizações no servidor.');
}
const db=demo ? await database({directory:join(root,'pg')}) : await database({url:process.env.DATABASE_URL});
if(demo) await migrate(db,true);
const api=await createApi({signingKey:process.env.BC_ADMISSION_KEY,phase:demo?'local':process.env.BC_EVENT_RELEASE==='enabled'?'live':'rehearsal',service:events({store:postgres(db),demo}),origin,demo,organizers});
api.addHook('onClose',async()=>db.close());
await api.listen({port,host:demo?'127.0.0.1':'0.0.0.0'});
console.log('BatataCore disponível em '+origin);
for(const signal of ['SIGINT','SIGTERM']) process.once(signal,async()=>{await api.close();});
