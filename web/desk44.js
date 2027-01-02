import {teamPlan,shiftLabel} from './equipe49.js';
import {esc,icon,date,hour,onSubmit,submit} from './ui.js';
import {photoReader} from './leitor45.js';
import {badgePrint} from './comercial45.js';
import {money} from '../src/core/planos/precos.js';
import {download} from './evento.js';
import {dayCount} from '../src/core/eventos/acesso43.js';

const labels={pending:'Aguardando resposta',active:'Credencial ativa',declined:'Convite recusado',accepted:'Convite usado',revoked:'Revogado'};
export function deskView(host,room,ops,save,accept){
  const q=s=>host.querySelector(s),d=room.details;
  host.innerHTML=`<div id="team49"></div><div class="scene39"><div class="box">
    <p class="eyebrow">Lista privada · ${room.roster.length} de 400</p><h2>Convites e equipe</h2>
    ${room.closed?'<p>Edição encerrada.</p>':`<p>Crie um PDF para testar aqui. Um convite só vira reserva ao concluir a inscrição. Nenhum envio automático.</p>
    <form id="issue44"><label>Documento<select name="kind"><option value="invite">Convite personalizado</option><option value="staff">Credencial de equipe</option></select></label>
    <label>Nome no documento<input name="name" required minlength="2" maxlength="70"></label>
    <label hidden>Função<input name="role" minlength="2" maxlength="36" placeholder="Produção"></label>
    <label><span>Mensagem</span><textarea name="note" maxlength="240" rows="3"></textarea></label>
    ${submit('Adicionar à lista')}</form><div class="card44" id="preview44"></div>`}
    </div><aside class="box"><h2>Verificar credencial</h2>
    <p>Para equipe, use o código STAFF desta edição. Para participantes, use a Portaria.</p>
    <form id="verify44"><label>Código de equipe<input name="code" required maxlength="60" placeholder="STAFF-…" autocomplete="off"></label>
    ${submit('Verificar agora')}</form>
    <video id="video44" hidden playsinline muted></video>
    <button class="textBtn" id="scan44">${icon('qr')} Usar câmera</button><p role="status" id="match44"></p><div id="staffPhoto45"></div></aside></div>
    <div id="sheet45"></div>
    <h2>Documentos da edição</h2>
    <label>Filtrar lista<input id="filter44" type="search" placeholder="Nome, função ou situação"></label>
    <p id="err44" class="feedback" role="alert"></p><div id="list44" class="grid44"></div>`;
  teamPlan(q('#team49'),room,save);
  badgePrint(q('#sheet45'),room,ops);
  const form=q('#issue44');
  if(form){
    const {kind,name,role,note}=form.elements;
    function preview(){
      const staff=kind.value==='staff';
      role.parentElement.hidden=role.disabled=!staff;role.required=staff;
      note.previousElementSibling.textContent=staff?'Área de acesso (até 60 caracteres)':'Mensagem (até 240 caracteres)';
      note.maxLength=staff?60:240;
      note.setCustomValidity(note.value.length>note.maxLength?'Encurte o texto para o limite do documento.':'');
      q('#preview44').innerHTML=`<p class="eyebrow">${staff?'Equipe':'Convite'} · ${date(d.starts_at)} · ${hour(d.starts_at)}</p>
      <b>${esc(d.title)}</b><h3>${esc(name.value||'Seu nome aqui')}</h3>
      ${staff?`<strong>${esc(role.value)}</strong>`:''}<p>${esc(note.value)}</p><small>${esc(d.venue)} · ${esc(d.city)}</small>`;
    }
    form.oninput=preview;kind.onchange=preview;preview();
    onSubmit(form,v=>save({...v,action:'issue'}));
  }
  const list=q('#list44'),filter=q('#filter44');
  function draw(){
    list.innerHTML=room.roster.slice().reverse().map(item=>{
      const {id,name,role,note,state,kind}=item;
      if(![name,role,labels[state]].join(' ').toLowerCase().includes(filter.value.trim().toLowerCase()))return '';
      return `<article class="box" data-person="${id}"><p class="eyebrow">${labels[state]}</p>
        <h3>${esc(name)}</h3><b>${esc(role)}</b><p>${esc(note)}</p>
        ${kind==='staff'?`<code>STAFF-${id}</code>`:''}
        ${room.closed||!['pending','active'].includes(state)?'':`<div class="actions">
        <button class="btn navy" data-do="pdf">Baixar ${kind==='staff'?'credencial':'convite'}</button>
        ${kind==='invite'?`<button class="textBtn" data-do="book">Aceitar e reservar</button>
        <button class="textBtn" data-do="declined">Recusar</button>`:''}
        <button class="textBtn" data-do="revoked">Revogar</button></div>`}</article>`;
    }).join('')||'<p>Nenhum documento encontrado.</p>';
  }
  filter.oninput=draw;draw();
  list.onclick=async e=>{
    const b=e.target.closest('[data-do]');
    if(!b)return;
    const item=room.roster.find(r=>r.id===b.closest('article').dataset.person);
    const task=b.dataset.do;
    if(task==='book')return accept(item);
    if(task!=='pdf')return save({action:'respond',id:item.id,state:task});
    b.disabled=true;
    try{
      const file=await ops.card(item.id);
      if(b.isConnected)download(item.kind==='staff'?'Credencial-privada.pdf':'Convite-privado.pdf',file,'application/pdf');
    }catch(err){if(b.isConnected)q('#err44').textContent=err.message;}
    finally{b.disabled=false;}
  };
  const out=q('#match44'),video=q('#video44'),scan=q('#scan44');
  let turn=0;
  async function check(code){
    const serial=++turn;
    const id=code.trim().replace(/^BC3:/i,'').match(/^STAFF-([0-9a-f-]{36})$/i)?.[1]?.toLowerCase();
    out.textContent='Verificando…';
    try{
      const record=id?await ops.staff(id):null;
      if(!out.isConnected||serial!==turn)return;
      out.textContent=!record||record.state==='unknown'?'Credencial não reconhecida nesta edição.':record.state==='closed'?'Evento encerrado.':
        record.state!=='active'?'Credencial revogada.':'Ativa · '+[record.name,record.role,record.note,...(record.shifts||[]).map(shiftLabel)].filter(Boolean).join(' · ');
    }catch{if(serial===turn)out.textContent='Sem conexão. Verifique novamente antes de liberar o acesso.';}
  }
  onSubmit(q('#verify44'),v=>check(v.code));
  function stop(){ops.scanner.stop();video.hidden=true;scan.textContent='Usar câmera';}
  function resetReading(){stop();turn++;out.textContent='';q('#verify44').elements.code.value='';}
  photoReader(q('#staffPhoto45'),ops.scanner,'STAFF',value=>{stop();q('#verify44').elements.code.value=value;return check(value);},resetReading);
  scan.onclick=async()=>{
    if(!video.hidden)return stop();
    resetReading();scan.disabled=true;video.hidden=false;scan.textContent='Fechar câmera';out.textContent='';
    try{await ops.scanner.start(video,value=>{stop();check(value);});}
    catch{stop();out.textContent='Câmera indisponível. Digite o código de equipe.';}
    finally{scan.disabled=false;}
  };
}

