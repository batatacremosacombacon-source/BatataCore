import test from 'node:test';
import assert from 'node:assert/strict';
import {defaultPlan,businessCase,validPlan} from '../src/core/planos/negocio45.js';
import {calendarSeries} from '../web/evento.js';
import {datesForPass} from '../src/core/eventos/programa45.js';
import {simulate} from '../web/resultado.js';
import {qrValue} from '../web/leitor45.js';
import {rehearsalSteps} from '../web/ensaio45.js';
import {guidance} from '../web/tato.js';

const sample={id:'abcd',details:{title:'Mostra de verão',starts_at:'2031-02-02T19:00:00Z',duration:360,
  page:{festival:'sol43'},venue:'Lago, parque',city:'São Paulo',ticket_types:[
    {name:'Pista',capacity:30},{name:'Paga',capacity:4,price:5000,batches:[{after:2,price:7500},{after:3,price:9900}]}]},
  passes:[{name:'Pessoa reservada',ticket:'PRV-secret',state:'confirmed',ticket_type:'Paga',cents:4500,ref:'1'},
    {state:'pending',ticket_type:'Paga',cents:5000},{state:'cancelled',ticket_type:'Paga',cents:5000}],
  roster:[],budget:{unit:50,venue:12000,fee:250}};
test('receita preserva descontos, virada, taxa, patrocínio e plano por edição em todas as metas',()=>{
  const input={...defaultPlan,plan:'serie',editions:6,sponsor:4000,target:100};
  assert.ok(validPlan(input));
  const report=businessCase(sample,input);
  assert.equal(report.price,23400);assert.equal(report.unit,3900);
  assert.equal(report.goal.revenue,4500+5000+2*9900);
  for(const scenario of report.scenarios){
    const other=simulate(sample,sample.budget,scenario.percent).forecast;
    assert.equal(scenario.count,other.count);
    assert.equal(scenario.revenue,other.gross);
    assert.equal(scenario.profit,other.profit+4000-3900);
  }
  assert.equal(report.series,report.goal.profit*6);
  assert.equal(report.balance.percent,report.scenarios.find(s=>s.profit>=0).percent);
});
test('equilíbrio inexistente, apoio mínimo e valores fora dos limites',()=>{
  const report=businessCase({...sample,budget:{venue:100000}},defaultPlan);
  assert.equal(report.balance,null);assert.equal(report.needed,100000-report.goal.revenue);
  assert.throws(()=>businessCase(sample,{...defaultPlan,editions:2}));
  for(const patch of [{sponsor:Infinity},{target:101},{plan:'__proto__'},{editions:0}])assert.ok(!validPlan({...defaultPlan,...patch}));
  const onlyFree={details:{ticket_types:[{name:'Livre',capacity:50}]},passes:[],budget:{unit:20}};
  const r=businessCase(onlyFree,defaultPlan);
  assert.equal(r.balance.percent,0);assert.ok(r.goal.profit<0);
});
test('agenda exporta datas e palcos sem nome, código do ingresso ou quebras de calendário injetadas',()=>{
  const events=datesForPass(sample),ics=calendarSeries(events);
  assert.equal(events.length,3);
  assert.equal(ics.match(/BEGIN:VEVENT/g).length,3);
  assert.match(ics,/DTSTART:20310204T190000Z/);
  const acts=datesForPass(sample,['2-3','0-0']);
  assert.equal(acts[0].starts_at,'2031-02-02T19:00:00.000Z');
  assert.equal(acts[1].starts_at,'2031-02-04T20:30:00.000Z');
  assert.equal(acts[1].duration,75);
  assert.ok(acts[0].venue.includes('Palco Sol'));
  const personal=calendarSeries([...acts,{...events[0],title:'Texto\r\nBEGIN:VEVENT'}]);
  assert.equal(personal.match(/\r\nBEGIN:VEVENT/g).length,3);
  assert.doesNotMatch(personal,/PRV-secret|Pessoa reservada/);
  for(const line of personal.split('\r\n'))assert.ok(Buffer.byteLength(line)<=75);
});
test('leitura de imagem aceita somente o QR da função correspondente e rejeita conteúdo estranho',()=>{
  const decode=(data,kind)=>qrValue(()=>({data}),{data:[],width:40,height:40},kind);
  const code='BC3:PRV-11111111-1234-1234-1234-111111111111';
  assert.equal(decode(code,'PRV'),code);assert.throws(()=>decode(code,'STAFF'));
  assert.throws(()=>decode(code.replace('PRV','STAFF'),'PRV'));
  assert.throws(()=>decode('https://example.org','PRV'));
  assert.throws(()=>decode('BC3:PRV-','PRV'));
});
test('ensaio recalcula as etapas quando o ingresso sai da lista e Tato limita os atalhos ao proprietário',()=>{
  const verified=new Set(['1']);
  assert.equal(rehearsalSteps(sample,verified).filter(i=>i.done).length,2);
  assert.ok(!rehearsalSteps({...sample,passes:[]},verified).some(i=>i.done));
  for(const [q,key] of [['proposta','business'],['ensaio geral','rehearsal']]){
    assert.equal(guidance(q,'room',{private:'true'}).action,key);
    assert.notEqual(guidance(q,'room',{private:'false'}).action,key);
  }
});
