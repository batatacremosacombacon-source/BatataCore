import test,{after} from 'node:test';
import assert from 'node:assert/strict';
import {createHash,randomBytes} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {PNG} from 'pngjs';
import jsQR from 'jsqr';
import jpeg from 'jpeg-js';
import {PDFDocument} from 'pdf-lib';
import {database,migrate} from '../src/adapters/postgres/connection.js';
import {postgres} from '../src/adapters/postgres/repository.js';
import {mailQueue} from '../src/adapters/postgres/mail.js';
import {events} from '../src/core/eventos/servico.js';
import {createApi} from '../src/adapters/http/api.js';
import {estimate} from '../src/core/planos/precos.js';
const db=await database();
await db.exec('CREATE ROLE batata_api NOLOGIN; CREATE ROLE batata_catalog NOLOGIN');
await migrate(db,true);await migrate(db,true);
const sender=randomBytes(32).toString('hex');
await db.query('INSERT INTO batata.mailer(fingerprint,last_poll) VALUES ($1,now())',[createHash('sha256').update(sender).digest('hex')]);
await db.exec("INSERT INTO batata.organizations(slug,name) VALUES('batatacore','Equipe');SET ROLE batata_api");
const store=postgres(db),service=events({store}),mail=mailQueue(db,'https://example.org');
const organizers={estudio:randomBytes(28).toString('hex'),batatacore:randomBytes(28).toString('hex')};
const app=await createApi({phase:'local',service,mail,organizers,assets:false});
after(async()=>{await app.close();await db.close();});
async function call(path,body,status=200,org){
  const headers=org?{authorization:'Bearer '+organizers[org]}:{};
  const res=await app.inject({url:'/api/v1/'+path,method:body?'POST':'GET',payload:body,headers});
  assert.equal(res.statusCode,status,res.statusCode===status?'':res.body.slice(0,100));
  return res;
}
const person={email:'participante@example.org',name:'Participante Exemplo',consent:true};
const create=()=>service.publish('estudio',{title:'Oficina de aquarela',city:'Contagem',category:'Oficina',
  startsAt:new Date(Date.now()+3600000).toISOString(),venue:'Sala das artes',capacity:4,certificate:true,duration:60,description:'Ensaio privado da oficina'});
