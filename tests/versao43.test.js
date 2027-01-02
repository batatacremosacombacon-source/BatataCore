import test from 'node:test';
import assert from 'node:assert/strict';
import {reorder,sections} from '../web/pagina.js';
import {clashes,lineup,festival,clock43} from '../web/festival43.js';
import {dayCount,hasEntered,prepareEntry,pendingQueue} from '../src/core/eventos/acesso43.js';
import {guidance} from '../web/tato.js';
import {newEvent} from '../src/core/eventos/regras.js';
import {studioSettings} from '../src/core/eventos/identidade.js';

test('blocos mudam de posição, mantêm a chamada fixa e escapam os destaques',()=>{
  const model=festival(),standard=['host','program','access','questions','highlights'];
  const order=reorder(standard,4,0);
  assert.deepEqual(reorder(order,0,4),standard);
  assert.deepEqual(reorder(order,1,-1),order);
  const input={...model,page:{...model.page,order,highlights:'<video>'}};
  const rendered=sections(newEvent(input,new Date()).page);
  assert.ok(rendered.includes('&lt;video&gt;')&&rendered.indexOf('Destaques')<rendered.indexOf('Programação'));
  assert.throws(()=>newEvent({...input,page:{order:[...order.slice(1),'host']}},new Date()));
  assert.throws(()=>newEvent({...input,page:{festival:'inexistente'}},new Date()));
  assert.equal(studioSettings({ticket:'orbit'},1).ticket,'orbit');
  assert.throws(()=>studioSettings({certificate:'orbit'},1));
});
test('roteiro considera as interseções no mesmo dia, sem sobrepor atrações de um palco',()=>{
  assert.equal(lineup.length,21);
  assert.equal(new Set(lineup.map(a=>a.id)).size,21);
  for(const a of lineup)for(const b of lineup)if(a!==b&&a.stage===b.stage)assert.ok(!clashes(a,b));
  assert.ok(clashes(lineup[0],lineup[1]));
  assert.ok(!clashes(lineup[0],lineup[7]));
  assert.equal(clock43({starts_at:festival().startsAt},30),'16:30');
  assert.equal(dayCount(festival()),3);
  assert.equal(guidance('Portaria offline','room',{private:'true'}).action,'door');
  assert.equal(guidance('Automações','room',{private:'true'}).action,'rules');
});
test('fila local aceita somente confirmações da sala, separa dias e não armazena o código ou o nome',()=>{
  let raw;
  const storage={getItem:()=>raw,setItem:(_,v)=>{raw=v;},removeItem:()=>{raw=undefined;}};
  const q=pendingQueue(storage,'x'),p={ref:'31',name:'Nome restrito',ticket:'segredo',state:'confirmed',days:[1]};
  const room={passes:[p],details:festival()};
  assert.ok(hasEntered({checked_at:'2026-03-01'},1));
  assert.throws(()=>prepareEntry(room,p.ticket,1,[]));
  assert.throws(()=>prepareEntry(room,p.ticket,4,[]));
  q.push(prepareEntry(room,'BC3:PRV-SEGREDO',2,q.items));
  assert.doesNotMatch(raw,/segredo|Nome restrito/i);
  assert.throws(()=>prepareEntry(room,p.ticket,2,q.items));
  assert.deepEqual(pendingQueue(storage,'x').items,[{ref:'31',day:2}]);
  q.remove(1);assert.equal(raw,undefined);
  p.state='cancelled';assert.throws(()=>prepareEntry(room,p.ticket,3,q.items));
});
