import test,{after} from 'node:test';
import assert from 'node:assert/strict';
import {createHash,randomBytes,randomUUID} from 'node:crypto';
import {database,migrate} from '../src/adapters/postgres/connection.js';
import {postgres} from '../src/adapters/postgres/repository.js';
import {mailQueue} from '../src/adapters/postgres/mail.js';
import {events} from '../src/core/eventos/servico.js';
import {PNG} from 'pngjs';
import jsQR from 'jsqr';
import {admissionCodes} from '../src/adapters/security/admission.js';
import {guide} from '../src/adapters/ai/assistant.js';
import {supabaseAuth} from '../src/adapters/http/auth.js';

const db=await database();
await migrate(db);await migrate(db);
after(()=>db.close());
const token=randomBytes(32).toString('hex');
await db.query('INSERT INTO batata.mailer(fingerprint) VALUES ($1)',[createHash('sha256').update(token).digest('hex')]);
await db.query("INSERT INTO batata.organizations(slug,name) VALUES ('batatacore','Equipe'),('escola','Escola')");
const service=events({store:postgres(db)});
const mail=mailQueue(db,'https://example.test');
const data={title:'Primeira oficina',capacity:1,category:'Oficina',venue:'Auditório',city:'Cidade',
  duration:90,startsAt:new Date(Date.now()+86400000).toISOString(),description:'Introdução ao desenho digital.',certificate:true};
const person=n=>({email:n+'@example.test',name:'Teste '+n,consent:true});
const code=n=>e=>e.statusCode===n;

test('edição, fila, invalidação de avisos antigos, entrega, cancelamento e isolamento',async()=>{
  const {id}=await service.publish('batatacore',data);
  const a=await service.register(id,person(1));
  const b=await service.register(id,person(2));
  assert.equal(b.state,'waiting');
  await assert.rejects(mail.claim('invalido',1),code(401));
  const first=await mail.claim(token,10);
  assert.equal(first.length,2);
  assert.equal(first.filter(m=>m.qr).length,1);
  const img=PNG.sync.read(Buffer.from(first.find(m=>m.qr).qr,'base64'));
  const qr=jsQR(new Uint8ClampedArray(img.data),img.width,img.height).data;
  assert.equal(qr,admissionCodes('local').sign(a));
  assert.equal(admissionCodes('local').verify(id,qr),a.admission_id);
  assert.equal((await mail.claim(token,10)).length,0);
  assert.equal(await mail.status(),true);
  await assert.rejects(service.edit('escola',id,{...data,revision:1}),code(404));
  const change=await service.edit('batatacore',id,{...data,revision:1,capacity:2,venue:'Sala Azul'});
  assert.equal(change.promoted,1);
  assert.equal((await service.ticket(b.ticket)).state,'confirmed');
  assert.equal((await service.ticket(a.ticket)).venue,'Sala Azul');
  await assert.rejects(service.edit('batatacore',id,{...data,revision:2}),code(409));
  assert.equal((await mail.finish(token,first.map(m=>({...m,ok:true})))).updated,0);
  const items=await mail.claim(token,10);
  assert.equal(items.length,2);
  assert.ok(items.every(m=>m.qr && m.body.includes('Sala Azul')));
  assert.equal((await mail.finish(token,items.map((m,i)=>({...m,ok:i===0})))).updated,2);
  assert.equal((await mail.claim(token,10)).length,0);
  await db.query("UPDATE batata.outbox SET available_at=now() WHERE sent_at IS NULL");
  assert.equal((await mail.claim(token,10)).length,1);
  await assert.rejects(service.withdraw('batatacore',id,{revision:1,confirm:true}),code(409));
  await assert.rejects(service.withdraw('batatacore',id,{revision:2}),code(400));
  await service.withdraw('batatacore',id,{revision:2,confirm:true});
  assert.equal((await service.list()).length,0);
  assert.equal((await service.ticket(a.ticket)).state,'cancelled');
  await assert.rejects(service.register(id,person(3)),code(409));
  await assert.rejects(service.checkIn('batatacore',id,(await service.ticket(a.ticket)).admission_id),code(409));
  const canceled=await mail.claim(token,10);
  assert.equal(canceled.length,2);
  assert.ok(canceled.every(m=>!m.qr&&m.subject.includes('cancelado')));
});
test('evento com presença não pode ser alterado ou cancelado',async()=>{
  const {id}=await service.publish('escola',{...data,startsAt:new Date(Date.now()+3600000).toISOString()});
  const a=await service.register(id,person(4));
  await service.checkIn('escola',id,(await service.ticket(a.ticket)).admission_id);
  await assert.rejects(service.withdraw('escola',id,{revision:1,confirm:true}),code(409));
  await assert.rejects(service.edit('escola',id,{...data,revision:1}),code(409));
});
test('somente a equipe pode alterar a etapa comercial',async()=>{
  await service.request({...person(5),size:25,type:'Oficina'});
  const [request]=await service.inbox('batatacore');
  assert.equal(request.stage,'nova');
  await assert.rejects(service.stage('escola',request.id,'fechada'),code(403));
  assert.equal((await service.stage('batatacore',request.id,'fechada')).stage,'fechada');
});
test('IA recebe somente catálogo público e usa guia local quando necessário',async()=>{
  let body;
  const assistant=guide({credential:()=>token,send:async(url,opt)=>{
    body=opt.body;
    return Response.json({choices:[{message:{content:'Oficina disponível.'}}]});
  }});
  const list=[{...data,title:'Agenda',starts_at:data.startsAt,email:'privado',ticket:'segredo'}];
  assert.deepEqual(await assistant({question:'Tem oficina?'},list),{text:'Oficina disponível.'});
  assert.ok(body.includes('Agenda')&&!body.includes('segredo')&&!body.includes('"email"'));
  assert.equal((await assistant({question:'ola@example.test'},list)).local,true);
  assert.equal((await guide({credential:()=>null})({question:'Tem vaga?'},list)).local,true);
});
test('recuperação usa origem do serviço e confirma a conta antes de trocar senha',async()=>{
  const calls=[];
  const auth=supabaseAuth({origin:'https://evento.test',url:'https://auth.test',key:'teste',
    store:{membership:async()=>({org:'escola',role:'admin'})},send:async(url,opts)=>{
      calls.push([url.pathname,opts.method,url.searchParams.get('redirect_to')]);
      return Response.json({id:randomUUID(),email:'teste@example.test',email_confirmed_at:new Date()});
    }});
  await auth.recover({email:'teste@example.test'});
  await assert.rejects(auth.reset(token,{password:'curta'}),code(400));
  await auth.reset(token,{password:randomUUID()});
  assert.equal(calls[0][2],'https://evento.test/');
  assert.deepEqual(calls.map(c=>c[1]),['POST','GET','PUT','POST']);
});
