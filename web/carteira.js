import {offlineControls} from './offline-store.js';
import {access,headerAccount} from './conta.js';
import {$,all,api,icon,esc,goBack,submit,consent,label,onSubmit,date,hour} from './ui.js';
import {theme} from './evento.js';
import {burst} from './palco.js';

const messages={promotion:'Sua vaga foi liberada',change:'O evento foi atualizado',cancel:'Evento cancelado',withdraw:'Inscrição cancelada',
  certificate:'Certificado disponível',arrival:'Presença registrada',booking:'Inscrição recebida'};
const state=t=>t.cancelled_at?'Evento cancelado':t.state==='cancelled'?'Inscrição cancelada':t.checked_at?'Presença registrada':
  t.state==='waiting'?'Na fila':'Confirmado';
const archived=t=>t.cancelled_at||t.state==='cancelled'||Date.parse(t.starts_at)+t.duration*60000<Date.now();
const tile=(t,i,cert)=>`<article class="walletTile ${theme(t)}">
  <div class="stubDate"><strong>${date(t.starts_at,{day:'2-digit'})}</strong>${date(t.starts_at,{month:'short'})}</div>
  <div><p class="eyebrow">${cert?'Certificado':state(t)}</p><h3>${esc(t.title)}</h3>
  <p>${date(t.starts_at)} · ${hour(t.starts_at)} · ${esc(t.city)}</p>
  <p>${esc(t.ticket_type)} · ${esc(t.organizer)}</p></div>
  <button class="btn navy" data-open-ticket="${i}">${cert?'Ver certificado':t.state==='waiting'?'Ver posição':archived(t)?t.checked_at?'Ver e avaliar':'Ver registro':'Abrir ingresso'} ${icon('arrow')}</button></article>`;

export async function walletPage(main,enabled,openTicket,initialTab){
  if(!enabled){
    main.innerHTML=`<section class="wrap page narrow">${goBack()}<h1>Minha carteira</h1><p>O acesso à carteira por e-mail está disponível no site publicado.</p><a class="textBtn" href="#ingresso">Consultar ingresso pelo código ${icon('arrow')}</a></section>`;
    return;
  }
  const scope=document.createElement('div');main.replaceChildren(scope);
  let section=initialTab||'ativos';
  async function show(welcome=false){
    const data=await api('wallet');
    if(!scope.isConnected)return;
    if(!data.connected){access(scope,show,'carteira');return;}
    const tickets=data.tickets,alerts=data.notices;
    const choices={ativos:'Ingressos',historico:'Histórico',certificados:'Certificados',avisos:'Avisos',perfil:'Perfil'};
    const unread=()=>alerts.filter(n=>n.unread).length;
    scope.innerHTML=`<section class="wrap page wallet">
      <div class="walletTop"><div><p class="eyebrow">Área do participante</p><h1>Minha carteira</h1>
        <p>${data.name?'Olá, '+esc(data.name)+' · ':''}${esc(data.email)}</p></div>
        <div class="actions"><a class="textBtn" href="#conta">Minha conta</a><button class="textBtn" id="refreshWallet">Atualizar</button>
          <button class="btn outline" id="logout">Sair</button></div></div>
      <nav class="walletNav" aria-label="Seções da carteira">${Object.entries(choices).map(([id,title])=>`<button data-page="${id}">${title}${id==='avisos'?'<span id="unread"></span>':''}</button>`).join('')}</nav>
      <div id="walletList"></div>
      <div id="offlineOptions"></div>
      <p id="walletError" class="feedback" role="alert"></p>
      <div class="actions"><a class="textBtn" href="#eventos">Explorar eventos ${icon('arrow')}</a>
      <a class="textBtn" href="#ingresso">Consultar outro código ${icon('ticket')}</a></div>
      <p>Faltou um ingresso? Confira se usou o e-mail da inscrição. Para trocar de conta, saia e entre com o outro endereço.</p>
    </section>`;
    offlineControls($('#offlineOptions'),tickets);
    const output=$('#walletList');
    const error=$('#walletError');
    const act=action=>async event=>{
      const btn=event.currentTarget;
      error.textContent='';btn.disabled=true;
      try{await action(btn);}catch(e){error.textContent=e.message;}finally{btn.disabled=false;}
    };
    $('#logout').onclick=act(async()=>{
      await api('wallet/logout',{});
      headerAccount(false);if(scope.isConnected)access(scope,show,'carteira');
    });
    $('#refreshWallet').onclick=act(()=>show());
    function count(){ $('#unread').textContent=unread()?' ('+unread()+')':''; }
    function draw(){
      if(!scope.isConnected)return;
      count();
      all('[data-page]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.page===section));
      let html='';
      const cert=section==='certificados';
      if(section==='perfil'){
        html=`<a href="#conta/perfil" class="textBtn">Foto e preferências da conta ${icon('arrow')}</a><form class="box profile"><h2>Seu perfil</h2><p>${esc(data.email)}</p><label>Como quer ser chamado?
          <input name="name" required minlength="2" maxlength="80" autocomplete="given-name" value="${esc(data.name)}"></label>
          <p>Este nome aparece só na carteira. Os ingressos mantêm o nome da inscrição.</p>${submit('Salvar nome')}</form>`;
      }else if(section==='avisos'){
        html=alerts.length?`<button class="textBtn" id="markRead">Marcar todos como lidos</button>`+alerts.map(n=>`
          <article class="noticeRow ${n.unread?'fresh':''}"><div><p>${n.unread?'Novo · ':''}${date(n.created_at)} · ${hour(n.created_at)}</p><h3>${messages[n.kind]}</h3>
          <p>${esc(n.title)}</p></div><button class="textBtn" data-open-ticket="${tickets.findIndex(t=>t.ticket===n.ticket)}">Ver detalhes ${icon('arrow')}</button></article>`).join(''):'<p>Nenhum aviso até agora.</p>';
      }else{
        const history=section==='historico';
        const rows=tickets.filter(t=>cert?t.cert_code:history?archived(t):!archived(t));
        if(section==='ativos')rows.reverse();
        html=rows.map(t=>tile(t,tickets.indexOf(t),cert)).join('')||`<div class="quiet"><img src="/assets/aceno.svg" alt=""><p>${cert?'Os certificados aparecem após o check-in nos eventos que oferecem essa opção.':history?'Os eventos encerrados e as inscrições canceladas aparecerão aqui.':'Você ainda não tem ingressos ativos com este e-mail.'}</p></div>`;
      }
      output.innerHTML=`<div class="walletBody"><h2>${choices[section]}</h2>${html}</div>`;
      if($('#markRead'))$('#markRead').onclick=act(async()=>{
        await api('wallet/seen',{});
        alerts.forEach(n=>n.unread=false);draw();
      });
      if($('.profile'))onSubmit($('.profile'),async({name},form)=>{
        await api('wallet/profile',{name});
        if(form.isConnected){await show();if(scope.isConnected)scope.querySelector('.feedback').textContent='Nome atualizado.';}
      });
      all('[data-open-ticket]').forEach(btn=>btn.onclick=act(async()=>{
        const t=tickets[Number(btn.dataset.openTicket)];
        const result=await api('tickets/read',{ticket:t.ticket});
        if(btn.isConnected)openTicket(result,cert||section==='avisos'&&!!t.cert_code,section);
      }));
    }
    all('[data-page]').forEach(b=>b.onclick=()=>{section=b.dataset.page;draw();});
    draw();
    if(welcome)burst($('.wallet h1'));
    window.scrollTo(0,0);
  }
  await show();
}
