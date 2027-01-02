import {dayCount,entries} from '../eventos/acesso43.js';

export function priorities(rooms,now=Date.now()){
  return rooms.map(room=>{
    const overdue=(room.tasks||[]).filter(t=>!t.done&&Date.parse(t.due)<now).length;
    const start=Date.parse(room.starts_at),end=start+(room.duration||0)*60000+((room.days||1)-1)*86400000;
    const live=!room.closed&&now>=start-7200000&&now<=end+7200000;
    const attention=!room.closed&&(overdue>0||room.waiting>0||now>end+7200000);
    const rank=room.closed?4:live?0:attention?1:start>now?2:3;
    return {...room,overdue,live,attention,rank,start};
  }).sort((a,b)=>a.rank-b.rank||(a.closed?b.start-a.start:a.start-b.start));
}

export function report49(room,day=0,sector=''){
  const types=room.details.ticket_types.filter(t=>!sector||sector===t.name);
  const slots=new Map(),byBatch=new Map();
  const total={confirmed:0,pending:0,waiting:0,cancelled:0,present:0,gross:0,entries:0};
  let scores=0,points=0;
  const rows=types.map(t=>{
    const r={...Object.fromEntries(Object.keys(total).map(k=>[k,0])),label:t.name,capacity:t.capacity};
    for(const p of room.passes){
      if(p.ticket_type!==t.name||!['confirmed','pending','waiting','cancelled'].includes(p.state))continue;
      r[p.state]++;
      if(p.state!=='confirmed')continue;
      const days=entries(p).filter(n=>!day||n===day);
      r.gross+=p.cents||0;
      r.entries+=days.length;
      if(days.length)r.present++;
      if(p.score){scores++;points+=p.score;}
      const key=[t.name,p.batch||1].join('|');
      if(!byBatch.has(key))byBatch.set(key,{name:t.name,batch:p.batch||1,confirmed:0,present:0,gross:0});
      const b=byBatch.get(key);
      b.confirmed++;b.gross+=p.cents||0;
      if(days.length)b.present++;
      for(const n of days){
        const when=Date.parse(p.arrivals?.[n]??(n===entries(p)[0]?p.checked_at:null));
        if(!Number.isFinite(when))continue;
        const start=Math.floor(when/900000)*900000;
        const bucket=n+'-'+start;
        if(!slots.has(bucket))slots.set(bucket,{start,day:n,count:0});
        slots.get(bucket).count++;
      }
    }
    for(const k of Object.keys(total))total[k]+=r[k];
    r.available=Math.max(0,r.capacity-r.confirmed-r.pending);
    return r;
  });
  const flow=[...slots.values()].sort((a,b)=>a.day-b.day||a.start-b.start);
  const peak=flow.reduce((best,s)=>!best||s.count>best.count?s:best,null);
  const capacity=rows.reduce((n,r)=>n+r.capacity,0);
  return {rows,capacity,total,flow,peak,batches:[...byBatch.values()],days:dayCount(room.details),
    average:scores?points/scores:null,scores,missing:total.confirmed-total.present};
}
