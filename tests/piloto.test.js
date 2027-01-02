import test,{after} from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {PNG} from 'pngjs';
import jsQR from 'jsqr';
import {randomBytes,randomUUID} from 'node:crypto';
import {database,migrate} from '../src/adapters/postgres/connection.js';
import {postgres} from '../src/adapters/postgres/repository.js';
import {events} from '../src/core/eventos/servico.js';
import {createApi} from '../src/adapters/http/api.js';
import {required,runSteps,model,interviewStats,mailLoad} from '../src/core/eventos/piloto.js';

const db=await database();
await db.exec('CREATE ROLE batata_api NOLOGIN; CREATE ROLE batata_catalog NOLOGIN;');
await migrate(db);await migrate(db);
await db.exec("INSERT INTO batata.organizations(slug,name) VALUES('batatacore','Central'),('oficina','Oficina');SET ROLE batata_api");
const service=events({store:postgres(db)});
const origin='https://example.org';
const people={owner:{org:'oficina',role:'admin'},producer:{org:'oficina',role:'producer'},
  door:{org:'oficina',role:'reception'},central:{org:'batatacore',role:'admin'}};
const auth={resolve:async key=>people[key]};
const create=phase=>createApi({phase,signingKey:randomBytes(32).toString('hex'),auth,origin,assets:false,service});
const app=await create('rehearsal'),future=await create('live');
after(async()=>{await app.close();await future.close();await db.close();});
const call=(route,payload,key='owner',instance=app)=>instance.inject({
  url:'/api/v1/'+route,payload,method:payload?'POST':'GET',headers:{origin,authorization:'Bearer '+key}
});
async function ask(route,payload,key='owner',status=200,instance=app){
  const r=await call(route,payload,key,instance);
  assert.equal(r.statusCode,status,route+' '+r.body.slice(0,150));
  return r.json();
}
const folder='admin/drafts';
const event={title:'Turma privada',category:'Oficina',capacity:30,duration:60,certificate:true,city:'Cidade',venue:'Ateliê',
  description:'Uma atividade fictícia de teste.',startsAt:new Date(Date.now()+86400000*4).toISOString(),
  ticketTypes:[{name:'Turma',capacity:30,opens:new Date(Date.now()+90000).toISOString()}]};
