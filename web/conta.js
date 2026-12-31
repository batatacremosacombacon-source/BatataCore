import {$,all,api,consent,date,esc,goBack,hour,icon,label,onSubmit,submit} from './ui.js';
import {payments} from './pix.js';
import {highlights,personalCalendar} from './minha-agenda.js';
import {theme} from './evento.js';
import {burst} from './palco.js';
import {puppet} from './mascote.js';
import {resize} from './estudio.js';

export const roles={admin:'Administrador',producer:'Produtor',reception:'Recepção'};
const avatar=user=>user.avatar?`<img class="avatar36" src="${esc(user.avatar)}" alt="">`:
  `<span class="avatar36" aria-hidden="true">${esc([...(user.name||user.email||'B')][0].toUpperCase())}</span>`;
const mark=org=>org.has_logo?`<img class="orgMark" src="/api/v1/logos/${esc(org.slug)}?v=${org.design_revision}" alt="">`:
  `<span class="monogram36" aria-hidden="true">${esc([...org.name][0])}</span>`;
export function headerAccount(active){
  if(document.body.classList.contains('exclusive39'))return;
  const label=$('#accountLabel');
  if(label)label.innerHTML=active?'Minha conta':'Entrar<span class="create36"> ou criar conta</span>';
}
export function access(main,done,mode=''){
  const org=mode==='organizar';
  const wallet=mode==='carteira';
  const follow=mode.startsWith('seguir-');
  main.innerHTML=`<div class="wrap page auth36">${goBack()}
    <div class="authSplit36"><section>
     <p class="eyebrow"><span></span>${org?'Área do organizador':wallet?'Minha carteira':'Conta BatataCore'}</p>
     <h1>${org?'Crie seu espaço.':follow?'Acompanhe a agenda.':'Tudo pronto para o próximo encontro?'}</h1>
     <p class="lead">${org?'Confirme o e-mail e apresente sua organização. A equipe analisa o pedido antes de liberar o painel.':follow?'Entre para seguir esta organização e ver as próximas datas na sua conta.':'Acesse ingressos, certificados e a programação de quem você segue.'}</p>
     <div class="salute36" aria-hidden="true">${puppet}<span>Oi, que bom te ver!</span></div>
    </section>
    <div class="box login36" id="entry"></div></div>
    <div class="accessLinks36"><a class="textBtn" href="#ingresso">${icon('ticket')} Consultar ingresso pelo código</a>
      <a class="textBtn" href="#painel">Acesso com senha da organização ${icon('arrow')}</a></div></div>`;
  const entry=$('#entry');
  function start(create,email=''){
    entry.innerHTML=`${document.body.classList.contains('exclusive39')?'<p class="note39">Pré-lançamento. Só o endereço autorizado recebe códigos. <a href="#demo">Explorar a demonstração</a></p>':''}<div class="switch36"><button aria-pressed="${!create}" id="signIn">Entrar</button>
      <button aria-pressed="${create}" id="signUp">Criar conta</button></div>
      <h2>${create?'Vamos começar?':'Entre pelo e-mail'}</h2>
      <p>${create?'Uma conta para participar e organizar. Você recebe um código por e-mail, sem precisar criar senha.':'Use o endereço das suas inscrições. No primeiro acesso, o código também cria sua conta.'}</p>
      <form>${create?label('Como gostaria de ser chamado?','name','autocomplete="given-name" minlength="2" maxlength="80"'):''}
      ${label('Seu e-mail','email','type="email" maxlength="254" autocomplete="email"')}
      ${consent}${submit('Receber código de acesso')}</form>
      <button id="haveCode" class="textBtn">Já recebi um código</button><div id="oauth37"></div>${mode==='google-erro'?'<p role="alert">O acesso pelo Google não foi concluído. Entre pelo e-mail ou tente novamente.</p>':''}`;
    const form=entry.querySelector('form');
    form.elements.email.value=email;
    const google=entry.querySelector('#oauth37');
    api('google/status').then(({enabled})=>{
      if(!enabled||!google.isConnected)return;
      google.innerHTML='<button type="button" class="btn outline">Continuar com Google</button><p>Use a mesma conta das suas inscrições. Ao continuar, você aceita o aviso de privacidade.</p>';
      google.querySelector('button').onclick=async ev=>{
        const btn=ev.currentTarget;
        if(!form.elements.consent.reportValidity())return;
        btn.disabled=true;
        try{
          const {url}=await api('google/start',{consent:true});
          if(btn.isConnected)location.assign(url);
        }catch(e){btn.disabled=false;form.querySelector('.feedback').textContent=e.message;}
      };
    }).catch(()=>{});
    $('#signUp').onclick=()=>start(true,form.elements.email.value);
    $('#signIn').onclick=()=>start(false,form.elements.email.value);
    $('#haveCode').onclick=()=>{
      if(form.elements.email.reportValidity())verify(form.elements.email.value.trim(),form.elements.namedItem('name')?.value);
    };
    onSubmit(form,async({email,name})=>{
      await api('wallet/request',{email,consent:true});
      if(form.isConnected)verify(email.trim(),name);
    });
  }
  function verify(email,name){
    entry.innerHTML=`<p class="eyebrow">Acesso por e-mail</p><h2>Confira seu e-mail</h2>
      <p>Digite os oito números enviados para <strong>${esc(email)}</strong>. O envio pode levar alguns minutos. Confira também o spam.</p>
      <form>${label('Código de acesso','code','inputmode="numeric" autocomplete="one-time-code" maxlength="8" minlength="8" pattern="[0-9]{8}"')}
      ${submit('Confirmar e entrar')}</form>
      <p>O código vale por 15 minutos após o envio. Aguarde cinco minutos entre pedidos.</p>
      <button class="textBtn" id="changeEmail">Trocar e-mail ou pedir novo código</button>`;
    entry.querySelector('input').focus();
    $('#changeEmail').onclick=()=>start(!!name,email);
    onSubmit(entry.querySelector('form'),async({code},form)=>{
      await api('wallet/confirm',{email,code,name:name?.trim()||undefined});
      headerAccount(true);
      if(form.isConnected)await done(true);
    });
  }
  start(mode==='criar'||org);
}
function profile(main,data){
  main.innerHTML=`<section class="wrap page narrow">${goBack('#conta','Minha conta')}<h1>Meu perfil</h1>
    <form class="box profile36"><div class="avatarEdit36"><div id="portrait">${avatar(data)}</div>
      <div><label>Foto de perfil<input id="profileImage" type="file" accept="image/png,image/webp,image/jpeg"></label>
      <button class="textBtn" type="button" id="clearImage">Remover foto</button></div></div>
      <p>A foto fica na sua conta. Use PNG, JPG ou WebP de até 4 MB.</p>
      ${label('Como gostaria de ser chamado?','name','maxlength="80" minlength="2" autocomplete="given-name"')}
      <p>Seu nome de perfil não altera os documentos já emitidos.</p>
      <label>Cidade de interesse<input name="city" maxlength="80" autocomplete="address-level2" placeholder="Ex. Ipatinga"></label>
      <label>O que você gosta de fazer?<input name="interest" maxlength="55" placeholder="Ex. Oficinas, fotografia ou música"></label>
      <label class="consent"><input type="checkbox" name="reminders" ${data.prefer_reminder?'checked':''}>Pré-selecionar o lembrete por e-mail nas próximas inscrições. Posso mudar em cada evento.</label>
      ${submit('Salvar perfil')}<p role="status" id="savedProfile"></p>
      <a class="textBtn" href="#conta">Voltar à conta ${icon('arrow')}</a>
    </form></section>`;
  const form=$('main form'),photo=$('#profileImage'),save=form.querySelector('[type=submit]'),status=$('#savedProfile');
  for(const key of ['name','city','interest'])form.elements.namedItem(key).value=data[key]||'';
  let image,version=0;
  function draw(value){image=value;$('#portrait').innerHTML=avatar({...data,avatar:value});}
  photo.onchange=async()=>{
    if(!photo.files[0])return;
    const current=++version;save.disabled=true;
    try{const value=await resize(photo.files[0],true);if(current===version&&form.isConnected)draw(value);}
    catch{status.textContent='Não foi possível abrir a foto. Confira o formato e o tamanho.';}
    finally{if(current===version)save.disabled=false;}
  };
  $('#clearImage').onclick=()=>{version++;photo.value='';save.disabled=false;draw(null);};
  form.oninput=()=>{status.textContent='';};
  onSubmit(form,async values=>{
    await api('account/preferences',{...values,avatar:image,reminders:values.reminders==='on'});
    status.textContent='Perfil salvo.';burst(save);
  });
}
const orgHref=slug=>'#organizacao/'+encodeURIComponent(slug);
const orgCard=org=>`<a class="directory36 ${theme({theme:org.color})}" href="${orgHref(org.slug)}">${mark(org)}<strong>${esc(org.name)}</strong>${icon('arrow')}</a>`;
function schedule(list){
  return list.map(e=>`<a class="date36" href="#evento/${e.id}"><span><b>${date(e.starts_at,{day:'2-digit'})}</b>${date(e.starts_at,{month:'short'})}</span>
    <div><strong>${esc(e.title)}</strong><p>${esc(e.city)} · ${hour(e.starts_at)}${e.name?' · '+esc(e.name):''}</p></div>${icon('arrow')}</a>`).join('');
}
export async function accountPage(main,enabled,section=''){
  if(!enabled){main.innerHTML=`<section class="wrap page narrow">${goBack()}<h1>Minha conta</h1><p>A conta está disponível no site publicado.</p></section>`;return;}
  const scope=document.createElement('div');main.replaceChildren(scope);
  async function show(welcome=false){
    const data=await api('account');
    if(!scope.isConnected)return;
    headerAccount(data.connected);
    if(!data.connected){access(scope,show,section);return;}
    if(section==='agenda')return personalCalendar(scope,data.upcoming);
    if(section==='pagamentos'||/^pix-[a-f0-9-]{36}$/.test(section))return payments(scope,section.startsWith('pix-')?section.slice(4):null);
    if(/^evento-[a-f0-9-]{36}$/.test(section)){location.hash='evento/'+section.slice(7);return;}
    if(section==='perfil'){profile(main,data);return;}
    if(section.startsWith('seguir-')&&/^[a-z0-9-]{2,64}$/.test(section.slice(7))){
      location.hash=orgHref(section.slice(7));return;
    }
    const member=data.member,pending=data.application?.status==='pending';
    if(section==='organizar'&&!member&&!pending&&!data.suspended){
      scope.innerHTML=`<section class="wrap page narrow">${goBack('#conta','Minha conta')}<p class="eyebrow">Área do organizador</p>
      <h1>Apresente sua organização</h1><p>O acesso será vinculado a <b>${esc(data.email)}</b>. Você acompanha a análise pela sua conta.</p>
      <form class="box">${label('Nome público da organização','name','minlength="2" maxlength="80" autocomplete="organization"')}
      ${label('Cidade de atuação','city','minlength="2" maxlength="80"')}
      <label>Que eventos você pretende realizar?<textarea name="purpose" required minlength="10" maxlength="500" rows="4"></textarea></label>
      <label class="consent"><input type="checkbox" required name="confirm">Tenho autorização para representar esta organização e publicar seu nome.</label>
      ${submit('Enviar para análise')}</form></section>`;
      onSubmit($('main form'),async input=>{
        await api('account/apply',{...input,confirm:input.confirm==='on'});
        if(scope.isConnected)location.hash='conta';
      });return;
    }
    const central=member?.org==='batatacore'&&member.role==='admin';
    scope.innerHTML=`<section class="wrap page account36">
      <div class="line36">${goBack()}<button class="textBtn" id="exit36">Sair da conta</button></div>
      <div class="hello36">${avatar(data)}<div><p class="eyebrow">Minha conta</p><h1>${data.name?'Olá, '+esc(data.name)+'!':'Que bom te ver!'}</h1><p>${esc(data.email)}</p></div>
        <a class="btn outline" href="#conta/perfil">Editar perfil ${icon('arrow')}</a></div>
      <div id="extra37"><div class="actions"><a href="#conta/agenda">Meu calendário</a><a href="#carteira/avisos">Avisos</a><a href="#conta/pagamentos">Pagamentos</a></div></div>
      <div class="overview36">
        <section class="walletHero36"><div><h2>Minha carteira</h2><p>Ingressos, histórico, avisos e certificados.</p>
          <a class="btn orange" href="#carteira">Abrir carteira ${icon('ticket')}</a></div><div aria-hidden="true">${puppet}</div></section>
        <section class="box work36"><p class="eyebrow">Área do organizador</p>
        ${data.suspended?`<h2>Acesso ao painel suspenso</h2><p>Fale com a administração da sua organização para reativar seu acesso. Sua carteira continua disponível.</p>`:member?`<h2>${esc(member.name)}</h2><p>${roles[member.role]}</p><a class="btn navy" href="${central?'#painel':'#painel/conta'}">Abrir painel ${icon('arrow')}</a>`:pending?
        `<h2>Pedido em análise</h2><p>${esc(data.application.name)} · ${date(data.application.created_at)}</p><button id="refresh36" class="textBtn">Atualizar situação</button>`:
        `<h2>${data.application?.status==='declined'?'Revise sua solicitação':'Quer organizar eventos?'}</h2><p>${data.application?.status==='declined'?'Pedido não aprovado. Confira as informações antes de reenviar.':'Cadastre sua organização para solicitar um painel.'}</p><a class="textBtn" href="#conta/organizar">Cadastrar organização ${icon('arrow')}</a>`}
        </section>
      </div><p id="accountError" role="alert"></p>
      <div class="feed36"><section><h2>De quem você segue</h2>
      ${schedule(data.upcoming)||'<p>Os próximos eventos das organizações que você segue aparecerão aqui.</p>'}
      <a href="#eventos" class="textBtn">Explorar eventos ${icon('arrow')}</a></section>
      <section><h2>Seguindo (${data.followed.length})</h2>${data.followed.map(orgCard).join('')||'<p>Abra a página de um evento e toque no nome da organização para segui-la.</p>'}</section></div>
      <div id="local36"></div></section>`;
    highlights($('#extra37')).catch(()=>{});
    if($('#refresh36'))$('#refresh36').onclick=()=>show().catch(e=>{scope.querySelector('#accountError').textContent=e.message;});
    $('#exit36').onclick=async()=>{
      try{await api('wallet/logout',{});headerAccount(false);if(scope.isConnected)location.hash='inicio';}
      catch(e){if(scope.isConnected)$('#accountError').textContent=e.message;}
    };
    if(welcome)burst($('.hello36'));
    if(data.city||data.interest){
      const local=$('#local36'),clean=v=>v.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
      const interests=clean(data.interest).split(/[, ]+/).filter(t=>t.length>2);
      const items=await api('events').catch(()=>[]);
      const matches=items.filter(e=>(data.city&&clean(e.city).includes(clean(data.city)))||interests.some(t=>clean(e.title+' '+e.category+' '+e.description).includes(t)));
      if(matches.length)local.innerHTML=`<h2>Para você</h2><p>Pela sua cidade ou pelos seus interesses.</p>${schedule(matches.slice(0,6))}`;
    }
  }
  await show();
}
export async function publicOrganization(main,slug,events,enabled){
  const scope=document.createElement('div');main.replaceChildren(scope);
  const org=await api('organizations/'+encodeURIComponent(slug)).catch(()=>null);
  if(!scope.isConnected)return;
  if(!org){scope.innerHTML=`<section class="wrap page">${goBack()}<h1>Organização indisponível</h1></section>`;return;}
  const me=enabled?await api('account').catch(()=>null):null;
  if(!scope.isConnected)return;
  let followed=!!me?.followed?.some(o=>o.slug===slug);
  const list=events.filter(e=>e.org_slug===slug);
  scope.innerHTML=`<section class="wrap page community36 ${theme({theme:org.color})}">${goBack('#eventos','Eventos')}
    <section class="brand36">${mark(org)}<div><p class="eyebrow">Organização</p><h1>${esc(org.name)}</h1><p>${esc(org.tagline)}</p></div>
    <div class="actions"><button id="follow36" class="btn navy"></button><button class="textBtn" id="shareOrg">${icon('share')} Copiar link</button></div></section>
    <p role="status" id="followMsg"></p>
    <h2>Próximos eventos</h2>${schedule(list)||'<p>Sem novas datas por enquanto. Siga a organização para acompanhar a programação pela sua conta.</p>'}
    </section>`;
  const btn=$('#follow36'),msg=$('#followMsg');
  const paint=()=>{btn.innerHTML=icon('heart')+(followed?' Deixar de seguir':' Seguir organização');};
  paint();
  btn.onclick=async()=>{
    if(!me?.connected){location.hash='conta/seguir-'+slug;return;}
    btn.disabled=true;
    try{
      const result=await api('account/follow',{slug,on:!followed});
      followed=result.following;paint();
      msg.textContent=followed?'Você agora acompanha a programação em Minha conta.':'Você deixou de seguir esta organização.';
      if(followed)burst(btn,'heart');
    }catch(e){msg.textContent=e.message;}finally{btn.disabled=false;}
  };
  $('#shareOrg').onclick=async()=>{
    try{await navigator.clipboard.writeText(location.href);msg.textContent='Link da organização copiado.';}
    catch{msg.textContent=location.href;}
  };
}
