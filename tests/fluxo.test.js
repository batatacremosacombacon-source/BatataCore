import test, {after} from 'node:test';
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { PNG } from 'pngjs';
import jsQR from 'jsqr';
import { database, migrate } from '../src/adapters/postgres/connection.js';
import { postgres } from '../src/adapters/postgres/repository.js';
import { createApi } from '../src/adapters/http/api.js';
import { events } from '../src/core/eventos/servico.js';

const db = await database();
await migrate(db,true);
await migrate(db,true);
const store = postgres(db);
const keys = { estudio:randomBytes(32).toString('hex'),coletivo:randomBytes(32).toString('hex') };
const server=await createApi({phase:'local',service:events({store,demo:true}),organizers:keys,origin:'https://local.test'});
after(async()=>{await server.close();await db.close();});
async function call(path,body,key,code=200) {
  const res=await server.inject({url:'/api/v1/'+path,method:body?'POST':'GET',payload:body,
    headers:key?{authorization:'Bearer '+key}:{}});
  assert.equal(res.statusCode,code,res.body.slice(0,130));
  assert.equal(res.headers['cache-control'],'no-store');
  return res.json();
}
const data=(n)=>({name:'Pessoa fictícia '+n,email:'p'+n+'@example.com',consent:true});
const list=await call('events');
const event=list.find(e=>e.media==='conexao');
const url='events/'+event.id+'/registrations';
const panel='admin/events/'+event.id;
test('migração repetível e catálogo sem dados pessoais', async()=>{
  assert.equal(list.length,3);
  assert.equal(list.some(e=>e.email || e.org_id || e.ticket),false);
  await call(url,{...data(1),consent:false},null,400);
  await call('events/abc/registrations',data(1),null,400);
  await call('requests',{...data(1),type:'Oficina',size:30},null,201);
  await call('requests',null,null,404);
});
test('última vaga, fila, desistência, QR legível, presença única e certificado',async()=>{
  await db.query('UPDATE batata.events SET capacity=1 WHERE id=$1',[event.id]);
  const pair=await Promise.all([call(url,data(1),null,201),call(url,data(2),null,201)]);
  const first=pair.find(t=>t.state==='confirmed'),other=pair.find(t=>t.state==='waiting');
  assert.ok(first.qr);
  assert.equal(other.qr,null);
  await call(url,data(1),null,409);
  assert.equal((await call('events')).find(e=>e.id===event.id).available,0);
  await call(panel+'/checkin',{ticket:other.ticket},keys.estudio,400);
  await call('tickets/cancel',{ticket:first.ticket});
  const next=await call('tickets/read',{ticket:other.ticket});
  assert.equal(next.state,'confirmed');
  const {data:buf,width,height}=PNG.sync.read(Buffer.from(next.qr.split(',')[1],'base64'));
  const qr=jsQR(new Uint8ClampedArray(buf),width,height).data;
  assert.equal(qr,next.entryCode);
  assert.ok(!qr.includes(other.ticket)&&!next.admission_id&&next.isDemo);
  await call(panel+'/checkin',{ticket:first.entryCode},keys.estudio,409);
  for(const ticket of ['BC3:'+other.ticket,'BC3:PRV-'+other.ticket,'BC3:SIM-'+other.ticket,qr.slice(0,-2)+'!!'])
    await call(panel+'/checkin',{ticket},keys.estudio,400);
  await call('tickets/certificate',{ticket:other.ticket},null,409);
  await call(panel+'/checkin',{ticket:qr},keys.coletivo,404);
  await call(panel+'/checkin',{ticket:qr},null,401);
  await call(panel+'/checkin',{ticket:qr},keys.estudio);
  await call(panel+'/checkin',{ticket:qr},keys.estudio,409);
  await call('tickets/cancel',{ticket:other.ticket},null,409);
  const ticket=await call('tickets/read',{ticket:other.ticket});
  assert.ok(ticket.checked_at);
  const cert=await call('certificates/'+ticket.cert_code);
  assert.equal(cert.title,event.title);
  assert.equal(cert.name,undefined);
  assert.equal(cert.email,undefined);
  assert.equal((await call(panel+'/registrations',null,keys.coletivo)).length,0);
  assert.equal((await call(panel+'/registrations',null,keys.estudio)).length,2);
});
test('painel por organização e período de check-in em eventos reais',async()=>{
  await call('admin/events',null,null,401);
  const created=await call('admin/events',{title:'Curso de teste',category:'Oficina',city:'Online',venue:'Sala teste',duration:60,
    capacity:5,description:'Atividade de integração',startsAt:new Date(Date.now()+86400000).toISOString()},keys.coletivo,201);
  const result=await call('events/'+created.id+'/registrations',data(3),null,201);
  await call('admin/events/'+created.id+'/checkin',{ticket:result.entryCode},keys.coletivo,409);
  assert.ok(!(await call('admin/events',null,keys.estudio)).some(r=>r.id===created.id));
});
test('o modo novo sem exemplos começa vazio',async()=>{
  const another=await database();
  try {await migrate(another);assert.deepEqual(await postgres(another).list(),[]);}
  finally {await another.close();}
});
