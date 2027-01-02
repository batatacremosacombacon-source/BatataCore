import {estimate} from './precos.js';
import {statement} from '../eventos/numeros.js';
import {currentLot,batchPrice} from '../eventos/lotes44.js';

export const planNames={encontro:'Encontro',serie:'Série',parceria:'Parceria'};
export const defaultPlan={plan:'encontro',editions:1,sponsor:0,target:80,partner:''};
export function validPlan(s){
  return s&&Object.hasOwn(planNames,s.plan)&&estimate(s.plan,s.editions)!==null&&
    Number.isInteger(s.sponsor)&&s.sponsor>=0&&s.sponsor<=100000000&&
    Number.isInteger(s.target)&&s.target>=0&&s.target<=100&&typeof s.partner==='string'&&s.partner.length<=70;
}
// O preço das próximas vagas muda por faixas. As reservas existentes preservam os descontos.
function projection(t,passes,now){
  const rows=passes.filter(p=>p.ticket_type===t.name);
  const sold=rows.filter(p=>p.state==='confirmed');
  const gross=sold.reduce((v,p)=>v+p.cents,0);
  const pending=[0];
  for(const p of rows)if(p.state==='pending')pending.push(pending.at(-1)+p.cents);
  const start=currentLot(t,rows,now);
  return percent=>{
    const count=Math.max(sold.length,Math.round(t.capacity*percent/100));
    const held=Math.min(count-sold.length,pending.length-1);
    let left=count-sold.length-held,issued=rows.length,revenue=gross+pending[held];
    while(left>0){
      const {price,next}=batchPrice(t,issued,start.batch,now);
      const n=next?.after?Math.min(left,next.after-issued):left;
      revenue+=n*price;issued+=n;left-=n;
    }
    return {count,revenue};
  };
}
export function businessCase(room,settings,now=Date.now()){
  if(!validPlan(settings))throw Error('Revise o plano, a quantidade de edições e os valores.');
  const {plan,editions,sponsor,target}=settings;
  const price=estimate(plan,editions),unit=price/editions;
  const sectors=room.details.ticket_types.map(t=>projection(t,room.passes,now));
  const scenarios=Array.from({length:101},(_,percent)=>{
    let count=0,revenue=0;
    for(const calc of sectors){const r=calc(percent);count+=r.count;revenue+=r.revenue;}
    const expenses=statement(room.budget||{},revenue,count).expense+unit;
    return {percent,count,revenue,expenses,profit:revenue+sponsor-expenses};
  });
  const goal=scenarios[target],balance=scenarios.find(s=>s.profit>=0)||null;
  return {price,unit,goal,balance,scenarios,needed:Math.max(0,-goal.profit),series:goal.profit*editions};
}
