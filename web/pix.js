import {$,all,api,date,hour,esc,goBack,icon} from './ui.js';
import {burst} from './palco.js';
import {types} from './evento.js';
export const brl=cents=>(cents/100).toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
const when=d=>date(d)+' · '+hour(d);
const status={paid:'Pago',pending:'Aguardando Pix',expired:'Expirado',refunded:'Devolvido',cancelled:'Cancelado',review:'Em conferência'};
export const paid=e=>types(e).some(t=>t.price);
export const starting=e=>{
  const min=Math.min(...types(e).map(t=>t.price||0));
  return min?'A partir de '+brl(min):'Gratuitos e pagos';
};
export function closed(t,e){
  if(t.opens&&Date.parse(t.opens)>Date.now())return 'Abre em '+when(t.opens);
  if(t.closes&&Date.parse(t.closes)<=Date.now())return 'Lote encerrado';
  if(t.price){
    if(t.disabled)return 'Pix indisponível';
    if(Date.parse(e.starts_at)<=Date.now()+36*60000)return 'Vendas encerradas';
    if(!t.available)return 'Esgotado';
  }
  return '';
}
export function optionsHTML(e){
  const list=types(e);
  const first=list.find(t=>t.available&&!closed(t,e))||list.find(t=>!closed(t,e));
  return list.map(t=>`<label><input required type="radio" name="ticketType" value="${esc(t.name)}" ${t===first?'checked':''} ${closed(t,e)?'disabled':''}>
    <span><b>${esc(t.name)} · ${t.price?brl(t.price):'Grátis'}</b>${t.detail?`<span>${esc(t.detail)}</span>`:''}
    <strong>${closed(t,e)||(t.available?t.available+(t.available===1?' vaga disponível':' vagas disponíveis'):'Lista de espera')}</strong>
    ${!closed(t,e)&&t.closes?`<small>Até ${when(t.closes)} (Brasília)</small>`:''}</span></label>`).join('');
}
export function purchaseForm(book,e){
  const button=book.querySelector('[type=submit]'),email=book.elements.email;
  const panel=$('#purchase37'),coupon=$('#coupon37');
  let verified='',quote;
  function refresh(){
    const t=types(e).find(t=>t.name===book.elements.ticketType.value);
    panel.hidden=!t?.price;
    email.readOnly=!!(verified&&t?.price);
    if(email.readOnly)email.value=verified;
    $('#choiceNote').textContent=!t?'Nenhum lote aberto agora.':t.price?'O ingresso será liberado após a confirmação do Pix.':
      !t.available?'Você entrará na fila desta modalidade.':'Você pode se inscrever sem criar uma conta.';
    $('#login37').hidden=!!verified;
    button.disabled=!t||!!closed(t,e)||!!(t.price&&!verified);
    const next=t?.price?(quote?'Gerar Pix de '+brl(quote.cents):'Conferir valor'):t?.available?'Confirmar inscrição':t?'Entrar na fila':'Indisponível';
    button.innerHTML=next+' '+icon('arrow');
    $('#price37').textContent=quote?'Total '+brl(quote.cents)+(quote.original!==quote.cents?' · desconto de '+brl(quote.original-quote.cents):''):'';
  }
  function reset(){quote=null;refresh();}
  coupon.oninput=reset;
  book.onchange=ev=>{if(ev.target.name==='ticketType')reset();};
  refresh();
  return {connect(data){verified=data.email;refresh();},async handle(input){
    const t=types(e).find(t=>t.name===input.ticketType);
    if(!t?.price)return false;
    const payload={eventId:e.id,ticketType:t.name,coupon:coupon.value.trim()};
    if(!quote){
      const offer=await api('pix/quote',payload);
      if(book.isConnected&&payload.ticketType===book.elements.ticketType.value&&coupon.value.trim()===payload.coupon){quote=offer;refresh();}
    }else{
      const order=await api('pix/checkout',{...payload,cents:quote.cents,name:input.name,reminder:input.reminder==='on',consent:input.consent==='on'});
      if(book.isConnected)location.hash='conta/pix-'+order.id;
    }
    return true;
  }};
}
export async function payments(scope,id){
  scope.innerHTML=`<section class="wrap page narrow">${goBack('#conta','Minha conta')}<p class="eyebrow">Pagamentos</p>
    <h1>${id?'Seu Pix':'Minhas compras'}</h1><div id="purchaseList" aria-live="polite">Consultando…</div>
    <p class="feedback" role="alert"></p></section>`;
  const list=$('#purchaseList'),error=scope.querySelector('.feedback');
  async function run(btn,fn){
    if(btn)btn.disabled=true;
    error.textContent='';
    try{await fn();}catch(e){error.textContent=e.message;}
    finally{if(btn)btn.disabled=false;}
  }
  const back='<a class="textBtn" href="#conta/pagamentos">Ver todas as compras</a>';
  let timer;
  async function poll(){
    clearTimeout(timer);
    if(!scope.isConnected)return;
    const order=await api('pix/'+id+'/status',{});
    if(order.state==='paid'&&order.ticket)await api('tickets/read',{ticket:order.ticket}).catch(()=>{});
    if(!scope.isConnected)return;
    if(order.state==='pending'){
      if(!list.querySelector('img')||list.querySelector('textarea').value!==order.code){
        list.innerHTML=`<div class="box payment37"><h2>${brl(order.cents)}</h2>
          <p>Use o aplicativo do seu banco e confira o nome do recebedor. Pague uma única vez até ${when(order.expires_at)} (Brasília).</p>
          <img width="248" height="248" src="${esc(order.qr)}" alt="QR Code para pagar via Pix">
          <label>Pix Copia e Cola<textarea readonly rows="3">${esc(order.code)}</textarea></label>
          <button class="btn orange" id="copy37">Copiar código Pix</button>
          <p role="status" id="pixState">Aguardando confirmação automática.</p>
          <button class="textBtn" id="check37">Verificar agora</button></div>${back}`;
        $('#copy37').onclick=async()=>{
          const box=list.querySelector('textarea');
          try{await navigator.clipboard.writeText(box.value);list.querySelector('#pixState').textContent='Copiado. Cole no aplicativo do banco.';}
          catch{box.select();list.querySelector('#pixState').textContent='Copie o código selecionado.';}
        };
        $('#check37').onclick=ev=>run(ev.currentTarget,poll);
      }
      timer=setTimeout(()=>run(null,poll),12500);return;
    }
    list.innerHTML=`<div class="box"><h2>${status[order.state]} · ${brl(order.cents)}</h2>
      ${order.ticket?'<a class="btn navy" href="#carteira">Abrir minha carteira</a>':order.state==='paid'?'<p>Pagamento dos serviços confirmado.</p>':'<p>Se o valor saiu da sua conta, entre em contato com a organização antes de tentar novamente.</p>'}</div>${back}`;
    if(order.state==='paid')burst(list);
  }
  if(id){list.innerHTML=back;await run(null,poll);return;}
  const {orders,proposals}=await api('account/payments');
  if(!scope.isConnected)return;
  list.innerHTML=proposals.map((p,i)=>`<article class="box"><h2>${esc(p.event_type)} · ${brl(p.agreed_cents)}</h2><p>Serviços BatataCore · Pagamento integral da proposta por Pix via Mercado Pago. Seu e-mail será enviado para emitir a cobrança.</p>
    <button class="btn navy" data-proposal="${i}">Gerar Pix de ${brl(p.agreed_cents)}</button></article>`).join('')+
    orders.map((r,i)=>`<article class="box"><p class="eyebrow">${status[r.state]} · ${date(r.created_at)}</p><h2>${esc(r.title)}</h2>
    <p>${esc(r.ticket_type||'Serviços BatataCore')} · ${brl(r.cents)}</p>
    ${r.state==='pending'?`<a class="btn navy" href="#conta/pix-${r.id}">Retomar pagamento</a>`:''}
    ${r.state==='paid'&&r.ticket?`<a class="textBtn" href="#carteira">Abrir carteira</a>${r.refund_requested_at?'<p>Solicitação de devolução enviada à organização.</p>':`<details><summary>Solicitar devolução</summary><p>A organização analisará o pedido. A solicitação não transfere dinheiro.</p><button class="textBtn" data-refund="${i}">Enviar solicitação</button></details>`}`:''}</article>`).join('')||'<p>Seus ingressos pagos e propostas de serviço aparecerão aqui.</p><a class="btn navy" href="#eventos">Explorar eventos</a>';
  all('[data-proposal]').forEach(b=>b.onclick=()=>run(b,async()=>{
    const p=proposals[b.dataset.proposal];
    const o=await api('pix/checkout',{requestId:p.id,cents:p.agreed_cents,consent:true});
    if(scope.isConnected)location.hash='conta/pix-'+o.id;
  }));
  all('[data-refund]').forEach(b=>b.onclick=()=>run(b,async()=>{
    await api('pix/'+orders[b.dataset.refund].id+'/refund-request',{});
    if(scope.isConnected)await payments(scope);
  }));
}
export async function sales(main,key,reload,button){
  button.disabled=true;
  let data;
  try{data=await api('admin/sales',null,key);}
  catch(e){if(button.isConnected)$('#error').textContent=e.message;return;}
  finally{button.disabled=false;}
  if(!button.isConnected)return;
  main.innerHTML=`<section class="wrap page"><button class="textBtn back">← Voltar ao painel</button>
    <p class="eyebrow">Financeiro da organização</p><h1>Vendas por Pix</h1>
    <p>${data.enabled?'Recebedor configurado. Valores brutos antes das tarifas.':'Recebedor Pix pendente. As inscrições gratuitas continuam disponíveis. Para vender, solicite a conexão da conta Mercado Pago à equipe BatataCore.'}</p>
    <div class="stats">${[['Recebido','paid'],['Aguardando','pending'],['Devolvido','refunded'],['Em conferência','review']].map(([title,id])=>`<div><p>${title}</p><strong>${brl(data[id])}</strong></div>`).join('')}</div>
    <label>Filtrar por evento ou serviço<select id="event37"><option value="">Todos</option>${[...new Map(data.lines.map(r=>[r.event_id||'service',r.event_id?r.title:'Serviços BatataCore']))].map(([id,title])=>`<option value="${id}">${esc(title)}</option>`).join('')}</select></label>
    <p role="status" id="summary37"></p><p class="feedback" role="alert"></p><div id="lines37"></div></section>`;
  $('.back').onclick=reload;
  function draw(){
    const id=$('#event37').value;
    const lines=data.lines.filter(r=>!id||(r.event_id||'service')===id);
    $('#summary37').textContent=lines.length+' movimentos · '+brl(lines.reduce((s,r)=>s+(r.state==='paid'?r.cents:0),0))+' recebidos';
    $('#lines37').innerHTML=lines.map((r,i)=>`<article class="box"><p class="eyebrow">${status[r.state]} · ${when(r.created_at)}</p>
      <h2>${esc(r.title)} · ${brl(r.cents)}</h2>
      <p>${esc(r.ticket_type||'Serviços')} ${r.coupon?'· '+esc(r.coupon)+' · desconto de '+brl(r.original-r.cents):''} · Referência ${esc(r.provider_id||r.id)}</p>
      ${r.refund_requested_at&&r.state==='paid'?'<strong>Pedido de devolução em '+when(r.refund_requested_at)+'. Analise no Mercado Pago e atualize aqui.</strong>':''}
      ${r.provider_id?`<button class="textBtn" data-check-sale="${i}">Conferir no provedor</button>`:''}</article>`).join('')||'<div class="box"><h2>Ainda sem movimentação</h2><p>As vendas e solicitações de devolução desta organização aparecerão aqui.</p></div>';
    all('[data-check-sale]').forEach(btn=>btn.onclick=async()=>{
      btn.disabled=true;
      try{await api('admin/sales/'+lines[btn.dataset.checkSale].id,{},key);
        data=await api('admin/sales',null,key);if(btn.isConnected)draw();}
      catch(e){if(btn.isConnected)main.querySelector('.feedback').textContent=e.message;}
      finally{btn.disabled=false;}
    });
  }
  $('#event37').onchange=draw;draw();
}
