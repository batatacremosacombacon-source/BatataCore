import {admissionCodes} from '../src/adapters/security/admission.js';
import {commerce} from '../src/core/pagamentos/servico.js';
import {mercadoPago} from '../src/adapters/payments/mercado-pago.js';
import {googleLogin} from '../src/adapters/http/google.js';
import {wallet} from '../src/adapters/security/wallet.js';
import {walletStore} from '../src/adapters/postgres/wallet.js';
import { guide } from '../src/adapters/ai/assistant.js';
import { mailQueue } from '../src/adapters/postgres/mail.js';
import { database } from '../src/adapters/postgres/connection.js';
import { postgres } from '../src/adapters/postgres/repository.js';
import { events } from '../src/core/eventos/servico.js';
import { createApi } from '../src/adapters/http/api.js';
import { supabaseAuth } from '../src/adapters/http/auth.js';

export const config = { api: { bodyParser: false } };
let instance;
async function start(env) {
  const preview=env.VERCEL_ENV!=='production';
  const url=preview?env.BC_SANDBOX_DATABASE_URL:env.BC_DATABASE_URL;
  const origin=preview?'https://'+env.VERCEL_URL:
    env.BC_PUBLIC_ORIGIN||'https://'+env.VERCEL_PROJECT_PRODUCTION_URL;
  if(preview&&!url){
    const app=await createApi({preview:true,origin,assets:false,service:{
      list:async()=>[],banner:async()=>null,publicPage:async()=>null
    }});
    await app.ready();
    return app;
  }
  if (!url) throw new Error('Configure a conexão PostgreSQL.');
  const db = await database({url, serverless:true, ca:preview?env.BC_SANDBOX_DATABASE_CA:env.BC_DATABASE_CA});
  const store = postgres(db);
  const auth = preview?undefined:supabaseAuth({
    url:env.BC_SUPABASE_URL, key:env.BC_SUPABASE_PUBLISHABLE_KEY,
    store, origin
  });
  const account=preview?undefined:wallet(walletStore(db));
  const phase=!preview&&env.BC_EVENT_RELEASE==='enabled'?'live':'rehearsal';
  const checkout=preview?undefined:commerce(store,phase==='live'?mercadoPago(env):undefined);
  const google=preview||phase!=='live'?undefined:googleLogin({url:env.BC_SUPABASE_URL,key:env.BC_SUPABASE_PUBLISHABLE_KEY,origin});
  const signingKey=preview?undefined:env.BC_ADMISSION_KEY;
  const app = await createApi({phase,signingKey,ownerCheck:store.owner,google,checkout,account,service:events({store,checkout}), auth, origin, preview, assets:false, mail:preview?undefined:mailQueue(db,origin,account,admissionCodes(phase,signingKey)), assistant:!preview&&env.BC_AI_GATEWAY==='enabled'?guide():undefined});
  await app.ready();
  return app;
}

export default async function handler(req, res) {
  const url = new URL(req.url, 'https://localhost');
  const path=url.pathname==='/eventos'?'public':url.pathname.startsWith('/evento/')?'public/'+url.pathname.slice(8):
    url.pathname.startsWith('/api/v1/')?url.pathname.slice(8):url.searchParams.get('route');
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
