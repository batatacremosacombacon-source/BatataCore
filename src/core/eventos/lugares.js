// Os números são únicos dentro de uma modalidade. A fileira continua após Z.
export function rowName(n){
  let s='';
  for(;n>0;n=Math.floor((n-1)/26))s=String.fromCharCode(65+(n-1)%26)+s;
  return s;
}
export function seatLabel(type,n){
  if(!type?.columns||!n)return '';
  const g=Math.ceil(n/type.columns);
  const label={table:'Mesa '+g+' · ',box:'Camarote '+g+' · ',access:'Acessível '+rowName(g)+' · '}[type.arrangement]||rowName(g);
  return label+String((n-1)%type.columns+1).padStart(2,'0');
}
export function occupied(type,passes){
  return new Set(passes.filter(p=>p.ticket_type===type.name&&p.seat&&['confirmed','pending'].includes(p.state)).map(p=>p.seat));
}
export function position(type,n){
  return [type?.sector,seatLabel(type,n)].filter(Boolean).join(' · ');
}
export function firstSeat(type,taken){
  if(type.columns)for(let i=1;i<=type.capacity;i++)if(!taken.has(i))return i;
  return null;
}
export const tones={solar:'Laranja',oceano:'Azul',bosque:'Verde',uva:'Violeta',cereja:'Cereja',noite:'Marinho'};
export function ticketTheme(type,event){
  const key=type?.accent||event?.theme;
  return Object.hasOwn(tones,key)?key:'solar';
}
