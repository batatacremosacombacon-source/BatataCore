import { $, all, api, label, submit, esc, date, hour, icon, onSubmit, goBack, notice } from './ui.js';

let access='',stream,frame,individual=false,canReadInbox=false;
const states={confirmed:'Confirmado',waiting:'Em espera',cancelled:'Cancelado'};
export function stopScan(){
  cancelAnimationFrame(frame);
  stream?.getTracks().forEach(t=>t.stop());
  stream=null;
}
export function leavePanel(){
  stopScan();
  if(individual && access) api('logout',{},access).catch(()=>{});
  access='';canReadInbox=false;
}

async function camera(el,found) {
  if(!window.jsQR) await new Promise((ok,fail)=>{
    const s=document.createElement('script');s.src='/assets/leitor.js';s.onload=ok;s.onerror=fail;document.head.append(s);
  });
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
      const result=window.jsQR(pixels.data,pixels.width,pixels.height);
      if(result?.data.startsWith('BC3:')) {found(result.data);return;}
    }
    frame=requestAnimationFrame(scan);
  }
  frame=requestAnimationFrame(scan);
}

export function login(main,demo,personal=false,activate=false,resetToken=''){
  leavePanel();
  individual=personal;
  if(personal && resetToken)return recover(main,resetToken);
  if(personal) {
    main.innerHTML=`<section class="wrap page narrow">${goBack()}<h1>${activate?'Primeiro acesso':'Painel do organizador'}</h1>
      <div class="box"><p>${activate?'Use o e-mail autorizado pela equipe. Crie uma senha de pelo menos 12 caracteres.':'Entre com o e-mail da sua organização e sua senha pessoal.'}</p>
      <form>${label('E-mail','email','type="email" autocomplete="username" maxlength="254"')}
      ${label('Senha','password','type="password" maxlength="256" '+(activate?'minlength="12" autocomplete="new-password"':'autocomplete="current-password"'))}
      ${submit(activate?'Solicitar ativação':'Acessar painel')}</form>
      ${activate?'':'<button class="textBtn" id="forgot">Esqueci minha senha</button>'}
      <button class="textBtn" id="switchLogin">${activate?'Voltar para entrar':'Primeiro acesso'} ${icon('arrow')}</button></div>
      <p><a class="textBtn" href="#organizar">Quero organizar um evento ${icon('arrow')}</a></p></section>`;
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
      const list=await api('admin/events',null,data.token);
      if(!form.isConnected)return;
      access=data.token;
      canReadInbox=data.inbox;
      dashboard(main,demo,list);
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
    const list=await api('admin/events',null,key.trim());
    if(!form.isConnected)return;
    access=key.trim();
    dashboard(main,demo,list);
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
  const active=list.filter(e=>!e.cancelled_at);
  const sum=key=>active.reduce((n,item)=>n+Number(item[key]||0),0);
  const pct=(n,total)=>total?Math.round(100*n/total)+'%':'—';
  const metrics=items=>`<div class="stats">${items.map(([label,value])=>`<div><p>${label}</p><strong>${value}</strong></div>`).join('')}</div>`;
  const editable=e=>!e.cancelled_at && !e.present && Date.parse(e.starts_at)>Date.now();
  main.innerHTML=`<section class="wrap page">
    <div class="listHead"><h1>Meus eventos</h1><button class="btn outline" id="out">Sair</button></div>
    ${notice(demo)}
    ${metrics([['Confirmados',sum('confirmed')],['Ocupação',pct(sum('confirmed'),sum('capacity'))],['Na fila',sum('waiting')],['Presenças',sum('present')],['Desistências',sum('withdrawals')]])}
    <div class="actions"><button class="btn navy" id="new">Novo evento ${icon('diagonal')}</button><button class="btn outline" id="reload">Atualizar</button>
      ${canReadInbox?'<button class="btn outline" id="requests">Propostas recebidas</button>':''}</div>
    <p id="delivery" role="status"></p><p id="error" class="feedback" role="alert"></p>
    <div class="adminList">${list.map(e=>`<article class="box"><p class="eyebrow">${e.cancelled_at?'Cancelado':Date.parse(e.starts_at)>Date.now()?'Na agenda':'Iniciado'} · ${esc(e.category)}</p>
      <h2>${esc(e.title)}</h2><p>${date(e.starts_at)} · ${hour(e.starts_at)} · ${esc(e.city)}</p>
      ${e.cancelled_at?'':`<progress aria-label="Ocupação" max="${e.capacity}" value="${e.confirmed}"></progress>
      <p>${e.confirmed}/${e.capacity} confirmados · ${e.waiting} em espera · ${e.present} presentes</p>
      <div class="actions"><button class="textBtn" data-manage="${e.id}">Lista e check-in ${icon('arrow')}</button>
      ${editable(e)?`<button class="textBtn" data-edit="${e.id}">Editar</button><a class="textBtn" href="#evento/${e.id}" target="_blank" rel="noopener">Ver página</a>`:''}</div>
      ${editable(e)?`<details class="cancel"><summary>Cancelar evento</summary>
        <p>O evento sairá da agenda e todos os ingressos serão invalidados. Confira a disponibilidade do envio de avisos.</p>
        <button class="btn outline" data-withdraw="${e.id}">Confirmar cancelamento</button>
        <p role="alert" class="feedback"></p></details>`:''}`}</article>`).join('')||'<p>Cadastre o primeiro evento da sua organização.</p>'}</div>
    </section>`;
  const delivery=$('#delivery');
  if(!demo) api('admin/mail',null,access).then(({ready})=>{
    delivery.textContent=(ready?'Envio por e-mail ativo. ':'Envio por e-mail indisponível. ')+list.reduce((n,e)=>n+e.pending,0)+' aviso(s) pendente(s).';
  }).catch(()=>{delivery.textContent='Não foi possível conferir o envio de e-mails.';});
  all('[data-withdraw]').forEach(btn=>btn.onclick=async()=>{
    const e=list.find(x=>x.id===btn.dataset.withdraw);
    btn.disabled=true;
    try{await api('admin/events/'+e.id+'/cancel',{confirm:true,revision:e.revision},access);if(btn.isConnected)await reload();}
    catch(err){btn.nextElementSibling.textContent=err.message;btn.disabled=false;}
  });
  $('#out').onclick=()=>login(main,demo,individual);
  if(canReadInbox) $('#requests').onclick=async ev=>{
    const button=ev.currentTarget;
    button.disabled=true;
    try {
      const requests=await api('admin/requests',null,access);
      if(!button.isConnected)return;
      const stages={nova:'Nova',conversa:'Em conversa',fechada:'Fechada',arquivada:'Arquivada'};
      const count=stage=>requests.filter(r=>r.stage===stage).length;
      main.innerHTML=`<section class="wrap page"><button class="back">${icon('left')} Voltar ao painel</button>
        <h1>Propostas recebidas</h1><p>Até 100 pedidos mais recentes</p>
        ${metrics([['Pedidos',requests.length],['Novos',count('nova')],['Em conversa',count('conversa')],['Fechados',count('fechada')],['Conversão',pct(count('fechada'),requests.length)]])}
        <div class="adminList">${requests.map(r=>`<article class="box">
        <h2>${esc(r.event_type)}</h2><p>${r.size} pessoas · ${date(r.created_at)}</p>
        <p>${esc(r.name)} · ${esc(r.email)}</p>
        <form data-proposal="${r.id}"><label>Etapa<select name="stage">${Object.entries(stages).map(([key,label])=>`<option value="${key}" ${r.stage===key?'selected':''}>${label}</option>`).join('')}</select></label>
        ${submit('Salvar etapa')}</form></article>`).join('')||'<p>Nenhuma proposta recebida até agora.</p>'}</div>
        <p role="alert" id="error" class="feedback"></p></section>`;
      $('.back').onclick=reload;
      all('[data-proposal]').forEach(form=>onSubmit(form,async data=>{
        await api('admin/requests/'+form.dataset.proposal+'/stage',data,access);
        if(form.isConnected){
          const item=requests.find(r=>r.id===form.dataset.proposal);
          item.stage=data.stage;
          $('.stats').outerHTML=metrics([['Pedidos',requests.length],['Novos',count('nova')],['Em conversa',count('conversa')],['Fechados',count('fechada')],['Conversão',pct(count('fechada'),requests.length)]]);
          form.querySelector('.feedback').textContent='Etapa salva.';
        }
      }));
    } catch(error) { if(button.isConnected)$('#error').textContent=error.message; }
    finally { button.disabled=false; }
  };
  async function reload(){
    const key=access;
    try {const data=await api('admin/events',null,key);if(access===key && key)dashboard(main,demo,data);}
    catch(err){if($('#error'))$('#error').textContent=err.message;}
  }
  $('#reload').onclick=reload;
  $('#new').onclick=()=>editor();
  all('[data-edit]').forEach(btn=>btn.onclick=()=>editor(list.find(x=>x.id===btn.dataset.edit)));
  function editor(e){
    main.innerHTML=`<section class="wrap page narrow"><button class="back">${icon('left')} Voltar ao painel</button><h1>${e?'Editar evento':'Novo evento'}</h1>
      ${notice(demo)}<form class="box">${label('Título','title','maxlength="90" minlength="3"')}
      ${label('Categoria','category','maxlength="40"')}${label('Início no horário de Brasília','startsAt','type="datetime-local"')}
      ${label('Duração em minutos','duration','type="number" min="1" max="1440"')}
      ${label('Vagas','capacity','type="number" min="1" max="100000"')}
      ${label('Cidade e estado','city')}${label('Local','venue')}
      <label>Descrição<textarea name="description" required minlength="15" maxlength="1500"></textarea></label>
      <label class="consent"><input type="checkbox" name="certificate"> Certificado após check-in</label>
      <label>Imagem de capa<select name="cover"><option value="comunidade">Festival</option><option value="encontro">Encontro</option><option value="producao">Recepção</option><option value="cafe">Tecnologia</option><option value="design">Criatividade</option><option value="conexao">Palestra</option></select></label>
      ${submit(e?'Salvar alterações':'Publicar na agenda')}</form><p role="alert" id="error" class="feedback"></p></section>`;
    $('.back').onclick=reload;
    if(e){
      const fields=$('main form').elements;
      for(const field of ['title','category','duration','capacity','city','venue','description','cover'])fields[field].value=e[field];
      fields.certificate.checked=e.certificate;
      fields.startsAt.value=new Date(Date.parse(e.starts_at)-10800000).toISOString().slice(0,16);
    }
    onSubmit($('main form'),async(value,form)=>{
      await api(e?'admin/events/'+e.id+'/edit':'admin/events',{...value,revision:e?.revision,startsAt:value.startsAt+':00-03:00',duration:+value.duration,capacity:+value.capacity,certificate:!!value.certificate},access);
      if(form.isConnected)await reload();
    });
  };
  all('[data-manage]').forEach(btn=>btn.onclick=()=>{
    const e=list.find(r=>r.id===btn.dataset.manage);
    const base='admin/events/'+e.id;
    main.innerHTML=`<section class="wrap page"><button class="back">${icon('left')} Painel</button>
      <h1>${esc(e.title)}</h1>
      <div class="split"><div><h2>Participantes</h2><div class="roster" id="roster"></div></div>
      <aside class="box"><h2>Confirmar presença</h2>
      <button class="textBtn" id="scan">${icon('qr')} Ler QR com câmera</button><video muted playsinline hidden id="reader"></video>
      <form>${label('Código do ingresso','ticket','autocomplete="off"')}${submit('Registrar entrada')}</form>
      <p role="status" id="check"></p></aside></div></section>`;
    $('.back').onclick=()=>{stopScan();reload();};
    const target=$('#roster'),video=$('#reader'),scan=$('#scan'),status=$('#check'),form=$('main form');
    async function refresh(){
      try{
        const rows=await api(base+'/registrations',null,access);
        target.innerHTML=rows.map(r=>`<div><strong>${esc(r.name)}</strong> · ${r.checked_at?'Presente':states[r.state]}<p>${esc(r.email)}</p></div>`).join('')||'<p>Nenhuma inscrição recebida.</p>';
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
      status.textContent='Presença registrada para '+r.name+'.';
      form.reset();await refresh();
    });
    refresh();
  });
}
