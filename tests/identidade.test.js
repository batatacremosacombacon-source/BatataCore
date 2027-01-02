import test,{after} from 'node:test';
import assert from 'node:assert/strict';
import {randomBytes} from 'node:crypto';
import jpeg from 'jpeg-js';
import {database,migrate} from '../src/adapters/postgres/connection.js';
import {postgres} from '../src/adapters/postgres/repository.js';
import {events} from '../src/core/eventos/servico.js';
import {createApi} from '../src/adapters/http/api.js';
import {calendar} from '../web/evento.js';
import {reportCSV} from '../web/metricas.js';

const db=await database();
await db.exec('CREATE ROLE batata_catalog NOLOGIN; CREATE ROLE batata_api NOLOGIN;');
await migrate(db,true);await migrate(db,true);
await db.exec('SET ROLE batata_api');
const service=events({store:postgres(db)});
const keys={estudio:randomBytes(32).toString('hex'),coletivo:randomBytes(32).toString('hex')};
const app=await createApi({phase:'local',service,organizers:keys,assets:false});
after(async()=>{await app.close();await db.close();});
const make=(name,capacity)=>({name,capacity,detail:'Confira os requisitos.'});
const data={title:'Oficina de artes',category:'Cultura',venue:'Auditório',city:'São Paulo',capacity:3,
  startsAt:new Date(Date.now()+3600000).toISOString(),duration:120,description:'Atividade de artes na praça.',
  theme:'uva',ticketTypes:[make('Público geral',1),make('Estudante',2)]};
