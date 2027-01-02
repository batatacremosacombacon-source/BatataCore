import test from 'node:test';
import assert from 'node:assert/strict';
import {guidance,tato} from '../web/tato.js';
import {demo39} from '../web/cenario.js';
import {firstSeat,seatLabel,position,occupied,ticketTheme} from '../src/core/eventos/lugares.js';

test('fileiras grandes, setores e reserva na oficina de exemplo',()=>{
  const {data,act}=demo39(),type=data.details.ticket_types[0];
  assert.equal(seatLabel(type,105),'AA01');
  assert.equal(position(type,8),'Plateia · B04');
  assert.equal(ticketTheme(type,{}),'uva');
  assert.equal(firstSeat(type,occupied(type,data.passes)),7);
  const signup=(name,seat)=>act({action:'register',type:type.name,name,seat});
  assert.throws(()=>signup('Pessoa',3),/livre/);
  const {selected}=signup('Pessoa',7);
  signup('Outra',8);signup('Espera',null);
  assert.equal(data.passes.at(-1).state,'waiting');
  act({action:'cancel',ticket:selected});
  assert.equal(data.passes.at(-1).seat,7);
  assert.equal(data.passes.at(-1).state,'confirmed');
});
test('Tato usa números da edição e oferece atalhos de navegação',()=>{
  assert.match(tato,/cec0ff/);
  const stats={confirmed:12,present:8,pending:1,waiting:2,free:0,closed:'false'};
  assert.equal(guidance('Próximo passo','room',stats).action,'tickets');
  assert.equal(guidance('Próximo passo','room',{...stats,pending:0}).action,'door');
  assert.equal(guidance('Próximo passo','room',{...stats,closed:'true'}).action,'stats');
  assert.match(guidance('Quantas vagas?','room',stats).text,/12 confirmações, 8 presenças/);
  for(const [q,area,expected] of [['Ver mapa','room','map'],['Check-in','room','door'],
    ['Meus ingressos','room','tickets'],['Abrir avisos','room','news'],['Criar evento','desk','create'],
    ['Operação privada','desk','rooms'],['Ver prévia','editor','preview'],['Assentos','editor','lots']])
    assert.equal(guidance(q,area,stats).action,expected);
  assert.equal(guidance('Cancelar tudo','room',stats).action,'tickets');
  assert.equal(guidance('Ver mapa',''),null);
});

test('aplicativo instalável guarda apenas a orientação estática para falta de conexão',async()=>{
  const {readFileSync}=await import('node:fs');
  const {runInNewContext}=await import('node:vm');
  const {PNG}=await import('pngjs');
  const read=file=>readFileSync(new URL('../web/'+file,import.meta.url));
  const manifest=JSON.parse(read('manifest.webmanifest'));
  assert.equal(manifest.start_url,'/#painel');
  assert.equal(manifest.display,'standalone');
  assert.deepEqual(manifest.icons.map(i=>{
    const png=PNG.sync.read(read(i.src.slice(1)));
    assert.equal(i.sizes,png.width+'x'+png.height);
    return png.width;
  }),[192,512]);
  const origin='https://local.test';
  const events={},cached=[];
  const cache={addAll:files=>cached.push(...files),match:path=>cached.includes(path)?path:null};
  runInNewContext(read('sw.js').toString(),{self:{location:{origin},addEventListener:(k,f)=>{events[k]=f;}},
    URL,caches:{open:async()=>cache},fetch:async()=>{throw Error('offline');}});
  let wait;
  events.install({waitUntil:p=>{wait=p;}});await wait;
  assert.deepEqual(cached,['/offline.html','/offline.css','/offline.js','/offline-store.js','/assets/app192.png']);
  for(const f of cached)assert.ok(read(f.slice(1)).length);
  for(const [path,method] of [['/api/v1/admin/private','GET'],['/api/v1/admin/private','POST'],['/?code=ficticio','GET'],['/api/v1/wallet','GET']]){
    events.fetch({request:{url:origin+path,method,mode:'navigate'},respondWith:()=>assert.fail(path)});
  }
  events.fetch({request:{url:origin+'/',method:'GET',mode:'navigate'},respondWith:p=>{wait=p;}});
  assert.equal(await wait,'/offline.html');
});
