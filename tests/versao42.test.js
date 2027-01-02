import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {studioSettings,documentIdentity} from '../src/core/eventos/identidade.js';
import {statement,dueState,estimateCrowd,milestones} from '../src/core/eventos/numeros.js';
import {seatLabel} from '../src/core/eventos/lugares.js';
import {guidance} from '../web/tato.js';
import {examples} from '../web/exemplos.js';
import {coverUrl} from '../web/evento.js';

test('simulação respeita capacidade, filas inteiras, demanda excedente e tempo de entrada',()=>{
  assert.deepEqual(estimateCrowd(100,140,90,5,3,12),{requested:140,booked:100,present:90,open:10,overflow:40,queue:15,minutes:6});
  assert.equal(estimateCrowd(90,0,100,5,3,15).minutes,0);
  assert.equal(estimateCrowd(90,80,100,5,3,15).queue,12);
  const s=statement({staff:300,ads:200,unit:150,fee:150},1050,4);
  assert.equal(s.fee,16);assert.equal(s.profit,-66);assert.equal(statement().margin,null);
});
test('a antecedência dispara na hora exata e a conclusão remove o alerta',()=>{
  const task={due:'2032-01-01T10:00:00Z',lead:60};
  const time=Date.parse(task.due);
  assert.equal(dueState(task,time-3600001),'later');
  assert.equal(dueState(task,time-3600000),'now');
  assert.equal(dueState(task,time+1),'late');
  task.done=true;assert.equal(dueState(task,time+1),'done');
  const all=milestones({closed:true,details:{capacity:1},tasks:[task],passes:[{state:'confirmed',checked_at:time,score:5}]});
  assert.equal(all.filter(a=>a[1]).length,6);
  assert.equal(guidance('Relatório','room',{private:'true',closed:'true'}).action,'stats');
  assert.equal(guidance('Simular público','room',{private:'true'}).action,'crowd');
  assert.equal(guidance('Comparar edições','desk').action,'compare');
});
test('posição dos documentos, mesas, camarotes e áreas acessíveis',()=>{
  const features=Array(12).fill('');features[2]='aisle';features[3]='access';
  const studio=studioSettings({features,ticketOrder:'name',ticketAlign:'center',certSide:'left'},1);
  assert.equal(documentIdentity({studio},{},'certificate').branding.certSide,'left');
  assert.equal(documentIdentity({studio},{},'ticket').branding.ticketOrder,'name');
  assert.throws(()=>studioSettings({features,positions:[3]},1));
  assert.throws(()=>studioSettings({ticketAlign:'inválido'},1));
  assert.throws(()=>studioSettings({features:[]},1));
  assert.equal(seatLabel({columns:4,arrangement:'table'},6),'Mesa 2 · 02');
  assert.equal(seatLabel({columns:5,arrangement:'box'},6),'Camarote 2 · 01');
  assert.equal(seatLabel({columns:2,arrangement:'access'},53),'Acessível AA · 01');
});
test('cada novo evento ilustrativo tem capa WebP e filme MP4',async()=>{
  assert.equal(new Set(examples.map(e=>e.id)).size,6);
  for(const key of ['orbita','mare','luzes']){
    const e=examples.find(e=>e.media===key);
    assert.ok(e.sample&&e.showcase);
    assert.equal((await readFile('web'+coverUrl(e))).toString('ascii',8,12),'WEBP');
    assert.equal((await readFile('web/filmes/'+key+'.mp4')).toString('ascii',4,8),'ftyp');
  }
});
