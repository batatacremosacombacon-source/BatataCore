import test,{after} from 'node:test';
import assert from 'node:assert/strict';
import {createHmac,randomUUID} from 'node:crypto';
import {database,migrate} from '../src/adapters/postgres/connection.js';
import {postgres} from '../src/adapters/postgres/repository.js';
import {walletStore} from '../src/adapters/postgres/wallet.js';
import {wallet} from '../src/adapters/security/wallet.js';
import {events} from '../src/core/eventos/servico.js';
import {commerce} from '../src/core/pagamentos/servico.js';
import {mercadoPago} from '../src/adapters/payments/mercado-pago.js';
import {googleLogin} from '../src/adapters/http/google.js';
import {createApi} from '../src/adapters/http/api.js';

const db=await database();
await db.exec('CREATE ROLE batata_api NOLOGIN;CREATE ROLE batata_catalog NOLOGIN;');
await migrate(db,true);
await migrate(db,true);
await db.exec("INSERT INTO batata.organizations(slug,name) VALUES('batatacore','BatataCore'); SET ROLE batata_api");
const secret=randomUUID(),store=postgres(db),account=wallet(walletStore(db));
const origin='https://example.org',apiKey=randomUUID(),bank=new Map(),operations=new Set();
const credentials={collector:'87654',secret,token:'TEST-'+randomUUID()};
const env={BC_PIX_MODE:'sandbox',BC_PIX_SELLERS:JSON.stringify({estudio:credentials,batatacore:{...credentials,collector:'87655'}})};
const send=async(url,opts)=>{
  assert.match(url,/^https:\/\/api\.mercadopago\.com\/v1\/payments/);
  if(opts.method==='POST'){
    const body=JSON.parse(opts.body);
    assert.equal(opts.headers['X-Idempotency-Key'],body.external_reference);
    assert.ok(!operations.has(body.external_reference));operations.add(body.external_reference);
    const id=bank.size+123;
    bank.set(id,{...body,id,status:'pending',currency_id:'BRL',live_mode:false,
      collector_id:body.description==='Serviços BatataCore'?87655:87654,
      point_of_interaction:{transaction_data:{qr_code:'000201-FICTICIO-SEM-VALOR'}}});
    return Response.json(bank.get(id));
  }
  return Response.json(bank.get(+url.split('/').pop()));
};
const provider=mercadoPago(env,send);
const checkout=commerce(store,provider),service=events({store,checkout});
const user={email:'compra@example.org',email_confirmed_at:'ok',identities:[{provider:'google',identity_data:{email_verified:true,email:'compra@example.org'}}]};
const google=googleLogin({url:'https://test.example.org',origin,key:'local',send:async(url,o)=>{
  if(url.pathname.endsWith('settings'))return Response.json({external:{google:true}});
  if(!JSON.parse(o.body).code_verifier)throw Error();
  return Response.json({user});
}});
const app=await createApi({phase:'local',checkout,account,google,service,organizers:{estudio:apiKey},origin,assets:false});
after(async()=>{await app.close();await db.close();});
const headers={cookie:'__Host-bcwallet='+await account.google(user.email)};
const input={title:'Oficina do bairro',city:'Ipatinga',category:'Aula',venue:'Espaço de testes',startsAt:new Date(Date.now()+86400000).toISOString(),
  duration:60,capacity:3,description:'Uma oficina em ambiente privado.',ticketTypes:[{name:'Cortesia',capacity:2},{name:'Lote 1',capacity:1,price:2000}],
  coupons:[{code:'VILA10',percent:10}]};
