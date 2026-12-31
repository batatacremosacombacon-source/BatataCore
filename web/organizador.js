import {date,esc,hour,icon} from './ui.js';
import {calendar,download} from './evento.js';
import {compare,reminders,monitor} from './operacao42.js';
import {nextTask} from './roteiro.js';

const zone='America/Sao_Paulo';
const local=new Intl.DateTimeFormat('sv-SE',{timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit'});
export const dayKey=input=>local.format(new Date(input));
const monthName=new Intl.DateTimeFormat('pt-BR',{timeZone:'UTC',month:'long',year:'numeric'});
const sum=(a,b)=>a+b;
const asDate=(month,n=1)=>new Date(Date.UTC(month.getUTCFullYear(),month.getUTCMonth(),n));
const roomName=r=>r.closed?'Encerrada':'Edição privada';
const titleOf=e=>e.draft?'Rascunho':roomName(e);

export function timeline(rooms,drafts){
  const active=new Set(rooms.map(r=>r.draft_id+'-'+r.source_revision));
  const plans=drafts.filter(d=>!d.archived&&!d.event_id&&!active.has(d.id+'-'+d.revision))
    .map(d=>({...d.details,id:d.id,draft:true}));
  return [...rooms,...plans].filter(e=>e.starts_at).sort((a,b)=>Date.parse(a.starts_at)-Date.parse(b.starts_at));
}
export function calendarDays(month,events){
  const days=new Map();
  for(const e of events){
    const key=dayKey(e.starts_at);
    if(!days.has(key))days.set(key,[]);
    days.get(key).push(e);
  }
  const count=new Date(Date.UTC(month.getUTCFullYear(),month.getUTCMonth()+1,0)).getUTCDate();
  return Array.from({length:count},(_,i)=>{
    const key=asDate(month,i+1).toISOString().slice(0,10);
    return {key,number:i+1,items:days.get(key)||[]};
  });
}

export function organizer(root,rooms,drafts,openRoom,openDraft){
  const today=dayKey(Date.now()),entries=timeline(rooms,drafts);
  const jobs=drafts.map(r=>({r,job:nextTask(r)})).filter(o=>o.job);
  const unread=rooms.map(r=>r.unread).reduce(sum,0);
  const notes=rooms.flatMap(r=>(r.recent||[]).map(n=>({...n,room:r}))).sort((a,b)=>Date.parse(b.created_at)-Date.parse(a.created_at));
  const tasks=rooms.flatMap(room=>(room.tasks||[]).map(t=>({...t,room})));
  const panels={compare:'Comparar edições',pending:'Tarefas',calendar:'Calendário',news:'Avisos · '+unread,tasks:'Preparação · '+jobs.length};
  let month=new Date(today.slice(0,7)+'-01T12:00:00Z'),focus='',current='',filter='all';
  root.innerHTML=`<div class="tabs38" role="group" aria-label="Minha organização">${Object.entries(panels).map(([k,v])=>
    `<button id="${k}41" data-panel="${k}" aria-pressed="false">${v}</button>`).join('')}</div>
    <section id="agenda41" class="box" tabindex="-1" aria-label="Organização privada" hidden></section>`;
  const box=root.querySelector('#agenda41');
  const tracker=root.querySelector('#pending41');
  tracker.setAttribute('aria-live','polite');
  monitor(box,tasks,tracker,'Tarefas');
  box.addEventListener('click',event=>{
    const b=event.target.closest('[data-room]');
    if(b)openRoom(b.dataset.room,b,b.dataset.tab||'event');
  });
  function wire(){
    for(const b of box.querySelectorAll('[data-draft]'))b.onclick=()=>openDraft(b.dataset.draft);
    for(const b of box.querySelectorAll('[data-export]'))b.onclick=()=>{
      const e=entries.find(x=>x.id===b.dataset.export);
      download('BatataCore-Agenda.ics',calendar({...e,organizer:'BatataCore · '+titleOf(e)}),'text/calendar;charset=utf-8');
    };
  }
  const openButton=e=>`<button class="textBtn" data-${e.draft?'draft':'room'}="${e.id}">${e.draft?'Preparar':'Abrir edição'} ${icon('arrow')}</button>`;
  function drawMonth(){
    const days=calendarDays(month,entries);
    const selected=days.find(d=>d.key===focus);
    const shown=selected?selected.items:days.flatMap(d=>d.items);
    const label=monthName.format(month);
    box.innerHTML=`<div class="month41"><div><p class="eyebrow">Horário de Brasília</p>
      <div class="monthHead41"><button aria-label="Mês anterior" data-month="-1">←</button>
      <h2 aria-live="polite">${label}</h2><button aria-label="Próximo mês" data-month="1">→</button></div>
      <div class="days41" role="group" aria-label="Dias de ${label}">
      ${['D','S','T','Q','Q','S','S'].map(s=>`<b aria-hidden="true">${s}</b>`).join('')}
      ${'<span></span>'.repeat(asDate(month).getUTCDay())}
      ${days.map(d=>`<button data-day="${d.key}" aria-pressed="${d.key===focus}" ${d.key===today?'aria-current="date"':''}
        class="${d.items.length?'has41':''}" aria-label="${d.number} de ${label} · ${d.items.length} ${d.items.length===1?'atividade':'atividades'}">${d.number}</button>`).join('')}</div>
      <div class="actions"><button class="textBtn" data-month="0">Hoje</button>
      <button class="textBtn" id="whole41">Ver mês inteiro</button></div>
      <small>O ponto indica um evento ou rascunho com data. Use Preparação para ver os que ainda estão sem data.</small></div>
      <div class="schedule41"><h3>${selected?'Dia '+selected.number:'Neste mês'} · ${shown.length}</h3>
      ${shown.map(e=>`<article><small>${titleOf(e)} · ${date(e.starts_at,{day:'2-digit',month:'short'})} · ${hour(e.starts_at)}</small>
        <h3>${esc(e.title)}</h3><p>${esc(e.venue||'Local a definir')}</p>
        <div class="actions">${openButton(e)}<button class="textBtn" data-export="${e.id}">Baixar .ics</button></div></article>`).join('')||'<p>Nenhuma atividade nesta seleção.</p>'}</div></div>`;
    for(const b of box.querySelectorAll('[data-month]'))b.onclick=()=>{
      const step=+b.dataset.month;
      month=step?new Date(Date.UTC(month.getUTCFullYear(),month.getUTCMonth()+step,1)):new Date(today.slice(0,7)+'-01T12:00:00Z');
      focus=step?'':today;drawMonth();
      box.querySelector(`[data-month="${step}"]`).focus({preventScroll:true});
    };
    for(const b of box.querySelectorAll('[data-day]'))b.onclick=()=>{
      focus=focus===b.dataset.day?'':b.dataset.day;drawMonth();
      box.querySelector(`[data-day="${b.dataset.day}"]`).focus({preventScroll:true});
    };
    box.querySelector('#whole41').onclick=()=>{focus='';drawMonth();box.querySelector('#whole41').focus();};
    wire();
  }
  function drawNews(){
    const list=notes.filter(n=>filter==='all'||!n.seen);
    box.innerHTML=`<h2>Avisos das edições</h2><p>Três avisos recentes por edição. Abra a sala para ver o histórico completo e marcar como lidos.</p>
      <div class="tabs38"><button data-see="all" aria-pressed="${filter==='all'}">Recentes</button>
        <button data-see="new" aria-pressed="${filter==='new'}">Não lidos · ${unread}</button></div>
      <div class="feed41">${list.map(n=>`<article><p class="eyebrow">${n.seen?'Lido':'Novo'} · ${date(n.created_at)} · ${hour(n.created_at)}</p>
        <h3>${esc(n.room.title)}</h3><p>${esc(n.body)}</p><button class="textBtn" data-room="${n.room.id}" data-tab="news">Abrir avisos da edição ${icon('arrow')}</button></article>`).join('')||'<p>Nenhum aviso nesta seleção.</p>'}</div>`;
    for(const b of box.querySelectorAll('[data-see]'))b.onclick=()=>{filter=b.dataset.see;drawNews();box.querySelector(`[data-see="${filter}"]`).focus();};
    wire();
  }
  function drawTasks(){
    box.innerHTML=`<h2>Próximas etapas com Tato</h2><div class="feed41">
      ${jobs.map(({r,job})=>`<article><p class="eyebrow">${r.details.starts_at?date(r.details.starts_at):'Data a definir'}</p>
        <h3>${esc(r.details.title)}</h3><p>${esc(job.task)}</p>
        <button class="textBtn" data-draft="${r.id}">Ver preparação ${icon('arrow')}</button></article>`).join('')||'<p>Use Criar com Tato para começar seu primeiro rascunho.</p>'}</div>`;
    wire();
  }
  for(const b of root.querySelectorAll('[data-panel]'))b.onclick=()=>{
    current=b.dataset.panel;
    box.hidden=false;
    for(const tab of root.querySelectorAll('[data-panel]'))tab.setAttribute('aria-pressed',String(tab===b));
    ({pending:()=>reminders(box,tasks),compare:()=>compare(box,rooms),calendar:drawMonth,news:drawNews,tasks:drawTasks})[current]();
    box.focus({preventScroll:true});root.scrollIntoView({block:'start'});
  };
}
