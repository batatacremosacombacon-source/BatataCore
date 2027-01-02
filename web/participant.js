import {offlineControls} from './offline-store.js';
import {priceText} from '../src/core/planos/precos.js';
import {orgMark} from './estudio.js';
import {survey,connectSurvey} from './pesquisa.js';
import {names} from './planos.js';
import {burst} from './palco.js';
import {theme,travel,calendarButton} from './evento.js';
import {greet} from './movimento.js';
import { $, icon, esc, label, cleanCode, notice, date, hour, api, goBack, onSubmit, submit, personal, consent } from './ui.js';

export function ticketPage(main,demo,initial) {
  main.innerHTML=`<section class="wrap page narrow">
    ${goBack()}<h1>Meu ingresso</h1>
    <a class="textBtn" href="#carteira">${icon('ticket')} Minha carteira e recuperação por e-mail</a>
    <div id="pass"></div>
    <details class="box" ${initial?'':'open'}><summary>Consultar pelo código</summary>
      <p>Use o código que apareceu no fim da inscrição. Guarde em sigilo. Mostre à recepção apenas o QR de entrada.</p>
      <form id="find">${label('Código do ingresso','ticket','autocomplete="off" maxlength="50"')}${submit('Consultar')}</form></details>
    <a class="textBtn" href="#validar">Validar certificado ${icon('arrow')}</a>
  </section>`;
  const pass=$('#pass');
  function display(t) {
    if(!pass.isConnected)return;
    const active=t.state==='confirmed',waiting=t.state==='waiting';
    const title=t.cancelled_at?'Evento cancelado':active?'Inscrição confirmada':waiting?'Lista de espera':'Inscrição cancelada';
    $('main details').removeAttribute('open');
    $('#find').reset();
    pass.innerHTML=`<article class="box pass ${theme(t)}" tabindex="-1">
      ${active?'<img class="celebrate" src="/assets/salto.svg" alt="">':''}
      <p class="eyebrow">${title}</p>
      <h2>${esc(t.title)}</h2>
      <p><strong class="ticketKind">${esc(t.ticket_type||'Geral')}</strong></p>
      ${t.ticket_detail?`<p>${esc(t.ticket_detail)}</p>`:''}
      <p>${esc(t.name)} · ${date(t.starts_at)} · ${hour(t.starts_at)} (Brasília)</p>
      <p>${esc(t.venue)} · ${esc(t.city)}</p>
      <div class="orgLine ${theme({theme:t.branding?.color||t.theme})}">${orgMark(t.branding)}<div><b>${esc(t.organizer)}</b>
      ${t.branding?.note?`<p>${esc(t.branding.note)}</p>`:''}</div></div>
      ${active?travel(t):''}
      ${notice(demo)}
      ${t.qr?`<img class="qr" src="${t.qr}" alt="QR de entrada. O código equivalente está logo abaixo."><details><summary>Código de entrada</summary><code>${esc(t.entryCode)}</code></details>`:''}
      ${waiting?`<p>Você está na posição <strong>${t.queue_position}</strong> da fila desta modalidade. Aguarde a confirmação da vaga.</p><button id="recheck" class="textBtn">Atualizar posição ${icon('arrow')}</button>`:''}
      ${active||waiting?`<details class="no-print" ${waiting?'open':''}><summary>Código privado de consulta</summary><code>${t.ticket}</code>
       <p>Guarde este código para consultar sua inscrição. ${t.mail?'Confira também sua caixa de entrada e o spam.':'Salve o ingresso agora. Envio por e-mail indisponível no momento.'}</p>
       <button class="btn navy" id="copy">Copiar código de consulta</button></details>
       <div class="actions">
       ${active?'<button class="btn orange" id="pdf">Baixar ingresso em PDF</button>':''}
       <button class="btn outline" id="print">Imprimir</button></div>`:''}
      ${t.reminder&&(active||waiting)&&!t.checked_at&&Date.parse(t.starts_at)>Date.now()?`<div class="optOut"><p>Lembrete solicitado para as 24 horas antes do evento, se houver confirmação de vaga.</p><button id="stopReminder" class="textBtn">Desativar lembrete</button></div>`:''}
      ${t.checked_at?'<p class="success">Presença registrada</p>':''}
      ${t.cert_code?`<section id="certificate" class="${theme({theme:t.branding?.color||t.theme})}">${orgMark(t.branding)}<h2>${esc(t.branding?.heading||'Certificado de participação')}</h2>
       <p>${esc(t.organizer)} certifica que <strong>${esc(t.name)}</strong> participou de ${esc(t.title)} em ${date(t.starts_at)}, com carga horária de ${t.duration} minutos.</p>
       ${t.sample?'<strong>Demonstração sem validade oficial</strong>':''}
       <p>Código de validação</p><code>${t.cert_code}</code><a href="#validar/${t.cert_code}">Verificar autenticidade</a>
       <p>${esc(t.branding?.signature)}</p>
       <button id="certPdf" class="btn orange">Baixar certificado em PDF</button>
       <button id="printCert" class="btn navy">Imprimir certificado</button></section>`:''}
      ${survey(t)}
      ${active&&t.paid?'<a class="textBtn" href="#conta/pagamentos">Consultar pagamento ou solicitar devolução</a>':(active||waiting)&&!t.checked_at?`<details class="cancel"><summary>Cancelar inscrição</summary>
        <p>Ao confirmar, você perde sua vaga ou seu lugar na fila.</p>
        <button type="button" class="btn outline" id="cancel">Confirmar cancelamento</button></details>`:''}
      <div id="passOffline" class="no-print"></div>
      <p id="status" role="status"></p>
    </article>`;
    if(t.isDemo===false)offlineControls($('#passOffline'),[t]);
    if(active && !t.checked_at){
      greet($('.celebrate'),'salto');
      if(initial===t)requestAnimationFrame(()=>burst($('.celebrate')));
    }
    $('#pass article').focus({preventScroll:true});
    calendarButton(t);
    if($('#recheck'))$('#recheck').onclick=async ev=>{
      const button=ev.currentTarget;button.disabled=true;
      try{const updated=await api('tickets/read',{ticket:t.ticket});if(button.isConnected)display(updated);}
      catch(err){if(button.isConnected){$('#status').textContent=err.message;button.disabled=false;}}
    };
    connectSurvey(t);
    if($('#stopReminder'))$('#stopReminder').onclick=async ev=>{
      const b=ev.currentTarget;
      b.disabled=true;
      try{await api('tickets/reminder/stop',{ticket:t.ticket});b.parentNode.textContent='Lembrete desativado.';}
      catch(err){b.disabled=false;if(b.isConnected)$('#status').textContent=err.message;}
    };
    for(const id of ['pdf','certPdf'])if($('#'+id))$('#'+id).onclick=async event=>{
      const cert=id==='certPdf';
      const btn=event.currentTarget,status=$('#status');
      btn.disabled=true;status.textContent='Preparando o PDF…';
      try {
        const res=await fetch('/api/v1/tickets/'+(cert?'certificate':'pdf'),{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({ticket:t.ticket})});
        if(!res.ok)throw Error((await res.json()).error);
        const url=URL.createObjectURL(await res.blob());
        const link=document.createElement('a');
        link.href=url;link.download=(cert?'Certificado':'Ingresso')+'-BatataCore.pdf';
        document.body.append(link);link.click();link.remove();
        setTimeout(()=>URL.revokeObjectURL(url),60000);
        status.textContent='PDF pronto. Confira os downloads do navegador.';
      } catch(error){status.textContent=error.message||'Falha ao criar o PDF. Tente novamente.';}
      finally {btn.disabled=false;}
    };
    if($('#print'))$('#print').onclick=()=>window.print();
    if($('#printCert'))$('#printCert').onclick=()=>{
      document.body.classList.add('onlyCert');window.print();document.body.classList.remove('onlyCert');
    };
    if($('#copy'))$('#copy').onclick=async()=>{
      try {await navigator.clipboard.writeText(t.ticket);$('#status').textContent='Código copiado.';}
      catch {$('#status').textContent='Selecione e copie o código acima.';}
    };
    if($('#cancel'))$('#cancel').onclick=async()=>{
      try { display(await api('tickets/cancel',{ticket:t.ticket})); }
      catch (e) {$('#status').textContent=e.message;}
    };
  }
  onSubmit($('#find'),async ({ticket})=>display(await api('tickets/read',{ticket:cleanCode(ticket)})));
  if(initial)display(initial);
}