const setTime=async(id,delta)=>{
  await db.exec('RESET ROLE');
  try{await db.query("UPDATE batata.events SET starts_at=now()+$2::int*interval '1 hour' WHERE id=$1",[id,delta]);}
  finally{await db.exec('SET ROLE batata_api');}
};
test('o preço total de cada plano cresce com o número de edições',()=>{
  for(const plan of ['serie','parceria'])for(let n=2;n<=365;n++)assert.ok(estimate(plan,n)>estimate(plan,n-1));
  assert.equal(estimate('encontro',2),null);
});
test('preços em centavos são calculados no servidor e só a equipe provisiona uma proposta fechada',async()=>{
  assert.deepEqual([1,3,6].map(n=>estimate('serie',n)),[5900,13500,23400]);
  assert.equal(estimate('encontro',1),0);assert.equal(estimate('parceria',2),49800);
  const input={...person,type:'Palestra',size:30,plan:'serie',frequency:6,estimate_cents:1};
  assert.equal((await call('requests',input,201)).json().estimate_cents,23400);
  await call('requests',{...input,plan:'encontro'},400);
  const [req]=await service.inbox('batatacore');
  const path='admin/requests/'+req.id;
  const data={name:'Estúdio A',confirm:true,email:'ignorado@example.org'};
  await call(path+'/space',data,403,'estudio');
  await call(path+'/space',data,409,'batatacore');
  await call(path+'/stage',{stage:'fechada',agreed_cents:-1},400,'batatacore');
  await call(path+'/stage',{stage:'fechada',agreed_cents:22000},200,'batatacore');
  const {workspace}=(await call(path+'/space',data,200,'batatacore')).json();
  assert.ok(await store.invited(person.email));assert.ok(!await store.invited(data.email));
  assert.equal((await service.organization(workspace)).name,data.name);
  assert.deepEqual(await service.dashboard(workspace),[]);
  await call(path+'/space',data,409,'batatacore');
});
test('identidade isolada, PDF com QR público, certificado congelado e pesquisa só depois da presença',async()=>{
  const logo='data:image/jpeg;base64,'+jpeg.encode({data:Buffer.alloc(96*96*4,180),width:96,height:96}).data.toString('base64');
  const draft={logo,revision:1,color:'uva',layout:'festival',heading:'Certificado do curso',note:'Traga seu material',signature:'Equipe Criativa',tagline:'Viva sua arte'};
  await call('admin/space',null,401);
  await call('admin/space',{...draft,logo:'data:text/html,invalid'},400,'estudio');
  const space=(await call('admin/space',draft,200,'estudio')).json();
  assert.equal(space.branding.color,'uva');
  await call('admin/space',draft,409,'estudio');
  await call('logos/estudio');await call('logos/batatacore',null,404);
  const e=await create();
  const {ticket}=await service.register(e.id,person);
  const answer={ticket,score:5,organization:4,again:true,comment:'Mais aquarela!'};
  await call('tickets/certificate',{ticket},409);
  await call('tickets/feedback',answer,409);
  await call('tickets/pdf',{ticket});
  await service.checkIn('estudio',e.id,(await service.ticket(ticket)).admission_id);
  await call('tickets/feedback',answer,409);
  await call('admin/space',{...draft,revision:2,color:'bosque'},200,'estudio');
  assert.equal((await service.ticket(ticket)).branding.color,'uva');
  const pdf=(await call('tickets/certificate',{ticket})).rawPayload;
  assert.equal((await PDFDocument.load(pdf)).getPageCount(),1);
  if(process.env.BC_RENDER_TEST==='1'){
    const image=execFileSync('pdftoppm',['-singlefile','-png','-r','140','-'],{input:pdf,windowsHide:true,maxBuffer:10000000});
    const {data,width,height}=PNG.sync.read(image);
    const qr=jsQR(new Uint8ClampedArray(data),width,height);
    assert.equal(qr?.data,'https://batata-core.vercel.app/#validar/'+(await service.ticket(ticket)).cert_code);
  }
  await setTime(e.id,-2);
  await call('tickets/feedback',{...answer,score:7},400);
  await call('tickets/feedback',answer);
  await call('tickets/feedback',answer,409);
  const report=await service.report('estudio',e.id);
  assert.equal(report.survey.total,1);assert.equal(report.survey.again,100);
  assert.equal(report.comments[0].comment,answer.comment);
  assert.ok(!JSON.stringify(report).includes(person.email));
  await call('admin/events/'+e.id+'/report',null,404,'batatacore');
});
test('lembrete opcional usa reserva exclusiva, respeita cancelamento e não substitui ingressos',async()=>{
  const finish=async list=>mail.finish(sender,list.map(({id,lease})=>({id,lease,ok:true})));
  const e=await create();
  const tickets=[];
  for(let i=0;i<6;i++)tickets.push(await service.register(e.id,{...person,email:'teste'+i+'@example.org',reminder:i!==1}));
  await call('tickets/reminder/stop',{ticket:tickets[2].ticket});
  await service.cancel(tickets[3].ticket);
  await finish(await mail.claim(sender,10));
  assert.deepEqual(await mail.claim(sender,10),[]);
  await db.exec("RESET ROLE;UPDATE batata.reminders SET opted_at=now()-interval '2 days';UPDATE batata.outbox SET sent_at=now()-interval '5 hours';SET ROLE batata_api");
  await setTime(e.id,28);
  assert.deepEqual(await mail.claim(sender,10),[]);
  await setTime(e.id,20);
  const batch=await mail.claim(sender,10);
  // A desistência promoveu o primeiro da fila. Quem continua em espera não recebe o lembrete.
  assert.deepEqual(batch.map(m=>m.to).sort(),['teste0@example.org','teste4@example.org']);
  assert.ok(batch.every(m=>m.subject.includes('chegando')));
  assert.deepEqual(await mail.claim(sender,10),[]);
  assert.equal((await finish(batch)).updated,2);assert.equal((await finish(batch)).updated,0);
  assert.deepEqual(await mail.claim(sender,10),[]);
  await db.exec('RESET ROLE; SET ROLE batata_catalog');
  try{
    await service.list();
    for(const t of ['reminders','feedback'])await assert.rejects(db.query('SELECT * FROM batata.'+t),e=>e.code==='42501');
  }finally{await db.exec('RESET ROLE; SET ROLE batata_api');}
});
