import {readCode} from './leitura.js';
import {sales} from './pix.js';
import {managePage} from './gestao.js';
import {roles,headerAccount} from './conta.js';
import {studio,orgMark} from './estudio.js';
import {money} from '../src/core/planos/precos.js';
import {names} from './planos.js';
import {report,roster} from './metricas.js';
import {theme} from './evento.js';
import {central} from './central.js';
import {openPrivate} from './sala.js';
import {preparation} from './preparo.js';
import {research} from './validacao.js';
import {editEvent} from './editor.js';
import { $, all, api, label, submit, esc, date, hour, icon, onSubmit, goBack, notice } from './ui.js';

let actor={},access='',stream,frame,individual=false,canReadInbox=false;
const states={confirmed:'Confirmado',waiting:'Em espera',cancelled:'Cancelado'};
export function stopScan(){
  cancelAnimationFrame(frame);
  stream?.getTracks().forEach(t=>t.stop());
  stream=null;
}
export function leavePanel(){
  stopScan();
  if(individual && access && access!=='@account') api('logout',{},access).catch(()=>{});
  access='';canReadInbox=false;
}

let loading43;
export function preloadReader(){
  if(window.jsQR)return Promise.resolve();
  if(!loading43)loading43=new Promise((ok,fail)=>{
    const s=document.createElement('script');s.src='/assets/leitor.js';s.onload=ok;
    s.onerror=()=>{loading43=null;fail(Error('Leitor indisponível.'));};document.head.append(s);
  });
  return loading43;
}
async function camera(el,found) {
  await preloadReader();
  const input=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'}},audio:false});
  if(!el.isConnected) {input.getTracks().forEach(t=>t.stop());return;}
  stream=input;
  el.srcObject=input;el.hidden=false;
  await el.play();
  const canvas=document.createElement('canvas');
  const ctx=canvas.getContext('2d',{willReadFrequently:true});
  canvas.width=Math.min(800,el.videoWidth);
  canvas.height=canvas.width*el.videoHeight/el.videoWidth;
  let last=0;
  function scan(t){
    if(stream!==input || !el.isConnected) return;
    if(t-last>170) {
      last=t;
      ctx.drawImage(el,0,0,canvas.width,canvas.height);
      const pixels=ctx.getImageData(0,0,canvas.width,canvas.height);
      const result=readCode(window.jsQR,pixels.data,pixels.width,pixels.height);
      if(result?.data.startsWith('BC3:')) {found(result.data);return;}
    }
    frame=requestAnimationFrame(scan);
  }
  frame=requestAnimationFrame(scan);
}

