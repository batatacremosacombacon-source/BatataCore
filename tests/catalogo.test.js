import assert from 'node:assert/strict';
import test from 'node:test';
import {randomBytes,randomUUID} from 'node:crypto';
import {createApi} from '../src/adapters/http/api.js';
import {guide} from '../src/adapters/ai/assistant.js';

const origin='https://catalogo.example.test';
const event={id:randomUUID(),title:'Poesia & Música',description:'Uma roda </script><b>especial</b> $&',
  duration:75,venue:'Pátio',city:'Cuiabá',category:'Oficina',organizer:'Coletivo',starts_at:'2099-05-01T01:00:00.000Z',
  sample:false,media:'padrao',cover:'comunidade',has_banner:true,revision:2,secret:'nunca enviar'};
const privateRows=[{sample:true},{published:false},{cancelled_at:'ontem'},{starts_at:'2000-01-01'}]
  .map(row=>({...event,...row,id:randomUUID(),title:'Restrito'}));
test('HTML público inclui agenda, imagem e horário de Brasília sem executar JavaScript',async t=>{
  const service={list:async()=>[event,...privateRows]};
  const api=await createApi({service,phase:'live',origin,signingKey:randomBytes(32).toString('hex')});
  t.after(()=>api.close());
  const list=await api.inject('/eventos');
  assert.equal(list.statusCode,200);
  assert.ok(list.body.includes('href="/evento/'+event.id+'"'));
  assert.doesNotMatch(list.body,/Restrito|Buscando eventos/);
  const page=await api.inject('/evento/'+event.id);
  assert.equal(page.statusCode,200);
  assert.match(page.headers['content-type'],/^text\/html/);
  assert.match(page.body,/<title>Poesia &amp; Música · BatataCore<\/title>/);
  assert.match(page.body,/30 de abril de 2099.*22:00/);
  assert.ok(page.body.includes('property="og:image" content="'+origin+'/api/v1/events/'+event.id+'/banner?v=2"'));
  assert.ok(page.body.includes('rel="canonical" href="'+origin+'/evento/'+event.id+'"'));
  assert.doesNotMatch(page.body,/nunca enviar|<b>especial|noindex/);
  const data=JSON.parse(page.body.match(/<script type="application\/ld\+json">(.+?)<\/script>/)[1]);
  assert.equal(data.description,event.description);
  assert.equal(data.endDate,'2099-05-01T02:15:00.000Z');
  for(const row of privateRows)assert.equal((await api.inject('/api/v1/public/'+row.id)).statusCode,404);
  assert.equal((await api.inject('/src/core/validacao.js')).statusCode,404);
  assert.equal((await api.inject('/src/core/planos/precos.js')).statusCode,200);
});
test('prévia e modo exclusivo exibem exemplos sem indexação nem consulta a dados reais',async t=>{
  let count=0;
  for(const preview of [true,false]){
    const api=await createApi({origin,preview,ownerCheck:async()=>true,assets:false,service:{list:async()=>{count++;return [event];}}});
    t.after(()=>api.close());
    const page=await api.inject('/api/v1/public/exemplo-orbita');
    assert.equal(page.statusCode,200);
    assert.match(page.body,/Noite de telescópios/);
    assert.match(page.body,/noindex/);
    assert.doesNotMatch(page.body,/application\/ld\+json/);
    assert.equal((await api.inject('/api/v1/public/'+event.id)).statusCode,404);
    assert.equal((await api.inject({url:'/api/v1/public',method:'POST',payload:{}})).statusCode,404);
  }
  assert.equal(count,0);
});
test('atalhos e CPF não acionam o provedor e a conversa exportada exclui dados sensíveis',async t=>{
  const sent=[];
  const assistant=guide({credential:async()=>'test',send:async(url,{body})=>{
    sent.push(body);
    return Response.json({choices:[{message:{content:'Organize uma oficina.'}}]});
  }});
  const server=await createApi({origin,assistant,service:{list:async()=>[event,{...event,title:'a@example.test'}]},assets:false});
  t.after(()=>server.close());
  const ask=question=>server.inject({url:'/api/v1/assistant',method:'POST',
    payload:{question,context:[{text:'contato@example.test'},{text:'123.456.789-00'},{text:'Tema cultural'}]}});
  for(const q of ['Meu QR Code','Próximos eventos','Certificado','CPF 123.456.789-00','eu@example.test']){
    assert.deepEqual((await ask(q)).json(),{local:true});
  }
  assert.equal(sent.length,0);
  assert.equal((await ask('Como conduzir uma roda de leitura?')).statusCode,200);
  assert.equal(sent.length,1);
  assert.match(sent[0],/Tema cultural/);
  assert.doesNotMatch(sent[0],/example.test|123.456.789|nunca enviar/);
});
