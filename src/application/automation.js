import {randomUUID} from 'node:crypto';
import {requireThat,text} from '../domain/rules.js';

const keys=['welcome','capacity','waiting','doors','wrap'];
export function configure(current,input){
  const {active,threshold}=input;
  requireThat(Array.isArray(active)&&active.length<=keys.length&&new Set(active).size===active.length&&
    active.every(k=>keys.includes(k)),'Escolha automações disponíveis.');
  requireThat(Number.isInteger(threshold)&&threshold>=1&&threshold<=100,'Escolha uma ocupação entre 1% e 100%.');
  return {active,threshold,greeting:text(input.greeting,'Boas-vindas',2,180),fired:current.fired||[]};
}

// A chamada compartilha a transação e o bloqueio da alteração que originou o aviso.
export async function automate(tx,row,trigger,now){
  const settings=row.automations;
  if(!settings?.active?.length)return;
  const {active,fired,threshold,greeting}=settings;
  const todo=k=>active.includes(k)&&!fired.includes(k);
  const runs=[];
  const add=(key,body,audience,task=false)=>{
    if(todo(key))runs.push({key,body,audience,task});
  };
  if(['register','pay','cancel'].includes(trigger)){
    const passes=await tx.passes(row.id);
    const count=passes.filter(p=>p.state==='confirmed').length;
    if(count)add('welcome',greeting,'confirmed');
    if(count*100>=threshold*row.details.capacity)add('capacity','Ocupação chegou a '+threshold+'%. Revisar a equipe da portaria.','team',true);
    if(passes.some(p=>p.state==='waiting'))add('waiting','Conferir a fila de espera e as vagas por modalidade.','team',true);
  }
  if(trigger==='check')add('doors','A portaria abriu. Tenha o QR do ingresso em mãos.','confirmed');
  if(trigger==='close')add('wrap','Obrigado por participar! Deixe sua avaliação na carteira do evento.','present');
  let tasksChanged=false;
  for(const r of runs){
    const task=r.task&&row.tasks.length<60;
    if(task){
      row.tasks.push({id:randomUUID(),title:r.body,done:false,due:new Date(+now+3600000).toISOString(),lead:15});
      tasksChanged=true;
    }
    await tx.postNews(row.id,r.task?'system':'message',r.body+(r.task?(task?' Tarefa criada.':' Lista de tarefas cheia.'):''),
      r.audience);
    fired.push(r.key);
  }
  if(tasksChanged)await tx.saveTasks(row.id,row.tasks);
  if(runs.length)await tx.saveAutomation(row.id,settings);
}
