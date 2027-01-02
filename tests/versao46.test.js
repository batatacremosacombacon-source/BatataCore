import test from 'node:test';
import assert from 'node:assert/strict';
import {achievements} from '../src/core/ingressos/conquistas46.js';
import {dressed,guidance} from '../web/tato.js';

const visit={state:'confirmed',city:'Belo Horizonte',checked_at:'2027-01-01',festival:'sol43',days:[1,2]};
test('4.6 · ingresso, espera e pagamento sem entrada não dão carimbos',()=>{
  const a=achievements([{...visit,checked_at:null},...['waiting','pending','cancelled'].map(state=>({...visit,state,certificate:true,keepsake:'x'}))]);
  assert.equal(a.earned,0);assert.deepEqual(a.cities,[]);assert.deepEqual(a.memories,[]);
  assert.deepEqual(Object.keys(a.outfits),['classic']);assert.equal(a.colors.aurora,undefined);
});
test('4.6 · cidades únicas, medalhas, fotos e figurinos acompanham presenças',()=>{
  const a=achievements([visit,{...visit,city:' Belo  Horizonte ',certificate:true}]);
  assert.equal(a.cities.length,1);assert.equal(a.earned,2);
  assert.equal(a.outfits.explorer,'Explorador');assert.equal(a.outfits.maestro,undefined);
  const b=achievements([...a.visits,{...visit,city:'Recife',has_photo:true}]);
  assert.equal(b.cities.length,2);assert.equal(b.earned,5);assert.equal(b.colors.aurora,'Aurora');
  for(const outfit of ['explorer','maestro','royal']){
    assert.ok(b.outfits[outfit]);assert.ok(dressed({studio:{outfit}}).includes('data-costume="'+outfit+'"'));
  }
});
test('4.6 · maratona exige três dias distintos em uma edição',()=>{
  const a=achievements([visit,{...visit,days:[2,3]}, {...visit,days:[1,2,2]}]);
  assert.equal(a.outfits.maestro,undefined);
  const b=achievements([{...visit,days:[3,1,2]}]);
  assert.equal(b.earned,2);assert.equal(b.outfits.maestro,'Maestro');
});
test('4.6 · o Tato sugere atalhos do painel',()=>{
  for(const q of ['Como usar o BatataPass?', 'Onde estão as memórias?', 'Minhas medalhas'])assert.equal(guidance(q,'desk').action,'passport46');
  assert.equal(guidance('Por onde começo?','desk').action,'tour46');
});