async function loadDashboard(main,demo,key,node){
  const [person,list]=await Promise.all([api('admin/session',null,key),api('admin/events',null,key)]);
  if(!node.isConnected)return;
  actor=person;access=key;canReadInbox=person.role==='admin'&&person.org==='batatacore';
  dashboard(main,demo,list);
}
import {entranceGuide} from './experiencia46.js';
export async function login(main,demo,personal=false,activate=false,resetToken='',viaAccount=false){
  leavePanel();
  individual=personal;
  if(personal && resetToken)return recover(main,resetToken);
  if(viaAccount){
    const node=main.firstElementChild;
    try{await loadDashboard(main,demo,'@account',node);}
    catch(err){if(node?.isConnected)main.innerHTML=`<section class="wrap page narrow">${goBack('#conta','Minha conta')}<h1>Acesso ao painel</h1><p>${esc(err.message)}</p><a class="btn navy" href="#conta">Ver minha conta</a><a class="textBtn" href="#painel">Acessar com senha</a></section>`;}
    return;
  }
  if(personal) {
    const exclusive=document.body.classList.contains('exclusive39');
    main.innerHTML=`<section class="wrap page narrow">${goBack()}<h1>${activate?'Primeiro acesso':'Painel do organizador'}</h1>
      ${activate?'':exclusive?`<div class="note39"><p>A operação privada usa o e-mail autorizado e a senha do painel. Se ainda não definiu sua senha, escolha Primeiro acesso e confirme o link recebido por e-mail.</p><a class="textBtn" href="#demo">Conhecer a demonstração ${icon('arrow')}</a></div>`:`<div class="estimate35"><a class="textBtn" href="#conta">Acessar pela minha conta ${icon('arrow')}</a>
        <p>Você pode usar o código por e-mail da sua organização. A equipe de administração central usa a senha abaixo.</p>
        <a class="textBtn" href="#conta/organizar">Cadastrar uma organização</a></div>`}
      <div class="box"><p>${activate?'Use o e-mail autorizado pela equipe. Crie uma senha de pelo menos 12 caracteres.':'Entre com o e-mail da sua organização e sua senha pessoal.'}</p>
      <form>${label('E-mail','email','type="email" autocomplete="username" maxlength="254"')}
      ${label('Senha','password','type="password" maxlength="256" '+(activate?'minlength="12" autocomplete="new-password"':'autocomplete="current-password"'))}
      ${submit(activate?'Solicitar ativação':'Acessar painel')}</form>
      ${activate?'':'<button class="textBtn" id="forgot">Esqueci minha senha</button>'}
      <button class="textBtn" id="switchLogin">${activate?'Voltar para entrar':'Primeiro acesso'} ${icon('arrow')}</button></div>
      <p><a class="textBtn" href="#organizar">Quero organizar um evento ${icon('arrow')}</a></p></section>`;
    if(exclusive)entranceGuide(main,activate);
    if($('#forgot'))$('#forgot').onclick=()=>recover(main);
    $('#switchLogin').onclick=()=>login(main,demo,true,!activate);
    onSubmit($('main form'),async(input,form)=>{
      const data=await api(activate?'activate':'login',input);
      if(!form.isConnected)return;
      if(activate){
        form.innerHTML='<p role="status">Se o endereço estiver autorizado e pendente, confira o e-mail de confirmação. Após confirmar, volte aqui e entre com a senha escolhida.</p>';
        return;
      }
      form.reset();
      await loadDashboard(main,demo,data.token,form);
    });
    return;
  }
  main.innerHTML=`<section class="wrap page narrow">${goBack()}<h1>Painel do organizador</h1>
    <div class="box"><p>Acesse somente os eventos da sua organização.</p>
    ${notice(demo)}
    <form>${label('Chave da organização','key','type="password" autocomplete="off" maxlength="200"')}${submit('Acessar painel')}</form></div>
    <p><a class="textBtn" href="#organizar">Ainda não organizo eventos ${icon('arrow')}</a></p>
    </section>`;
  onSubmit($('main form'),async({key},form)=>{
    await loadDashboard(main,demo,key.trim(),form);
  });
}

function recover(main,token=''){
  main.innerHTML=`<section class="wrap page narrow"><button class="back">${icon('left')} Voltar ao painel</button>
    <h1>${token?'Crie uma nova senha':'Recuperar senha'}</h1><form class="box">
    ${token?label('Nova senha','password','type="password" minlength="12" maxlength="256" autocomplete="new-password"')+
      label('Confirme a senha','confirmation','type="password" autocomplete="new-password"'):
      label('E-mail da conta','email','type="email" autocomplete="email"')}
    ${submit(token?'Salvar senha':'Receber link')}</form></section>`;
  $('.back').onclick=()=>login(main,false,true);
  onSubmit($('main form'),async(data,form)=>{
    if(token && data.password!==data.confirmation)throw Error('As senhas precisam ser iguais.');
    await api(token?'reset':'recover',token?{password:data.password}:data,token);
    form.innerHTML='<p role="status">'+(token?'Senha atualizada. Volte ao painel para entrar.':'Se houver uma conta, você receberá um link por e-mail. Confira também a pasta de spam.')+'</p>';
    token='';
  });
}

