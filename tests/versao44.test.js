import test from 'node:test';
import assert from 'node:assert/strict';
import {currentLot,batchPrice} from '../src/core/eventos/lotes44.js';
import {dressed,guidance,tato} from '../web/tato.js';
import {simulate} from '../web/resultado.js';
import {profileLink} from '../web/colecao44.js';
import {examples} from '../web/exemplos.js';

test('virada inclusiva por hora ou quantidade, sem recuo nem salto',()=>{
  const at='2031-05-10T12:00:00-03:00',now=Date.parse(at);
  const t={name:'A',price:1200,capacity:4,batches:[{at,after:2,price:1500},{after:3,price:1900}]};
  assert.equal(batchPrice(t,0,1,now-1).batch,1);
  assert.equal(batchPrice(t,0,1,now).batch,2);
  assert.equal(batchPrice(t,2,1,now-1).batch,2);
  assert.equal(batchPrice(t,3,1,now-1).price,1900);
  assert.equal(currentLot(t,[{ticket_type:'A',batch:3,state:'cancelled'}],now-1).batch,3);
  assert.equal(currentLot(t,[{ticket_type:'B',batch:3}],now-1).batch,1);
  const future={...t,batches:[{after:2,price:1500},{after:3,price:1900}]};
  assert.equal(simulate({details:{ticket_types:[future]},passes:[]},{},100).lines[0].projected,5800);
});
test('cinco trajes distintos, estilo manual, perfis compartilhados e atalhos privados',()=>{
  const clothes=['sky','director','art','tech','show'].map(outfit=>dressed({studio:{outfit}}));
  assert.equal(new Set(clothes).size,5);
  assert.equal(dressed({cover:'luzes'}),clothes.at(-1));
  assert.equal(dressed({cover:'mare',studio:{outfit:'classic'}}),tato);
  assert.equal(new Set(examples.map(profileLink)).size,5);
  assert.equal(guidance('ao vivo','room',{private:'true'}).action,'live');
  assert.notEqual(guidance('ao vivo','room',{private:'false'}).action,'live');
  assert.equal(guidance('meu crachá','desk').action,'wallet44');
});
