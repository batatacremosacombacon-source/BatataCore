import {esc,icon,date,hour} from './ui.js';
import {dayCount,dayDate,hasEntered} from '../src/core/eventos/acesso43.js';
import {qrTrial} from './leitor45.js';
import {dressed} from './tato.js';
import {calendarSeries,download} from './evento.js';
import {datesForPass} from '../src/core/eventos/programa45.js';

const stageLabels=[
  ['Convite nominal','desk','Convites e equipe'],
  ['Ingresso confirmado','event','Reservar ingresso'],
  ['QR conferido no aparelho','trial','Testar leitura'],
  ['Credencial de equipe ativa','desk','Preparar equipe'],
  ['Entrada sincronizada','door','Abrir portaria'],
  ['Cenário comercial salvo','business','Planejar receita']
];
export function rehearsalSteps(room,verified){
  const confirmed=room.passes.filter(p=>p.state==='confirmed');
  const flags=[room.roster.some(i=>i.kind==='invite'&&i.state==='accepted'),!!confirmed.length,
    confirmed.some(p=>verified.has(p.ref)),room.roster.some(i=>i.kind==='staff'&&i.state==='active'),
    confirmed.some(p=>p.checked_at),!!room.proposal?.plan];
  return stageLabels.map(([name,tab,action],i)=>({name,tab,action,done:flags[i]}));
}

export function rehearsalView(host,room,ops,selected,verified,pick){
  const d=room.details,confirmed=room.passes.filter(p=>p.state==='confirmed');
  const steps=rehearsalSteps(room,verified),total=steps.filter(s=>s.done).length;
  const next=steps.find(s=>!s.done);
  const available=confirmed.length>0;
  host.innerHTML=`<section class="prep45">
    <header class="lead45"><div class="actor45">${dressed(d)}</div><div>
      <p class="eyebrow">Ensaio geral · ${total} de ${steps.length}</p>
      <h2>${next?'Vamos preparar a recepção?':'Ensaio completo!'}</h2>
      <progress value="${total}" max="6" aria-label="Etapas concluídas"></progress>
      <p>${room.closed?'Edição encerrada. Consulte os registros desta operação.':next?'Sugestão do Tato · '+next.action+'. Confira o progresso voltando a esta aba.':'Você testou as seis etapas desta edição. Confira os indicadores.'}</p>
      <div class="actions"><button class="btn navy" data-tab="live">Ver ao vivo ${icon('arrow')}</button>
      <button class="textBtn" data-tab="tickets">Ver ingresso</button></div></div></header>
    <div class="scene39"><ol class="check45">${steps.map((s,i)=>`<li class="box" data-done="${s.done}">
      <span>${s.done?icon('check'):'0'+(i+1)}</span><div><b>${s.name}</b><small>${s.done?'Concluído':'Pendente'}</small></div>
      ${s.tab==='trial'?'<a href="#test45" class="textBtn" id="toTrial45">Testar leitura</a>':`<button class="textBtn" data-tab="${s.tab}">${s.action}</button>`}</li>`).join('')}</ol>
    <article class="box" id="test45" tabindex="-1"><p class="eyebrow">Diagnóstico · Sem registrar entrada</p>
      <h2>O leitor reconhece meu QR?</h2>
      <p>Confira um passe confirmado com o mesmo leitor da portaria. O resultado vale nesta sessão e não testa a câmera física.</p>
      ${available?`<label>Ingresso para testar<select id="trialPass45">${confirmed.map((p,i)=>`<option value="${i}" ${p.ticket===selected?'selected':''}>${esc(p.name)} · ${esc(p.ticket_type)}</option>`).join('')}</select></label>
        <button class="btn navy" id="read45">Testar meu QR ${icon('qr')}</button>`:'<p>Confirme uma reserva primeiro.</p><button class="btn navy" data-tab="event">Ir ao evento</button>'}
      <p role="status" id="out45"></p>
      <p>${room.passes.filter(p=>p.state==='pending').length} pagamentos simulados pendentes · ${room.roster.filter(r=>r.state==='pending').length} convites em aberto.</p>
      <p>Para ensaiar sem rede, abra a Portaria, use Trabalhar sem conexão e sincronize as entradas antes de sair.</p></article></div></section>`;
  const q=s=>host.querySelector(s);
  q('#toTrial45').onclick=e=>{e.preventDefault();q('#test45').focus();};
  if(!available)return;
  const button=q('#read45'),field=q('#trialPass45'),out=q('#out45');
  field.onchange=()=>{out.textContent='';pick(confirmed[+field.value].ticket);};
  button.onclick=async()=>{
    const pass=confirmed[+field.value];
    button.disabled=field.disabled=true;out.textContent='Conferindo QR…';
    try{
      await qrTrial(ops,pass);
      if(!out.isConnected)return;
      pick(pass.ticket);verified.add(pass.ref);
      const item=host.querySelectorAll('.check45 li')[2];
      item.dataset.done='true';item.querySelector('span').innerHTML=icon('check');item.querySelector('small').textContent='Concluído';
      const updated=rehearsalSteps(room,verified);
      const count=updated.filter(s=>s.done).length;
      q('progress').value=count;q('.lead45 .eyebrow').textContent='Ensaio geral · '+count+' de 6';
      q('.lead45 div:nth-child(2)>p:last-of-type').textContent=updated.every(s=>s.done)?'Você completou todas as etapas.':'Próximo passo · '+updated.find(s=>!s.done).action;
      if(count===6)q('.lead45 h2').textContent='Ensaio completo!';
      out.textContent='QR reconhecido para '+pass.name+'. Nenhuma entrada registrada.';
    }catch(err){out.textContent=err.message;}
    finally{button.disabled=field.disabled=false;}
  };
}

export function walletExtras(room,p){
  const d=room.details,days=dayCount(d);
  return `<section class="agenda45"><h3>Minha agenda</h3>
    ${Array.from({length:days},(_,i)=>`<p>${icon('calendar')} ${date(dayDate(d,i+1),{weekday:'short',day:'numeric',month:'short'})} · ${hour(d.starts_at)} · ${hasEntered(p,i+1)?'Entrada registrada':room.closed?'Encerrado':'Brasília'}</p>`).join('')}
    <button class="textBtn" id="dates45">Baixar ${days>1?'os três dias':'evento'} na agenda</button>
    ${days>1?`<h3>Meu roteiro</h3>${p.itinerary?.length?datesForPass(room,p.itinerary).map(a=>`<p>${date(a.starts_at,{day:'numeric',month:'short'})} · ${hour(a.starts_at)} · ${esc(a.title.split(' · ')[0])}</p>`).join('')+'<button class="textBtn" id="agenda45">Baixar atrações na agenda</button>':'<p>Escolha suas atrações no festival.</p>'}
      ${room.closed?'':'<button class="btn outline" data-tab="festival">Montar meu roteiro</button>'}`:''}</section>`;
}
export function bindWallet(host,room,p){
  for(const [id,choices,file] of [['dates45',[],'Evento'],['agenda45',p.itinerary,'Roteiro']]){
    const btn=host.querySelector('#'+id);
    if(btn)btn.onclick=()=>download(file+'-BatataCore.ics',calendarSeries(datesForPass(room,choices)),'text/calendar;charset=utf-8');
  }
}
