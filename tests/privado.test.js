import {randomBytes,randomUUID} from 'node:crypto';
import test,{after,beforeEach,afterEach} from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {PNG} from 'pngjs';
import jsQR from 'jsqr';
import {festival} from '../web/festival43.js';
import {privateSample} from '../web/exemplos.js';
import {readCode} from '../web/leitura.js';
import {database,migrate} from '../src/adapters/postgres/connection.js';
import {postgres} from '../src/adapters/postgres/repository.js';
import {events} from '../src/core/eventos/servico.js';
import {createApi} from '../src/adapters/http/api.js';

const db=await database();
await db.exec('CREATE ROLE batata_api NOLOGIN; CREATE ROLE batata_catalog NOLOGIN;');
await migrate(db);
await db.exec(`INSERT INTO batata.organizations(slug,name) VALUES('batatacore','Central');
  INSERT INTO batata.memberships(email,org_id) SELECT 'privado@example.org',id FROM batata.organizations WHERE slug='batatacore';`);
await migrate(db);
await db.exec(`INSERT INTO batata.memberships(email,org_id) SELECT 'outro@example.org',id FROM batata.organizations WHERE slug='batatacore';`);
await migrate(db);
await db.exec('SET ROLE batata_api');
const store=postgres(db),service=events({store}),origin='https://local.test';
let sent=0;
const auth={resolve:async key=>({email:key+'@example.org',org:'batatacore',role:'admin'})};
// Um servidor por cenário mantém os contadores de requisições independentes.
let app;
beforeEach(async()=>{app=await createApi({ownerCheck:store.owner,account:{request:async()=>{sent++;return {pending:true};}},
  mail:{status:async()=>true},service,origin,auth,assets:false});});
afterEach(async()=>{await app.close();});
after(async()=>{await db.close();});
async function call(path,body,status=200,key='privado'){
  const r=await app.inject({url:'/api/v1/'+path,method:body?'POST':'GET',payload:body,headers:{origin,authorization:'Bearer '+key}});
  assert.equal(r.statusCode,status,path+' '+(r.statusCode===200?'':r.body.slice(0,180)));
  return r.headers['content-type'].startsWith('application/pdf')?r.rawPayload:r.json();
}
const base='admin/private';
const draft={title:'Festival de teste',category:'Oficina',duration:90,capacity:2,certificate:true,
  city:'BH',venue:'Pátio',description:'Encontro interno de desenho.',
  page:{style:'poster',host:'Equipe',program:'14h | Conversa',questions:'O que levar? | Lápis.'},
  startsAt:new Date(Date.now()+86400000).toISOString(),coupons:[{code:'ABRE10',percent:10}],
  ticketTypes:[{name:'Livre',capacity:1},{name:'Apoio',capacity:1,price:5000}]};
