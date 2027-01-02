import {requireThat,text} from '../validacao.js';
import {studioSettings} from '../eventos/identidade.js';
import {dayCount} from '../eventos/acesso43.js';
import {rosterItem} from './desk44.js';

export function appearance(d,v){
  requireThat(v&&typeof v==='object','Escolha o visual da edição.');
  if(v.reset===true)return {};
  const {theme,cover,style,outfit,ticket,certificate,monogram}=v;
  requireThat(['solar','oceano','bosque','uva','cereja','noite'].includes(theme),'Paleta inválida.');
  requireThat(['classic','poster','studio'].includes(style),'Formato inválido.');
  requireThat(['original','comunidade','producao','encontro','cafe','conexao','design','orbita','luzes','mare'].includes(cover),'Capa inválida.');
  const page={...d.page,style,subtitle:text(v.subtitle??'','Chamada',0,90)};
  const studio=studioSettings({...d.studio,outfit,ticket,certificate,monogram},d.ticket_types.length);
  return {theme,page,studio,...(cover==='original'?{}:{cover})};
}

// A escala é operacional. Credenciais de equipe não concedem contas nem permissões.
export function scheduleStaff(row,input){
  const item=rosterItem(row,input.id);
  requireThat(item.kind==='staff'&&item.state==='active','Escolha uma credencial de equipe ativa.',409);
  const day=input.day;
  requireThat(Number.isInteger(day)&&day>=1&&day<=dayCount(row.details),'Dia de trabalho inválido.');
  const shifts=item.shifts??[];
  if(input.remove===true){
    requireThat(shifts.some(s=>s.day===day&&s.start===input.start),'Turno não encontrado.',404);
    item.shifts=shifts.filter(s=>s.day!==day||s.start!==input.start);
    return;
  }
  const time=t=>typeof t==='string'&&/^([01]\d|2[0-3]):[0-5]\d$/.test(t);
  const {start,end}=input;
  requireThat(time(start)&&time(end)&&start<end,'Confira o início e o fim do turno no mesmo dia.');
  requireThat(shifts.length<18,'Limite de 18 turnos por credencial.');
  requireThat(!shifts.some(s=>s.day===day&&start<s.end&&end>s.start),'Esta pessoa já tem um turno nesse horário.',409);
  const station=text(input.station,'Posto',2,48);
  item.shifts=[...shifts,{day,start,end,station}].sort((a,b)=>a.day-b.day||a.start.localeCompare(b.start));
}