const rehearse=(path,revision)=>ask(path+'/prepare',{action:'rehearse',steps:runSteps,revision});
const ready=(path,d,revision)=>ask(path+'/prepare',{action:'check',checks:required(d.details).map(([key])=>key),revision});
test('pré-lançamento bloqueia inscrições, propostas e publicação até quando o ensaio está completo',async()=>{
  assert.ok((await ask('config')).prelaunch);
  await ask('admin/events',event,'owner',403);
  await ask('events/'+randomUUID()+'/registrations',{},'owner',403);
  await ask('requests',{},'owner',403);
  const draft=await ask(folder,event,'producer'),path=folder+'/'+draft.id;
  assert.equal((await ask('events')).length,0);
  assert.equal((await ask('admin/events')).length,0);
  await ask(folder,null,'door',403);
  await ask(path,null,'central',404);
  await ask(path+'/copy',{source:'draft'},'central',404);
  await ask(path+'/prepare',{action:'rehearse',steps:[],revision:1},'producer',400);
  const checked=await ready(path,draft,1);
  const done=await rehearse(path,checked.revision);
  assert.ok(done.rehearsed_at);
  await ask(path+'/release',{revision:done.revision,title:event.title,confirm:true},'owner',403);
  const proof=await call(path+'/proof',{});
  assert.equal(proof.statusCode,200);
  assert.equal(proof.rawPayload.slice(0,5).toString(),'%PDF-');
  if(process.env.BC_RENDER_TEST==='1'){
    const image=execFileSync('pdftoppm',['-singlefile','-png','-r','140','-'],{input:proof.rawPayload,windowsHide:true,maxBuffer:10000000});
    const {data,width,height}=PNG.sync.read(image);
    assert.equal(jsQR(new Uint8ClampedArray(data),width,height)?.data,'BC3:ENSAIO-SEM-VALIDADE');
  }
  await ask('tickets/read',{ticket:'ENSAIO-SEM-VALIDADE'},'owner',400);
  assert.ok((await service.proof('oficina',draft.id)).sample);
  for(const table of ['events','registrations','outbox','notices','sales','requests'])
    assert.equal((await db.query('SELECT * FROM batata.'+table)).rows.length,0);
});
test('duplicação limpa datas, descontos e prontidão. Alteração concorrente falha sem perder a primeira',async()=>{
  const [source]=await ask(folder);
  const d=await ask(folder+'/'+source.id+'/copy',{source:'draft'});
  assert.equal(d.details.starts_at,null);
  assert.equal(d.details.ticket_types[0].opens,undefined);
  assert.deepEqual(d.details.coupons,[]);
  assert.deepEqual(d.checks,[]);
  assert.equal(d.rehearsed_at,null);
  const path=folder+'/'+d.id;
  const results=await Promise.all(['A','B'].map(title=>call(path+'/edit',{...event,title:'Oficina '+title,revision:1})));
  assert.deepEqual(results.map(r=>r.statusCode).sort(),[200,409]);
  await ask(path+'/edit',{...event,revision:2},'central',404);
  const a=await ask(path+'/prepare',{action:'archive',revision:2});
  assert.equal(a.archived,true);
  await ask(path+'/edit',{...event,revision:3},'owner',409);
  assert.equal((await ask(path+'/prepare',{action:'restore',revision:3})).archived,false);
});
test('data e local podem ficar pendentes no privado. Após alteração é preciso refazer o ensaio',async()=>{
  const d=await ask(folder,{...event,startsAt:'',venue:'',city:'',description:''}),path=folder+'/'+d.id;
  await ask(path+'/proof',{},'owner',409);
  await rehearse(path,1);await ready(path,d,2);
  await ask(path+'/release',{confirm:true,title:event.title,revision:3},'owner',400,future);
  const next=await ask(path+'/edit',{...event,revision:3});
  assert.equal(next.rehearsed_at,null);assert.deepEqual(next.checks,[]);
});
test('liberação futura exige administrador, título, versão atual e ensaio. A mesma edição só pode sair uma vez',async()=>{
  const d=await ask(folder,event),path=folder+'/'+d.id;
  const release=(params,key='owner',status=409)=>ask(path+'/release',params,key,status,future);
  await release({confirm:true,revision:1,title:event.title});
  await ready(path,d,1);await rehearse(path,2);
  const params={confirm:true,title:event.title,revision:3};
  await release({...params,title:'outra'});
  await release(params,'producer',403);
  const r=await release(params,'owner',200);
  await release(params);
  assert.equal((await service.list()).length,1);
  const copy=await ask(folder+'/'+r.event_id+'/copy',{source:'event'});
  assert.equal(copy.details.title,event.title);assert.equal(copy.details.starts_at,null);
});
const interview={segment:'workshop',channel:'partner',pain:'door',phase:'pilot',plan:'serie',interest:'unknown',blocker:'none',size:30,
  frequency:6,minutes:30,hourly:4000,extra:400};
test('entrevistas só para administração central. Campos livres não são armazenados e os indicadores usam casos únicos',async()=>{
  const url='admin/interviews';
  await ask(url,null,'owner',403);
  await ask(url,interview,'producer',403);
  await ask(url,{...interview,minutes:-1},'central',400);
  const added=await ask(url,{...interview,name:'Ignorar',email:'x@example.org'},'central');
  const row=(await ask(url,null,'central'))[0];
  assert.deepEqual(row.details,{...interview,piloted:false});
  await ask(url+'/'+added.id,{...interview,revision:1,phase:'repeat'},'central');
  await ask(url+'/'+added.id,{...interview,revision:1},'central',409);
  const stats=interviewStats((await ask(url,null,'central')).map(r=>r.details));
  assert.equal(stats.total,1);assert.equal(stats.rate,100);assert.equal(stats.median,30);
  assert.equal(interviewStats([]).rate,null);
  assert.deepEqual(model(interview),{cost:2400,price:23400,alternative:29200,margin:9000,perEdition:1500});
  assert.equal(mailLoad(30,30,30,10),100);
});
test('sem chave de lançamento o serviço inicia fechado e recusa Pix antes de chamar o provedor',async()=>{
  const sandbox=await createApi({service,auth,assets:false,origin,checkout:{},account:{}});
  try{
    assert.equal((await ask('config',null,'owner',200,sandbox)).prelaunch,true);
    await ask('pix/checkout',{},'owner',403,sandbox);
    await ask('admin/events',event,'owner',403,sandbox);
  }finally{await sandbox.close();}
});
test('papel do catálogo não lê nem altera os preparativos privados',async()=>{
  await db.exec('RESET ROLE;SET ROLE batata_catalog');
  for(const t of ['drafts','interviews'])await assert.rejects(db.query('SELECT * FROM batata.'+t),e=>e.code==='42501');
});
