import {esc,date,icon} from './ui.js';
import {money} from './precos.js';
import {download} from './evento.js';

export function sums(rows,capacity){
  const booked=rows.filter(r=>r.state==='confirmed');
  const ratings=booked.filter(r=>r.score);
  return {capacity,confirmed:booked.length,present:booked.filter(p=>p.checked_at).length,
    pending:rows.filter(p=>p.state==='pending').length,waiting:rows.filter(p=>p.state==='waiting').length,
    cancelled:rows.filter(p=>p.state==='cancelled').length,total:booked.reduce((n,r)=>n+r.cents,0),
    average:ratings.length?(ratings.reduce((n,p)=>n+p.score,0)/ratings.length).toFixed(1).replace('.',','):'—'};
}
const pct=(value,max)=>max?Math.round(value/max*100)+'%':'—';
export function charts(root,r){
  const lots=r.details.ticket_types;
  const draw=(i=-1,metric='confirmed')=>{
    const lot=lots[i],rows=r.passes.filter(p=>!lot||lot.name===p.ticket_type);
    const s=sums(rows,lot?.capacity||r.details.capacity);
    const dictionary={confirmed:'Confirmados',present:'Presenças',waiting:'Fila de espera',total:'Receita simulada'};
    const amounts=lots.map(t=>sums(r.passes.filter(p=>p.ticket_type===t.name),t.capacity));
    const max=Math.max(1,...amounts.map(t=>t[metric]));
    const days=new Map();
    for(const p of rows){
      const day=date(p.created_at);
      days.set(day,1+(days.get(day)||0));
    }
    root.innerHTML=`<div class="cols38">
      <article class="box"><p class="eyebrow">Inscrições e presença</p><h2>Ocupação · ${pct(s.confirmed,s.capacity)}</h2>
        <label class="filter38">Filtrar indicadores por lote<select id="lot39"><option value="-1">Todos os lotes</option>
        ${lots.map((t,j)=>`<option value="${j}" ${i===j?'selected':''}>${esc(t.name)}</option>`).join('')}</select></label>
        <div class="kpis39" role="status">${[['Confirmados',s.confirmed+' / '+s.capacity],['Presenças',s.present],['Na fila',s.waiting],['Pagamentos pendentes',s.pending],['Receita simulada',money(s.total)],['Nota média',s.average],['Desistências',s.cancelled],['Comparecimento',pct(s.present,s.confirmed)]].map(([k,v])=>`<div><p>${k}</p><strong>${v}</strong></div>`).join('')}</div>
        <details><summary>Inscrições recebidas por dia</summary>${[...days].map(([d,n])=>`<p>${d} · ${n}</p>`).join('')||'<p>Aguardando inscrições.</p>'}</details>
      </article>
      <article class="box"><p class="eyebrow">Todos os lotes</p><h2>Comparar modalidades</h2>
        <div class="tabs38">${Object.entries(dictionary).map(([k,v])=>`<button data-metric="${k}" aria-pressed="${metric===k}">${v}</button>`).join('')}</div>
        <div role="status">${amounts.map((a,j)=>`<button class="bar39" data-index="${j}"><span>${esc(lots[j].name)} · ${metric==='total'?money(a[metric]):a[metric]}</span>
          <svg viewBox="0 0 300 18" preserveAspectRatio="none" aria-hidden="true"><rect width="300" height="18" rx="8" fill="var(--wash)"/><rect class="grow39" width="${300*a[metric]/max}" height="18" rx="8" fill="var(--tone)"/></svg></button>`).join('')}</div>
        <p>Selecione uma barra para filtrar os indicadores. Valores de demonstração, sem movimentação bancária.</p>
        <button class="textBtn" id="export39">Baixar resumo dos lotes ${icon('down')}</button>
      </article></div>`;
    root.querySelector('#lot39').onchange=e=>{draw(+e.target.value,metric);root.querySelector('#lot39').focus();};
    for(const b of root.querySelectorAll('[data-index]'))b.onclick=()=>{draw(+b.dataset.index,metric);root.querySelector('#lot39').focus();};
    for(const b of root.querySelectorAll('[data-metric]'))b.onclick=()=>{
      const m=b.dataset.metric;draw(i,m);root.querySelector('[data-metric="'+m+'"]').focus({preventScroll:true});
    };
    root.querySelector('#export39').onclick=()=>{
      const title='Modalidade;Vagas;Confirmados;Presenças;Espera;Cancelamentos;Pendentes;Receita simulada em centavos;Nota';
      const lines=amounts.map((a,j)=>['"'+lots[j].name.replace(/^[\s\uFEFF]*[=+@-]/,"'$&").replaceAll('"','""')+'"',a.capacity,a.confirmed,a.present,a.waiting,a.cancelled,a.pending,a.total,a.average].join(';'));
      download('BatataCore-Resumo-privado.csv','\ufeff'+[title,...lines].join('\r\n'),'text/csv;charset=utf-8');
    };
  };
  draw();
}