function dashboard(main,demo,list){
  stopScan();
  const admin=actor.role==='admin',production=actor.role!=='reception';
  const active=list.filter(e=>!e.cancelled_at);
  const sum=key=>active.reduce((n,item)=>n+Number(item[key]||0),0);
  const pct=(n,total)=>total?Math.round(100*n/total)+'%':'—';
  const metrics=items=>`<div class="stats">${items.map(([label,value])=>`<div><p>${label}</p><strong>${value}</strong></div>`).join('')}</div>`;
  const editable=e=>production && !e.cancelled_at && !e.present && Date.parse(e.starts_at)>Date.now();
  main.innerHTML=`<section class="wrap page">
    <div class="listHead"><div><p class="eyebrow">${roles[actor.role]}</p><h1>Meus eventos</h1></div><button class="btn outline" id="out">Sair</button></div>
    <div id="orgHead"></div>
    ${notice(demo)}
    ${production?`<div class="hub38">
      <div><p class="eyebrow">Preparação · 4.0</p><h2>Antes de abrir as portas</h2>
      <p>${actor.phase==='rehearsal'?'Pré-lançamento ativo. A sala privada funciona separada da agenda pública e não faz cobranças reais.':'Prepare o roteiro, revise o ingresso e ensaie com a equipe.'}</p></div>
      <div class="actions">${actor.owner?`<button class="btn navy" id="private39">Operação privada ${icon('ticket')}</button>`:''}<button class="btn outline" id="drafts38">Rascunhos privados ${icon('arrow')}</button>
      ${canReadInbox?'<button class="btn outline" id="research38">Validação comercial</button>':''}</div>
    </div>`:''}
    ${metrics([['Confirmados',sum('confirmed')],['Ocupação',pct(sum('confirmed'),sum('capacity'))],['Na fila',sum('waiting')],['Presenças',sum('present')],['Desistências',sum('withdrawals')]])}
    <div class="actions">${production?`<button class="btn navy" id="new">${actor.phase==='local'?'Novo evento':'Novo rascunho'} ${icon('diagonal')}</button>`:''}<button class="btn outline" id="reload">Atualizar</button>
      ${admin?`${actor.owner&&actor.phase==='rehearsal'?'':'<button class="btn outline" data-admin="team">Equipe</button>'}<button class="btn outline" id="sales37">Vendas por Pix</button>`:''}
      ${canReadInbox?'<button class="btn outline" data-admin="applications">Novas organizações</button><button class="btn outline" data-admin="finance">Financeiro</button>':''}
      ${canReadInbox?'<button class="btn outline" id="requests">Propostas recebidas</button>':''}</div>
    <p id="delivery" role="status"></p><p id="error" class="feedback" role="alert"></p>
    <div class="adminList">${list.map(e=>`<article class="box eventBox ${theme(e)}"><p class="eyebrow">${e.cancelled_at?'Cancelado':Date.parse(e.starts_at)>Date.now()?'Na agenda':'Iniciado'} · ${esc(e.category)}</p>
      <h2>${esc(e.title)}</h2><p>${date(e.starts_at)} · ${hour(e.starts_at)} · ${esc(e.city)}</p>
      ${production?`<button class="textBtn" data-copy="${e.id}">Copiar para rascunhos</button> <button class="textBtn metricLink" data-report="${e.id}">Ver métricas ${icon('arrow')}</button>`:''}
      ${e.cancelled_at?'':`<progress aria-label="Ocupação" max="${e.capacity}" value="${e.confirmed}"></progress>
      <p>${e.confirmed}/${e.capacity} confirmados · ${e.waiting} em espera · ${e.present} presentes</p>
      <div class="actions"><button class="textBtn" data-manage="${e.id}">Lista e check-in ${icon('arrow')}</button>
      ${editable(e)?`<button class="textBtn" data-edit="${e.id}">Editar</button><a class="textBtn" href="#evento/${e.id}" target="_blank" rel="noopener">Ver página</a>`:''}</div>
      ${admin&&editable(e)?`<details class="cancel"><summary>Cancelar evento</summary>
        <p>O evento sairá da agenda e todos os ingressos serão invalidados. Confira a disponibilidade do envio de avisos.</p>
        <button class="btn outline" data-withdraw="${e.id}">Confirmar cancelamento</button>
        <p role="alert" class="feedback"></p></details>`:''}`}</article>`).join('')||'<p>Cadastre o primeiro evento da sua organização.</p>'}</div>
    </section>`;
  const orgHead=$('#orgHead');
  let org;
  api('admin/space',null,access).then(space=>{
    if(!orgHead.isConnected)return;
    org=space;
    orgHead.className='orgHead '+theme({theme:space.branding.color});
    orgHead.innerHTML=`${orgMark(space.branding)}<div><p class="eyebrow">Espaço da organização</p>
      <h2>${esc(space.name)}</h2><p>${esc(space.branding.tagline)}</p>${actor.owner&&actor.phase==='rehearsal'?'<p>Identidade em modo privado</p>':`<a class="textBtn" href="#organizacao/${esc(space.slug)}" target="_blank" rel="noopener">Página pública ${icon('diagonal')}</a>`}</div>
      ${admin?`<button class="btn navy" id="studio">Personalizar marca e documentos ${icon('arrow')}</button>`:''}`;
    if(admin)$('#studio').onclick=()=>studio(main,space,access,reload);
  }).catch(()=>{orgHead.textContent='Não foi possível carregar a marca. Atualize o painel.';});
  const delivery=$('#delivery');
  if(!demo&&production) api('admin/mail',null,access).then(({ready})=>{
    delivery.textContent=(ready?'Envio por e-mail ativo. ':'Envio por e-mail indisponível. ')+list.reduce((n,e)=>n+e.pending,0)+' aviso(s) pendente(s).';
  }).catch(()=>{delivery.textContent='Não foi possível conferir o envio de e-mails.';});
  all('[data-withdraw]').forEach(btn=>btn.onclick=async()=>{
    const e=list.find(x=>x.id===btn.dataset.withdraw);
    btn.disabled=true;
    try{await api('admin/events/'+e.id+'/cancel',{confirm:true,revision:e.revision},access);if(btn.isConnected)await reload();}
    catch(err){btn.nextElementSibling.textContent=err.message;btn.disabled=false;}
  });
  if(admin)$('#sales37').onclick=ev=>sales(main,access,reload,ev.currentTarget);
  all('[data-admin]').forEach(b=>b.onclick=()=>managePage(main,b.dataset.admin,actor,access,reload,b));
  $('#out').onclick=async()=>{
    if(access!=='@account')return login(main,demo,individual);
    try{await api('wallet/logout',{});headerAccount(false);location.hash='inicio';}
    catch(e){$('#error').textContent=e.message;}
  };
  if(canReadInbox) $('#requests').onclick=async ev=>{
    const button=ev.currentTarget;
    button.disabled=true;
    try {
      const requests=await api('admin/requests',null,access);
      if(!button.isConnected)return;
      const stages={nova:'Nova',conversa:'Em conversa',fechada:'Fechada',arquivada:'Arquivada'};
      const revenue=()=>money(requests.reduce((sum,r)=>sum+(r.stage==='fechada'?r.agreed_cents||0:0),0));
      const count=stage=>requests.filter(r=>r.stage===stage).length;
      main.innerHTML=`<section class="wrap page"><button class="back">${icon('left')} Voltar ao painel</button>
        <h1>Propostas recebidas</h1><p>Até 100 pedidos mais recentes · Valores acordados em propostas fechadas</p>
        <h2 id="revenue">${revenue()}</h2><p>Total negociado, sem confirmação de pagamento.</p>
        ${metrics([['Pedidos',requests.length],['Novos',count('nova')],['Em conversa',count('conversa')],['Fechados',count('fechada')],['Conversão',pct(count('fechada'),requests.length)]])}
        <div class="adminList">${requests.map(r=>`<article class="box">
        <h2>${esc(r.event_type)}</h2><p>Plano · ${esc(names[r.plan]||names.orientacao)} · ${r.frequency} ${r.frequency===1?'edição':'edições'}</p><p>${r.size} pessoas · ${date(r.created_at)}</p>
        <p>${esc(r.name)} · ${esc(r.email)}</p>
        <p>Estimativa de lançamento · ${r.estimate_cents==null?'Sob consulta':(r.plan==='parceria'?'a partir de ':'')+money(r.estimate_cents)}</p>
        <form data-proposal="${r.id}"><label>Etapa<select name="stage">${Object.entries(stages).map(([key,label])=>`<option value="${key}" ${r.stage===key?'selected':''}>${label}</option>`).join('')}</select></label>
        <label>Total acordado em reais<input name="amount" type="number" min="0" max="9999999.99" step="0.01" value="${r.agreed_cents==null?'':(r.agreed_cents/100).toFixed(2)}"></label>
        ${submit('Salvar etapa')}</form>
        <div data-space="${r.id}" ${r.stage==='fechada'||r.workspace?'':'hidden'}>${r.workspace?'Espaço criado · primeiro acesso pelo e-mail do pedido.':`
          <details><summary>Criar espaço para esta organização</summary><form data-provision="${r.id}">
          ${label('Nome público da organização','name','minlength="2" maxlength="80"')}
          <label class="consent"><input type="checkbox" name="confirm" required>Conferi os dados e autorizo o acesso de ${esc(r.email)} a este novo painel.</label>
          <p>O responsável deve usar Primeiro acesso no painel. Este passo não envia e-mail.</p>
          ${submit('Criar espaço e liberar primeiro acesso')}</form></details>`}</div></article>`).join('')||'<p>Nenhuma proposta recebida até agora.</p>'}</div>
        <p role="alert" id="error" class="feedback"></p></section>`;
      $('.back').onclick=reload;
      all('[data-provision]').forEach(form=>onSubmit(form,async data=>{
        const id=form.dataset.provision;
        const result=await api('admin/requests/'+id+'/space',{name:data.name,confirm:data.confirm==='on'},access);
        if(!form.isConnected)return;
        requests.find(r=>r.id===id).workspace=result.workspace;
        form.closest('[data-space]').textContent='Espaço criado. O responsável já pode usar Primeiro acesso no painel.';
      }));
      all('[data-proposal]').forEach(form=>onSubmit(form,async data=>{
        const amount=data.amount===''?null:Math.round(Number(data.amount)*100);
        await api('admin/requests/'+form.dataset.proposal+'/stage',{stage:data.stage,agreed_cents:amount},access);
        if(form.isConnected){
          const item=requests.find(r=>r.id===form.dataset.proposal);
          item.stage=data.stage;item.agreed_cents=amount;
          $('#revenue').textContent=revenue();
          $('[data-space="'+item.id+'"]').hidden=!item.workspace&&item.stage!=='fechada';
          $('.stats').outerHTML=metrics([['Pedidos',requests.length],['Novos',count('nova')],['Em conversa',count('conversa')],['Fechados',count('fechada')],['Conversão',pct(count('fechada'),requests.length)]]);
          form.querySelector('.feedback').textContent='Etapa salva.';
        }
      }));
    } catch(error) { if(button.isConnected)$('#error').textContent=error.message; }
    finally { button.disabled=false; }
  };
  async function reload(){
    const key=access;
    try {if(key)await loadDashboard(main,demo,key,main.firstElementChild);}
    catch(err){if($('#error'))$('#error').textContent=err.message;}
  }
  all('[data-report]').forEach(btn=>btn.onclick=()=>report(main,list.find(e=>e.id===btn.dataset.report),access,reload,btn));
  $('#reload').onclick=reload;window.scrollTo(0,0);
  if(production){
    const scanner={start:camera,stop:stopScan,preload:preloadReader};
    if(actor.owner)$('#private39').onclick=({currentTarget:b})=>openPrivate(main,access,reload,scanner,b);
    const prep=()=>preparation(main,demo,access,reload,actor,org?.branding.color,scanner);
    $('#drafts38').onclick=()=>prep().list();
    $('#new').onclick=()=>actor.phase==='local'?editor():prep().edit();
    all('[data-copy]').forEach(b=>b.onclick=()=>prep().copy(b.dataset.copy,'event',b));
    if(canReadInbox)$('#research38').onclick=()=>research(main,access,reload);
    if(actor.owner)central(main,access,reload,scanner,prep);
  }
  all('[data-edit]').forEach(btn=>btn.onclick=()=>editor(list.find(x=>x.id===btn.dataset.edit)));
  function editor(e){editEvent(main,demo,e,access,reload,org?.branding.color,actor.pix);}
  all('[data-manage]').forEach(btn=>btn.onclick=()=>{
    const e=list.find(r=>r.id===btn.dataset.manage);
    const base='admin/events/'+e.id;
    main.innerHTML=`<section class="wrap page"><button class="back">${icon('left')} Painel</button>
      <h1>${esc(e.title)}</h1>
      <div class="split"><div><h2>Participantes</h2><div class="fieldPair filtersRoster"><label>Buscar<input id="findPerson" type="search" placeholder="${production?'Nome, e-mail ou modalidade':'Nome ou modalidade'}"></label><label>Situação<select id="filterState"><option value="">Todas</option><option value="confirmed">Confirmados</option><option value="waiting">Em espera</option><option value="present">Presentes</option><option value="cancelled">Cancelados</option></select></label></div><p id="personCount" role="status"></p><div class="roster" id="roster"></div></div>
      <aside class="box"><h2>Confirmar presença</h2>
      <button class="textBtn" id="scan">${icon('qr')} Ler QR com câmera</button><video muted playsinline hidden id="reader"></video>
      <form>${label('Código de entrada (BC3:S1…)','ticket','autocomplete="off"')}${submit('Registrar entrada')}</form>
      <p role="status" id="check"></p></aside></div></section>`;
    $('.back').onclick=()=>{stopScan();reload();};
    const target=$('#roster'),video=$('#reader'),scan=$('#scan'),status=$('#check'),form=$('main form');
    let rows=[];
    const drawRoster=()=>roster(rows,target,states);
    $('#findPerson').oninput=drawRoster;
    $('#filterState').onchange=drawRoster;
    window.scrollTo(0,0);
    async function refresh(){
      try{
        rows=await api(base+'/registrations',null,access);
        if(target.isConnected)drawRoster();
      }catch(err){target.textContent=err.message;}
    }
    const stop=()=>{stopScan();video.hidden=true;scan.textContent='Ler QR com câmera';};
    scan.onclick=async()=>{
      if(stream){stop();return;}
      scan.disabled=true;
      try {
        scan.textContent='Parar câmera';
        await camera(video,code=>{
          stop();form.elements.ticket.value=code;
          status.textContent='QR lido. Confira o código e registre a entrada.';
          form.querySelector('[type=submit]').focus();
        });
      }catch{stop();status.textContent='Câmera indisponível. Use o código impresso no ingresso.';}
      finally{scan.disabled=false;}
    };
    onSubmit(form,async input=>{
      stop();status.textContent='';
      const r=await api(base+'/checkin',input,access);
      status.textContent='Presença registrada para '+r.name+' · '+r.ticket_type+'.';
      form.reset();await refresh();
    });
    refresh();
  });
}
