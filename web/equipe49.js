import {esc,date,submit,onSubmit} from './ui.js';
import {dayCount,dayDate} from '../src/core/eventos/acesso43.js';
export const shiftLabel=s=>'Dia '+s.day+' · '+s.start+'–'+s.end+' · '+s.station;

export function teamPlan(root,room,save){
  const team=room.roster.filter(p=>p.kind==='staff'&&p.state==='active');
  const shifts=team.flatMap(p=>(p.shifts||[]).map(s=>({...s,person:p})))
    .sort((a,b)=>a.day-b.day||a.start.localeCompare(b.start));
  const open=team.filter(p=>!p.shifts?.length);
  root.innerHTML=`<div class="box"><p class="eyebrow">Produção · Horário de Brasília</p><h2>Escala da equipe</h2>
    <p>${team.length} ${team.length===1?'credencial ativa':'credenciais ativas'} · ${shifts.length} ${shifts.length===1?'turno':'turnos'} · ${open.length} sem escala</p>
    ${team.length?'':'<p>Adicione uma credencial de equipe abaixo para montar os turnos. A credencial não dá acesso à conta.</p>'}
    ${!team.length||room.closed?'':`<form id="shift49"><label>Integrante<select name="id">${team.map(p=>`<option value="${p.id}">${esc(p.name)} · ${esc(p.role)}</option>`).join('')}</select></label>
      <label>Data<select name="day">${Array.from({length:dayCount(room.details)},(_,i)=>`<option value="${i+1}">${date(dayDate(room.details,i+1))}</option>`).join('')}</select></label>
      <label>Posto<input required name="station" minlength="2" maxlength="48" placeholder="Portaria A"></label>
      <label>Início<input type="time" required name="start" value="08:00"></label>
      <label>Fim<input type="time" required name="end" value="12:00"></label>${submit('Adicionar turno')}</form>`}
    ${open.length?`<p>Sem turno · ${open.map(p=>esc(p.name)).join(', ')}</p>`:''}
    <div class="shifts49">${shifts.map((s,i)=>`<div><span>${esc(shiftLabel(s))}</span><strong>${esc(s.person.name)} · ${esc(s.person.role)}</strong>
      ${room.closed?'':`<button class="textBtn" data-drop49="${i}" aria-label="Retirar turno de ${esc(s.person.name)} às ${s.start}">Retirar turno</button>`}</div>`).join('')}</div>
  </div>`;
  const form=root.querySelector('form');
  if(form)onSubmit(form,v=>save({...v,day:Number(v.day),action:'shift'}));
  for(const btn of root.querySelectorAll('[data-drop49]'))btn.onclick=()=>{
    const s=shifts[btn.dataset.drop49];
    save({action:'shift',id:s.person.id,remove:true,day:s.day,start:s.start});
  };
}