async function create(input=draft){
  const {id,revision}=await call('admin/drafts',input);
  const params={draft:id,revision};
  const room=await call(base,params);
  assert.equal((await call(base,params)).id,room.id);
  return base+'/'+room.id;
}
test('modo exclusivo restringe acesso, conta e permissões ao proprietário fixado',async()=>{
  assert.equal((await call('config')).exclusive,true);
  assert.equal((await call('admin/session')).owner,true);
  for(const path of [base,'admin/drafts','admin/session','admin/interviews'])await call(path,null,403,'outro');
  assert.equal((await call('organizations/batatacore')).design_revision,0);
  await call('logos/batatacore',null,404);
  await call('admin/team',{email:'outro@example.org'},403);
  await call('wallet/request',{email:'outro@example.org'});
  assert.equal(sent,0);
  await call('wallet/request',{email:'privado@example.org'});
  assert.equal(sent,1);
  await call('admin/drafts',{...draft,page:{style:'inválido'}},400);
  const incomplete=await call('admin/drafts',{...draft,city:''});
  await call(base,{draft:incomplete.id,revision:1},400);
});
test('sala isolada com fila, promoção automática, códigos, entrada única e pesquisa pós-evento',async()=>{
  const path=await create(),next=async(action,data={},status=200)=>call(path,{action,revision:(await call(path)).revision,...data},status);
  assert.equal((await call(path)).details.page.host,'Equipe');
  await call(path,null,403,'outro');
  const a=await next('register',{type:'Livre',name:'Pessoa A'});
  const b=await next('register',{type:'Livre',name:'Pessoa B'});
  assert.deepEqual((await call(path)).passes.map(p=>p.state),['confirmed','waiting']);
  await call(path+'/document',{kind:'ticket',ticket:b.selected},409);
  await next('cancel',{ticket:a.selected});
  const row=await call(path);
  assert.equal(row.passes[1].state,'confirmed');
  const pdf=await call(path+'/document',{kind:'ticket',ticket:b.selected});
  const qr='BC3:PRV-'+b.selected;
  assert.equal(pdf.slice(0,5).toString(),'%PDF-');
  if(process.env.BC_RENDER_TEST==='1'){
    const img=execFileSync('pdftoppm',['-singlefile','-png','-r','140','-'],{input:pdf,windowsHide:true,maxBuffer:10000000});
    const {data,width,height}=PNG.sync.read(img);
    assert.equal(readCode(jsQR,new Uint8ClampedArray(data),width,height)?.data,qr);
  }
  await call('tickets/read',{ticket:b.selected},404);
  await call('tickets/read',{ticket:'PRV-'+b.selected},400);
  assert.match((await call(path+'/qr',{ticket:b.selected})).qr,/^data:image/);
  await call(path+'/document',{kind:'certificate',ticket:b.selected},409);
  const attempt=()=>app.inject({url:'/api/v1/'+path,method:'POST',headers:{origin,authorization:'Bearer privado'},
    payload:{action:'check',revision:row.revision,ticket:qr}});
  const race=await Promise.all([attempt(),attempt(),attempt()]);
  assert.deepEqual(race.map(r=>r.statusCode).sort(),[200,409,409]);
  await next('check',{ticket:qr},409);
  assert.equal((await call(path+'/document',{kind:'certificate',ticket:b.selected})).slice(0,5).toString(),'%PDF-');
  await next('cancel',{ticket:b.selected},409);
  await next('rate',{ticket:b.selected,score:5},409);
  await next('message',{body:'A sala mudou',audience:'present'});
  const news=(await call(path)).news;
  assert.equal(news[0].body,'A sala mudou');
  await next('seen',{through:news[0].id});
  assert.ok((await call(path)).news.every(n=>n.seen));
  await next('close',{confirm:true});
  await next('rate',{ticket:b.selected,score:5});
  await next('rate',{ticket:b.selected,score:2},409);
  await next('register',{name:'Pessoa C',type:'Livre'},409);
  assert.equal((await call(path)).passes[1].score,5);
});
test('mapa privado resolve disputa de cadeira, promove a fila e imprime lugar e acesso',async()=>{
  const type={name:'Palco',capacity:2,columns:2,sector:'Plateia',gate:'Portão B',accent:'uva'};
  const input={...draft,ticketTypes:[type],coupons:[]};
  await call('admin/drafts',{...input,ticketTypes:[{...type,columns:13}]},400);
  await call('admin/drafts',{...input,capacity:4,ticketTypes:[type,{...type,name:'Outro',sector:'PLATEIA'}]},400);
  const path=await create(input);
  const data={action:'register',type:'Palco',revision:1,seat:2};
  await call(path,{...data,name:'Fora',seat:3},400);
  const race=await Promise.all(['Ana','Bia'].map(name=>app.inject({method:'POST',url:'/api/v1/'+path,
    headers:{origin,authorization:'Bearer privado'},payload:{...data,name}})));
  assert.deepEqual(race.map(r=>r.statusCode).sort(),[200,409]);
  const ticket=race.find(r=>r.statusCode===200).json().selected;
  await call(path,{...data,name:'Sol',revision:2},409);
  await call(path,{...data,name:'Sol',revision:2,seat:1});
  const next=await call(path,{...data,name:'Lia',revision:3,seat:null});
  const summary=(await call(base)).find(r=>path.endsWith(r.id));
  assert.deepEqual([summary.confirmed,summary.waiting,summary.present],[2,1,0]);
  await call(path,{action:'cancel',ticket,revision:4});
  const updated=await call(path);
  assert.deepEqual(updated.passes.map(r=>[r.state,r.seat]),[['cancelled',2],['confirmed',1],['confirmed',2]]);
  const pdf=await call(path+'/document',{kind:'ticket',ticket:next.selected});
  if(process.env.BC_RENDER_TEST==='1'){
    if(process.env.BC_PDF_TEXT==='1'){
      const text=execFileSync('python',['-X','utf8','-c','from pypdf import PdfReader;import sys,io;print(PdfReader(io.BytesIO(sys.stdin.buffer.read())).pages[0].extract_text())'],{input:pdf,windowsHide:true}).toString();
      assert.match(text,/Plateia.*A02/);assert.match(text,/Portão B/);
    }
    const img=PNG.sync.read(execFileSync('pdftoppm',['-singlefile','-png','-r','140','-'],{input:pdf,windowsHide:true,maxBuffer:10000000}));
    assert.equal(readCode(jsQR,new Uint8ClampedArray(img.data),img.width,img.height)?.data,'BC3:PRV-'+next.selected);
  }
});
test('edição preserva o mapa, os PDFs e as despesas somente para o responsável',async()=>{
  const studio={ticket:'festival',certificate:'atlas',certSide:'left',ticketOrder:'name',ticketAlign:'right',host:'Estúdio Horizonte',positions:[7,3],
    stage:'bottom',signature:'Coordenação',monogram:'LAB',note:'Traga sua garrafa',heading:'Participação na oficina'};
  await call('admin/drafts',{...draft,studio:{...studio,positions:[7,7]}},400);
  const record=await call('admin/drafts',{...draft,studio});
  const proof='admin/drafts/'+record.id+'/proof';
  await call(proof,{index:2},400);
  await call(proof,{index:0,kind:'certificate'},403,'outro');
  const t=await call(proof,{index:1,kind:'ticket'});
  const c=await call(proof,{index:0,kind:'certificate'});
  for(const doc of [t,c])assert.equal(doc.slice(0,5).toString(),'%PDF-');
  if(process.env.BC_RENDER_TEST==='1'){
    for(const [input,expected] of [[t,'BC3:ENSAIO-SEM-VALIDADE'],[c,'EXEMPLO SEM VALIDADE']]){
      const img=PNG.sync.read(execFileSync('pdftoppm',['-singlefile','-png','-r','140','-'],{input,windowsHide:true,maxBuffer:10000000}));
      assert.equal(jsQR(new Uint8ClampedArray(img.data),img.width,img.height)?.data,expected);
    }
  }
  if(process.env.BC_PDF_TEXT==='1'){
    const read=input=>execFileSync('python',['-X','utf8','-c','from pypdf import PdfReader;import sys,io;print(PdfReader(io.BytesIO(sys.stdin.buffer.read())).pages[0].extract_text())'],{input,windowsHide:true}).toString();
    assert.match(read(t),/Apoio/);assert.match(read(t),/Traga sua garrafa/);
    assert.match(read(c),/Participação na oficina/);assert.match(read(c),/Coordenação/);
    assert.match(read(c),/SEM VALIDADE/);
  }
  const room=await call(base,{draft:record.id,revision:record.revision});
  const path=base+'/'+room.id;
  assert.deepEqual((await call(path)).details.studio.positions,[7,3]);
  const data={action:'budget',revision:1,budget:{venue:1000,ads:2500,fee:90,goal:65}};
  await call(path,data,403,'outro');
  await call(path,{...data,budget:{venue:-1}},400);
  await call(path,data);
  await call(path,{...data,budget:{venue:700}},409);
  const saved=await call(path);
  assert.equal(saved.budget.venue,1000);assert.equal(saved.budget.fee,90);assert.equal(saved.budget.goal,65);
  const latest=(await call(base)).find(r=>r.id===room.id);
  assert.equal(latest.recent.length,1);assert.equal(latest.source_revision,record.revision);
  assert.equal(latest.budget,undefined);
  assert.equal((await call('admin/drafts/'+record.id)).details.budget,undefined);
});
test('os três modelos criam cópias privadas com vagas individuais e fotos corretas',async()=>{
  for(const key of ['orbita','mare','luzes']){
    const model=privateSample(key);
    const room=await call(await create(model));
    assert.equal(room.details.cover,key);
    assert.equal(room.details.ticket_types[1].arrangement,'access');
    assert.equal(room.details.ticket_types[2].arrangement,key==='orbita'?'table':'box');
    assert.equal(room.details.capacity,model.ticketTypes.reduce((v,t)=>v+t.capacity,0));
    assert.equal(room.passes.length,0);
  }
  assert.deepEqual(await call('events'),[]);
});
test('tarefas e relatório final exigem a conta reservada e revisão válida',async()=>{
  const features=Array(12).fill('');features[5]='access';features[9]='aisle';
  const ticketTypes=[{name:'Varanda',columns:4,arrangement:'table',capacity:2}];
  const path=await create({...draft,ticketTypes,studio:{features}});
  assert.equal((await call(path)).details.ticket_types[0].arrangement,'table');
  assert.deepEqual((await call(path)).details.studio.features,features);
  const item={action:'task',title:'Conferir mesas',due:'2032-01-01T20:00:00Z',lead:15,revision:1};
  await call(path,item,403,'outro');
  await call(path,{...item,lead:-5},400);
  await call(path,{...item,due:'amanhã'},400);
  await call(path,item);
  await call(path,item,409);
  const {id}= (await call(path)).tasks[0];
  await call(path,{...item,id,action:'editTask',title:'Ajustar mesas',revision:2});
  await call(path,{action:'toggleTask',id,done:true,revision:3});
  const list=(await call(base)).find(r=>base+'/'+r.id===path);
  assert.equal(list.tasks[0].title,'Ajustar mesas');assert.equal(list.tasks[0].done,true);
  await call(path+'/summary',{},409);
  await call(path,{action:'register',name:'Participante Sigiloso',type:'Varanda',seat:1,revision:4});
  await call(path,{action:'budget',budget:{venue:1500},revision:5});
  await call(path,{action:'close',confirm:true,revision:6});
  const summary=(await call(base)).find(r=>base+'/'+r.id===path);
  assert.equal(summary.financial.profit,-1500);assert.equal(summary.financial.count,1);
  await call(path+'/summary',{},403,'outro');
  const input=await call(path+'/summary',{});
  assert.equal(input.slice(0,5).toString(),'%PDF-');
  if(process.env.BC_PDF_TEXT==='1'){
    const out=execFileSync('python',['-X','utf8','-c','from pypdf import PdfReader;import sys,io;pdf=PdfReader(io.BytesIO(sys.stdin.buffer.read()));assert len(pdf.pages)==1;print(pdf.pages[0].extract_text())'],{input,windowsHide:true}).toString();
    assert.match(out,/Varanda/);assert.match(out,/Resultado simulado/);assert.match(out,/1 de 1/);
    assert.doesNotMatch(out,/Sigiloso|Ajustar mesas|PRV-/);
  }
});
test('portaria exclusiva sincroniza sem duplicar em múltiplos dias e dispara as regras uma vez',async()=>{
  const path=await create(festival()),gate=path+'/gate';
  const register=(name,revision)=>call(path,{action:'register',type:'Pista',name,revision});
  const rules={action:'automations',active:['welcome','doors','wrap','capacity'],greeting:'Olá, pessoal!',threshold:1,revision:1};
  await call(path,rules,403,'outro');
  await call(path,{...rules,active:['falsa']},400);
  await call(path,rules);
  const {selected:ticket}=await register('Nome A',2);
  const {selected:other}=await register('Nome B',3);
  const items=[{ticket:'BC3:PRV-'+ticket,day:1}];
  await call(gate,{items},403,'outro');
  await call(path+'/pulse',null,403,'outro');
  await call(gate,{items:[...items,{ticket,day:4}]},400);
  await call(gate,{items:Array(51).fill(items[0])},400);
  assert.equal((await call(path+'/pulse')).revision,4);
  const races=await Promise.all([call(gate,{items}),call(gate,{items})]);
  assert.deepEqual(races.flatMap(x=>x.results).sort(),['accepted','duplicate']);
  assert.equal((await call(path+'/pulse')).revision,5);
  await call(path,{action:'cancel',ticket:other,revision:5});
  const batch=await call(gate,{items:[{ticket,day:2},{ticket,day:2},{ticket:other,day:1},{ticket,day:3}]});
  assert.deepEqual(batch.results,['accepted','duplicate','invalid','accepted']);
  const snapshot=await call(path);
  assert.deepEqual(snapshot.passes.find(p=>p.ticket===ticket).days,[1,2,3]);
  assert.equal(snapshot.tasks.length,1);
  assert.equal(snapshot.news.filter(n=>n.body===rules.greeting).length,1);
  assert.equal(snapshot.news.filter(n=>n.category==='entry').length,3);
  assert.deepEqual(snapshot.automations.fired,['welcome','capacity','doors']);
  const input=await call(path+'/document',{kind:'ticket',ticket});
  if(process.env.BC_RENDER_TEST==='1'){
    const img=PNG.sync.read(execFileSync('pdftoppm',['-singlefile','-png','-r','140','-'],{input,windowsHide:true,maxBuffer:10000000}));
    assert.equal(readCode(jsQR,new Uint8ClampedArray(img.data),img.width,img.height)?.data,'BC3:PRV-'+ticket);
  }
  await call(path,{action:'close',confirm:true,revision:snapshot.revision});
  assert.deepEqual((await call(gate,{items})).results,['closed']);
  assert.equal((await call(path)).automations.fired.at(-1),'wrap');
  if(process.env.BC_PDF_TEXT==='1'){
    const report=await call(path+'/summary',{});
    const text=execFileSync('python',['-X','utf8','-c','from pypdf import PdfReader;import sys,io;print(PdfReader(io.BytesIO(sys.stdin.buffer.read())).pages[0].extract_text())'],{input:report,windowsHide:true}).toString();
    assert.match(text,/Dia 1 · 1.*Dia 2 · 1.*Dia 3 · 1/s);
    assert.doesNotMatch(text,/Nome A|Nome B|PRV-/);
  }
});
test('fila de espera cria tarefa interna e o ingresso Órbita mantém o QR utilizável',async()=>{
  const path=await create({...draft,studio:{ticket:'orbit'}});
  await call(path,{action:'automations',active:['waiting'],greeting:'Tudo pronto',threshold:80,revision:1});
  for(let i=0;i<3;i++)await call(path,{action:'register',type:'Livre',name:'Pessoa '+i,revision:2+i});
  const r=await call(path);
  assert.equal(r.tasks.length,1);assert.deepEqual(r.automations.fired,['waiting']);
  const ticket=r.passes[0].ticket;
  await call(path+'/gate',{items:[{ticket,day:2}]},400);
  const input=await call(path+'/document',{kind:'ticket',ticket});
  if(process.env.BC_RENDER_TEST==='1'){
    const img=PNG.sync.read(execFileSync('pdftoppm',['-singlefile','-png','-r','140','-'],{input,windowsHide:true,maxBuffer:10000000}));
    assert.equal(readCode(jsQR,new Uint8ClampedArray(img.data),img.width,img.height)?.data,'BC3:PRV-'+ticket);
  }
});
function checkDocument(input,code,pattern){
  assert.equal(input.subarray(0,4).toString(),'%PDF');
  if(process.env.BC_PDF_TEXT==='1'){
    const body=execFileSync('python',['-X','utf8','-c','from pypdf import PdfReader;import sys,io;print(PdfReader(io.BytesIO(sys.stdin.buffer.read())).pages[0].extract_text())'],{input,windowsHide:true}).toString();
    assert.match(body,pattern);
  }
  if(process.env.BC_RENDER_TEST==='1'&&code){
    const img=PNG.sync.read(execFileSync('pdftoppm',['-singlefile','-png','-r','140','-'],{input,windowsHide:true,maxBuffer:10000000}));
    assert.equal(readCode(jsQR,new Uint8ClampedArray(img.data),img.width,img.height)?.data,code);
  }
}
test('convite nominal, falha sem consumo, credencial revogável, QR separado e crachá de participante',async()=>{
  const path=await create(),run=async(action,v,status)=>call(path,{action,...v,revision:(await call(path)).revision},status);
  const name='Mila Exemplo',before=sent;
  await run('issue',{kind:'invite',name,note:'A primeira fila espera por você.'});
  const {id}= (await call(path)).roster[0];
  await call(path+'/card',{id},403,'outro');
  checkDocument(await call(path+'/card',{id}),null,/A primeira fila espera/);
  await run('register',{name:'Troca de nome',type:'Livre',invite:id},409);
  await run('register',{name,type:'Livre',invite:id,seat:90},400);
  assert.equal((await call(path)).roster[0].state,'pending');
  const {selected:ticket}=await run('register',{name,type:'Livre',invite:id});
  await run('register',{name,type:'Livre',invite:id},409);
  await call(path+'/card',{id},409);
  checkDocument(await call(path+'/document',{ticket,kind:'badge'}),'BC3:PRV-'+ticket,/Mila Exemplo/);
  await run('issue',{kind:'staff',name,role:'Produção',note:'Bastidores'});
  const staff=(await call(path)).roster[1],code='BC3:STAFF-'+staff.id;
  checkDocument(await call(path+'/card',{id:staff.id}),code,/Bastidores/);
  const credential={id:staff.id};
  await call(path+'/staff',credential,403,'outro');
  assert.deepEqual(await call(path+'/staff',credential),{state:'active',name,role:'Produção',note:'Bastidores'});
  assert.deepEqual(await call(path+'/staff',{id}),{state:'unknown'});
  assert.deepEqual(await call((await create())+'/staff',credential),{state:'unknown'});
  await run('check',{ticket:code},400);
  await run('respond',{id:staff.id,state:'declined'},400);
  await run('respond',{id:staff.id,state:'revoked'});
  assert.deepEqual(await call(path+'/staff',credential),{state:'revoked'});
  await call(path+'/card',{id:staff.id},409);
  await run('issue',{kind:'invite',name:'Beatriz Exemplo'});
  const declined=(await call(path)).roster[2];
  await run('respond',{id:declined.id,state:'declined'});
  await run('register',{name:declined.name,type:'Livre',invite:declined.id},409);
  assert.equal(sent,before);
});
test('lote cumulativo, preço e desconto do servidor, perfil, carteira e painel sem dados pessoais',async()=>{
  const model={...draft,capacity:3,studio:{host:'Órbita Teste',bio:'Um festival.',outfit:'show'},
    ticketTypes:[{name:'Arena',capacity:3,price:1300,batches:[{after:1,price:2000},{after:2,price:2400}]}]};
  const path=await create(model),wallet=base+'/wallet';
  const run=async(action,v,status)=>call(path,{action,...v,revision:(await call(path)).revision},status);
  const profile=(await call(base)).find(r=>path.endsWith(r.id));
  assert.equal(profile.organizer,'Órbita Teste');assert.equal(profile.bio,'Um festival.');
  await call(wallet,{},403,'outro');await call(path+'/board',null,403,'outro');
  await call(wallet,{offset:-1},400);await call(wallet,{status:'any'},400);
  const entry={name:'Privada Única',type:'Arena',batch:1,cents:1};
  const a=await run('register',entry);
  await call(path+'/document',{ticket:a.selected,kind:'badge'},409);
  await run('cancel',{ticket:a.selected});
  await run('register',entry,409);
  const b=await run('register',{...entry,batch:2,coupon:'ABRE10'});
  await run('pay',{ticket:b.selected});
  const result=await call(wallet,{q:'Privada',status:'confirmed'});
  assert.equal(result.items.length,1);
  assert.equal(result.items[0].batch,2);assert.equal(result.items[0].cents,1800);
  assert.equal(result.items[0].ticket,b.selected);
  const board=await call(path+'/board');
  assert.equal(board.sectors[0].batch,3);assert.equal(board.sectors[0].price,2400);
  assert.equal(board.sectors[0].gross,1800);assert.equal(board.sectors[0].confirmed,1);
  assert.doesNotMatch(JSON.stringify(board),/Privada Única|PRV-|ticket|@/);
  assert.deepEqual(await call('events'),[]);
});
test('paginação e busca privada respeitam o filtro por evento e não repetem ingressos',async()=>{
  const path=await create({...draft,title:'Expedição reservada'});
  for(let i=1;i<=13;i++)await call(path,{action:'register',name:'Nome '+i,type:'Livre',revision:i});
  const page=offset=>call(base+'/wallet',{q:'expedição',offset});
  const a=await page(0),b=await page(12);
  assert.equal(a.more,true);assert.equal(a.items.length,12);
  assert.equal(b.more,false);assert.equal(b.items.length,1);
  assert.equal(new Set([...a.items,...b.items].map(p=>p.ticket)).size,13);
  assert.equal((await call(base+'/wallet',{q:'expedição',status:'waiting'})).items.length,12);
});
test('a data já vencida exige confirmação do novo lote no servidor',async()=>{
  const at=new Date(Date.now()-10000).toISOString();
  const path=await create({...draft,ticketTypes:[{name:'Praça',price:300,capacity:2,batches:[{at,price:700}]}]});
  const data={action:'register',name:'Rui Simulado',type:'Praça',revision:1};
  await call(path,{...data,batch:1},409);await call(path,{...data,batch:2});
  assert.equal((await call(path)).passes[0].cents,700);
});
test('4.5 • roteiro por ingresso, horários, conflitos, revisão e movimento por dia',async()=>{
  const path=await create(festival());
  const {selected:ticket}=await call(path,{action:'register',type:'Pista',name:'Pessoa Agenda',revision:1});
  const data={action:'itinerary',ticket,revision:2,picks:['2-1','0-0','0-3']};
  await call(path,data,403,'outro');
  for(const picks of [['0-0','0-1'],['0-2','0-2'],['x'],null])await call(path,{...data,picks},400);
  await call(path,data);
  await call(path,data,409);
  const second=await call(path,{action:'register',type:'Pista',name:'Outra Agenda',revision:3});
  const wallet=await call(base+'/wallet',{q:'Agenda',status:'confirmed'});
  assert.deepEqual(wallet.items.find(i=>i.ticket===ticket).itinerary,['0-0','0-3','2-1']);
  assert.deepEqual(wallet.items.find(i=>i.ticket===second.selected).itinerary,[]);
  const items=[1,2,2,3].map(day=>({day,ticket}));
  assert.deepEqual((await call(path+'/gate',{items})).results,['accepted','accepted','duplicate','accepted']);
  const board=await call(path+'/board');
  assert.deepEqual(board.flow,Array.from({length:3},()=>[0,0,0,1]));
  assert.deepEqual(board.sectors[0].days,[1,1,1]);
  assert.equal(board.sectors[0].present,1);
  assert.doesNotMatch(JSON.stringify(board),/Agenda|PRV-|@|ticket/);
  await call(path,{...data,revision:5,picks:[]});
  assert.deepEqual((await call(path)).passes[0].itinerary,[]);
});
test('4.5 • proposta privada por revisão, sem dados de participantes, cobranças ou publicação',async()=>{
  const before=sent,path=await create(),quote=path+'/quote';
  const settings={plan:'serie',editions:6,target:87,sponsor:50000,partner:'Coletivo das Nuvens'};
  const input={action:'proposal',settings,revision:1};
  await call(quote,{revision:1},400);await call(path,input,403,'outro');
  for(const v of [{editions:0},{target:101},{sponsor:-1},{target:1.5},{plan:'encontro'},{plan:'inexistente'},{partner:undefined}]){
    await call(path,{...input,settings:{...settings,...v}},400);
  }
  await call(path,input);
  assert.deepEqual((await call(path)).proposal,settings);
  await call(path,{action:'register',type:'Livre',name:'Nome Sigiloso',revision:2});
  await call(quote,{revision:2},409);await call(quote,{revision:3},403,'outro');
  const file=await call(quote,{revision:3});
  checkDocument(file,null,/Coletivo das Nuvens/);
  if(process.env.BC_PDF_TEXT==='1'){
    const text=execFileSync('python',['-X','utf8','-c','from pypdf import PdfReader;import sys,io;print(PdfReader(io.BytesIO(sys.stdin.buffer.read())).pages[0].extract_text())'],{input:file,windowsHide:true}).toString();
    assert.doesNotMatch(text,/Sigiloso|PRV-|STAFF-|@/);assert.match(text,/SEM VALIDADE COMERCIAL/);assert.match(text,/234/);
  }
  assert.equal(sent,before);
  assert.deepEqual(await call('events'),[]);
});
test('4.5 • folhas A4 com múltiplas páginas e QR distinto para cada pessoa',async()=>{
  const path=await create({...draft,capacity:6,ticketTypes:[{name:'Livre',capacity:6}]});
  const url=path+'/badges';
  for(let i=1;i<=5;i++)await call(path,{revision:i,action:'register',type:'Livre',name:'Passe '+i});
  await call(path,{revision:6,action:'issue',name:'Equipe de Teste',role:'Recepção',kind:'staff'});
  const room=await call(path),refs=room.passes.map(p=>p.ref);
  const req={revision:room.revision,kind:'badge',refs};
  await call(url,req,403,'outro');
  await call(url,{...req,refs:[]},400);
  await call(url,{...req,refs:[refs[0],refs[0]]},400);
  await call(url,{...req,refs:Array.from({length:25},(_,i)=>String(i))},400);
  await call(url,{...req,refs:['0']},409);
  const file=await call(url,req);
  checkDocument(file,null,/Passe 4/);
  const staff=await call(url,{...req,kind:'staff',refs:[room.roster[0].id]});
  checkDocument(staff,null,/Recepção/);
  if(process.env.BC_RENDER_TEST==='1'){
    function sheetCode(input,index){
      const page=1+Math.floor(index/4);
      const bytes=execFileSync('pdftoppm',['-singlefile','-f',String(page),'-l',String(page),'-png','-r','144','-'],{input,windowsHide:true,maxBuffer:10000000});
      const img=PNG.sync.read(bytes),part=new PNG({width:510,height:766});
      PNG.bitblt(img,part,index%2?616:64,index%4<2?56:864,510,766,0,0);
      return readCode(jsQR,new Uint8ClampedArray(part.data),510,766)?.data;
    }
    room.passes.forEach((p,i)=>assert.equal(sheetCode(file,i),'BC3:PRV-'+p.ticket));
    assert.equal(sheetCode(staff,0),'BC3:STAFF-'+room.roster[0].id);
  }
  await call(path,{action:'respond',state:'revoked',revision:room.revision,id:room.roster[0].id});
  await call(url,req,409);
  await call(url,{...req,revision:req.revision+1,kind:'staff',refs:[room.roster[0].id]},409);
});
test('4.6 • dois perfis homônimos, associação explícita, isolamento por proprietário e bloqueio de repetição',async()=>{
  const passports=base+'/passports';
  const path=await create(),{selected:ticket}=await call(path,{action:'register',type:'Livre',name:'Nome Repetido',revision:1});
  const p=(await call(path)).passes[0];
  const {id}=await call(passports,{nickname:'Sol Exemplo'});
  const same=await call(passports,{nickname:'Sol Exemplo'});
  const url=passports+'/'+id;
  const data={action:'link',revision:1,ref:p.ref};
  await call(passports,null,403,'outro');await call(passports,{nickname:'Sem acesso'},403,'outro');
  await call(url,null,403,'outro');await call(url,data,403,'outro');
  assert.equal((await call(url)).trips.length,0);
  await call(url,{...data,ref:'0'},400);
  await call(url,{...data,ref:'9999999'},404);
  await call(url,data);
  await call(url,data,409);await call(passports+'/'+same.id,data,409);
  assert.equal((await call(url)).trips[0].ticket,ticket);
  assert.equal((await call(passports+'/'+same.id)).trips.length,0);
  const wallet=await call(base+'/wallet',{ref:p.ref});
  assert.equal(wallet.items.length,1);assert.equal(wallet.items[0].passport_id,id);
  await call(url,{action:'memory',note:'Antes de entrar',revision:2,ref:p.ref},409);
  await call(url,{action:'customize',nickname:'Sol',color:'aurora',outfit:'royal',revision:2},409);
  await call(url,{...data,action:'unlink',revision:2});
  await call(passports+'/'+same.id,data);
  assert.equal((await call(url)).trips.length,0);
});
test('4.6 • presença libera memória, foto privada, figurino e cor, remoção recalcula benefícios',async()=>{
  const path=await create(),root=base+'/passports';
  const {selected:ticket}=await call(path,{action:'register',type:'Livre',name:'Memória Exemplo',revision:1});
  const {id}=await call(root,{nickname:'Flor Modelo'});
  const url=root+'/'+id,{ref}=(await call(path)).passes[0];
  await call(url,{action:'link',ref,revision:1});
  await call(path+'/gate',{items:[{day:1,ticket}]});
  const media=url+'/photos/'+ref;
  await call(media,null,404);
  const jpeg=(await import('jpeg-js')).default;
  const bytes=jpeg.encode({width:320,height:180,data:Buffer.alloc(320*180*4,221)},85).data;
  const photo='data:image/jpeg;base64,'+bytes.toString('base64');
  const data={action:'memory',revision:2,ref,note:'Primeira presença!',photo};
  await call(url,{...data,photo:'data:image/jpeg;base64,bm90YW5pbWFnZQ=='},400);
  await call(url,{...data,note:'A'.repeat(281)},400);
  await call(url,data);
  await call(media,null,403,'outro');
  await call(root+'/'+(await call(root,{nickname:'Outro perfil'})).id+'/photos/'+ref,null,404);
  assert.match((await call(media)).photo,/^data:image[/]jpeg/);
  const snapshot=await call(url);
  assert.equal(snapshot.trips[0].has_photo,true);assert.equal(snapshot.trips[0].photo,undefined);
  assert.equal(snapshot.trips[0].certificate,true);
  assert.doesNotMatch(JSON.stringify(await call(path)),/Primeira presença!|data:image/);
  await call(url,{action:'customize',nickname:'Flor',outfit:'explorer',color:'aurora',revision:3});
  await call(url,{action:'unlink',ref,revision:4},409);
  await call(url,{...data,note:'',photo:null,revision:4});
  await call(media,null,404);
  assert.equal((await call(url)).profile.color,'midnight');
  await call(url,{action:'unlink',revision:5,ref});
  assert.equal((await call(url)).profile.outfit,'classic');
  assert.deepEqual(await call('events'),[]);
});
test('desconto, confirmação e estorno privados ficam fora do Pix, do catálogo e do remetente',async()=>{
  const path=await create();
  const data={action:'register',name:'Paulo Exemplo',type:'Apoio',coupon:'ABRE10',cents:1,revision:1};
  const p=await call(path,data);
  const row=await call(path);
  assert.equal(row.passes[0].state,'pending');
  assert.equal(row.passes[0].cents,4500);
  await call(path,{...data,name:'Outra pessoa',revision:2},409);
  await call(path,{action:'close',revision:2,confirm:true},409);
  await call(path,{action:'pay',ticket:p.selected,revision:2});
  await call(path,{action:'pay',ticket:p.selected,revision:3},409);
  await call(path,{action:'cancel',ticket:p.selected,revision:3});
  assert.match((await call(path)).news[0].body,/Estorno/);
  assert.deepEqual(await call('events'),[]);
  for(const table of ['events','registrations','outbox','sales','notices'])assert.equal((await db.query('SELECT * FROM batata.'+table)).rows.length,0);
  await db.exec('RESET ROLE;SET ROLE batata_catalog');
  try{
    for(const table of ['private_rooms','private_passes','private_news','private_profiles','owner_access'])
      await assert.rejects(db.query('SELECT * FROM batata.'+table),e=>e.code==='42501');
  }finally{await db.exec('RESET ROLE;SET ROLE batata_api');}
});

