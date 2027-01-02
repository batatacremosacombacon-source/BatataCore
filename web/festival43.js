import {esc,date} from './ui.js';
import {dayDate,entryCount} from '../src/core/eventos/acesso43.js';
import {dressed} from './tato.js';
import {download,calendarSeries} from './evento.js';
import {datesForPass} from '../src/core/eventos/programa45.js';

import {acts,stages,lineup,clashes} from '../src/core/eventos/programa45.js';
export {stages,lineup,clashes};
export function festival(now=Date.now()){
  const start=new Date(now+28*86400000);start.setUTCHours(19,0,0,0);
  const base={title:'Festival Sol de Dentro',category:'Festival',city:'Belo Horizonte, MG',venue:'Parque dos Ipês',
    cover:'luzes',theme:'uva',duration:360,startsAt:start.toISOString(),capacity:120,certificate:false,
    description:'Três dias de música, oficinas e encontros em um parque fictício. Um passe para circular pelos três palcos, com uma entrada por dia.',
    ticketTypes:[
      {name:'Pista',capacity:84,sector:'Gramado',gate:'Pórtico principal'},
      {name:'Espaço acessível',capacity:12,sector:'Mirante',columns:4,arrangement:'access',gate:'Rampa norte',accent:'bosque'},
      {name:'Camarote',capacity:24,price:9900,batches:[{after:4,price:11900},{after:12,price:13900}],sector:'Varanda',columns:6,arrangement:'box',gate:'Entrada B',accent:'solar'}
    ],coupons:[{code:'SOL10',percent:10}],
    studio:{ticket:'aurora',host:'Coletivo Sol de Dentro',monogram:'SOL',positions:[3,5,9],
      features:['','','access','','aisle','','','aisle','','','aisle','access'],note:'Passe para os três dias. Uma entrada por dia.'},
    page:{festival:'sol43',style:'poster',subtitle:'Um parque. Três palcos. Três dias.',host:'Coletivo Sol de Dentro',
      access:'Entrada sem degraus pela rampa norte. Corredor central até o Mirante.',
      questions:'Posso entrar novamente? | Cada passe vale uma vez em cada dia do festival.',
      program:acts.map((list,i)=>'Dia '+(i+1)+' | '+list[0]+' · '+list[3]+' · '+list[6]).join('\n')}};
  return base;
}
export const clock43=(d,offset)=>new Date(Date.parse(d.starts_at)+offset*60000)
  .toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit',hourCycle:'h23',timeZone:'America/Sao_Paulo'});
export function festivalView(host,room,state,pass,save){
  const personal=pass?.state==='confirmed'&&!room.closed;
  const original=personal?pass.itinerary||[]:[];
  state.picks=personal?[...original]:[...(state.scratch||[])];
  const d=room.details;
  const chosen=()=>lineup.filter(a=>state.picks.includes(a.id));
  const button=(day)=>`<button data-date43="${day}" aria-pressed="${state.day===day}">Dia ${day} · ${date(dayDate(d,day),{day:'2-digit',month:'short'})}</button>`;
  host.innerHTML=`<section class="box stage43"><div class="tip42"><div class="mood42 dance43">${dressed(d)}</div>
    <div><p class="eyebrow">Simulação · horário de Brasília</p><h2>Monte seu roteiro</h2>
    <p>Deslize o relógio para acompanhar os três palcos. ${personal?'Salve as escolhas no passe de '+esc(pass.name)+'.':'Prévia temporária. Abra um passe confirmado em Ingressos para salvar um roteiro.'}</p></div></div>
    <div class="tabs38">${[1,2,3].map(button).join('')}</div>
    <label>Relógio do festival <output id="time43"></output><input type="range" min="0" max="360" step="15" value="${state.minute}" aria-label="Relógio do festival"></label>
    <p id="liveActs43" role="status"></p><div class="acts43"></div>
    <p class="feedback" role="alert"></p><h3>Meu roteiro</h3><div id="picks43"></div>
    <div class="actions">
    ${personal?`<button class="btn navy" id="save45">Salvar no meu passe</button><button class="textBtn" data-tab="tickets">Voltar ao ingresso</button>`:''}
    <button class="btn outline" id="schedule45">Baixar roteiro na agenda</button></div><p id="dirty45" role="status"></p>
    <div class="actions"><button class="btn navy" data-tab="event">${room.closed?'Ver evento':'Reservar passe'}</button>
    <button class="textBtn" data-tab="door">Portaria do dia selecionado</button></div></section>`;
  const find=s=>host.querySelector(s);
  const today=()=>lineup.filter(a=>a.day===state.day);
  function clock(){
    const current=today().filter(a=>a.start<=state.minute&&a.end>state.minute);
    const time=clock43(d,state.minute);
    find('output').textContent=time;
    find('input').setAttribute('aria-valuetext',time);
    find('#liveActs43').textContent=(current.length?'Agora · '+current.map(a=>a.title).join(' / '):'Intervalo ou fim da programação')+
      ' · '+entryCount(room.passes,state.day)+' no dia '+state.day;
    for(const b of host.querySelectorAll('[data-act]'))b.classList.toggle('liveNow43',current.some(a=>a.id===b.dataset.act));
  }
  function draw(){
    for(const b of host.querySelectorAll('[data-date43]'))b.setAttribute('aria-pressed',String(+b.dataset.date43===state.day));
    find('.acts43').innerHTML=stages.map((s,i)=>`<article><h3>${s}</h3>${today().filter(a=>a.stage===i).map(a=>
      `<button data-act="${a.id}" aria-pressed="${state.picks.includes(a.id)}"><small>${clock43(d,a.start)} – ${clock43(d,a.end)}</small>
       <b>${esc(a.title)}</b>${state.picks.includes(a.id)?'✓ Remover':'+ Adicionar'}</button>`).join('')}</article>`).join('');
    find('#picks43').innerHTML=chosen().sort((a,b)=>a.day-b.day||a.start-b.start).map(a=>
      `<p>Dia ${a.day} · ${clock43(d,a.start)} · ${esc(a.title)} · ${stages[a.stage]}</p>`).join('')||'<p>Escolha uma atração para começar.</p>';
    for(const b of host.querySelectorAll('[data-act]'))b.onclick=()=>{
      const act=lineup.find(a=>a.id===b.dataset.act);
      const conflict=chosen().find(a=>a!==act&&clashes(a,act));
      if(conflict){find('.feedback').textContent='Esse horário coincide com '+conflict.title+'. Remova essa atração para trocar.';return;}
      state.picks=state.picks.includes(act.id)?state.picks.filter(k=>k!==act.id):[...state.picks,act.id];
      find('.feedback').textContent='';draw();find(`[data-act="${act.id}"]`).focus({preventScroll:true});
    };
    const dirty=original.length!==state.picks.length||original.some(id=>!state.picks.includes(id));
    if(personal)find('#save45').disabled=!dirty;
    else state.scratch=[...state.picks];
    find('#dirty45').textContent=personal&&dirty?'Alterações pendentes. Salve antes de trocar de aba.':'';
    find('#schedule45').disabled=!state.picks.length;
    clock();
  }
  if(personal)find('#save45').onclick=()=>save(state.picks);
  find('#schedule45').onclick=()=>download('Roteiro-BatataCore.ics',calendarSeries(datesForPass(room,state.picks)),'text/calendar;charset=utf-8');
  find('input').oninput=e=>{state.minute=Number(e.target.value);clock();};
  for(const b of host.querySelectorAll('[data-date43]'))b.onclick=()=>{state.day=+b.dataset.date43;find('.feedback').textContent='';draw();};
  draw();
}
