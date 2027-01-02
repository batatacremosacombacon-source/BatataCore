import {date,esc,hour,icon,onSubmit,submit} from './ui.js';
import {money} from '../src/core/planos/precos.js';
import {dueState,estimateCrowd,milestones} from '../src/core/eventos/numeros.js';
import {tato} from './tato.js';

const faces={
  star:'<g fill="#fff276" stroke="#112c50" stroke-width="2"><path d="M-14-12l4 8 9 1-7 6 2 9-8-4-8 4 2-9-7-6 9-1Z"/><path d="M14-12l4 8 9 1-7 6 2 9-8-4-8 4 2-9-7-6 9-1Z"/></g>',
  focus:'<g stroke="#102a53" stroke-width="3.5" fill="#a2f6ff" fill-opacity=".45"><circle cx="-14" cy="1" r="12"/><circle cx="14" cy="1" r="12"/><path d="M-2 0h4M-26 0l-9-5m61 5 9-5"/></g>',
  alert:'<path d="M-24-9l12-6m24 0 12 6M-7 20Q0 14 7 20" fill="none" stroke="#102a53" stroke-width="4"/>'
};
export function reaction(mood){
  return `<div class="mood42 ${mood}42">${tato.replace('<g stroke="#071e46" fill="#8968ef"',faces[mood]+'<g stroke="#071e46" fill="#8968ef"')}</div>`;
}
const status={done:'Concluída',late:'Atrasada',now:'Lembrete',later:'Agendada'};
const byDue=(a,b)=>Number(a.done)-Number(b.done)||a.due.localeCompare(b.due);
const options=[[0,'No prazo'],[15,'15 min antes'],[60,'1 hora antes'],[1440,'1 dia antes'],[10080,'7 dias antes']];
const dateInput=iso=>new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Sao_Paulo',dateStyle:'short'}).format(new Date(iso))+'T'+hour(iso);
const card=(t,buttons)=>`<article class="job42"><div>
  <b data-due="${t.id}">${status[dueState(t)]}</b> · ${date(t.due)} às ${hour(t.due)}
  <h3>${esc(t.title)}</h3>${t.room?'Edição · '+esc(t.room.title):esc(options.find(([k])=>k===t.lead)[1])}</div>
  <div class="actions">${buttons}</div></article>`;
