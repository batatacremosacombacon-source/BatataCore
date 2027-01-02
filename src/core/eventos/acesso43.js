export const entryCount=(passes,day)=>{
  const count=passes.filter(p=>hasEntered(p,day)).length;
  return count+(count===1?' entrada':' entradas');
};
export const dayCount=d=>d.page?.festival==='sol43'?3:1;
export const entries=p=>p.days?.length?p.days:p.checked_at?[1]:[];
export const hasEntered=(p,day)=>entries(p).includes(day);
export const dayDate=(d,day)=>new Date(Date.parse(d.starts_at)+(day-1)*86400000);
export const cleanTicket=v=>v.trim().replace(/^BC3:/i,'').replace(/^PRV-/i,'').toLowerCase();
export function prepareEntry(room,ticket,day,queue,lane=null){
  if(room.closed)throw Error('A edição está encerrada.');
  if(!Number.isInteger(day)||day<1||day>dayCount(room.details))throw Error('Escolha um dia válido.');
  const p=room.passes.find(t=>t.ticket===cleanTicket(ticket));
  if(!p||p.state!=='confirmed')throw Error('Ingresso não confirmado nesta edição.');
  if(lane!==null&&room.details.ticket_types[lane]?.name!==p.ticket_type){
    const type=room.details.ticket_types.find(t=>t.name===p.ticket_type);
    throw Error('Outro posto. Encaminhe para '+[type?.gate,type?.sector,p.ticket_type].filter(Boolean).join(' · ')+'.');
  }
  if(hasEntered(p,day))throw Error('Presença já confirmada para esta data.');
  if(queue.some(q=>q.ref===p.ref&&q.day===day))throw Error('Esta entrada já aguarda sincronização.');
  return {ref:p.ref,day,...(lane===null?{}:{lane})};
}

// Não armazena nomes, credenciais ou códigos de ingresso.
export function pendingQueue(storage,key){
  let rows=[];
  const save=next=>{
    if(next.length)storage.setItem(key,JSON.stringify(next));
    else storage.removeItem(key);
    rows=next;
  };
  try{
    const list=JSON.parse(storage.getItem(key)||'[]');
    if(Array.isArray(list))rows=list.filter(x=>/^\d+$/.test(x?.ref)&&[1,2,3].includes(x.day));
  }catch{}
  return {get items(){return rows;},push:item=>save([...rows,item]),remove:count=>save(rows.slice(count))};
}
