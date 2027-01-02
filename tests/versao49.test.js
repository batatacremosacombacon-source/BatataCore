import test from 'node:test';
import assert from 'node:assert/strict';
import {report49,priorities} from '../src/core/ensaios/indicadores49.js';
import {prepareEntry} from '../src/core/eventos/acesso43.js';
import {export49} from '../web/relatorio49.js';

const details={ticket_types:[{name:'=Livre',capacity:5,gate:'Portão norte'},{name:'VIP',capacity:2}],page:{festival:'sol43'}};
const p={ref:'1',name:'Visitante teste',ticket:'codigo-secreto',ticket_type:'=Livre',state:'confirmed',cents:500,batch:1,
  checked_at:'2030-01-01T13:04Z',days:[1,3],arrivals:{1:'2030-01-01T13:04Z',3:'2030-01-03T20:05Z'}};
const room={details,passes:[p,{...p,days:[1],arrivals:{1:'2030-01-01T13:12Z'}},
  {...p,days:[],checked_at:null,state:'waiting'},{...p,state:'pending',ticket_type:'VIP'}]};

test('4.9 · fluxo em 15 minutos distingue presenças, acessos e receita sem expor dados na planilha',()=>{
  const r=report49(room);
  assert.deepEqual(r.total,{confirmed:2,pending:1,waiting:1,cancelled:0,present:2,gross:1000,entries:3});
  assert.equal(r.peak.count,2);assert.equal(r.flow.length,2);
  const day3=report49(room,3,'=Livre');
  assert.equal(day3.missing,1);assert.equal(day3.capacity,5);assert.equal(day3.total.gross,1000);
  assert.equal(day3.total.present,1);assert.equal(day3.peak.day,3);
  assert.equal(report49(room,1,'VIP').peak,null);
  const file=export49(r,'+Teste',0);
  assert.ok(file.includes("'=Livre")&&file.includes("'+Teste"));
  assert.ok(!file.includes(p.ticket)&&!file.includes(p.name));
});
test('4.9 · painel prioriza a porta aberta, pendências, próximas edições e histórico',()=>{
  const now=Date.parse('2030-01-01T15:00Z');
  const list=[{title:'Encerrada',closed:true},{title:'Futura'},{title:'Fila',waiting:1},{title:'Festival',days:3,starts_at:'2029-12-30T15:00Z'}];
  const sorted=priorities(list.map(row=>({starts_at:'2030-02-01T15:00Z',duration:90,...row})),now);
  assert.deepEqual(sorted.map(r=>r.title),['Festival','Fila','Futura','Encerrada']);
});
test('4.9 · conferência do posto funciona sem rede e só persiste referência, dia e índice',()=>{
  assert.throws(()=>prepareEntry(room,p.ticket,2,[],1),/Portão norte/);
  assert.deepEqual(prepareEntry(room,p.ticket,2,[],0),{ref:'1',day:2,lane:0});
  assert.throws(()=>prepareEntry(room,p.ticket,2,[{ref:'1',day:2}],0),/sincronização/);
  assert.throws(()=>prepareEntry(room,p.ticket,3,[],0),/confirmada/);
});
