// Use um PostgreSQL de teste isolado, sem o esquema batata.
import assert from 'node:assert/strict';
import {database,migrate} from '../src/adapters/postgres/connection.js';
import {postgres} from '../src/adapters/postgres/repository.js';
import {randomBytes} from 'node:crypto';
import {createApi} from '../src/adapters/http/api.js';
import {events} from '../src/core/eventos/servico.js';
const url=process.env.BC_TEST_DATABASE_URL;
if(!url || new URL(url).hostname!=='127.0.0.1' || new URL(url).pathname!=='/batatacore_test')
  throw new Error('Use o banco local descartável batatacore_test.');
const db=await database({url});
try{
  const {rows}=await db.query("SELECT current_setting('server_version') version,to_regnamespace('batata') AS previous");
  assert.equal(rows[0].previous,null,'Escolha uma base de teste vazia.');
  await migrate(db,true);
  const store=postgres(db);
  const service=events({store,demo:true});
  const ev=(await service.list())[0];
  await db.query('UPDATE batata.events SET capacity=3 WHERE id=$1',[ev.id]);
  const registrations=await Promise.all(Array.from({length:30},(_,i)=>service.register(ev.id,{
    name:'Pessoa fictícia '+i,email:'teste'+i+'@example.com',consent:true
  })));
  const confirmed=registrations.filter(t=>t.state==='confirmed');
  assert.equal(confirmed.length,3);
  assert.equal(registrations.filter(t=>t.state==='waiting').length,27);
  const [next]=await db.query("SELECT ticket FROM batata.registrations WHERE state='waiting' ORDER BY created_at,id LIMIT 1").then(r=>r.rows);
  await service.cancel(confirmed[0].ticket);
  assert.equal((await service.ticket(next.ticket)).state,'confirmed');
  assert.equal((await service.list())[0].available,0);
  const key=randomBytes(32).toString('hex');
  const app=await createApi({phase:'local',service,organizers:{estudio:key},assets:false});
  try{
    const read=await app.inject({url:'/api/v1/tickets/read',method:'POST',payload:{ticket:next.ticket}});
    const {entryCode}=read.json();
    assert.match(entryCode,/^BC3:S1\./);
    const checkins=await Promise.all(Array.from({length:10},()=>app.inject({
      method:'POST',url:'/api/v1/admin/events/'+ev.id+'/checkin',
      headers:{authorization:'Bearer '+key},payload:{ticket:entryCode}
    })));
    assert.equal(checkins.filter(r=>r.statusCode===200).length,1);
    assert.equal(checkins.filter(r=>r.statusCode===409).length,9);
  }finally{await app.close();}
  const other=await service.publish('estudio',{title:'Modalidades simultâneas',category:'Oficina',venue:'Teatro',city:'São Paulo',
    capacity:5,startsAt:new Date(Date.now()+3600000).toISOString(),duration:60,description:'Múltiplas filas simultâneas',
    ticketTypes:[{name:'Geral',capacity:3},{name:'Estudante',capacity:2}]});
  const batch=await Promise.all(Array.from({length:40},(_,i)=>service.register(other.id,{
    name:'Pessoa '+i,email:'p'+i+'@example.org',consent:true,ticketType:i%2?'Geral':'Estudante'
  })));
  const seats=batch.filter(t=>t.state==='confirmed');
  assert.equal(seats.length,5);
  assert.equal(seats.filter(t=>t.ticket_type==='Estudante').length,2);
  await Promise.all(seats.map(t=>service.cancel(t.ticket)));
  const stats=await service.report('estudio',other.id);
  assert.deepEqual(stats.groups.map(g=>[g.ticket_type,g.confirmed,g.waiting]),[['Estudante',2,16],['Geral',3,14]]);
  console.log('40 inscrições simultâneas em duas modalidades, cinco desistências e cinco promoções na fila correta.');
  console.log('PostgreSQL',rows[0].version,'· 30 disputas, 3 vagas, 27 em espera, promoção por ordem de chegada, 1 de 10 check-ins aceito.');
}finally{await db.close();}