test('a demonstração pública reinicia sem dados do visitante e os gráficos respeitam o filtro de status',async()=>{
  const {demo39}=await import('../web/cenario.js');
  const {sums}=await import('../web/graficos.js');
  const demo=demo39();
  const {selected:ticket}=demo.act({action:'register',type:'Oficina + kit',name:'Bia Exemplo',seat:4,coupon:'ARTE10'});
  assert.equal(sums(demo.data.passes,12).total,13500);
  demo.act({action:'pay',ticket});demo.act({action:'check',ticket});
  const stats=sums(demo.data.passes,12);
  assert.equal(stats.total,17550);assert.equal(stats.present,6);
  assert.throws(()=>demo.act({action:'check',ticket}),/já registrada/);
  assert.equal(demo39().data.passes.length,9);
});
test('conteúdo da página é tratado como texto na programação e nas perguntas',async()=>{
  const {sections,pageClass}=await import('../web/pagina.js');
  const html=sections({program:'12h | <b>Início</b>',questions:'Onde? | <a>Ali</a>',host:'Ana & Pedro'});
  assert.match(html,/&lt;b&gt;Início/);assert.match(html,/Ana &amp; Pedro/);assert.doesNotMatch(html,/<a>Ali/);
  assert.equal(pageClass({style:'inválido'}),'layout39-classic');
});

