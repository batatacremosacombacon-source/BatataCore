import {esc,icon} from './ui.js';

export const themes={solar:'Solar',oceano:'Oceano',bosque:'Bosque',uva:'Uva',cereja:'Cereja',noite:'Noite'};
export const theme=e=>'palette '+(Object.hasOwn(themes,e.theme)?e.theme:'solar');
export const types=e=>e.ticket_types?.length?e.ticket_types:[{name:'Geral',capacity:e.capacity,available:e.available}];
export function coverUrl(e){
  if(e.has_banner)return '/api/v1/events/'+e.id+'/banner?v='+e.revision;
  const art=e.media==='padrao'?(e.cover||'comunidade'):e.media;
  return '/assets/'+art+'.'+(['comunidade','producao','encontro','orbita','mare','luzes'].includes(art)?'webp':'png');
}

export function travel(e){
  const query=[e.venue,e.city].join(', ');
  return `<div class="actions travel">
    <button type="button" class="textBtn" data-calendar>${icon('calendar')} Salvar na agenda</button>
    ${/online|virtual|remoto/i.test(query)?'':`<a class="textBtn" href="https://www.google.com/maps/search/?api=1&amp;query=${esc(encodeURIComponent(query))}" target="_blank" rel="noreferrer">${icon('pin')} Ver mapa<span class="sr"> em nova aba</span></a>`}</div>`;
}
const stamp=d=>new Date(d).toISOString().replace(/[-:]/g,'').replace(/\.\d{3}/,'');
const field=s=>s.replaceAll('\\','\\\\').replace(/\r\n?|\n/g,'\\n').replace(/[,;]/g,c=>'\\'+c);
function fold(s){
  let line='',str='',n=0;
  for(const c of s){
    const size=new TextEncoder().encode(c).length;
    if(size+n>75){str+=line+'\r\n';line=' ';n=1;}
    line+=c;n+=size;
  }
  return str+line;
}
export function calendar(e){return calendarSeries([e]);}
export function calendarSeries(events){
  const now=stamp(Date.now());
  return ['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//BatataCore//Agenda//PT-BR',...events.flatMap(e=>{
    const start=Date.parse(e.starts_at);
    return ['BEGIN:VEVENT',
    'UID:'+(e.event_id||e.id)+'@batatacore','DTSTAMP:'+now,
    'DTSTART:'+stamp(start),'DTEND:'+stamp(start+Number(e.duration)*60000),
    'SUMMARY:'+field(e.title),'LOCATION:'+field(e.venue+', '+e.city),
    'DESCRIPTION:'+field('Organização • '+e.organizer),'END:VEVENT'];
  }),'END:VCALENDAR',''].map(fold).join('\r\n');
}
export function download(file,content,mime){
  const link=document.createElement('a');
  link.href=URL.createObjectURL(new Blob([content],{type:mime}));
  link.download=file;
  document.body.append(link);
  link.click();link.remove();
  setTimeout(()=>URL.revokeObjectURL(link.href),60000);
}
export function calendarButton(e){
  const btn=document.querySelector('[data-calendar]');
  if(btn)btn.onclick=()=>download('Evento-BatataCore.ics',calendar(e),'text/calendar;charset=utf-8');
}
