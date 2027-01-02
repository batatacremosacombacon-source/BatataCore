import test,{after} from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {database,migrate} from '../src/adapters/postgres/connection.js';
import {postgres} from '../src/adapters/postgres/repository.js';
import {events} from '../src/core/eventos/servico.js';
import {supabaseAuth} from '../src/adapters/http/auth.js';
import {createApi} from '../src/adapters/http/api.js';

const db=await database();
await migrate(db,true);
const store=postgres(db);
const service=events({store});
const origin='https://exemplo.test';
const id=randomUUID();
const email='convite@example.test';
await db.query("INSERT INTO batata.memberships(email,org_id) SELECT $1,id FROM batata.organizations WHERE slug='estudio'",[email]);

let user={email,id};
const auth=supabaseAuth({store,origin,key:'teste',url:origin,send:async(url,options)=>{
  if(url.pathname.endsWith('/user')){
    if(options.headers.Authorization!=='Bearer teste') return new Response(null,{status:401});
    return Response.json(user);
  }
  if(url.pathname.endsWith('/token')) return Response.json({access_token:'teste',refresh_token:'privado'});
  throw Error('URL inesperada');
}});
const api=await createApi({phase:'local',service,origin,auth,assets:false});
const preview=await createApi({service,origin,auth,preview:true,assets:false});
after(async()=>{await api.close();await preview.close();await db.close();});
const get=(app,path,token)=>app.inject({url:'/api/v1/'+path,headers:token?{authorization:'Bearer '+token}:{}});
const post=(app,path,payload)=>app.inject({url:'/api/v1/'+path,method:'POST',payload,headers:{origin}});

test('a prévia expõe a agenda e bloqueia gravações e o painel',async()=>{
  assert.equal((await get(preview,'events')).statusCode,200);
  assert.equal((await post(preview,'requests',{})).statusCode,403);
  assert.equal((await get(preview,'admin/events','teste')).statusCode,403);
  assert.equal((await get(api,'config')).json().individual,true);
  const sample=(await service.list())[0];
  assert.equal((await post(api,'events/'+sample.id+'/registrations',{email,name:'Teste',consent:true})).statusCode,409);
});
test('conta exige convite e confirmação, vincula o ID e respeita revogação',async()=>{
  assert.equal((await get(api,'admin/events')).statusCode,401);
  assert.equal((await get(api,'admin/events','invalido')).statusCode,401);
  assert.equal((await get(api,'admin/events','teste')).statusCode,403);
  user.email_confirmed_at=new Date().toISOString();
  user.email='outro@example.test';
  assert.equal((await get(api,'admin/events','teste')).statusCode,403);
  user.email=email;
  const result=await post(api,'login',{email,password:'senha-de-teste'});
  assert.deepEqual(result.json(),{token:'teste',inbox:false});
  assert.equal((await get(api,'admin/events','teste')).json().length,2);
  assert.equal((await get(api,'admin/requests','teste')).statusCode,403);
  user.id=randomUUID();
  assert.equal((await get(api,'admin/events','teste')).statusCode,403);
  user.id=id;
  await db.query('UPDATE batata.memberships SET enabled=false');
  assert.equal((await get(api,'admin/events','teste')).statusCode,403);
});
