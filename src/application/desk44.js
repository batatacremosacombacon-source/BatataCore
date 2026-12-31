import {randomUUID} from 'node:crypto';
import {requireThat,text,uuid} from '../domain/rules.js';
import {batchPrice} from '../../web/lotes44.js';

export function rosterItem(row,id){
  const key=uuid(id);
  const item=row.roster.find(r=>r.id===key);
  requireThat(item,'Registro não encontrado nesta edição.',404);
  return item;
}
export async function editRoster(tx,row,input){
  const {roster,id}=row;
  if(input.action==='issue'){
    requireThat(roster.length<400,'Esta edição atingiu o limite de 400 registros de convites e equipe.');
    const kind=input.kind;
    requireThat(['invite','staff'].includes(kind),'Escolha o formato.');
    const name=text(input.name,'Nome',2,70);
    const note=text(input.note||'',kind==='invite'?'Mensagem':'Acesso',0,kind==='invite'?240:60);
    const role=kind==='staff'?text(input.role,'Função',2,36):'Convidado';
    const state=kind==='invite'?'pending':'active';
    roster.push({id:randomUUID(),kind,name,note,role,state});
  }else{
    const item=rosterItem(row,input.id);
    requireThat(['pending','active'].includes(item.state),'Registro já finalizado.',409);
    requireThat(input.state==='revoked'||(item.kind==='invite'&&input.state==='declined'),'Resposta inválida.');
    item.state=input.state;
  }
  await tx.saveRoster(id,roster);
}

export async function boardSnapshot(tx,row,email,now){
  const totals=await tx.board(email,row.id);
  const flow=Array.from({length:3},()=>[0,0,0,0]);
  for(const record of await tx.flow45(row.id,now)){
    if(flow[record.day-1]&&record.slot>=0&&record.slot<4)flow[record.day-1][3-record.slot]=record.total;
  }
  return {flow,at:now.toISOString(),revision:row.revision,closed:row.closed,
    sectors:row.details.ticket_types.map(t=>{
      const r=totals.find(a=>a.ticket_type===t.name);
      const {batch,price,next}=batchPrice(t,r?.issued||0,r?.highest||1,+now);
      return {name:t.name,capacity:t.capacity,batch,price,next,confirmed:r?.confirmed||0,pending:r?.pending||0,
        present:r?.present||0,waiting:r?.waiting||0,gross:Number(r?.gross||0),
        days:[r?.day1||0,r?.day2||0,r?.day3||0]};
    })};
}
