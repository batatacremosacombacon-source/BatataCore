import test from 'node:test';
import assert from 'node:assert/strict';
import {answer} from '../web/assistant.js';

const agenda=[
  {id:'abc',title:'Design na Prática',category:'Oficina',city:'Belo Horizonte, MG',venue:'Sala Azul',starts_at:'2027-01-01T17:00:00Z',available:1},
  {id:'def',title:'Café com Código',category:'Encontro',city:'Ipatinga, MG',venue:'Sala 2',starts_at:'2027-02-01T17:00:00Z',available:0}
];

test('agenda com cidade abreviada e contexto de horário',()=>{
  const first=answer('Oficina em BH?',agenda);
  assert.equal(first.lastId,'abc');
  assert.match(first.text,/Resta uma vaga/);
  assert.match(answer('E o horário?',agenda,first.lastId).text,/14:00/);
  assert.match(answer('cafe com codigo',agenda).text,/lista de espera/);
});
test('ajuda diferencia QR, desistência, validação e proposta',()=>{
  const route=q=>answer(q,agenda).links[0].href;
  assert.equal(route('QR Code'),'#ingresso');
  assert.equal(route('Quero cancelar'),'#ingresso');
  assert.equal(route('validar certificado'),'#validar');
  assert.equal(route('Como organizar?'),'#organizar');
  assert.equal(route('programação'),'#evento/abc');
});

import {classify,converse} from '../web/conversa.js';
test('assistente próprio mantém o formato e recalcula a proposta',()=>{
  const state={};
  assert.equal(classify('Esqueci minha senha'),'password');
  assert.equal(converse('Como planejar minha primeira oficina para 20 pessoas?',state).links[0].href,'#organizar/oficina-20');
  assert.match(converse('E para 40?',state).text,/8 grupos/);
  assert.equal(converse('Tem oficina em BH?',{}),undefined);
  const offer=converse('Quanto custa organizar 6 edições?',state);
  assert.match(offer.text,/234/);assert.equal(offer.links[0].href,'#organizar/serie-6');
  assert.equal(converse('Valor de 3 datas com apoio',{}).links[0].href,'#organizar/parceria-3');
});

test('modo de pré-lançamento orienta o ensaio e o simulador',()=>{
  assert.equal(answer('Já posso me inscrever?',[],null,true).links[0].href,'#ensaio');
  assert.equal(answer('Como contratar o plano?',[],null,true).links[0].href,'#planos');
  assert.equal(converse('Quanto custa organizar 6 edições?',{},true).links[0].label,'Simular meu evento');
});
