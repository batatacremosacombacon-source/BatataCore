import {photoReader} from './leitor45.js';
import {esc,icon,hour,date,label,onSubmit,submit,normalize} from './ui.js';
import {dayCount,dayDate,hasEntered,prepareEntry,pendingQueue} from '../src/core/eventos/acesso43.js';
import {position} from '../src/core/eventos/lugares.js';

const unsynced=new Set();
function warn(event){
  event.preventDefault();
  event.returnValue=true;
}
function protect(key,pending){
  if(pending)unsynced.add(key);
  else unsynced.delete(key);
  if(unsynced.size)window.addEventListener('beforeunload',warn);
  else window.removeEventListener('beforeunload',warn);
}
const names={cancelled:'Cancelado',pending:'Pagamento pendente',waiting:'Na fila',confirmed:'Disponível'};
const feedback={redirect:'Outro posto. Confira a modalidade.',accepted:'Entrada liberada',duplicate:'Já registrada em outra leitura',invalid:'Sem reserva válida',closed:'Edição encerrada'};
export function liveGate(host,initial,ops,callbacks){
  const key='bc-portaria-43-'+initial.id;
  let storage;
  try{storage=window.sessionStorage;}catch{}
  const queue=pendingQueue(storage,key);
  protect(key,queue.items.length);
  let room=initial,day=callbacks.day,paused=!!queue.items.length,sending=false,refresh=false;
  const days=dayCount(room.details);
  const find=s=>host.querySelector(s);
  host.innerHTML=`<div class="cols38" id="live43"><div class="box"><p class="eyebrow">Portaria privada</p>
    <h2 id="count43"></h2>
    <progress id="progress49" aria-label="Entradas confirmadas no posto" max="1" value="0"></progress>
    <label>Posto de leitura<select id="lane49"><option value="">Todas as modalidades</option>
      ${room.details.ticket_types.map((t,i)=>`<option value="${i}">${esc([t.gate,t.name].filter(Boolean).join(' · '))}</option>`).join('')}</select></label>
    <label ${days===1?'hidden':''}>Data de entrada<select id="day43">${Array.from({length:days},(_,i)=>
      `<option value="${i+1}" ${day===i+1?'selected':''}>Dia ${i+1} · ${date(dayDate(room.details,i+1))}</option>`).join('')}</select></label>
    <p id="connection43"></p><p class="gateNote43">Com a sala aberta, a lista funciona sem rede. As entradas locais são provisórias até a sincronização. Mantenha esta aba aberta.</p>
    <div class="actions"><button id="mode43" class="textBtn"></button><button id="sync43" class="btn outline">Sincronizar agora</button></div>
    <p id="pending43" role="status"></p>
    <details id="pendingItems43" hidden><summary>Conferir fila local</summary><ul></ul></details>
    <p class="feedback" id="network43" role="alert"></p>
    <div id="reader43"><button class="textBtn" id="scan39">Ler QR com a câmera ${icon('qr')}</button>
    <div id="photo45"></div><video id="camera39" muted playsinline hidden></video>
    <form id="gate39">${label('Código de entrada','ticket','autocomplete="off" maxlength="70"')}
    <p id="holder43"></p>${submit('Confirmar entrada')}</form></div>
    <div id="receipt43" role="status" aria-live="polite"></div>
    <button hidden id="next49" class="btn navy">Ler próximo QR ${icon('qr')}</button>
    <details id="history49" hidden><summary>Últimas leituras nesta tela</summary><ol></ol></details><button class="textBtn" data-tab="tickets">Ver ingressos ${icon('arrow')}</button></div>
    <div class="box"><h2>Lista de participantes</h2><p>Selecione uma reserva para conferir o código.</p>
    <label class="filter38">Buscar por nome ou setor<input type="search" id="search39"></label>
    <label>Filtrar entradas<select id="state45"><option value="">Todas</option><option value="open">Confirmados a receber</option>
    <option value="inside">Já entraram</option><option value="queue">Provisórias neste aparelho</option></select></label>
    <div class="list39"></div>
    <details id="close43"><summary>Encerrar evento</summary><p>Sincronize todos os aparelhos primeiro. Isso encerra todos os dias e libera a avaliação na carteira.</p>
    <button class="textBtn" id="finish39">Confirmar encerramento</button></details></div></div>`;
  const live=find('#live43'),form=find('#gate39'),input=form.elements.ticket,search=find('#search39');
  const mode=find('#mode43'),sync=find('#sync43'),finish=find('#finish39'),video=find('#camera39'),scan=find('#scan39');
  const output=find('#receipt43'),status=find('#connection43');
  const lane=find('#lane49'),history=find('#history49'),next=find('#next49');
  const currentLane=()=>lane.value===''?null:Number(lane.value);
  const allowed=p=>currentLane()===null||room.details.ticket_types[currentLane()]?.name===p.ticket_type;
  function record(label,state){
    output.dataset.result=state;
    const line=document.createElement('li');
    line.textContent=hour(Date.now())+' · '+label;
    const list=history.querySelector('ol');
    list.prepend(line);
    if(list.children.length>6)list.lastChild.remove();
    history.hidden=false;
    next.hidden=room.closed;
  }
  const active=()=>live.isConnected;
  const local=p=>queue.items.some(x=>p.ref===x.ref&&day===x.day);
  const state=p=>hasEntered(p,day)?'Presente':local(p)?'Provisória':names[p.state];
  let connected=navigator.onLine,last=Date.now(),selected=callbacks.selected;
  const describe=p=>[p.name,p.ticket_type,room.details.ticket_types.find(t=>t.name===p.ticket_type)?.gate,position(room.details.ticket_types.find(t=>t.name===p.ticket_type),p.seat),state(p)].filter(Boolean).join(' · ');
  function pick(ticket){
    selected=ticket;
    const p=room.passes.find(p=>p.ticket===selected);
    input.value=p?.state==='confirmed'?'PRV-'+p.ticket:'';
    find('#holder43').textContent=p?describe(p):'';
    callbacks.pick(selected);
  }
  function controls(){
    mode.textContent=paused?'Retomar modo ao vivo':'Trabalhar sem conexão';
    mode.disabled=sync.disabled=sending;
    finish.disabled=sending||queue.items.length>0||paused||!connected;
    find('#day43').disabled=lane.disabled=next.disabled=sending;
    if(room.closed)next.hidden=true;
    form.querySelector('[type=submit]').disabled=sending;
    status.textContent=room.closed?'Portaria encerrada':(paused?'Modo local':connected?'Ao vivo · consulta a cada 5 s':'Sem conexão com a sala')+' · Atualização às '+hour(last);
    const size=queue.items.length;
    find('#pending43').textContent=size?size+(size===1?' entrada aguardando sincronização.':' entradas aguardando sincronização.'):'Nenhuma entrada pendente.';
    find('#pendingItems43').hidden=!size;
    find('#reader43').hidden=room.closed;
    find('#close43').hidden=room.closed;
  }
  function draw(){
    controls();
    const confirmed=room.passes.filter(p=>p.state==='confirmed'&&allowed(p));
    const progress=find('#progress49');
    progress.max=confirmed.length||1;progress.value=confirmed.filter(p=>hasEntered(p,day)).length;
    find('#count43').textContent='Presenças · '+confirmed.filter(p=>hasEntered(p,day)).length+' de '+confirmed.length;
    const byRef=new Map(room.passes.map(p=>[p.ref,p.name]));
    find('#pendingItems43 ul').innerHTML=queue.items.map(q=>`<li>${esc(byRef.get(q.ref)||'Reserva indisponível')} · Dia ${q.day}</li>`).join('');
    const term=normalize(search.value);
    const filter=find('#state45').value;
    const matches=room.passes.filter(p=>{
      const type=room.details.ticket_types.find(t=>t.name===p.ticket_type);
      return allowed(p)&&normalize([p.name,p.ticket_type,type?.sector,type?.gate].join(' ')).includes(term)&&
        (!filter||(filter==='open'&&p.state==='confirmed'&&!hasEntered(p,day)&&!local(p))||
          (filter==='inside'&&hasEntered(p,day))||(filter==='queue'&&local(p)));
    });
    find('.list39').innerHTML=matches.map(p=>`<button data-pick="${p.ticket}" aria-pressed="${selected===p.ticket}">
      <span>${esc(p.name)}<small>${esc(position(room.details.ticket_types.find(t=>t.name===p.ticket_type),p.seat))}</small></span>
      <small>${state(p)}</small></button>`).join('')||'<p>Nenhuma reserva nesta seleção.</p>';
    if(selected){
      const p=room.passes.find(p=>p.ticket===selected);
      find('#holder43').textContent=p?describe(p):'';
    }
  }
  async function update(force=false){
    if(!active()||sending||paused)return;
    sending=true;controls();
    try{
      const receipts=[];
      while(queue.items.length&&active()){
        const batch=queue.items.slice(0,50);
        const people=batch.map(entry=>room.passes.find(p=>p.ref===entry.ref));
        if(people.some(p=>!p))throw Error('Reabra a edição para conferir as reservas.');
        const {results}=await ops.gate(batch.map(({day,lane},i)=>({day,lane,ticket:people[i].ticket})));
        if(!Array.isArray(results)||results.length!==batch.length)throw Error('Resposta incompleta. Sincronize novamente.');
        queue.remove(batch.length);
        protect(key,queue.items.length);
        refresh=true;
        for(const [i,k] of results.entries()){
          if(active())record(people[i].name+' · Dia '+batch[i].day+' · '+feedback[k],k);
          receipts.push(`<p class="${k==='accepted'?'success':'feedback'}">${esc(people[i].name)} · Dia ${batch[i].day} · ${feedback[k]}</p>`);
          if(k==='accepted'&&!hasEntered(people[i],batch[i].day)){
            people[i].days=[...(people[i].days||[]),batch[i].day];
          }
        }
        if(active())output.innerHTML=receipts.join('');
      }
      if(!active())return;
      if(refresh||force||(await ops.pulse()).revision!==room.revision){
        const next=await ops.get();
        if(!active())return;
        room=next;refresh=false;callbacks.replace(next);
        if(room.closed)ops.scanner.stop();
        draw();
      }
      last=Date.now();connected=true;
      if(active())find('#network43').textContent='';
    }catch(err){
      connected=false;
      if(active())find('#network43').textContent=err.message+' Confira a fila antes de sair.';
    }finally{sending=false;if(active())controls();}
  }
  async function tick(){
    if(!active())return;
    if(!paused&&!document.hidden&&navigator.onLine&&!room.closed)await update();
    if(!navigator.onLine){connected=false;controls();}
    if(active())setTimeout(tick,5000);
  }
  mode.onclick=()=>{paused=!paused;controls();if(!paused)update(true);};
  sync.onclick=()=>{paused=false;update(true);};
  search.oninput=draw;find('#state45').onchange=draw;
  find('#day43').onchange=e=>{day=Number(e.target.value);callbacks.setDay(day);resetReading();};
  lane.onchange=resetReading;
  next.onclick=()=>{if(!room.closed)scan.click();};
  find('.list39').onclick=e=>{
    const b=e.target.closest('[data-pick]');if(!b)return;
    resetReading();pick(b.dataset.pick);draw();input.focus();
  };
  input.oninput=()=>{selected='';next.hidden=true;output.textContent='';output.dataset.result='';find('#holder43').textContent='';};
  function receive(value){
    ops.scanner.stop();
    if(!active())return;
    video.hidden=true;scan.textContent='Ler QR com a câmera';input.value='';input.oninput();
    if(/^BC3:STAFF-/i.test(value)){output.textContent='Use Convites e equipe para conferir a credencial.';return;}
    const match=room.passes.find(p=>'BC3:PRV-'+p.ticket===value);
    if(!match){output.textContent='Este QR não pertence à edição.';return;}
    if(!allowed(match)){
      const t=room.details.ticket_types.find(t=>t.name===match.ticket_type);
      output.textContent='Outro posto. Encaminhe para '+[t?.gate,t?.sector,match.ticket_type].filter(Boolean).join(' · ')+'.';
      record(output.textContent,'redirect');return;
    }
    pick(match.ticket);draw();
    if(match.state!=='confirmed'||hasEntered(match,day)||local(match)){
      input.value='';output.textContent='Entrada indisponível · '+state(match);record(output.textContent,'invalid');return;
    }
    form.querySelector('button').focus();output.textContent='Código lido. Confira o nome e confirme a entrada.';
  }
  function resetReading(){
    ops.scanner.stop();video.hidden=true;scan.textContent='Ler QR com a câmera';
    pick('');draw();output.textContent='';output.dataset.result='';next.hidden=true;
    form.querySelector('.feedback').textContent='';
  }
  photoReader(find('#photo45'),ops.scanner,'PRV',receive,resetReading);
  scan.onclick=async()=>{
    if(!video.hidden){ops.scanner.stop();video.hidden=true;scan.textContent='Ler QR com a câmera';return;}
    resetReading();scan.disabled=true;
    try{
      await ops.scanner.start(video,receive);
      scan.textContent='Parar câmera';
    }catch{ops.scanner.stop();video.hidden=true;output.textContent='Câmera indisponível. Digite o código ou use a lista.';}
    finally{scan.disabled=false;}
  };
  onSubmit(form,async({ticket})=>{
    if(sending)return;
    let item;
    output.textContent='';next.hidden=true;
    try{item=prepareEntry(room,ticket,day,queue.items,currentLane());}
    catch(error){record(error.message,'invalid');throw error;}
    try{queue.push(item);protect(key,true);}catch{throw Error('Armazenamento indisponível. A entrada não foi registrada.');}
    const person=room.passes.find(p=>p.ref===item.ref);
    callbacks.pick(person.ticket);
    input.value='';selected='';find('#holder43').textContent='';
    output.dataset.result='pending';
    output.textContent=person.name+' · Dia '+day+' · Entrada provisória.';
    draw();
    if(!paused&&navigator.onLine)await update();
  });
  finish.onclick=()=>{if(!finish.disabled)callbacks.close();};
  pick(selected);draw();
  if(queue.items.length)output.textContent='Fila recuperada nesta aba. Confira os nomes e sincronize.';
  if(!room.closed)setTimeout(tick,5000);
}