test('4.7 · simulador exclusivo, QR na tela e no PDF, certificado opcional e isolamento',async()=>{
  const {qrValue}=await import('../web/leitor45.js');
  const {reserve47,inspect47,admit47,canCertify}=await import('../src/core/ensaios/laboratorio47.js');
  const path=base+'/simulator';
  const event={title:'Curso de fotografia',organizer:'Estúdio de Teste',venue:'Praça Oeste',city:'Recife, PE',starts_at:'2027-02-21T13:00',duration:80,capacity:2,cover:'design',certificate:true};
  const input={event,kind:'issue',name:'Lia Exemplo',activities:[{title:'Abertura',minutes:10},{title:'Oficina',minutes:70,host:'Fábio'}]};
  const before=await call(base),passes=[];
  await call(path,input,403,'outro');
  await call(path,{...input,event:{...event,cover:'https://example.org'}},400);
  await call(path,{...input,activities:[input.activities[0]]},400);
  const issue=await call(path,input),other=await call(path,input);
  assert.notEqual(issue.code,other.code);
  reserve47(event,passes,issue);
  const pixels=PNG.sync.read(Buffer.from(issue.qr.split(',')[1],'base64'));
  const qr=qrValue(jsQR,pixels,'SIM');
  assert.equal(qr,'BC3:'+issue.code);
  assert.throws(()=>qrValue(jsQR,pixels,'PRV'),/sem validade/);
  assert.throws(()=>inspect47(passes,other.code),/outra simula/);
  assert.equal(inspect47(passes,qr).name,input.name);
  const request={...input,code:issue.code,kind:'ticket'};
  const file=await call(path,request);
  assert.equal(file.subarray(0,5).toString(),'%PDF-');
  const cert={...request,kind:'certificate'};
  await call(path,cert,409);
  const p=admit47(passes,qr);
  assert.ok(canCertify(event,p));
  assert.throws(()=>admit47(passes,qr),/utilizado/);
  await call(path,{...cert,entered:true,event:{...event,certificate:false}},409);
  await call(path,{...cert,entered:true,code:'PRV-123'},400);
  const certificate=await call(path,{...cert,entered:true});
  assert.equal(certificate.subarray(0,5).toString(),'%PDF-');
  if(process.env.BC_RENDER_TEST){
    for(const [bytes,expected] of [[file,qr],[certificate,'EXEMPLO SEM VALIDADE']]){
      const img=PNG.sync.read(execFileSync('pdftoppm',['-singlefile','-png','-r','140','-'],{input:bytes,windowsHide:true,maxBuffer:10000000}));
      const code=jsQR(new Uint8ClampedArray(img.data),img.width,img.height)?.data;
      assert.equal(code,expected);
    }
  }
  assert.deepEqual(await call(base),before);
});

