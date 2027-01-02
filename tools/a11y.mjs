// Host de testes independente, com dados descartáveis em memória.
import {readFile} from 'node:fs/promises';
import {commerce} from '../src/core/pagamentos/servico.js';
import {wallet} from '../src/adapters/security/wallet.js';
import {walletStore} from '../src/adapters/postgres/wallet.js';
import {database,migrate} from '../src/adapters/postgres/connection.js';
import {postgres} from '../src/adapters/postgres/repository.js';
import {events} from '../src/core/eventos/servico.js';
import {createApi} from '../src/adapters/http/api.js';

const db=await database();
await migrate(db,true);
await db.exec("INSERT INTO batata.organizations(slug,name) VALUES ('batatacore','Equipe local') ON CONFLICT DO NOTHING");
const account=wallet(walletStore(db));
const store=postgres(db),payments=new Map();
const checkout=commerce(store,{
  merchant:()=> 'local',
  async create(order){
    const id=String(payments.size+1);
    const remote={id,external_reference:order.id,collector_id:'local',currency_id:'BRL',
      payment_method_id:'pix',transaction_amount:order.cents/100,status:'pending',
      point_of_interaction:{transaction_data:{qr_code:'000201-TESTE-SEM-VALOR'}}};
    payments.set(id,remote);
    return remote;
  },
  async get(org,id){return payments.get(id);}
});
const service=events({store,demo:true,checkout});
const origin='http://127.0.0.1:3418';
// Queda de serviço reproduzível para verificar o reenvio da fila da portaria.
if(process.env.BC_PRIVATE_TEST==='1'&&process.env.BC_GATE_FAILURE==='1'){
  const admit=service.privateGate;
  service.privateGate=async()=>{
    service.privateGate=admit;
    const error=new Error('Falha temporária de ensaio');
    error.statusCode=503;
    throw error;
  };
}
// Autenticação de teste exclusiva do servidor descartável em loopback.
const testEmail='dono@example.org';
const testAccess=process.env.BC_PRIVATE_TEST==='1'?{
  ownerCheck:async email=>email===testEmail,
  auth:{
    async session({email,password}){
      if(email!==testEmail||password!=='oficina-interna-39')throw Error('Conta de demonstração');
      return {token:'interno'};
    },
    async resolve(key){return {role:key==='interno'?'admin':'none',org:'batatacore',email:testEmail};},
    async logout(){return {ok:true};}
  }
}:{};
if(testAccess.auth){
  await db.query("INSERT INTO batata.memberships(email,org_id) SELECT $1,id FROM batata.organizations WHERE slug='batatacore'",[testEmail]);
  await db.query("INSERT INTO batata.owner_access(email) VALUES($1)",[testEmail]);
}
const server=await createApi({...testAccess,service,phase:'rehearsal',demo:true,origin,account,checkout,google:{ready:async()=>false},organizers:{batatacore:'ensaio-local-central-36-'.repeat(2),estudio:'ensaio-local-estudio-35-'.repeat(2)}});
// Massa descartável em memória. O servidor não tem remetente, conta externa nem conexão de produção.
const person={name:'Joana Exemplo',email:'joana@example.org',consent:true};
await service.request({...person,type:'Oficina particular',size:50,plan:'serie',frequency:6});
const [request]=await service.inbox('batatacore');
await service.stage('batatacore',request.id,'fechada',23400);
const [one,two]=await service.list();
const first=await service.register(one.id,person);
await service.register(two.id,person);
await service.checkIn('estudio',one.id,first.admission_id);
await db.query("UPDATE batata.events SET starts_at=now()-interval '2 days' WHERE id=$1",[one.id]);
await db.query("INSERT INTO batata.notices(registration_id,kind) SELECT id,CASE WHEN checked_at IS NULL THEN 'booking' ELSE 'certificate' END FROM batata.registrations");
const privateEvent=await service.publish('estudio',{title:'Oficina privada de cerâmica',city:'Ipatinga',category:'Oficina',
  venue:'Ateliê local',startsAt:new Date(Date.now()+86400000*2).toISOString(),duration:60,capacity:20,
  description:'Atividade de teste local. O QR não permite transferência de dinheiro.',
  ticketTypes:[{name:'Lote inicial',price:2000,capacity:20}],coupons:[{code:'VILA10',percent:10}]});
server.get('/ensaio-pix',async(req,res)=>res.redirect('/verificar#evento/'+privateEvent.id));
server.get('/ensaio-carteira',async(req,res)=>{
  await account.request(person);
  const [message]=await account.mail(1);
  const session=await account.confirm({...person,code:message.body.match(/\b\d{8}\b/)[0]});
  return res.header('Set-Cookie','bcwallet='+session+'; HttpOnly; SameSite=Strict; Path=/').redirect('/verificar#carteira');
});
const read=path=>readFile(new URL(path,import.meta.url),'utf8');
server.get('/verificar',async(req,res)=>res.type('text/html').send((await read('../web/index.html'))
  .replace('</body>','<script src="/axe.js"></script><script src="/audit.js"></script></body>')));
server.get('/axe.js',async(req,res)=>res.type('application/javascript').send(await read('../node_modules/axe-core/axe.min.js')));
server.get('/audit.js',async(req,res)=>res.type('application/javascript').send(await read('./audit.js')));
server.get('/verificar-capa',async(req,res)=>res.type('text/html').send(
  '<!doctype html><html lang="pt-BR"><meta charset="utf-8"><title>Teste de capa</title><h1>Recorte do editor</h1><output>Carregando…</output><script type="module" src="/capa-teste.js"></script></html>'));
server.get('/capa-teste.js',async(req,res)=>res.type('application/javascript').send(await read('./capa-teste.js')));
await server.listen({host:'127.0.0.1',port:3418});
console.log('Acessibilidade em http://127.0.0.1:3418/verificar');