export function monitor(root,tasks,button,label){
  function update(){
    if(!button.isConnected)return;
    let alerts=0;
    for(const t of tasks){
      const state=dueState(t);
      if(['late','now'].includes(state))alerts++;
      const item=root.querySelector(`[data-due="${t.id}"]`);
      if(item){
        item.className=state+'42';
        if(item.textContent!==status[state])item.textContent=status[state];
      }
    }
    const next=label+(alerts?' · '+alerts+' urgentes':'');
    if(button.textContent!==next)button.textContent=next;
    if(tasks.some(t=>!t.done))setTimeout(update,30000);
  }
  update();
}
export function reminders(root,tasks){
  const list=tasks.filter(t=>!t.done).sort(byDue);
  root.innerHTML=`<h2>Central de tarefas</h2><p>Pendências das suas edições em ordem de prazo · Brasília. Os lembretes aparecem apenas neste painel.</p>
    ${list.map(t=>card(t,`<button class="textBtn" data-room="${t.room.id}" data-tab="work">Abrir tarefas ${icon('arrow')}</button>`)).join('')||
    '<p>Nenhuma pendência. Crie uma tarefa em Operação privada, dentro de uma edição.</p>'}`;
  for(const t of list)root.querySelector(`[data-due="${t.id}"]`).className=dueState(t)+'42';
}
export function tasksPanel(host,room,save){
  const tasks=[...room.tasks].sort(byDue);
  const done=tasks.filter(t=>t.done).length;
  host.innerHTML=`<div class="scene39"><section class="box"><p class="eyebrow">Prazo em Brasília</p>
    <h2>Tarefas · ${done}/${tasks.length}</h2><progress aria-label="Tarefas concluídas" max="${tasks.length||1}" value="${done}"></progress>
    ${tasks.map(t=>card(t,`<button class="textBtn" data-toggle="${t.id}">${t.done?'Reabrir':'Concluir'}</button>
    <button class="textBtn" data-edit="${t.id}">Editar</button>`)).join('')||'<p>Que tal começar pela passagem de som ou pela conferência da portaria?</p>'}</section>
    <div class="box"><div class="tip42">${reaction(tasks.some(t=>dueState(t)==='late')?'alert':tasks.length&&done===tasks.length?'star':'focus')}
    <p>Os lembretes aparecem aqui e na central do painel. Sem envio de e-mail.</p></div><div id="form42"></div></div></div>`;
  const box=host.querySelector('#form42');
  function form(t){
    box.innerHTML=`<form><h3>${t?'Editar tarefa':'Nova tarefa'}</h3>
      <label>Tarefa<input name="title" value="${esc(t?.title)}" required minlength="2" maxlength="100"></label>
      <label>Prazo (Brasília)<input type="datetime-local" required name="due" value="${dateInput(t?.due||room.details.starts_at)}"></label>
      <label>Lembrar<select name="lead">${options.map(([k,v])=>`<option value="${k}" ${k===(t?.lead??60)?'selected':''}>${v}</option>`).join('')}</select></label>
      ${submit(t?'Salvar alterações':'Adicionar tarefa')}${t?'<button type="button" class="textBtn">Cancelar edição</button>':''}</form>`;
    if(t){
      box.querySelector('input').focus();
      box.querySelector('.textBtn').onclick=()=>form();
    }
    onSubmit(box.querySelector('form'),v=>save({action:t?'editTask':'task',id:t?.id,title:v.title,
      due:new Date(v.due+':00-03:00').toISOString(),lead:Number(v.lead)}));
  }
  form();
  for(const t of tasks){
    host.querySelector(`[data-toggle="${t.id}"]`).onclick=()=>save({action:'toggleTask',id:t.id,done:!t.done});
    host.querySelector(`[data-edit="${t.id}"]`).onclick=()=>form(t);
    host.querySelector(`[data-due="${t.id}"]`).className=dueState(t)+'42';
  }
}
const tiles=items=>`<div class="tiles42">${items.map(([name,value])=>`<div><small>${name}</small><strong>${value}</strong></div>`).join('')}</div>`;
export function compare(host,rooms){
  host.innerHTML=`<h2>Comparar edições</h2><p>Receita simulada de inscrições confirmadas, com descontos. Custos conforme o orçamento salvo em Resultado, incluindo tarifas.</p>
  ${rooms.length?`<div class="tabs38"><label>Comparar por<select id="metric42">
   <option value="profit">Saldo</option><option value="gross">Receita</option><option value="expense">Despesas</option><option value="occupancy">Ocupação</option></select></label>
   <label>Edições<select id="scope42"><option value="all">Todas</option><option value="open">Abertas</option><option value="closed">Encerradas</option></select></label></div>
   <div id="bars42" aria-live="polite"></div>`:'<p>Crie uma edição na Operação privada para ver os gráficos.</p>'}`;
  if(!rooms.length)return;
  const [metric,scope]=host.querySelectorAll('select');
  function draw(){
    const field=metric.value,format=n=>field==='occupancy'?n+'%':money(n);
    const rows=rooms.filter(r=>scope.value==='all'||r.closed===(scope.value==='closed'))
      .map(r=>({...r,...r.financial,occupancy:Math.round(100*r.confirmed/r.capacity)})).sort((a,b)=>b[field]-a[field]);
    const max=field==='occupancy'?100:Math.max(1,...rows.map(r=>Math.abs(r[field])));
    host.querySelector('#bars42').innerHTML=rows.length?tiles([['Receita','gross'],['Despesas','expense'],['Saldo','profit']].map(([k,f])=>[k,money(rows.reduce((v,r)=>v+r[f],0))]))+
      rows.map(r=>`<article class="job42"><div><small>${date(r.starts_at)} · ${r.closed?'Encerrada':'Aberta'} · ${r.confirmed}/${r.capacity} vagas</small>
      <h3>${esc(r.title)}</h3><progress class="${r[field]<0?'negative42':''}" value="${Math.abs(r[field])}" max="${max}" aria-label="${esc(r.title)}" aria-valuetext="${format(r[field])}"></progress>
      <b>${metric.selectedOptions[0].textContent} · ${format(r[field])}</b></div>
      <button class="textBtn" data-room="${r.id}" data-tab="balance">Ver resultado ${icon('arrow')}</button></article>`).join(''):'<p>Nenhuma edição nesta seleção.</p>';
  }
  metric.onchange=scope.onchange=draw;draw();
}

