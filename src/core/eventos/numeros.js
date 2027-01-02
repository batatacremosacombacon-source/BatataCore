// Valores monetários em centavos, tarifa em centésimos de ponto percentual.
export function statement(costs={},gross=0,count=0){
  const fixed=['venue','staff','ads','other'].reduce((n,k)=>n+(costs[k]||0),0);
  const variable=(costs.unit||0)*count,fee=Math.round(gross*(costs.fee||0)/10000);
  const expense=fixed+variable+fee,profit=gross-expense;
  return {count,gross,fixed,variable,fee,expense,profit,margin:gross?Math.round(1000*profit/gross)/10:null};
}
export function estimateCrowd(capacity,demand,attendance,window,lanes,seconds){
  const requested=Math.round(capacity*demand/100);
  const booked=Math.min(capacity,requested);
  const present=Math.round(booked*attendance/100);
  const flow=Math.floor(window*60/seconds)*lanes;
  return {requested,booked,present,open:capacity-present,overflow:requested-booked,
    queue:Math.max(0,present-flow),minutes:Math.ceil(Math.ceil(present/lanes)*seconds/60)};
}
export function dueState(task,now=Date.now()){
  const delta=Date.parse(task.due)-now;
  return task.done?'done':delta<0?'late':delta<=task.lead*60000?'now':'later';
}
export function milestones(r){
  const confirmed=r.passes.filter(p=>p.state==='confirmed');
  return [['Primeiro ingresso',confirmed.length>0],['Casa cheia',confirmed.length===r.details.capacity],
    ['Portas abertas',confirmed.some(p=>p.checked_at)],['Tudo em dia',!!r.tasks?.length&&r.tasks.every(t=>t.done)],
    ['Até a próxima',!!r.closed],['Primeira avaliação',confirmed.some(p=>p.score)]];
}
