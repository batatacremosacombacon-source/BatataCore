import {requireThat,text} from '../validacao.js';

function record(value){
  requireThat(value&&typeof value==='object'&&!Array.isArray(value),'Confira as configurações da edição.');
}
export function studioSettings(raw,count){
  if(raw===undefined)return undefined;
  record(raw);
  const option=(key,allowed)=>{
    const value=raw[key]??allowed[0];
    requireThat(allowed.includes(value),'Escolha uma das opções de identidade.');
    return value;
  };
  const positions=raw.positions??Array.from({length:count},(_,i)=>i);
  requireThat(Array.isArray(positions)&&positions.length===count&&new Set(positions).size===count&&
    positions.every(n=>Number.isInteger(n)&&n>=0&&n<12),'Use um espaço diferente por setor no mapa.');
  const field=(key,max)=>text(raw[key]??'','Identidade do evento',0,max).replace(/\s+/g,' ');
  const templates=['classic','festival','atlas'];
  const features=raw.features??Array(12).fill('');
  requireThat(Array.isArray(features)&&features.length===12&&features.every((k,i)=>
    ['','aisle','access'].includes(k)&&(!k||!positions.includes(i))),'Deixe corredores e áreas acessíveis fora dos setores.');
  return {positions,features,outfit:option('outfit',['auto','sky','director','show','art','tech','classic']),
    bio:field('bio',240),ticketOrder:option('ticketOrder',['title','name']),
    ticketAlign:option('ticketAlign',['left','center','right']),certSide:option('certSide',['right','left']),
    stage:option('stage',['top','bottom']),motif:option('motif',['plain','rays','grid']),
    ticket:option('ticket',[...templates,'aurora','orbit']),certificate:option('certificate',templates),
    monogram:field('monogram',4),host:field('host',64),signature:field('signature',70),
    heading:field('heading',54),note:field('note',58)};
}

export function budgetSettings(input){
  record(input);
  const keys=['venue','staff','ads','other','unit','fee'];
  const goal=input.goal===undefined?80:input.goal;
  requireThat(Number.isInteger(goal)&&goal>=0&&goal<=100,'Escolha uma meta de ocupação entre 0 e 100%.');
  requireThat(Object.keys(input).every(k=>k==='goal'||keys.includes(k)),'Despesa desconhecida.');
  return {goal,...Object.fromEntries(keys.map(k=>{
    const value=input[k]===undefined?0:input[k];
    requireThat(Number.isSafeInteger(value)&&value>=0&&value<=(k==='fee'?10000:100000000),
      'Use valores entre zero e um milhão de reais e tarifa de até 100%.');
    return [k,value];
  }))};
}

// A identidade desta edição tem precedência sobre os padrões da organização.
export function documentIdentity(details,org,kind){
  const brand=org.branding||{},s=details.studio;
  if(!s)return {organizer:org.name,branding:brand};
  return {organizer:s.host||org.name,branding:{...brand,color:details.theme,layout:s[kind],
    signature:s.signature||brand.signature,heading:s.heading||brand.heading,note:s.note||brand.note,
    monogram:s.monogram,ticketOrder:s.ticketOrder,ticketAlign:s.ticketAlign,certSide:s.certSide}};
}
