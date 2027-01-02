import test from 'node:test';
import assert from 'node:assert/strict';
import 'fake-indexeddb/auto';
import {PNG} from 'pngjs';
import jsQR from 'jsqr';
import {randomBytes,randomUUID} from 'node:crypto';
import {admissionCodes} from '../src/adapters/security/admission.js';
import {createApi} from '../src/adapters/http/api.js';
import {offlineWallet} from '../web/offline-store.js';

const signingKey=randomBytes(32).toString('hex');
const row={admission_id:randomUUID(),ticket:randomUUID(),event_id:randomUUID(),title:'Noite de testes',state:'confirmed',
  name:'Usuária do teste',email:'privado@example.test',starts_at:new Date(Date.now()+3600000).toISOString(),
  venue:'Teatro',city:'Curitiba',duration:45,sample:false};
test('assinatura separa ingresso, ambiente e evento e exige uma chave de produção',()=>{
  const codes=admissionCodes('live',signingKey);
  const code=codes.sign(row);
  assert.throws(()=>admissionCodes('live'));
  assert.throws(()=>codes.sign({...row,sample:true}));
  assert.equal(admissionCodes('live',signingKey).verify(row.event_id,code),row.admission_id);
  assert.throws(()=>codes.verify(randomUUID(),code));
  assert.throws(()=>admissionCodes('live',randomBytes(32).toString('hex')).verify(row.event_id,code));
  const bad=code.slice(0,32)+(code[32]==='x'?'y':'x')+code.slice(33);
  for(const invalid of [bad,row.ticket,'BC3:'+row.ticket,admissionCodes('local').sign(row),'BC3:SIM-abc','BC3:PRV-'+row.ticket]){
    assert.throws(()=>codes.verify(row.event_id,invalid));
  }
});
test('carteira autenticada, emissão e cópia offline entregam o mesmo QR sem credencial de consulta',async t=>{
  const service={register:async()=>row};
  const account={read:async()=>({connected:true,tickets:[row]})};
  const server=await createApi({phase:'live',signingKey,account,service,assets:false});
  t.after(()=>server.close());
  const result=await server.inject({url:'/api/v1/events/'+row.event_id+'/registrations',method:'POST',payload:{}});
  assert.equal(result.statusCode,201);
  const pass=result.json();
  const wallet=(await server.inject('/api/v1/wallet')).json();
  assert.equal(pass.entryCode,wallet.tickets[0].entryCode);
  assert.equal(pass.isDemo,false);
  assert.equal(pass.admission_id,undefined);
  await offlineWallet({tickets:[pass]});
  const {passes}=await offlineWallet();
  assert.equal(passes.length,1);
  const image=PNG.sync.read(Buffer.from(passes[0].qr.split(',')[1],'base64'));
  assert.equal(jsQR(new Uint8ClampedArray(image.data),image.width,image.height).data,pass.entryCode);
  for(const secret of [row.ticket,row.email,row.name,row.admission_id])assert.ok(!JSON.stringify(passes).includes(secret));
  for(const patch of [{state:'waiting'},{state:'cancelled'},{cancelled_at:'agora'},{isDemo:true},{checked_at:'agora'},{starts_at:'2020-01-01'}]){
    await offlineWallet({tickets:[pass]});
    assert.equal((await offlineWallet({tickets:[{...pass,...patch}]})).passes.length,0);
  }
  await offlineWallet({tickets:[pass]});
  assert.equal((await offlineWallet({enabled:false})).passes.length,0);
  assert.equal((await offlineWallet({tickets:[pass]})).passes.length,0);
  await offlineWallet({enabled:true,tickets:[pass]});
  assert.equal((await offlineWallet({clear:true})).passes.length,0);
});
