import {currentLot,batchPrice} from '../src/core/eventos/lotes44.js';
import {statement} from '../src/core/eventos/numeros.js';
import {esc,onSubmit,submit} from './ui.js';
import {money} from '../src/core/planos/precos.js';
import {download} from './evento.js';

const items={venue:'Espaço',staff:'Equipe',ads:'Divulgação',other:'Outros custos fixos',unit:'Por inscrição confirmada',fee:'Tarifa sobre receita (%)'};
export function simulate(room,costs,percent){
  const recap=(gross,count)=>statement(costs,gross,count);
  let gross=0,count=0,target=0,revenue=0,pending=0;
  const lines=room.details.ticket_types.map(t=>{
    const rows=room.passes.filter(p=>p.ticket_type===t.name);
    const ok=rows.filter(p=>p.state==='confirmed'),due=rows.filter(p=>p.state==='pending');
    const sum=list=>list.reduce((v,p)=>v+p.cents,0);
    const paid=sum(ok),potential=Math.max(ok.length,Math.round(t.capacity*percent/100));
    const extra=potential-ok.length,held=Math.min(extra,due.length);
    const now=Date.now(),lot=currentLot(t,rows,now);
    let projected=paid+sum(due.slice(0,held));
    for(let i=0;i<extra-held;i++)projected+=batchPrice(t,rows.length+i,lot.batch,now).price;
    gross+=paid;count+=ok.length;target+=potential;revenue+=projected;pending+=sum(due);
    return {name:t.name,count:ok.length,gross:paid,target:potential,projected};
  });
  return {actual:recap(gross,count),forecast:recap(revenue,target),pending,lines};
}
const br=n=>(n/100).toFixed(2).replace('.',',');
export function reportCSV(output,percent,budget){
  const rows=[['Simulação em reais','Confirmado','Cenário '+percent+'%']];
  for(const [key,label] of Object.entries({count:'Pessoas',gross:'Receita',fixed:'Fixos',variable:'Variáveis',fee:'Tarifa',expense:'Despesas',profit:'Resultado'})){
    const val=n=>key==='count'?n:br(n);
    rows.push([label,val(output.actual[key]),val(output.forecast[key])]);
  }
  rows.push(['Pendente fora da receita',br(output.pending)],[],['Premissas','Valor']);
  for(const [k,v] of Object.entries(items))rows.push([v,br(budget[k]||0)]);
  rows.push([],['Modalidade','Pessoas','Receita','Pessoas projetadas','Receita projetada']);
  for(const t of output.lines)rows.push(['Lote '+t.name,t.count,br(t.gross),t.target,br(t.projected)]);
  return '\ufeff'+rows.map(row=>row.map(x=>'"'+String(x).replace(/[\r\n]/g,' ').replaceAll('"','""')+'"').join(';')).join('\r\n');
}
export function finances(root,room,save){
  const initial=room.budget||{};
  root.innerHTML=`<div class="scene39 balance41"><section class="box"><p class="eyebrow">Simulação privada</p>
    <h2>Resultado da edição</h2><p>As confirmações já incluem os descontos. Cancelamentos, fila e pagamentos pendentes ficam fora da receita confirmada.</p>
    <label class="filter38">Meta de ocupação por lote <output id="goal41"></output>
      <input type="range" min="0" max="100" step="1" id="target41" value="${Number(initial.goal??80)}"></label>
    <p>O cenário preserva as confirmações, inclui pendências até a meta em ordem de reserva e aplica as viradas por quantidade às vagas restantes. Os preços por horário usam o momento da simulação. A meta é arredondada por modalidade.</p>
    <div id="numbers41" aria-live="polite"></div>
    <button class="textBtn" id="export41">Baixar relatório em CSV ↓</button></section>
    <aside class="box"><p class="eyebrow">Orçamento</p><h2>Despesas previstas</h2>
    <p>Informe valores em reais e a tarifa em porcentagem. A prévia muda na hora.</p>
    <form id="budget41">${Object.entries(items).map(([key,title])=>`<label>${title}
      <input type="number" name="${key}" step=".01" min="0" max="${key==='fee'?100:1000000}" required value="${(initial[key]||0)/100}"></label>`).join('')}
      ${submit('Salvar despesas')}</form><p>A meta e as despesas salvas ficam nesta edição. Nenhuma transação é realizada.</p></aside></div>`;
  const find=s=>root.querySelector(s);
  const form=find('#budget41'),slider=find('#target41'),out=find('#numbers41');
  const collect=()=>Object.fromEntries(Object.keys(items).map(k=>[k,Math.round(Number(form.elements[k].value)*100)]));
  function draw(){
    const target=+slider.value;
    find('#goal41').textContent=target+'%';
    const downloadBtn=find('#export41');
    if(!form.checkValidity()){
      out.textContent='Revise os valores das despesas.';downloadBtn.disabled=true;return;
    }
    const budget=collect(),output=simulate(room,budget,target),{actual:a,forecast:b}=output;
    const fmt=(x,key)=>key==='count'?x:key==='margin'?x===null?'—':String(x).replace('.',',')+'%':money(x);
    out.innerHTML=`<div class="result41 ${a.profit<0?'loss41':''}"><small>Resultado confirmado · Simulação</small><strong>${money(a.profit)}</strong></div>
    <table><thead><tr><th>Resumo</th><th>Confirmado</th><th>Cenário</th></tr></thead><tbody>
    ${Object.entries({count:'Pessoas',gross:'Receita',fixed:'Fixos',variable:'Variáveis',fee:'Tarifa',expense:'Despesas',profit:'Resultado',margin:'Margem'}).map(([key,title])=>
      `<tr><th scope="row">${title}</th><td>${fmt(a[key],key)}</td><td>${fmt(b[key],key)}</td></tr>`).join('')}</tbody></table>
      <p>Pagamentos pendentes · ${money(output.pending)}</p>
      <details><summary>Receita por modalidade</summary>${output.lines.map(t=>`<p>${esc(t.name)} · ${t.count} confirmações · ${money(t.gross)}<br>Projeção de ${t.target} pessoas · ${money(t.projected)}</p>`).join('')}</details>`;
    downloadBtn.disabled=false;
    downloadBtn.onclick=()=>download('BatataCore-Simulacao.csv',reportCSV(output,target,budget),'text/csv;charset=utf-8');
  }
  form.oninput=slider.oninput=draw;draw();
  onSubmit(form,()=>save({...collect(),goal:+slider.value}));
}