test('4.9 · chave de assinatura configurada preserva a operação exclusiva',async t=>{
  const signingKey=randomBytes(32).toString('hex');
  const server=await createApi({phase:'rehearsal',ownerCheck:store.owner,signingKey,service,origin,auth,
    account:{},checkout:{available:()=>false},assets:false});
  t.after(()=>server.close());
  const request=(path,actor,payload)=>server.inject({url:'/api/v1/'+path,method:payload?'POST':'GET',
    headers:{origin,...(actor?{authorization:'Bearer '+actor}:{})},payload});
  const config=await request('config');
  assert.equal(config.json().version,'4.9.0');
  assert.ok(config.json().prelaunch&&config.json().exclusive&&!config.body.includes(signingKey));
  assert.deepEqual((await request('events')).json(),[]);
  assert.equal((await request('admin/private','privado')).statusCode,200);
  assert.equal((await request('admin/private','outro')).statusCode,403);
  const id=randomUUID();
  for(const route of ['events/'+id+'/registrations','pix/checkout','requests','admin/events/'+id+'/checkin']){
    assert.equal((await request(route,'privado',{})).statusCode,403,route);
  }
});

test('4.9 · personalização reversível, isolada e protegida contra gravação desatualizada',async()=>{
  const path=await create(),before=await call(path);
  const settings={style:'studio',theme:'uva',subtitle:'Uma nova edição',cover:'orbita',monogram:'BC',outfit:'show',ticket:'orbit',certificate:'atlas',capacity:999};
  const input={revision:before.revision,action:'appearance',settings};
  await call(path,input,403,'outro');
  await call(path,{...input,settings:{...settings,theme:'incorreta'}},400);
  await call(path,input);
  await call(path,input,409);
  const changed=await call(path);
  assert.equal(changed.customized,true);assert.equal(changed.details.theme,'uva');
  assert.equal(changed.details.page.subtitle,settings.subtitle);
  assert.equal(changed.details.studio.ticket,'orbit');
  assert.equal(changed.details.capacity,before.details.capacity);
  assert.deepEqual(changed.details.ticket_types,before.details.ticket_types);
  assert.equal((await call(base)).find(r=>r.id===before.id).cover,'orbita');
  await call(path,{...input,revision:changed.revision,settings:{reset:true}});
  assert.deepEqual((await call(path)).details,before.details);
});
test('4.9 · escala impede conflito e revogação retira a pessoa da operação',async()=>{
  const path=await create();
  const edit=async(input,status)=>call(path,{revision:(await call(path)).revision,...input},status);
  await edit({action:'issue',kind:'staff',name:'Mar Exemplo',role:'Recepção',note:'Saguão'});
  const id=(await call(path)).roster[0].id;
  const shift={action:'shift',id,day:1,station:'Portaria A',start:'08:00',end:'11:00'};
  await edit(shift);await edit({...shift,start:'10:59'},409);
  await edit({...shift,day:2},400);await edit({...shift,end:'25:00'},400);
  await edit({...shift,start:'11:00',end:'12:00'});
  assert.equal((await call(path+'/staff',{id})).shifts.length,2);
  await edit({...shift,remove:true});
  assert.equal((await call(path+'/staff',{id})).shifts[0].start,'11:00');
  await edit({action:'respond',id,state:'revoked'});
  await edit(shift,409);
  assert.deepEqual(await call(path+'/staff',{id}),{state:'revoked'});
});
test('4.9 · portaria recusa posto incompatível no servidor e mantém leitura única',async()=>{
  const path=await create();
  const {selected}=await call(path,{action:'register',revision:(await call(path)).revision,name:'Zeca Exemplo',type:'Livre'});
  const gate=(lane,status)=>call(path+'/gate',{items:[{ticket:'BC3:PRV-'+selected,day:1,lane}]},status);
  await gate(9,400);
  assert.deepEqual((await gate(1)).results,['redirect']);
  assert.equal((await call(path)).passes[0].checked_at,null);
  assert.deepEqual((await gate(0)).results,['accepted']);
  assert.deepEqual((await gate(0)).results,['duplicate']);
  assert.ok((await call(path)).passes[0].arrivals['1']);
});
