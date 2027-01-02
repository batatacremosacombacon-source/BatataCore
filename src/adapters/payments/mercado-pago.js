import {createHmac,timingSafeEqual} from 'node:crypto';
import {requireThat} from '../../core/validacao.js';

// Each credential belongs to one seller. Never route a missing seller to the platform.
export function mercadoPago(env,send=fetch,now=Date.now){
  if(env.VERCEL_ENV==='preview'||!['live','sandbox'].includes(env.BC_PIX_MODE))return;
  const live=env.BC_PIX_MODE==='live';
  if(env.VERCEL_ENV==='production'&&!live)return;
  let sellers;
  try{sellers=JSON.parse(env.BC_PIX_SELLERS);}catch{return;}
  const seller=org=>{
    const x=sellers&&Object.hasOwn(sellers,org)&&sellers[org];
    return x&&/^\d+$/.test(x.collector)&&x.token?.length>=20&&x.secret?.length>=12&&
      (live?x.token.startsWith('APP_USR-'):x.token.startsWith('TEST-'))?x:null;
  };
  const endpoint='https://api.mercadopago.com/v1/payments';
  async function api(org,id,order){
    const x=seller(org);
    requireThat(x&&(!order||String(x.collector)===order.merchant),'Recebedor Pix indisponível.',503);
    const options={method:order?'POST':'GET',redirect:'error',signal:AbortSignal.timeout(8500),
      headers:{Authorization:'Bearer '+x.token,Accept:'application/json'}};
    if(order){
      options.headers['Content-Type']='application/json';
      options.headers['X-Idempotency-Key']=order.id;
      options.body=JSON.stringify({payment_method_id:'pix',transaction_amount:order.cents/100,
        description:order.event_id?'Ingresso de evento':'Serviços BatataCore',external_reference:order.id,
        date_of_expiration:new Date(order.expires_at).toISOString(),payer:{email:order.email}});
    }
    const response=await send(endpoint+(order?'':'/'+id),options).catch(()=>null);
    requireThat(response?.ok,'Não foi possível consultar o Pix. Retome em Minha conta → Pagamentos.',503);
    const data=await response.json().catch(()=>null);
    requireThat(data&&/^\d{1,25}$/.test(String(data.id))&&data.live_mode===live&&String(data.collector_id)===String(x.collector)
      &&data.payment_method_id==='pix'&&data.currency_id==='BRL'&&(order||String(data.id)===String(id)),
      'A cobrança exige conferência do recebedor.',409);
    return data;
  }
  return {
    merchant:org=>seller(org)?String(seller(org).collector):null,
    create:order=>api(order.org,null,order),
    get:(org,id)=>api(org,id),
    verify(org,id,headers){
      const x=seller(org),rid=headers['x-request-id'];
      const parts=Object.fromEntries(String(headers['x-signature']||'').split(',').map(s=>s.trim().split('=')));
      const ts=parts.ts;
      if(!x||typeof id!=='string'||!/^\d{1,25}$/.test(id)||!rid||!/^[\w-]{1,120}$/.test(rid)||!/^\d{10}(\d{3})?$/.test(ts)
        ||Math.abs(now()-(ts.length===10?+ts*1000:+ts))>300000||!/^\w{64}$/.test(parts.v1))return false;
      const signed=`id:${id};request-id:${rid};ts:${ts};`;
      const mac=createHmac('sha256',x.secret).update(signed).digest('hex');
      return timingSafeEqual(Buffer.from(mac),Buffer.from(parts.v1));
    }
  };
}
