// Estado descartável do ensaio. Nenhuma transição grava na operação privada.
export const covers47=[
  ['encontro','Festival'],['conexao','Palestra'],['design','Criação'],['cafe','Tecnologia'],
  ['comunidade','Comunidade'],['producao','Recepção'],['orbita','Astronomia'],['mare','Cinema'],['luzes','Celebração']
];
const ensure=(ok,message)=>{if(!ok)throw Error(message);};
function field(value,label,min,max){
  ensure(typeof value==='string'&&value.trim().length>=min&&value.trim().length<=max&&!/[\u0000-\u001f]/.test(value),label+' deve ter de '+min+' a '+max+' caracteres.');
  return value.trim();
}
const minutes=v=>Number.isInteger(v)&&v>=1&&v<=1440;
export function event47(data){
  const {duration,capacity,cover,certificate,starts_at}=data;
  ensure(minutes(duration),'Escolha uma duração de 1 a 1.440 minutos.');
  ensure(Number.isInteger(capacity)&&capacity>0&&capacity<=10000,'Escolha de 1 a 10.000 vagas.');
  ensure(typeof certificate==='boolean'&&covers47.some(([key])=>key===cover),'Confira o banner e o certificado.');
  ensure(typeof starts_at==='string'&&/^20\d\d-\d\d-\d\dT\d\d:\d\d$/.test(starts_at)
    &&Number.isFinite(Date.parse(starts_at+'Z'))&&new Date(starts_at+'Z').toISOString().slice(0,16)===starts_at,'Confira a data e a hora do início.');
  return {title:field(data.title,'Nome do evento',2,90),organizer:field(data.organizer,'Organização',2,70),
    venue:field(data.venue,'Local',2,80),city:field(data.city,'Cidade',2,70),
    starts_at,duration,capacity,cover,certificate};
}
export function suggestions(duration){
  if(duration<15)return [{title:'Atividade principal',minutes:duration,host:''}];
  const edge=Math.max(2,Math.min(20,Math.round(duration*.12)));
  const names=['Recepção','Atividade principal','Perguntas e encerramento'];
  return [edge,duration-2*edge,edge].map((v,i)=>({title:names[i],minutes:v,host:''}));
}
export function clock47(e,offset=0){
  const iso=new Date(Date.parse(e.starts_at+'Z')+offset*60000).toISOString();
  return iso.slice(11,16)+(iso.slice(0,10)===e.starts_at.slice(0,10)?'':' (+1 dia)');
}
export function schedule47(e,rows){
  ensure(Array.isArray(rows)&&rows.length>0&&rows.length<=48,'Inclua entre 1 e 48 atividades.');
  let cursor=0;
  const blocks=rows.map((row,i)=>{
    ensure(row&&minutes(row.minutes),'Confira a duração da atividade '+(i+1)+'.');
    const start=cursor;cursor+=row.minutes;
    return {title:field(row.title,'Atividade '+(i+1),2,80),host:field(row.host??'','Responsável',0,64),minutes:row.minutes,start,end:cursor};
  });
  const diff=e.duration-cursor;
  ensure(diff===0,diff>0?'Ainda faltam '+diff+' min. Complete o cronograma ou inclua uma pausa.':'Reduza o cronograma em '+(-diff)+' min para caber no evento.');
  return blocks;
}
export const simCode=value=>String(value??'').trim().toUpperCase().replace(/^BC3:/,'');
export const validSim=value=>/^SIM-[A-F0-9]{16}$/.test(value);
export function participant47(name){return field(name,'Nome do participante',2,70);}
export function reserve47(e,passes,data){
  ensure(passes.length<e.capacity,'As vagas deste ensaio acabaram.');
  const name=participant47(data.name);
  ensure(validSim(data.code)&&!passes.some(p=>p.code===data.code),'Código de simulação inválido ou repetido.');
  passes.push({name,code:data.code,qr:data.qr,entered:false});
}
export function inspect47(passes,value){
  const code=simCode(value);
  ensure(validSim(code),'Use o QR do simulador ou o código SIM do ingresso.');
  const pass=passes.find(p=>p.code===code);
  ensure(pass,'Ingresso de outra simulação ou código desconhecido.');
  ensure(!pass.entered,'Ingresso já utilizado. A segunda entrada foi bloqueada.');
  return pass;
}
export function admit47(passes,value){
  const pass=inspect47(passes,value);
  pass.entered=true;return pass;
}
export const canCertify=(e,p)=>!!(e.certificate&&p?.entered);
