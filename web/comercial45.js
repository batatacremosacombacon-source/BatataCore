import {esc,onSubmit,submit,icon} from './ui.js';
import {businessCase,defaultPlan,planNames,validPlan} from '../src/core/planos/negocio45.js';
import {money,priceText} from '../src/core/planos/precos.js';
import {download} from './evento.js';
import {dressed} from './tato.js';

export function commercialView(host,room,ops,save){
  const q=s=>host.querySelector(s);
  const saved=!!room.proposal?.plan;
  const initial=saved?room.proposal:{...defaultPlan,target:room.budget?.goal??80};
  host.innerHTML=`<div class="scene39 sales45"><article class="box">
    <p class="eyebrow">Planejamento · Valores em reais</p><h2>Estudo comercial</h2>
    <p>Faça uma simulação com suas reservas, despesas e viradas de lote. Nada será cobrado ou enviado.</p>
    <form id="form45">
      <label>Organização para a proposta<input name="partner" maxlength="70" placeholder="Ex. Coletivo da Serra" value="${esc(initial.partner)}"></label>
      <div class="fieldPair"><label>Plano<select name="plan">${Object.entries(planNames).map(([id,title])=>
        `<option value="${id}" ${id===initial.plan?'selected':''}>${title}</option>`).join('')}</select></label>
      <label>Edições<input name="editions" type="number" min="1" max="365" required value="${initial.editions}"></label></div>
      <label>Patrocínio por edição em reais<input name="sponsor" type="number" min="0" max="1000000" step=".01" required value="${initial.sponsor/100}"></label>
      <label>Meta de ocupação <output id="goal45"></output><input type="range" min="0" max="100" name="target" value="${initial.target}"></label>
      <div id="compare45"></div>
      ${submit('Salvar cenário')}</form>
    <div class="actions"><button class="textBtn" id="quote45">Proposta em PDF ${icon('down')}</button>
      <button class="textBtn" data-tab="balance">Editar despesas</button></div>
    <p role="status" id="saveHint45"></p></article>
    <aside class="box"><p class="eyebrow">Por edição</p><h2>Quanto sobra?</h2>
      <div id="report45"></div>
      <details><summary>Como calculamos</summary><p>Despesas e tarifa vêm de Resultado. O plano conta como custo por edição. A tarifa incide sobre ingressos. O patrocínio entra como receita sem tarifa. Evite lançar o plano também nas despesas.</p>
      <p>Ocupação proporcional por modalidade, arredondada para pessoas inteiras, preservando confirmados e descontos. As reservas pendentes entram em ordem até a meta. As demais vagas usam o lote atual e as próximas viradas por quantidade. Outras datas repetem a mesma projeção.</p>
      <p>Verificamos metas de 0% a 100% de um em um ponto. Custos variáveis e ingressos gratuitos podem alterar o saldo mesmo depois do primeiro equilíbrio.</p></details>
    </aside></div>`;
  const form=q('#form45'),f=form.elements,quote=q('#quote45'),hint=q('#saveHint45');
  const read=()=>({plan:f.plan.value,editions:+f.editions.value,target:+f.target.value,
    sponsor:Math.round(Number(f.sponsor.value)*100),partner:f.partner.value.trim()});
  let running=false;
  function preview(){
    if(f.plan.value==='encontro')f.editions.value=1;
    f.editions.readOnly=f.plan.value==='encontro';
    const s=read(),valid=validPlan(s)&&form.checkValidity();
    const dirty=!saved||Object.keys(s).some(k=>s[k]!==initial[k]);
    quote.disabled=dirty||!valid||running;
    hint.textContent=dirty?'Salve as alterações para gerar a proposta privada.':'A proposta mostra valores simulados e não identifica participantes.';
    q('#goal45').textContent=s.target+'%';
    q('#compare45').innerHTML=valid?Object.entries(planNames).map(([id,title])=>`<p><b>${title}</b> · ${priceText(id,s.editions)}</p>`).join(''):'';
    const out=q('#report45');
    if(!valid){out.textContent='Confira os valores e a quantidade de edições.';return;}
    const r=businessCase(room,s),g=r.goal;
    const note=r.balance?'Primeira meta sem prejuízo · '+r.balance.percent+'% ('+r.balance.count+(r.balance.count===1?' pessoa).':' pessoas).'):'Mesmo com as vagas preenchidas, reveja os custos ou o apoio.';
    const points=[...new Set([Math.max(0,s.target-20),s.target,Math.min(100,s.target+20),0,100])].sort((a,b)=>a-b);
    out.innerHTML=`<div class="account45"><span>Saldo na meta · ${g.count} ${g.count===1?'pessoa':'pessoas'}</span><strong>${money(g.profit)}</strong>
      <small>${s.editions} × esta edição · ${money(r.series)}</small></div>
      <dl>${[['Ingressos',g.revenue],['Patrocínio',s.sponsor],['Despesas e tarifa',g.expenses-r.unit],['Plano por edição',r.unit]].map(([l,v])=>`<div><dt>${l}</dt><dd>${money(v)}</dd></div>`).join('')}</dl>
      <h3>Saldo por ocupação</h3>
      ${points.map(i=>`<div class="bar45" data-goal="${s.target===i}"><span>${i}%</span><progress max="100" value="${i}" aria-label="Ocupação de ${i}%"></progress>
       <b>${money(r.scenarios[i].profit)}</b></div>`).join('')}
      <div class="note45">${dressed(room.details)}<p>${note} ${r.needed?'Para cobrir a meta escolhida, faltam '+money(r.needed)+' por edição.':''}</p></div>
      ${room.budget?.goal===undefined?'<p>Confira os custos em Resultado. Despesas em branco contam como zero.</p>':''}`;
  }
  form.oninput=preview;f.plan.onchange=preview;preview();
  onSubmit(form,()=>save(read()));
  quote.onclick=async()=>{
    running=quote.disabled=true;
    try{
      const file=await ops.quote(room.revision);
      if(form.isConnected)download('Proposta-simulada.pdf',file,'application/pdf');
    }catch(err){hint.textContent=err.message;}
    finally{running=false;quote.disabled=Object.keys(initial).some(k=>initial[k]!==read()[k]);}
  };
}