const enroll=(id,n,ticketType)=>service.register(id,{name:'Exemplo '+n,email:n+'@example.com',consent:true,ticketType});
const rejected=status=>error=>error.statusCode===status;
const call=async(url,payload,who='estudio',status=200)=>{
  const res=await app.inject({url:'/api/v1/'+url,method:payload?'POST':'GET',payload,
    headers:who?{authorization:'Bearer '+keys[who]}:{}});
  assert.equal(res.statusCode,status,res.statusCode!==status?res.body.slice(0,170):'');
  return res;
};
test('modalidades distintas, fila por ordem de chegada, lotação e métricas isoladas',async()=>{
  const {id}=await service.publish('estudio',data);
  const report='admin/events/'+id+'/report';
  await assert.rejects(enroll(id,1),rejected(400));
  await assert.rejects(enroll(id,1,'Outra'),rejected(400));
  const first=await enroll(id,1,'Público geral');
  const queued=await enroll(id,2,'Público geral');
  const last=await enroll(id,3,'Público geral');
  assert.equal(queued.queue_position,1);
  assert.equal(last.queue_position,2);
  assert.equal(queued.state,'waiting');
  await assert.rejects(enroll(id,1,'Estudante'),rejected(409));
  const student=await enroll(id,4,'Estudante');
  const event=(await service.list()).find(e=>e.id===id);
  assert.deepEqual(event.ticket_types.map(t=>t.available),[0,1]);
  assert.equal(event.available,1);
  assert.equal(event.theme,'uva');
  await service.cancel(student.ticket);
  assert.equal((await service.ticket(queued.ticket)).state,'waiting');
  await service.cancel(first.ticket);
  assert.equal((await service.ticket(queued.ticket)).state,'confirmed');
  assert.equal((await service.ticket(last.ticket)).queue_position,1);
  await assert.rejects(service.edit('estudio',id,{...data,revision:1,ticketTypes:[make('VIP',3)]}),rejected(409));
  const update=await service.edit('estudio',id,{...data,revision:1,ticketTypes:[make('Público geral',2),make('Estudante',1)]});
  assert.equal(update.promoted,1);
  assert.equal((await service.ticket(last.ticket)).state,'confirmed');
  await assert.rejects(service.edit('estudio',id,{...data,revision:2}),rejected(409));
  const entered=await service.checkIn('estudio',id,(await service.ticket(last.ticket)).admission_id);
  assert.equal(entered.ticket_type,'Público geral');
  await call(report,null,null,401);await call(report,null,'coletivo',404);
  const result=(await call(report)).json();
  assert.equal(result.days.reduce((s,d)=>s+d.bookings,0),4);
  assert.equal(result.groups.find(g=>g.ticket_type==='Público geral').present,1);
  assert.equal(result.groups.reduce((s,g)=>s+g.withdrawals,0),2);
  assert.ok(!JSON.stringify(result).includes('@'));
  assert.ok(!JSON.stringify(result).includes(last.ticket));
});
test('a prévia lê vagas por modalidade sem acessar identificação, bilhetes ou gravação',async()=>{
  await db.exec('RESET ROLE; SET ROLE batata_catalog');
  try{
    const entries=await service.list();
    assert.ok(entries.some(e=>e.ticket_types.length===2));
    for(const key of ['name','ticket','email','cert_code']){
      await assert.rejects(db.query('SELECT '+key+' FROM batata.registrations LIMIT 1'),e=>e.code==='42501');
    }
    await assert.rejects(db.query("UPDATE batata.events SET capacity=1 WHERE false"),e=>e.code==='42501');
  }finally{await db.exec('RESET ROLE; SET ROLE batata_api');}
});
test('dados inconsistentes são recusados antes da publicação',async()=>{
  for(const changes of [{ticketTypes:[]},{ticketTypes:[make('VIP',1),make('vip',2)]},
    {theme:'outra'},{capacity:4},{ticketTypes:[make('   ',3)]},{ticketTypes:Array(7).fill(make('X',1))}]){
    await assert.rejects(service.publish('estudio',{...data,...changes}),rejected(400));
  }
});
test('imagem real com remoção de metadados, preservação, troca e bloqueio após cancelamento',async()=>{
  const width=640,height=360;
  const pixels=randomBytes(width*height*4);
  const buffer=jpeg.encode({width,height,data:pixels,comments:['privado']},85).data;
  const asURL=bytes=>'data:image/jpeg;base64,'+bytes.toString('base64');
  const banner=asURL(buffer);
  assert.ok(banner.length>8192);
  await call('admin/events',{...data,banner},null,401);
  for(const bad of ['https://img.example','data:image/svg+xml,imagem',asURL(Buffer.from('falso'))]){
    await call('admin/events',{...data,banner:bad},'estudio',400);
  }
  const {id}=(await call('admin/events',{...data,banner},'estudio',201)).json();
  const path='events/'+id+'/banner';
  const res=await call(path,null,null);
  assert.match(res.headers['content-type'],/image\/jpeg/);
  assert.equal(jpeg.decode(res.rawPayload).width,width);
  assert.ok(!res.rawPayload.includes('privado'));
  const list=(await call('events',null,null)).json();
  assert.ok(list.some(e=>e.id===id&&e.has_banner&&!e.banner));
  await call('admin/events/'+id+'/edit',{...data,revision:1,theme:'bosque'});
  assert.deepEqual((await call(path,null,null)).rawPayload,res.rawPayload);
  await call('admin/events/'+id+'/edit',{...data,revision:2,banner:null});
  await call(path,null,null,404);
  await call('admin/events/'+id+'/edit',{...data,revision:3,banner});
  await service.withdraw('estudio',id,{revision:4,confirm:true});
  await call(path,null,null,404);
});
test('agenda preserva fuso, duração e privacidade. CSV não interpreta nomes como fórmulas',()=>{
  const ics=calendar({title:'Olá, Mundo; '+ 'á'.repeat(82),venue:'Espaço\nSul',city:'São Paulo',
    starts_at:'2030-04-27T16:00:00-03:00',duration:120,organizer:'Arte',ticket:'privado',event_id:'teste'});
  assert.match(ics,/DTSTART:20300427T190000Z/);
  assert.match(ics,/DTEND:20300427T210000Z/);
  assert.ok(ics.includes('Espaço\\nSul')&&!ics.includes('privado'));
  assert.ok(ics.split('\r\n').every(s=>Buffer.byteLength(s)<=75));
  assert.ok(reportCSV([{name:'=1+2'}],[]).includes("'=1+2"));
});
