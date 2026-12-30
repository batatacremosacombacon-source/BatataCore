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
