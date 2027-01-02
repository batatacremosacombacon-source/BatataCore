import test from 'node:test';
import assert from 'node:assert/strict';
import {allowCheckIn,reservation} from '../src/core/ingressos/portaria.js';
import {requireCertificate} from '../src/core/certificados/regras.js';
import {quote,selling} from '../src/core/pagamentos/regras.js';
import {sensitive,localOnly} from '../src/core/assistente-tato/privacidade.js';

const now=new Date('2030-02-10T14:00:00Z');
const event={starts_at:'2030-02-10T15:00:00Z',capacity:2,published:true,duration:60};
test('última vaga, espera e janela de vendas usam o relógio do caso de uso',()=>{
  assert.equal(reservation(event,1,now),'confirmed');
  assert.equal(reservation(event,2,now),'waiting');
  assert.equal(reservation(event,3,now),'waiting');
  assert.throws(()=>reservation({...event,published:false},0,now));
  assert.throws(()=>reservation(event,0,new Date(event.starts_at)));
  assert.throws(()=>selling({closes:now.toISOString()},now));
  assert.throws(()=>selling({opens:event.starts_at},now));
  assert.equal(quote({price:1001},[{code:'TATO',percent:10}],'tato').cents,901);
  assert.throws(()=>quote({price:1001},[],'TATO'));
});
test('somente uma vaga confirmada, dentro da janela e sem presença permite entrada',()=>{
  const row={...event,state:'confirmed'};
  assert.doesNotThrow(()=>allowCheckIn(row,now,false));
  for(const state of ['waiting','cancelled','pending'])assert.throws(()=>allowCheckIn({...row,state},now,false));
  assert.throws(()=>allowCheckIn({...row,checked_at:now},now,false));
  assert.throws(()=>allowCheckIn(row,new Date('2030-02-11'),false));
  const issued={...row,certificate:true,checked_at:now,cert_code:'teste'};
  assert.doesNotThrow(()=>requireCertificate(issued));
  for(const change of [{checked_at:null},{certificate:false},{state:'cancelled'},{cert_code:null},{cancelled_at:now}]){
    assert.throws(()=>requireCertificate({...issued,...change}));
  }
});
test('Tato mantém atalhos, códigos de ingresso e dados pessoais no aparelho',()=>{
  for(const q of ['Próximos eventos','Meu QR Code','Certificado','Como ver meu ingresso?'])assert.ok(localOnly(q));
  for(const input of ['123.456.789-01','123 456 789 01','１２３４５６７８９０１','a@b.test','a ＠ b.com','123\u200b45678901',
    'senha: 1234','BC3:SIM-abc','00000000-0000-0000-0000-000000000000']){
    assert.ok(sensitive(input),input);
    assert.ok(localOnly(input),input);
  }
  assert.equal(localOnly('Como organizar uma roda de conversa acessível?'),false);
});