export function checkCertificate(main,code) {
  main.innerHTML=`<section class="wrap narrow page">${goBack()}<h1>Validar certificado</h1>
    <form class="box">${label('Código de validação','code','maxlength="40"')}${submit('Verificar')}</form>
    <div id="verified" role="status"></div></section>`;
  const form=$('main form'),result=$('#verified');
  onSubmit(form,async({code})=>{
    result.innerHTML='';
    const cert=await api('certificates/'+encodeURIComponent(code.trim()));
    result.innerHTML=`<div class="box"><h2>${cert.sample?'Certificado de exemplo':'Registro localizado'}</h2>
      <p>${esc(cert.title)} · ${date(cert.starts_at)} · ${cert.duration} minutos</p>
      <p>${esc(cert.organizer)}</p></div>`;
  });
  if(code){form.elements.code.value=code;form.requestSubmit();}
}

export function organize(main,demo,plan,prelaunch=false) {
  main.innerHTML=`<div class="page wrap">${goBack()}
    <div class="split"><section><p class="eyebrow">Para organizadores</p>
      <h1>Da inscrição ao certificado.</h1><p class="lead">Você define a atividade e o tamanho da turma. A gente ajuda a preparar a página, ensaiar a entrada e fechar a lista de presença.</p>
      <ul class="info"><li>${icon('ticket')} Ingressos, lotes e lista de espera</li><li>${icon('qr')} Check-in por QR Code ou código digitado</li><li>${icon('check')} Certificados com código de validação</li></ul>
      <a class="btn navy start36" href="#${prelaunch?'ensaio':'conta/organizar'}">${prelaunch?'Testar a portaria':'Cadastrar minha organização'} ${icon('arrow')}</a>
      <a class="textBtn" href="#planos">Comparar os planos ${icon('arrow')}</a>
      <a class="textBtn" href="#painel">Já organizo eventos ${icon('arrow')}</a>
    </section>
    <aside class="box"><h2>Planejar um evento</h2>${notice(demo)}
      <p>${prelaunch?'Simulação local. Ainda não recebemos pedidos de proposta.':'Você recebe uma proposta antes de fechar. Não há cobrança automática.'}</p>
      <form>${prelaunch?'':personal()}
      <label>Plano<select name="plan">${Object.entries(names).map(([key,name])=>`<option value="${key}">${name}</option>`).join('')}</select></label>
      ${label('Edições previstas no ano','frequency','type="number" min="1" max="365" value="1"')}
      ${label('Tipo de evento','type','placeholder="Ex. Oficina de fotografia" minlength="3" maxlength="80"')}
      ${label('Participantes previstos','size','type="number" min="1" max="100000"')}
      <div class="estimate35"><strong>Estimativa de lançamento</strong><p id="offerPrice" role="status"></p></div>
      ${prelaunch?'':consent}${submit(prelaunch?'Simular meu evento':demo?'Simular pedido':'Solicitar proposta')}</form></aside></div></div>`;
  const preset=/^([a-z]{3,14})-(\d{1,5})$/.exec(plan||'');
  if(preset && Object.hasOwn(names,preset[1])){
    $('main form').elements.plan.value=preset[1];
    $('main form').elements.frequency.value=preset[2];
  }else if(preset){
    $('main form').elements.namedItem('type').value=preset[1];
    $('main form').elements.namedItem('size').value=preset[2];
  }
  const requestForm=$('main form');
  const suggestion=(key,n)=>prelaunch&&key==='orientacao'
    ?(n===1?'Encontro':'Série')+' · '+priceText(n===1?'encontro':'serie',n):priceText(key,n);
  function estimateNow(){
    requestForm.querySelector('.result38')?.remove();
    const count=Number(requestForm.elements.frequency.value),key=requestForm.elements.plan.value;
    $('#offerPrice').textContent=suggestion(key,count);
    requestForm.elements.frequency.setCustomValidity(key==='encontro'&&count!==1?'Escolha Série para várias edições ou altere a quantidade para 1.':'');
  }
  requestForm.oninput=estimateNow;estimateNow();
  onSubmit(requestForm,async(input,form)=>{
    if(prelaunch){
      const result=document.createElement('div');
      result.className='result38';result.tabIndex=-1;
      result.innerHTML=`<h3>${esc(input.type)}</h3><p>${esc(suggestion(input.plan,+input.frequency))}</p>
        <p>Até ${(+input.frequency*+input.size).toLocaleString('pt-BR')} inscrições ao longo do ano, com ${+input.size} vagas por edição. Planeje um envio de ingresso por vaga e uma reserva para reenvios e lembretes.</p>
        <a class="textBtn" href="#ensaio">Ensaiar a entrada ${icon('arrow')}</a>`;
      form.querySelector('.result38')?.remove();form.append(result);result.focus();burst(result);return;
    }
    await api('requests',{...input,frequency:Number(input.frequency),size:Number(input.size),consent:input.consent==='on'});
    burst(form.querySelector('button'));
    form.innerHTML=`<p role="status">${demo?'Simulação salva somente neste computador. Nenhum pedido foi enviado à equipe.':'Pedido registrado para análise da equipe.'}</p><a href="#eventos">Explorar eventos</a>`;
  });
}
