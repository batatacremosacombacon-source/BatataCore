// Teste de ponta a ponta em loopback. Banco em memória e perfil de navegador descartável.
import assert from 'node:assert/strict';
import {randomBytes} from 'node:crypto';
import {chromium} from 'playwright-core';
import {database,migrate} from '../src/adapters/postgres/connection.js';
import {postgres} from '../src/adapters/postgres/repository.js';
import {events} from '../src/core/eventos/servico.js';
import {createApi} from '../src/adapters/http/api.js';

const db=await database();
let browser,app;
try{
  await migrate(db);
  await db.exec("INSERT INTO batata.organizations(slug,name) VALUES ('ensaio','Equipe local')");
  const service=events({store:postgres(db)});
  const event=await service.publish('ensaio',{title:'Oficina de leitura',city:'Curitiba',category:'Oficina',
    venue:'Biblioteca',duration:60,capacity:1,description:'Atividade de integração em ambiente descartável.',
    startsAt:new Date(Date.now()+3600000).toISOString()});
  let requests=0;
  app=await createApi({phase:'live',service,signingKey:randomBytes(32).toString('hex'),
    assistant:async()=>{requests++;return {text:'Uma resposta de teste.'};}});
  const origin=await app.listen({host:'127.0.0.1',port:0});
  browser=await chromium.launch({channel:process.env.BC_BROWSER||'chrome',headless:true});
  const context=await browser.newContext({viewport:{width:390,height:844},locale:'pt-BR',reducedMotion:'reduce'});
  const page=await context.newPage();
  page.setDefaultTimeout(12000);
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url());});
  await page.goto(origin+'/evento/'+event.id);
  await page.locator('#book').waitFor();
  await page.evaluate(()=>navigator.serviceWorker.ready.then(()=>true));
  await page.locator('#help').click();
  await page.locator('#allowAI').check();
  for(const text of ['Meu QR Code','Próximos eventos','Certificado','123.456.789-00']){
    await page.locator('#ask input').fill(text);
    await page.locator('#ask button').click();
    await page.locator('#ask button:enabled').waitFor();
  }
  assert.equal(requests,0);
  await page.keyboard.press('Escape');
  await page.locator('#book [name=name]').fill('Pessoa Fictícia');
  await page.locator('#book [name=email]').fill('ficticio@example.test');
  await page.locator('#book [name=consent]').check();
  await page.locator('#book button[type=submit]').click();
  const qr=await page.locator('#pass img.qr').getAttribute('src');
  assert.match(qr,/^data:image\/png/);
  await page.locator('#passOffline button:enabled').waitFor();
  await page.getByText(/QR salvo neste aparelho/).waitFor();
  await context.setOffline(true);
  await page.goto(origin+'/#carteira');
  const saved=page.locator('#passes article img');
  assert.equal(await saved.getAttribute('src'),qr);
  await saved.evaluate(img=>img.decode());
  assert.equal(await saved.evaluate(img=>img.naturalWidth>0),true);
  const cold=await context.newPage();
  await cold.goto(origin+'/#carteira');
  assert.equal(await cold.locator('#passes article img').getAttribute('src'),qr);
  await cold.close();
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await page.locator('#clear').click();
  await page.locator('#passes article').waitFor({state:'detached'});
  await page.reload();
  await page.getByText(/Não há ingressos salvos/).waitFor();
  assert.deepEqual(errors,[]);
  console.log('Celular 390 px · página pública, Tato local, inscrição, QR sem rede e exclusão após recarga verificados.');
}finally{
  await browser?.close();
  await app?.close();
  await db.close();
}
