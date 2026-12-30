// Host de testes independente, com dados descartáveis em memória.
import {readFile} from 'node:fs/promises';
import {database,migrate} from '../src/adapters/postgres/connection.js';
import {postgres} from '../src/adapters/postgres/repository.js';
import {events} from '../src/application/events.js';
import {createApi} from '../src/adapters/http/api.js';

const db=await database();
await migrate(db,true);
const server=await createApi({service:events({store:postgres(db),demo:true}),demo:true});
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
