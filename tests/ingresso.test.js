import test from 'node:test';
import assert from 'node:assert/strict';
import {randomBytes,randomUUID} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {PNG} from 'pngjs';
import jsQR from 'jsqr';
import {readCode} from '../web/leitura.js';
import {PDFDocument} from 'pdf-lib';
import {database,migrate} from '../src/adapters/postgres/connection.js';
import {postgres} from '../src/adapters/postgres/repository.js';
import {createApi} from '../src/adapters/http/api.js';
import {events} from '../src/core/eventos/servico.js';

test('painel → inscrição → PDF → recepção, em banco privado',async t=>{
  const db=await database();
  t.after(()=>db.close());
  await migrate(db,true);
  const key=randomBytes(32).toString('hex');
  const api=await createApi({phase:'local',service:events({store:postgres(db)}),organizers:{estudio:key},assets:false});
  t.after(()=>api.close());
  async function post(path,body,status=200,admin=false){
    const res=await api.inject({url:'/api/v1/'+path,method:'POST',payload:body,
      headers:admin?{authorization:'Bearer '+key}:{}});
    assert.equal(res.statusCode,status,res.statusCode!==status?res.body.slice(0,140):'');
    assert.equal(res.headers['cache-control'],'no-store');
    return res;
  }
  const event=(await post('admin/events',{title:'Encontro de inovação',city:'São Paulo',category:'Palestra',
    venue:'Auditório principal',duration:90,capacity:1,description:'Ensaio local de inscrição e presença',
    startsAt:new Date(Date.now()+3600000).toISOString()},201,true)).json();
  const enroll=async n=>(await post('events/'+event.id+'/registrations',
    {name:'João Exemplo '+n,email:'exemplo'+n+'@example.org',consent:true},201)).json();
  const first=await enroll(1), second=await enroll(2);
  assert.equal(first.state,'confirmed');
  assert.equal(second.state,'waiting');
  const pdf=(ticket,status)=>post('tickets/pdf',{ticket},status);
  await pdf(randomUUID(),404);
  await pdf(second.ticket,409);
  await post('tickets/cancel',{ticket:first.ticket});
  await pdf(first.ticket,409);
  const res=await pdf(second.ticket);
  assert.match(res.headers['content-type'],/^application\/pdf/);
  assert.match(res.headers['content-disposition'],/^attachment;.*\.pdf/);
  const bytes=res.rawPayload;
  assert.equal((await PDFDocument.load(bytes)).getPageCount(),1);
  let code=(await post('tickets/read',{ticket:second.ticket})).json().entryCode;
  assert.match(code,/^BC3:S1\./);
  if(process.env.BC_RENDER_TEST==='1'){
    const run=(name,args)=>execFileSync(name,args,{input:bytes,maxBuffer:10000000,windowsHide:true});
    const {data,width,height}=PNG.sync.read(run('pdftoppm',['-singlefile','-png','-r','120','-']));
    const qr=readCode(jsQR,new Uint8ClampedArray(data),width,height);
    assert.equal(qr?.data,code);
    code=qr.data;
  }
  const check=status=>post('admin/events/'+event.id+'/checkin',{ticket:code},status,true);
  await check(200);
  await check(409);
});