const event=await service.publish('estudio',input);
const cart={eventId:event.id,ticketType:'Lote 1',name:'Ana Teste',consent:true,coupon:'vila10',cents:1800};
const call=(url,payload,extra=headers)=>app.inject({method:payload?'POST':'GET',url:'/api/v1/'+url,headers:{origin,...extra},payload});
function signature(id,ts=String(Date.now())){
  const rid=randomUUID();
  const mac=createHmac('sha256',secret).update('id:'+id+';request-id:'+rid+';ts:'+ts+';').digest('hex');
  return {'x-request-id':rid,'x-signature':'ts='+ts+',v1='+mac};
}
test('Google com PKCE cria sessão HttpOnly após verificação e rejeita retorno sem cookie',async()=>{
  const a=await call('google/start',{consent:true},{});
  const u=new URL(a.json().url);
  assert.equal(u.searchParams.get('code_challenge_method'),'s256');
  assert.equal(u.searchParams.get('redirect_to'),origin+'/api/v1/google/callback');
  assert.equal((await call('google/callback?code=teste')).headers.location,'/#conta/google-erro');
  const b=await call('google/callback?code=teste',null,{cookie:a.headers['set-cookie'].split(';')[0]});
  assert.equal(b.headers.location,'/#conta');
  const cookie=b.cookies.find(x=>x.name==='__Host-bcwallet');
  assert.ok(cookie.httpOnly&&cookie.secure);
  assert.equal((await call('account',null,{cookie:cookie.name+'='+cookie.value})).json().email,user.email);
  user.identities[0].identity_data.email_verified=false;
  await assert.rejects(google.complete('abc','v'.repeat(64)));
});
test('lotes e cupons sem atalho de inscrição gratuita nem publicação sem recebedor',async()=>{
  assert.equal(mercadoPago({...env,VERCEL_ENV:'production'},send),undefined);
  await assert.rejects(service.publish('outra',input));
  const list=(await call('events')).json();
  assert.ok(!JSON.stringify(list).includes('VILA10'));
  await assert.rejects(service.register(event.id,{...cart,email:user.email}));
  assert.equal((await call('pix/quote',cart,{})).statusCode,401);
  assert.equal((await call('pix/quote',{...cart,coupon:'fake'})).statusCode,400);
  assert.deepEqual((await call('pix/quote',cart)).json(),{original:2000,cents:1800});
  assert.equal((await call('pix/checkout',{...cart,cents:1})).statusCode,409);
  const late=await service.publish('estudio',{...input,ticketTypes:[{name:'Outro',opens:new Date(Date.now()+3600000).toISOString(),capacity:3,price:3000}]});
  await assert.rejects(checkout.quote(user.email,{...cart,eventId:late.id,ticketType:'Outro'}),e=>e.statusCode===409);
});
test('última vaga, divergência de valor, assinatura, confirmação duplicada e devolução',async()=>{
  const result=await call('pix/checkout',cart);
  assert.equal(result.statusCode,200,result.body.slice(0,150));
  const order=result.json();
  assert.ok(order.qr.startsWith('data:image/png'));assert.equal(order.ticket,null);
  assert.equal((await call('account/payments')).json().orders.length,1);
  const taken=await Promise.allSettled(Array.from({length:6},(_,i)=>checkout.checkout('outro'+i+'@example.org',cart)));
  assert.ok(taken.every(r=>r.status==='rejected'));
  await assert.rejects(checkout.status('outra@example.org',order.id));
  const remote=bank.get(123);
  const path='pix/webhook/estudio?data.id=123';
  assert.equal((await call(path,{status:'approved'},{})).statusCode,401);
  assert.equal((await call(path,{},signature(123,'1600000000'))).statusCode,401);
  assert.equal((await call(path,{status:'approved'},signature(123))).statusCode,200);
  assert.equal((await store.order(order.id)).state,'pending');
  Object.assign(remote,{status:'approved',date_approved:new Date().toISOString(),transaction_amount:1});
  assert.equal((await call(path,{},signature(123))).statusCode,409);
  remote.transaction_amount=18;
  const repeated=await Promise.all([call(path,{},signature(123)),call(path,{},signature(123))]);
  for(const r of repeated)assert.equal(r.statusCode,200,r.body);
  const paid=await checkout.status(user.email,order.id);
  assert.ok(paid.ticket);assert.equal(paid.state,'paid');
  assert.equal((await service.participants('estudio',event.id)).length,1);
  assert.equal((await checkout.ledger('estudio')).paid,1800);
  assert.equal((await checkout.ledger('batatacore')).paid,0);
  await assert.rejects(service.cancel(paid.ticket));
  await checkout.refund(user.email,order.id);
  remote.status='refunded';
  await checkout.reconcile('estudio',order.id);
  assert.equal((await service.ticket(paid.ticket)).state,'cancelled');
  assert.equal((await checkout.ledger('estudio')).refunded,1800);
});
test('oito compras concorrentes disputam a última vaga, expiração libera uma vaga e pagamento atrasado exige análise',async()=>{
  const race=await Promise.allSettled(Array.from({length:8},(_,i)=>checkout.checkout('vaga'+i+'@example.org',cart)));
  const admitted=race.filter(r=>r.status==='fulfilled');
  assert.equal(admitted.length,1);
  const held=admitted[0].value;
  await db.exec('RESET ROLE');
  await db.query("UPDATE batata.sales SET expires_at=now()-interval '1 minute' WHERE id=$1",[held.id]);
  await db.exec('SET ROLE batata_api');
  const renewed=await checkout.checkout('novo@example.org',cart);
  assert.equal(renewed.state,'pending');
  const remote=[...bank.values()].find(x=>x.external_reference===held.id);
  Object.assign(remote,{status:'approved',date_approved:new Date().toISOString()});
  const late=await checkout.reconcile('estudio',held.id);
  assert.equal(late.state,'review');assert.equal(late.ticket,null);
  const sales=await checkout.ledger('estudio');
  assert.equal(sales.pending,1800);assert.equal(sales.review,1800);
  assert.equal(sales.paid,0);
});
test('Pix de proposta pertence ao responsável e baixa uma única vez',async()=>{
  await service.request({name:'Contato',email:user.email,type:'Encontro',plan:'encontro',size:25,consent:true});
  const [lead]=await service.inbox('batatacore');
  await service.stage('batatacore',lead.id,'fechada',4500);
  const input={requestId:lead.id,consent:true,cents:4500};
  await assert.rejects(checkout.checkout('outra@example.org',input));
  const order=await checkout.checkout(user.email,input);
  const central={org:'batatacore',role:'admin'};
  assert.ok(!(await checkout.purchases(user.email)).proposals.length);
  await assert.rejects(service.payment(central,lead.id,{action:'record',cents:4500,confirm:true}));
  const remote=[...bank.values()].find(x=>x.external_reference===order.id);
  Object.assign(remote,{status:'approved',date_approved:new Date().toISOString()});
  await checkout.status(user.email,order.id);
  await checkout.status(user.email,order.id);
  const finance=await service.finance(central);
  assert.equal(finance.total.paid,4500);
  await assert.rejects(service.payment(central,lead.id,{action:'void',confirm:true,receipt:finance.items[0].receipt}));
  remote.status='refunded';
  await checkout.status(user.email,order.id);
  assert.equal((await service.finance(central)).total.paid,0);
  await db.exec('RESET ROLE; SET ROLE batata_catalog');
  for(const t of ['sales','discounts'])await assert.rejects(db.query('SELECT * FROM batata.'+t),e=>e.code==='42501');
});