export function badges(host,room){
  const list=milestones(room),n=list.filter(a=>a[1]).length;
  const tips=['Confirme uma inscrição','Preencha todas as vagas','Registre uma presença','Conclua todas as tarefas','Encerre a edição','Receba uma nota'];
  host.innerHTML=`<section class="box"><div class="tip42">${reaction(n?'star':'focus')}<div><p class="eyebrow">Conquistas de Tato</p>
    <h2>${n} de ${list.length} nesta edição</h2><p>Os selos acompanham os dados atuais da sala.</p></div></div>
    <div class="medals42">${list.map(([name,ok],i)=>`<article class="${ok?'earned42':''}">
    <div>${icon(['ticket','users','qr','check','calendar','heart'][i])}</div><small>${ok?'Conquistado':'Pendente'}</small>
    <h3>${name}</h3>${tips[i]}</article>`).join('')}</div></section>`;
}
export function crowd(host,room){
  const d=room.details;
  const inputs=[['Procura',0,200,110,'%'],['Comparecimento',0,100,85,'%'],['Tempo para entrar',5,120,30,' min'],
    ['Filas de atendimento',1,20,2,''],['Tempo por pessoa',5,120,20,' s']];
  host.innerHTML=`<div class="scene39"><section class="box"><h2>Simular público</h2>
    <p>Teste uma previsão sem alterar as reservas.</p>
    <label>Capacidade<select><option value="${d.capacity}">Evento inteiro · ${d.capacity}</option>
      ${d.ticket_types.map(t=>`<option value="${t.capacity}">${esc(t.name)} · ${t.capacity}</option>`).join('')}</select></label>
    ${inputs.map(([label,min,max,value])=>`<label>${label} <output></output><input type="range" aria-label="${label}" min="${min}" max="${max}" value="${value}"></label>`).join('')}
    </section><section class="box" id="flow42" aria-live="polite"></section></div>`;
  const sliders=[...host.querySelectorAll('input')],capacity=host.querySelector('select');
  function draw(){
    const cap=+capacity.value;
    const data=sliders.map((el,i)=>{
      const text=el.value+inputs[i][4];
      el.previousElementSibling.textContent=text;el.setAttribute('aria-valuetext',text);
      return +el.value;
    });
    const s=estimateCrowd(cap,...data);
    host.querySelector('#flow42').innerHTML=`<p class="eyebrow">Ocupação prevista</p>
      <h2>${s.present} de ${cap} lugares</h2>
      <progress max="${cap}" value="${s.present}" aria-label="Presenças previstas"></progress>
      ${tiles([['Reservas',s.booked],['Fora do limite',s.overflow],['Lugares vazios',s.open],['Tempo total',s.minutes+' min']])}
      <div class="tip42">${reaction(s.queue?'alert':'star')}<p>${s.queue?`${s.queue} pessoas ainda sem entrada ao final de ${data[2]} min. Teste mais filas ou abra mais cedo.`:'A equipe consegue atender esse público no tempo previsto.'}</p></div>
      <small>Estimativa com todos na abertura, filas equilibradas e atendimento contínuo. A procura é relativa à capacidade.</small>`;
  }
  for(const control of [...sliders,capacity])control.oninput=draw;
  draw();
}
