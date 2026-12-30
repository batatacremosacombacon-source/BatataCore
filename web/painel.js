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

export function login(main,demo,personal=false,activate=false){
  leavePanel();
  individual=personal;
  if(personal) {
    main.innerHTML=`<section class="wrap page narrow">${goBack()}<h1>${activate?'Primeiro acesso':'Painel do organizador'}</h1>
      <div class="box"><p>${activate?'Use o e-mail autorizado pela equipe. Crie uma senha de pelo menos 12 caracteres.':'Entre com o e-mail da sua organização e sua senha pessoal.'}</p>
      <form>${label('E-mail','email','type="email" autocomplete="username" maxlength="254"')}
      ${label('Senha','password','type="password" maxlength="256" '+(activate?'minlength="12" autocomplete="new-password"':'autocomplete="current-password"'))}
      ${submit(activate?'Solicitar ativação':'Acessar painel')}</form>
      <button class="textBtn" id="switchLogin">${activate?'Voltar para entrar':'Primeiro acesso'} ${icon('arrow')}</button></div>
      <p><a class="textBtn" href="#organizar">Quero organizar um evento ${icon('arrow')}</a></p></section>`;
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

function dashboard(main,demo,list){
  stopScan();
  main.innerHTML=`<section class="wrap page">
    <div class="listHead"><h1>Meus eventos</h1><button class="btn outline" id="out">Sair</button></div>
    ${notice(demo)}
    <div class="actions"><button class="btn navy" id="new">Novo evento</button><button class="btn outline" id="reload">Atualizar</button>
      ${canReadInbox?'<button class="btn outline" id="requests">Propostas recebidas</button>':''}</div>
    <p id="error" class="feedback" role="alert"></p>
    <div class="adminList">${list.map(e=>`<article class="box"><h2>${esc(e.title)}</h2>
      <p>${date(e.starts_at)} · ${hour(e.starts_at)}</p>
      <p>${e.confirmed}/${e.capacity} inscritos · ${e.waiting} em espera · ${e.present} presentes</p>
      <button class="textBtn" data-manage="${e.id}">Lista e check-in ${icon('arrow')}</button></article>`).join('')||'<p>Cadastre o primeiro evento da sua organização.</p>'}</div>
    </section>`;
  $('#out').onclick=()=>login(main,demo,individual);
  if(canReadInbox) $('#requests').onclick=async ev=>{
    const button=ev.currentTarget;
    button.disabled=true;
    try {
      const requests=await api('admin/requests',null,access);
      if(!button.isConnected)return;
      main.innerHTML=`<section class="wrap page"><button class="back">${icon('left')} Voltar ao painel</button>
        <h1>Propostas recebidas</h1><div class="adminList">${requests.map(r=>`<article class="box">
        <h2>${esc(r.event_type)}</h2><p>${r.size} pessoas · ${date(r.created_at)}</p>
        <p>${esc(r.name)} · ${esc(r.email)}</p></article>`).join('')||'<p>Nenhuma proposta recebida até agora.</p>'}</div>
        <p role="alert" id="error" class="feedback"></p></section>`;
      $('.back').onclick=reload;
    } catch(error) { if(button.isConnected)$('#error').textContent=error.message; }
    finally { button.disabled=false; }
  };
  async function reload(){
    const key=access;
    try {const data=await api('admin/events',null,key);if(access===key && key)dashboard(main,demo,data);}
    catch(err){if($('#error'))$('#error').textContent=err.message;}
  }
  $('#reload').onclick=reload;
  $('#new').onclick=()=>{
    main.innerHTML=`<section class="wrap page narrow"><button class="back">${icon('left')} Voltar ao painel</button><h1>Novo evento</h1>
      ${notice(demo)}<form class="box">${label('Título','title','maxlength="90" minlength="3"')}
      ${label('Categoria','category','maxlength="40"')}${label('Início no horário de Brasília','startsAt','type="datetime-local"')}
      ${label('Duração em minutos','duration','type="number" min="1" max="1440"')}
      ${label('Vagas','capacity','type="number" min="1" max="100000"')}
      ${label('Cidade e estado','city')}${label('Local','venue')}
      <label>Descrição<textarea name="description" required minlength="15" maxlength="1500"></textarea></label>
      <label class="consent"><input type="checkbox" name="certificate"> Certificado após check-in</label>
      ${submit('Publicar na agenda')}</form></section>`;
    $('.back').onclick=reload;
    onSubmit($('main form'),async(value,form)=>{
      await api('admin/events',{...value,startsAt:value.startsAt+':00-03:00',duration:+value.duration,capacity:+value.capacity,certificate:!!value.certificate},access);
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
