import {$,all,api,esc,icon,label,date,onSubmit,submit} from './ui.js';
import {money} from '../src/core/planos/precos.js';
import {roles} from './conta.js';
import {names} from './planos.js';

const pages={
  team:['Equipe','Cada pessoa entra com o próprio e-mail. O acesso é conferido a cada operação.'],
  applications:['Novas organizações','Confira os dados e a autorização antes de liberar o painel. A decisão aparece na conta do solicitante.'],
  finance:['Financeiro','Serviços para organizadores · Histórico de todas as propostas']
};
const options=(role,central)=>Object.entries(roles).filter(([k])=>!central||k!=='admin')
  .map(([k,title])=>`<option value="${k}" ${role===k?'selected':''}>${title}</option>`).join('');
const roleField=(role,central)=>`<label>Função<select name="role">${options(role,central)}</select></label>`;
function team(list,actor){
  const central=actor.org==='batatacore';
  return `<div class="teamGrid36">
    <section><h2>Acessos (${list.length})</h2>${list.map((p,i)=>`<article class="box member36"><b>${esc(p.email)}</b>
      <p>${roles[p.role]} · ${p.enabled?'Acesso liberado':'Acesso suspenso'}</p>
      ${p.email===actor.email||central&&p.role==='admin'?'':`<details><summary>Editar acesso</summary>
      <form data-member="${i}">${roleField(p.role,central)}
        <label class="consent"><input name="enabled" type="checkbox" ${p.enabled?'checked':''}>Permitir acesso</label>
        ${submit('Salvar acesso')}</form></details>`}</article>`).join('')}</section>
    <div><form class="box" id="add36"><h2>Liberar acesso</h2>
      <p>Confira o endereço com a pessoa. Ela entra em Minha conta usando este e-mail. Nenhuma mensagem é enviada neste passo.</p>
      ${label('E-mail da pessoa','email','type="email" maxlength="254" autocomplete="off"')}
      ${roleField('reception',central)}
      <label class="consent"><input type="checkbox" name="confirm" required>Conferi o e-mail e a função.</label>
      ${submit('Liberar acesso')}</form>
      <ul class="help36"><li><b>Recepção</b> confere nomes e registra entradas.</li>
      <li><b>Produtor</b> também cria e edita eventos, acessa os e-mails da lista e as métricas.</li>
      <li><b>Administrador</b> também gerencia marca, equipe e cancelamentos.</li></ul></div></div>`;
}
function applications(list){
  return list.map((p,i)=>`<article class="box application36">
    <p class="eyebrow">${date(p.created_at)} · ${esc(p.city)}</p><h2>${esc(p.name)}</h2>
    <p>${esc(p.email)}</p><p>${esc(p.purpose)}</p>
    <form data-review="${i}"><label>Decisão<select name="status" required><option value="">Selecione</option>
      <option value="approved">Aprovar e criar painel</option><option value="declined">Recusar pedido</option></select></label>
      <label class="consent"><input required type="checkbox">Conferi os dados e confirmo a decisão.</label>
      ${submit('Registrar decisão')}</form></article>`).join('')||'<p class="box">Nenhuma organização aguardando análise.</p>';
}
const ratio=t=>t.requests?Math.round(100*t.closed/t.requests)+'%':'—';
function finance({total:t,plans,items}){
  return `<section class="finance36">
    <div class="stats">${[['Recebido',money(t.paid)],['A receber',money(t.due)],['Acordado',money(t.agreed)],['Fechadas',t.closed+' de '+t.requests],['Conversão',ratio(t)]].map(([k,v])=>`<div><p>${k}</p><strong>${v}</strong></div>`).join('')}</div>
    <h2>Por plano</h2>${Object.entries(plans).map(([plan,s])=>`<div class="planRow36"><b>${esc(names[plan])}</b><span>${s.closed} de ${s.requests} · ${ratio(s)}</span>
      <span>${money(s.agreed)} acordados</span><strong>${money(s.paid)} recebidos</strong></div>`).join('')||'<p>Nenhuma proposta até agora.</p>'}
    <div class="estimate35"><b>Simulador de propostas</b><p>Confira o identificador, o valor e o prazo de uma cobrança de exemplo. A simulação não envia dados ao banco nem registra receita. Com um recebedor ativo, o responsável pode pagar pela conta vinculada ao e-mail da proposta. Veja as transações em Vendas por Pix.</p></div>
    <h2>Recebimentos externos</h2><p>Marque como recebido somente após conferir o pagamento integral fora do site. Corrigir um registro não devolve dinheiro.</p>
    ${items.map((r,i)=>`<article class="box bill36"><p class="eyebrow">${esc(names[r.plan])} · ${date(r.created_at)}</p>
      <h3>${esc(r.event_type)} · ${money(r.agreed_cents)}</h3><p>${esc(r.name)} · ${r.receipt?'Recebido em '+date(r.recorded_at):'A receber'}</p>
      ${r.receipt?'':`<button class="textBtn" data-pix="${i}">Simular Pix ${icon('arrow')}</button><div role="status"></div>`}
      <details><summary>${r.receipt?'Corrigir registro':'Registrar recebimento'}</summary>
        <form data-bill="${i}"><label class="consent"><input type="checkbox" required>${r.receipt?'Quero desfazer este registro de':'Conferi o recebimento externo de'} ${money(r.agreed_cents)}.</label>
        ${submit(r.receipt?'Desfazer registro':'Registrar valor recebido')}</form></details></article>`).join('')||'<p class="box">As propostas fechadas com valor positivo aparecerão aqui.</p>'}
  </section>`;
}
export async function managePage(main,page,actor,key,back,trigger){
  const render=async(info='')=>{
    const source=await api('admin/'+page,null,key);
    if(!trigger.isConnected)return;
    const [title,subtitle]=pages[page];
    main.innerHTML=`<section class="wrap page manage36"><button class="back">${icon('left')} Voltar ao painel</button>
      <p class="eyebrow">${esc(actor.name||actor.org)}</p><h1>${title}</h1><p>${subtitle}</p>
      <p role="status" id="message36">${esc(info)}</p>
      ${page==='team'?team(source,actor):page==='finance'?finance(source):applications(source)}</section>`;
    trigger=$('.manage36');$('.back').onclick=back;
    if($('#add36'))onSubmit($('#add36'),async({email,role})=>{
      if(source.some(m=>m.email===email.trim().toLowerCase()))throw Error('O endereço já aparece em Acessos. Use Editar acesso.');
      await api('admin/team',{email,role,enabled:true},key);await render('Acesso liberado. Oriente a pessoa a entrar com o e-mail cadastrado.');
    });
    all('[data-member]').forEach(form=>onSubmit(form,async({role,enabled})=>{
      await api('admin/team',{email:source[form.dataset.member].email,role,enabled:enabled==='on'},key);
      await render('Acesso atualizado.');
    }));
    all('[data-review]').forEach(form=>onSubmit(form,async({status})=>{
      await api('admin/applications/'+source[form.dataset.review].id,{status},key);await render('Decisão registrada.');
    }));
    all('[data-pix]').forEach(btn=>btn.onclick=async()=>{
      const item=source.items[btn.dataset.pix],out=btn.nextElementSibling;
      btn.disabled=true;
      try{
        const result=await api('admin/finance/'+item.id,{action:'simulate'},key);
        out.innerHTML=`<div class="estimate35"><b>Simulação sem valor de pagamento</b><p>${money(item.agreed_cents)} · validade de 30 minutos</p>
          <small>Identificador de teste</small><code>${esc(result.txid)}</code></div>`;
      }catch(e){out.textContent=e.message;}finally{btn.disabled=false;}
    });
    all('[data-bill]').forEach(form=>onSubmit(form,async()=>{
      const item=source.items[form.dataset.bill];
      await api('admin/finance/'+item.id,{action:item.receipt?'void':'record',receipt:item.receipt,cents:item.agreed_cents,confirm:true},key);
      await render('Registro atualizado.');
    }));
    window.scrollTo(0,0);
  };
  trigger.disabled=true;
  try{await render();}catch(e){if(trigger.isConnected)$('#error').textContent=e.message;}
  finally{trigger.disabled=false;}
}
