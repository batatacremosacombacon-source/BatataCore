import test from 'node:test';
import assert from 'node:assert/strict';
import {event47,suggestions,schedule47,clock47,reserve47,admit47,inspect47,canCertify} from '../src/core/ensaios/laboratorio47.js';
import {year47,journey47,region47} from '../web/viagens47.js';
import {insights47} from '../web/inteligencia47.js';
import {guidance} from '../web/tato.js';
import {borders} from '../web/brasil47.js';
const e={title:'Encontro local',organizer:'Estúdio',venue:'Praça',city:'Belém, PA',duration:90,capacity:1,cover:'mare',certificate:false,starts_at:'2027-01-03T23:00'};
test('4.7 · cronograma contínuo, pausas, horários e duração total',()=>{
  assert.equal(clock47(event47(e),e.duration),'00:30 (+1 dia)');
  for(const duration of [1,14,15,90,1440]){
    const blocks=schedule47({...e,duration},suggestions(duration));
    assert.equal(blocks.at(-1).end,duration);
    assert.ok(blocks.every((b,i)=>b.start===(blocks[i-1]?.end||0)));
  }
  assert.throws(()=>event47({...e,starts_at:'2027-02-31T10:00'}));
  assert.throws(()=>event47({...e,duration:0}));
  assert.throws(()=>schedule47(e,[{title:'Recepção',minutes:20}]),/70 min/);
  assert.throws(()=>schedule47(e,[{title:'Palco',minutes:125}]),/35 min/);
});
test('4.7 · o scanner não libera códigos estranhos, lotação ou entrada repetida',()=>{
  const people=[],ticket={name:'Ana',code:'SIM-0011223344556677'};
  reserve47(e,people,ticket);
  assert.throws(()=>reserve47(e,people,ticket),/vagas/);
  assert.throws(()=>inspect47(people,'BC3:PRV-123'));
  assert.equal(inspect47(people,ticket.code).entered,false);
  assert.equal(canCertify({...e,certificate:true},people[0]),false);
  const p=admit47(people,ticket.code.toLowerCase());
  assert.equal(canCertify(e,p),false);
  assert.throws(()=>admit47(people,ticket.code));
});
test('4.7 · mapa local, coleções, evolução e virada anual em Brasília',()=>{
  assert.equal(Object.keys(borders).length,27);
  assert.equal(region47('Belém, PA'),'PA');assert.equal(region47('Olinda/pe'),'PE');
  assert.equal(region47('Outra cidade'),'');assert.equal(region47('X, ZZ'),'');
  const v={state:'confirmed',checked_at:'ok',starts_at:'2027-01-01T01:00Z',category:'Oficina',city:'Belém, PA'};
  const trips=[v,{...v,checked_at:null},{...v,state:'cancelled'},{...v,starts_at:'2027-02-01T03:00Z',has_photo:true,certificate:true,category:' oficina '}];
  const a=journey47(trips);
  assert.deepEqual(a.years,['2027','2026']);assert.equal(a.points,35);assert.equal(a.level,3);
  assert.equal(a.themes.length,1);assert.equal(a.themes[0].items.length,2);
  assert.equal(year47(trips,'2026').visits.length,1);
  assert.equal(year47(trips,'2027').memories.length,1);
  assert.equal(journey47([]).level,1);
});
test('4.7 · inteligência pondera vagas e não conta falta em evento futuro',()=>{
  const a={capacity:10,confirmed:6,present:3,waiting:0,gross:'200',closed:true,starts_at:'2026-01-01',duration:90};
  const b={...a,capacity:30,confirmed:4,closed:false,starts_at:'2028-01-01',waiting:2,present:0};
  const m=insights47([a,b],'all',Date.parse('2027-01-01'));
  assert.deepEqual(m.kpi,{occupancy:'25%',turnout:'50%',gross:400,waiting:2});
  assert.equal(m.priorities[0].tab,'live');
  assert.equal(insights47([a,b],'open',Date.parse('2027-01-01')).kpi.turnout,'—');
  assert.equal(insights47([a,b],'closed').priorities.length,1);
  assert.equal(insights47([]).kpi.occupancy,'—');
  assert.equal(guidance('Simulador','desk').action,'simulator47');
  assert.match(guidance('Scanner','simulation').text,/entrada/);
});
