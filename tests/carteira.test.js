import test,{after} from 'node:test';
import assert from 'node:assert/strict';
import {randomBytes,createHash} from 'node:crypto';
import {database,migrate} from '../src/adapters/postgres/connection.js';
import {postgres} from '../src/adapters/postgres/repository.js';
import {walletStore} from '../src/adapters/postgres/wallet.js';
import {mailQueue} from '../src/adapters/postgres/mail.js';
import {events} from '../src/core/eventos/servico.js';
import {wallet} from '../src/adapters/security/wallet.js';
import {createApi} from '../src/adapters/http/api.js';
const db=await database();
await db.exec('CREATE ROLE batata_api NOLOGIN;CREATE ROLE batata_catalog NOLOGIN;');
await migrate(db,true);await migrate(db,true);
const sender=randomBytes(32).toString('hex');
await db.query('INSERT INTO batata.mailer(fingerprint,last_poll) VALUES ($1,now())',[createHash('sha256').update(sender).digest('hex')]);
await db.exec("INSERT INTO batata.organizations(slug,name) VALUES('batatacore','Equipe');SET ROLE batata_api");
const account=wallet(walletStore(db)),origin='https://example.test',service=events({store:postgres(db)});
const mail=mailQueue(db,origin,account);
const app=await createApi({phase:'local',service,origin,mail,account,assets:false});
after(async()=>{await app.close();await db.close();});
async function call(path,body,status=200,cookie=''){
  const res=await app.inject({url:'/api/v1/'+path,method:body?'POST':'GET',payload:body,headers:{cookie,origin}});
  assert.equal(res.statusCode,status,res.statusCode!==status?res.body.slice(0,180):'');
  assert.equal(res.headers['cache-control'],'no-store');
  return res;
}
const request=email=>call('wallet/request',{email,consent:true});
const confirm=(email,code,status)=>call('wallet/confirm',{email,code},status);
const open=async cookie=>(await call('wallet',null,200,cookie)).json();
async function simulatedDelivery(email){
  await request(email);
  if(email==='marina@example.org')await request(email);
  const batch=await mail.claim(sender,10);
  assert.equal(batch.filter(m=>m.to===email&&m.subject.includes('Código de acesso')).length,1);
  const item=batch.find(m=>m.to===email&&m.subject.includes('Código de acesso'));
  assert.equal(item.qr,null);
  assert.equal((await mail.finish(sender,batch.map(m=>({id:m.id,lease:m.lease,ok:true})))).updated,batch.length);
  return item.body.match(/\b\d{8}\b/)[0];
}
test('carteira recupera só inscrições próprias, incluindo as anteriores à conta, e encerra a sessão',async()=>{
  const email='marina@example.org';
  const e=await service.publish('estudio',{title:'Ensaio de acesso',category:'Encontro',capacity:1,
    city:'São Paulo',venue:'Praça',startsAt:new Date(Date.now()+3600000).toISOString(),duration:60,description:'Simulação local da carteira',certificate:true});
  const book=email=>service.register(e.id,{email,name:'Exemplo',consent:true});
  const a=await book('outra@example.org'),b=await book(email);
  assert.equal((await open()).connected,false);
  await call('wallet/profile',{name:'Intruso'},401);
  await call('wallet/request',{email},400);
  const code=await simulatedDelivery(email);
  const res=await confirm(email,code);
  assert.deepEqual(res.json(),{ok:true});
  const set=res.headers['set-cookie'];
  assert.match(set,/HttpOnly; SameSite=Strict; Max-Age=28800; Secure/);
  const cookie=set.split(';')[0];
  await confirm(email,code,401);
  await call('wallet/profile',{name:'Marina',email:'outra@example.org'},200,cookie);
  const data=await open(cookie);
  assert.equal(data.name,'Marina');
  assert.equal(data.tickets.length,1);
  assert.equal(data.tickets[0].ticket,b.ticket);
  assert.equal(data.tickets[0].state,'waiting');
  assert.ok(!JSON.stringify(data).includes(a.ticket));
  await call('wallet/seen',{},200,cookie);
  assert.ok((await open(cookie)).notices.every(n=>!n.unread));
  await service.cancel(a.ticket);
  assert.equal((await open(cookie)).notices[0].kind,'promotion');
  await service.checkIn('estudio',e.id,(await service.ticket(b.ticket)).admission_id);
  const updated=await open(cookie);
  assert.ok(updated.tickets[0].cert_code);
  assert.equal(updated.notices[0].kind,'certificate');
  assert.ok(updated.notices[0].unread);
  await call('wallet/logout',{},200,cookie);
  assert.equal((await open(cookie)).connected,false);
});
test('código vencido, tentativas excessivas e acesso do catálogo são recusados',async()=>{
  const email='test@example.org',code=await simulatedDelivery(email);
  for(let n=0;n<5;n++)await confirm(email,code==='00000000'?'11111111':'00000000',401);
  await confirm(email,code,401);
  const second='exp@example.org',expired=await simulatedDelivery(second);
  await db.exec("UPDATE batata.login_codes SET expires_at=now()-interval '1 minute'");
  await confirm(second,expired,401);
  await call('wallet/request',{email,consent:true},429);
  await db.exec('RESET ROLE; SET ROLE batata_catalog');
  try{
    for(const table of ['people','login_codes','wallet_sessions','notices']){
      await assert.rejects(db.query('SELECT * FROM batata.'+table),e=>e.code==='42501');
    }
  }finally{await db.exec('RESET ROLE;SET ROLE batata_api');}
});
test('a proposta mantém plano e frequência. Não há cobrança nem alteração de permissões',async()=>{
  const data={name:'Teste',email:'teste@example.org',consent:true,type:'Palestra',size:100,plan:'serie',frequency:6};
  await call('requests',data,201);
  await call('requests',{...data,plan:'invalido'},400);
  await call('requests',{...data,frequency:-1},400);
  const [proposal]=await service.inbox('batatacore');
  assert.equal(proposal.plan,'serie');
  assert.equal(proposal.frequency,6);
  assert.deepEqual(await service.inbox('estudio'),[]);
});