export function controlBoard(host,room,fetchBoard){
  host.innerHTML=`<section class="board44">
    <div class="split"><div><p class="eyebrow">Operação privada · Ao vivo</p><h2>${esc(room.details.title)}</h2></div>
    <div class="actions"><button data-refresh class="btn outline">Atualizar agora</button><button class="textBtn" data-hold>Pausar atualização</button>
    <button class="textBtn" data-full hidden>Tela cheia</button></div></div>
    <p data-time>Consultando o servidor…</p><p role="alert" class="feedback"></p><div data-totals></div>
    <div class="traffic45"><h3>Entradas sincronizadas na última hora</h3>
      <label ${dayCount(room.details)===1?'hidden':''}>Dia do passe<select data-flowday>${[1,2,3].map(i=>`<option value="${i}">Dia ${i}</option>`).join('')}</select></label>
      <div data-flow></div>
      <small>Quatro intervalos de 15 minutos pelo horário da confirmação no servidor. Uma entrada offline entra na conta ao sincronizar.</small></div></section>`;
  const board=host.firstElementChild,q=s=>board.querySelector(s);
  const full=q('[data-full]'),refresh=q('[data-refresh]'),hold=q('[data-hold]');
  if(board.requestFullscreen&&document.fullscreenEnabled){
    full.hidden=false;
    full.onclick=async()=>{try{await (document.fullscreenElement?document.exitFullscreen():board.requestFullscreen());}
      catch{full.hidden=true;}};
    board.onfullscreenchange=()=>{full.textContent=document.fullscreenElement?'Sair da tela cheia':'Tela cheia';};
  }
  let paused=false,timer,busy=false;
  const festival=dayCount(room.details)>1;
  let rolling;
  const flowDay=q('[data-flowday]');
  function traffic(){
    if(!rolling)return;
    const values=rolling[+flowDay.value-1],max=Math.max(1,...values);
    q('[data-flow]').innerHTML=values.map((n,i)=>`<div><small>${['60 a 45 min','45 a 30 min','30 a 15 min','Últimos 15 min'][i]}</small>
      <progress aria-label="Intervalo ${i+1}" max="${max}" value="${n}"></progress><strong>${n}</strong></div>`).join('');
  }
  flowDay.onchange=traffic;
  async function tick(){
    if(!board.isConnected||busy)return;
    clearTimeout(timer);
    if(!document.hidden){
      busy=true;refresh.disabled=true;
      try{
        const {at,sectors,closed,revision,flow}=await fetchBoard();
        if(!board.isConnected)return;
        rolling=flow;traffic();
        const sum=k=>sectors.reduce((s,t)=>s+t[k],0);
        const total=sum('capacity'),active=sum('confirmed'),booked=active+sum('pending');
        const tiles=[['Presenças únicas',sum('present')],['Confirmados',active],['Vagas livres',total-booked],['Fila',sum('waiting')],['Receita simulada',money(sum('gross'))]];
        q('[data-totals]').innerHTML=`<div class="numbers44">${tiles.map(([label,value])=>`<div>${label}<strong>${value}</strong></div>`).join('')}</div>
          <h3>${booked} de ${total} vagas ocupadas · ${sum('pending')} pagamentos pendentes</h3>
          <div class="grid44">${sectors.map(s=>{
            const held=s.confirmed+s.pending;
            return `<article class="box"><p class="eyebrow">${held>=s.capacity?'Lotado':held>=s.capacity*.9?'Últimas vagas':'Disponível'} · Lote ${s.batch} · ${s.price?money(s.price):'Grátis'}</p>
            <h3>${esc(s.name)}</h3><progress aria-label="Ocupação de ${esc(s.name)}" value="${held}" max="${s.capacity}"></progress>
            <p>${held}/${s.capacity} reservados · ${s.waiting} na fila</p>
            <b>Presenças · ${s.present} de ${s.confirmed}</b>
            ${festival?`<p>${s.days.map((n,i)=>'Dia '+(i+1)+' · '+n).join(' / ')}</p>`:''}
            <p>${money(s.gross)} em confirmações</p></article>`;
          }).join('')}</div>`;
        q('[data-time]').textContent=(closed?'Encerrada':paused?'Atualização pausada':'Atualização a cada 5 s')+' · '+new Date(at).toLocaleTimeString('pt-BR',{timeZone:'America/Sao_Paulo'})+' de Brasília'+(revision!==room.revision?' · Há mudanças. Atualize a sala antes de operar.':'');
        q('.feedback').textContent='';
        if(closed){paused=true;hold.hidden=true;}
      }catch{q('.feedback').textContent='Dados desatualizados. Verifique a conexão e a sessão.';}
      finally{busy=false;refresh.disabled=false;}
    }
    if(!paused&&board.isConnected)timer=setTimeout(tick,5000);
  }
  hold.onclick=()=>{paused=!paused;hold.textContent=paused?'Retomar atualização':'Pausar atualização';clearTimeout(timer);
    if(!paused)tick();else q('[data-time]').textContent=q('[data-time]').textContent.replace('Atualização a cada 5 s','Atualização pausada');};
  refresh.onclick=tick;tick();
}
