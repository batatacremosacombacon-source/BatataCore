// Operação privada no Chrome. Conta e evento existem apenas durante este processo.
import assert from 'node:assert/strict';
import {chromium} from 'playwright-core';
import {randomUUID} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {database,migrate} from '../src/adapters/postgres/connection.js';
import {postgres} from '../src/adapters/postgres/repository.js';
import {events} from '../src/core/eventos/servico.js';
import {createApi} from '../src/adapters/http/api.js';

const db=await database();
let browser,app,page;
const email='equipe@example.test',token=randomUUID();
const errors=[];
try{
  await migrate(db);
  await db.exec("INSERT INTO batata.organizations(slug,name) VALUES ('batatacore','Equipe local')");
  await db.query("INSERT INTO batata.memberships(email,org_id) SELECT $1,id FROM batata.organizations WHERE slug='batatacore'",[email]);
  await db.query("INSERT INTO batata.owner_access(email) VALUES($1)",[email]);
  const store=postgres(db);
  const service=events({store});
  const draft=await service.newDraft('batatacore',{title:'Oficina de fotografia',city:'Curitiba',category:'Oficina',cover:'orbita',
    venue:'Jardim das Ideias',duration:120,capacity:25,certificate:true,description:'Ensaio de operação no navegador.',
    ticketTypes:[{name:'Livre',capacity:20,gate:'Principal'},{name:'Apoio',capacity:5,gate:'Lateral'}],
    startsAt:new Date(Date.now()+3600000).toISOString()});
  const {id}=await service.startPrivate(email,{draft:draft.id,revision:draft.revision});
  const result=await service.privateAction(email,id,{revision:1,action:'register',type:'Livre',name:'Sol Exemplo'});
  app=await createApi({service,ownerCheck:store.owner,auth:{
    session:async()=>({token}),resolve:async key=>({role:key===token?'admin':'none',org:'batatacore',email})
  }});
  const origin=await app.listen({host:'127.0.0.1',port:0});
  browser=await chromium.launch({channel:process.env.BC_BROWSER||'chrome',headless:true});
  const context=await browser.newContext({viewport:{width:1320,height:930},locale:'pt-BR',reducedMotion:'reduce'});
  page=await context.newPage();
  page.setDefaultTimeout(25000);
  page.on('pageerror',e=>errors.push(e.message));
  page.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url());});
  const q=s=>page.locator(s),click=s=>q(s).click();
  async function check(name){
    await page.evaluate(()=>document.fonts.ready.then(()=>true));
    if(process.env.BC_SCREENSHOTS==='1')await page.screenshot({path:'.local/49-'+name+'.png',animations:'disabled'});
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'Rolagem horizontal em '+name);
  }
  await page.addInitScript(()=>localStorage.setItem('bc-tutorial46','seen'));
  await page.goto(origin+'/#painel');
  await q('main [name=email]').fill(email);await q('main [name=password]').fill('conta-local');
  await click('main form [type=submit]');
  await q('.edition49').first().waitFor();
  await check('painel');
  await q('#summary40 input').fill('fotografia');
  await click('.edition49 [data-tab=event]');
  await click('[data-view=design]');
  await q('#design49 [name=theme]').selectOption('uva');
  await q('#design49 [name=subtitle]').fill('Histórias em imagens');
  await q('#design49 [name=cover]').selectOption('mare');
  await click('#design49 [type=submit]');
  await q('#success39').filter({hasText:'Identidade'}).waitFor();
  await check('visual');
  await click('[data-view=event]');
  await q('#body39 h2').filter({hasText:'Histórias em imagens'}).waitFor();
  await click('[data-view=desk]');
  await q('#issue44 [name=kind]').selectOption('staff');
  await q('#issue44 [name=name]').fill('Cris Exemplo');
  await q('#issue44 [name=role]').fill('Produção');
  await click('#issue44 [type=submit]');
  await q('#shift49 [name=station]').fill('Acesso A');
  await click('#shift49 [type=submit]');
  await q('.shifts49 strong').waitFor();
  await page.setViewportSize({width:390,height:844});
  await check('equipe');
  const navigate=tab=>q('.switch45 select').selectOption(tab);
  await navigate('door');
  await q('#lane49').selectOption('1');
  await q('#gate39 input').fill('PRV-'+result.selected);
  await click('#gate39 button[type=submit]');
  await q('#gate39 .feedback').filter({hasText:'Outro posto'}).waitFor();
  await q('#lane49').selectOption('0');
  await click('#mode43');
  await context.setOffline(true);
  await click('.list39 button');
  await click('#gate39 button[type=submit]');
  await q('#receipt43').filter({hasText:'provisória'}).waitFor();
  await context.setOffline(false);
  await click('#sync43');
  await q('#receipt43').filter({hasText:'Entrada liberada'}).waitFor();
  await q('#count43').filter({hasText:'1 de 1'}).waitFor();
  await check('entrada');
  await navigate('stats');
  await q('#numbers49').filter({hasText:'1 pessoa presente'}).waitFor();
  await check('relatorio');
  const file=page.waitForEvent('download');
  await click('#csv49');
  const data=await readFile(await (await file).path(),'utf8');
  assert.ok(data.includes('Livre')&&!data.includes(result.selected)&&!data.includes('Sol Exemplo'));
  await click('#back39');
  await q('.edition49').first().waitFor();await check('mobile');
  await click('#first40');await q('#add39').waitFor();
  assert.deepEqual(errors,[]);
  console.log('4.9 · painel, identidade, equipe, posto incorreto, fila local, confirmação, indicadores e CSV verificados em 1320 e 390 px.');
}catch(e){
  if(page)console.log(errors,(await page.locator('main').innerText({timeout:2500}).catch(()=>'' )).slice(0,650));
  throw e;
}finally{
  await browser?.close();await app?.close();await db.close();
}