export function badgePrint(target,room,ops){
  if(room.closed)return;
  target.innerHTML=`<details class="box print45"><summary>Imprimir em lote · Folha A4</summary><p>Até 24 documentos por arquivo. Quatro por folha. Imprima em tamanho real.</p>
    <label>Tipo de identificação<select><option value="badge">Participantes confirmados</option><option value="staff">Equipe ativa</option></select></label>
    <div class="actions"><button class="textBtn" data-all>Marcar até 24</button><button class="textBtn" data-none>Limpar seleção</button></div>
    <div class="choices45"></div><button class="btn navy" data-print></button><p role="status"></p></details>`;
  const q=s=>target.querySelector(s),select=q('select'),print=q('[data-print]'),list=q('.choices45'),status=q('[role="status"]');
  const choices=()=>Array.from(list.querySelectorAll('input'));
  const checked=()=>choices().filter(c=>c.checked);
  let running=false;
  function count(){
    const n=checked().length;
    print.textContent='Baixar PDF · '+n+' de 24';print.disabled=!n||running;
    for(const c of choices())c.disabled=!c.checked&&n>=24;
  }
  function draw(){
    const staff=select.value==='staff';
    const records=staff?room.roster.filter(i=>i.kind==='staff'&&i.state==='active'):room.passes.filter(p=>p.state==='confirmed');
    list.innerHTML=records.map(p=>`<label><input type="checkbox" value="${esc(staff?p.id:p.ref)}"> ${esc(p.name)} · ${esc(staff?p.role:p.ticket_type)}</label>`).join('')||'<p>Nenhum documento disponível nesta categoria.</p>';
    status.textContent='';count();
  }
  select.onchange=draw;list.onchange=count;draw();
  q('[data-all]').onclick=()=>{choices().forEach((el,i)=>{el.checked=i<24;});count();};
  q('[data-none]').onclick=()=>{choices().forEach(el=>{el.checked=false;});count();};
  print.onclick=async()=>{
    running=true;count();status.textContent='Gerando folhas…';
    try{
      const file=await ops.badges({revision:room.revision,kind:select.value,refs:checked().map(c=>c.value)});
      if(print.isConnected)download('Identificacoes-A4.pdf',file,'application/pdf');
      status.textContent='Arquivo gerado. Guarde os códigos em local privado.';
    }catch(err){status.textContent=err.message;}
    finally{running=false;count();}
  };
}
