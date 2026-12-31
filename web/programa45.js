export const stages=['Palco Sol','Palco Brisa','Casa das Ideias'];
export const acts=[
  ['Jardim de Dentro','Lia & o Vento','Cartazes em cores','Baile do Quintal','Maré de Junho','Ritmos do corpo','Noite de Âmbar'],
  ['Clube da Aurora','Dois Horizontes','Laboratório de luz','Roda de Cais','Estação Nuvem','Desenho ao vivo','Violeta Tropical'],
  ['Banda Girassol','Varanda Acústica','Oficina de colagem','Orquestra de Rua','Onda de Papel','Retratos do festival','Cortejo do Sol']
];
const slots=[[0,0,60],[1,30,60],[2,30,45],[0,90,75],[1,150,60],[2,120,60],[0,240,90]];
export const lineup=acts.flatMap((titles,index)=>titles.map((title,i)=>{
  const [stage,start,length]=slots[i];
  return {id:index+'-'+i,day:index+1,stage,title,start,end:start+length};
}));
export const clashes=(a,b)=>a.day===b.day&&a.start<b.end&&b.start<a.end;

export function datesForPass(room,picks=[]){
  const d=room.details;
  const artist=(day,act)=>({
    id:'private-'+room.id+'-'+(act?'act-'+act.id:'day-'+day),
    title:act?act.title+' · '+d.title:d.title+(d.page?.festival==='sol43'?' · Dia '+day:''),
    starts_at:new Date(Date.parse(d.starts_at)+((day-1)*1440+(act?.start||0))*60000).toISOString(),
    duration:act?act.end-act.start:d.duration,
    venue:(act?stages[act.stage]+' · ':'')+d.venue,city:d.city,organizer:d.studio?.host||'BatataCore'
  });
  if(picks.length&&d.page?.festival==='sol43')return lineup.filter(a=>picks.includes(a.id))
    .sort((a,b)=>a.day-b.day||a.start-b.start).map(a=>artist(a.day,a));
  return (d.page?.festival==='sol43'?[1,2,3]:[1]).map(day=>artist(day));
}
