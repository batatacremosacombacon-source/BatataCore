import {commerce} from '../src/application/sales.js';
import {mercadoPago} from '../src/adapters/http/mercado-pago.js';
import {googleLogin} from '../src/adapters/http/google.js';
import {wallet} from '../src/application/wallet.js';
import {walletStore} from '../src/adapters/postgres/wallet.js';
import { guide } from '../src/adapters/http/assistant.js';
import { mailQueue } from '../src/adapters/postgres/mail.js';
import { database } from '../src/adapters/postgres/connection.js';
import { postgres } from '../src/adapters/postgres/repository.js';
import { events } from '../src/application/events.js';
import { createApi } from '../src/adapters/http/api.js';
import { supabaseAuth } from '../src/adapters/http/auth.js';

export const config = { api: { bodyParser: false } };
let instance;
async function start(env) {
  const url = env.BC_DATABASE_URL;
  if (!url) throw new Error('Configure a conexão PostgreSQL.');
  const db = await database({url, serverless:true, ca:env.BC_DATABASE_CA});
  const store = postgres(db);
  const preview = env.VERCEL_ENV === 'preview';
  const origin = preview ? 'https://' + env.VERCEL_URL :
    env.BC_PUBLIC_ORIGIN || 'https://' + env.VERCEL_PROJECT_PRODUCTION_URL;
  const auth = supabaseAuth({
    url:env.BC_SUPABASE_URL, key:env.BC_SUPABASE_PUBLISHABLE_KEY,
    store, origin
  });
  const account=preview?undefined:wallet(walletStore(db));
  const phase=!preview&&env.BC_EVENT_RELEASE==='enabled'?'live':'rehearsal';
  const checkout=preview?undefined:commerce(store,phase==='live'?mercadoPago(env):undefined);
  const google=preview||phase!=='live'?undefined:googleLogin({url:env.BC_SUPABASE_URL,key:env.BC_SUPABASE_PUBLISHABLE_KEY,origin});
  const app = await createApi({phase,ownerCheck:store.owner,google,checkout,account,service:events({store,checkout}), auth, origin, preview, assets:false, mail:preview?undefined:mailQueue(db,origin,account), assistant:env.BC_AI_GATEWAY==='enabled'?guide():undefined});
  await app.ready();
  return app;
}

export default async function handler(req, res) {
  const url = new URL(req.url, 'https://localhost');
  const path = url.pathname.startsWith('/api/v1/') ? url.pathname.slice(8) : url.searchParams.get('route');
  if (!path || !/^[a-zA-Z0-9/-]+$/.test(path)) { res.writeHead(404); res.end(); return; }
  const query=new URLSearchParams();
  if(path.startsWith('pix/webhook/')&&url.searchParams.has('data.id'))query.set('data.id',url.searchParams.get('data.id'));
  if(path==='google/callback'&&url.searchParams.has('code'))query.set('code',url.searchParams.get('code'));
  req.url = '/api/v1/' + path+(query.size?'?'+query:'');
  try {
    instance ||= start(process.env);
    const app = await instance;
    app.server.emit('request',req,res);
  } catch {
    instance = undefined;
    console.error('Falha na inicialização da API.');
    res.writeHead(503,{'content-type':'application/json','cache-control':'no-store'});
    res.end(JSON.stringify({error:'Serviço temporariamente indisponível.'}));
  }
}
