// Análise local sem gravar dados na aplicação ou abrir conexão com o banco.
import {readFile,writeFile} from 'node:fs/promises';
import {dirname,join,resolve,relative} from 'node:path';
import {fileURLToPath} from 'node:url';
import {normalize} from '../web/ui.js';

if(!process.argv[2]) throw Error('Informe o caminho privado para snapshot.json.');
const input=resolve(process.argv[2]);
const root=fileURLToPath(new URL('../',import.meta.url));
const rel=relative(root,input);
if(!rel.startsWith('..') && !/^[A-Z]:/i.test(rel)) throw Error('Mantenha o snapshot fora da pasta do código.');
const raw=JSON.parse(await readFile(input,'utf8'));
const {eventos,inscritos}=raw.dados;
const labels=s=>normalize(s||'').replace(/\s+/g,' ');
const rows=inscritos.map(i=>{
  const candidates=eventos.filter(e=>i.evento_id ? e.id===i.evento_id : labels(i.evento) && labels(e.nome)===labels(i.evento));
  return {inscricao:i.id,referencia:i.evento_id,nome_original:i.evento,situacao:i.status,
    candidato:candidates.length===1?candidates[0].id:null,decisao:null};
});
const count=rows.filter(r=>r.candidato).length;
const report={captura:raw.capturado_em,propostas:count,pendentes:rows.length-count,
  instrucao:'Revisar cada proposta. Nomes idênticos não comprovam a edição do evento. Não há importação automática.',itens:rows};
const output=join(dirname(input),'revisao-inscricoes.json');
await writeFile(output,JSON.stringify(report,null,2),{mode:0o600,flag:'wx'});
console.log(count+' correspondências únicas, '+report.pendentes+' sem correspondência única. Nenhuma linha importada.');
