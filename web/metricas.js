import {results} from './pesquisa.js';
import {$,api,date,esc,icon,normalize} from './ui.js';
import {types,theme,download} from './evento.js';

const pct=(a,b)=>b?Math.round(a*100/b)+'%':'—';
const fields=['confirmed','waiting','present','withdrawals'];
const labels=['Confirmados','Na fila','Presenças','Cancelamentos'];
export function csv(value){
  const s=String(value).replace(/[\t\r\n]/g,' ').replaceAll('"','""');
  return '"'+(/^[\s\uFEFF]*[=+@-]/.test(s)?"'":'')+s+'"';
}
export function reportCSV(groups,days){
  const lines=[['Modalidade','Vagas',...labels],...groups.map(g=>[g.name,g.capacity,...fields.map(k=>g[k])]),
    [],['Data em Brasília','Inscrições recebidas'],...days.map(d=>[d.day,d.bookings])];
  return '\ufeff'+lines.map(row=>row.map(csv).join(';')).join('\r\n');
}
export async function report(main,event,token,back,button){
  button.disabled=true;
  try{
    const data=await api('admin/events/'+event.id+'/report',null,token);
    if(!button.isConnected)return;
    const groups=types(data).map(t=>({confirmed:0,waiting:0,withdrawals:0,present:0,...t,
      ...data.groups.find(g=>g.ticket_type===t.name)}));
    for(const g of data.groups){
      if(!groups.some(t=>t.name===g.ticket_type))groups.push({...g,name:g.ticket_type,capacity:0});
    }
    const sum=k=>groups.reduce((a,g)=>a+g[k],0);
    const stats=[['Ocupação',pct(sum('confirmed'),data.capacity)],['Confirmados',sum('confirmed')],['Na fila',sum('waiting')],['Presenças',sum('present')],['Comparecimento',pct(sum('present'),sum('confirmed'))],['Cancelamentos',sum('withdrawals')]];
    main.innerHTML=`<section class="wrap page report ${theme(event)}">
      <button class="back">${icon('left')} Voltar ao painel</button>
      <p class="eyebrow">Métricas do evento</p><h1>${esc(event.title)}</h1>
      <div class="stats">${stats.map(([k,v])=>`<div><p>${k}</p><strong>${v}</strong></div>`).join('')}</div>
      ${results(data)}
      <div class="box"><h2>Ritmo das inscrições</h2>
        <p>Inscrições recebidas por dia em Brasília, incluindo as que foram canceladas depois.</p>
        <label>Período <select id="period"><option value="7">Últimos 7 dias</option><option value="30">Últimos 30 dias</option></select></label>
        <p id="periodCount" role="status"></p><div id="bars" class="bars"></div>
        <details><summary>Ver contagem diária</summary><div id="numbers"></div></details>
      </div>
      <div class="box"><h2>Modalidades</h2>
        <p>O comparecimento representa a porcentagem de vagas confirmadas com presença registrada.</p>
        ${groups.map(g=>`<div class="typeSummary"><h3>${esc(g.name)}</h3>
          <p>${g.capacity?g.confirmed+' de '+g.capacity+(g.capacity===1?' vaga · ':' vagas · ')+pct(g.confirmed,g.capacity)+' de ocupação':'Modalidade removida'}</p>
          ${g.capacity?`<progress aria-label="Ocupação de ${esc(g.name)}" value="${g.confirmed}" max="${g.capacity}"></progress>`:''}
          <p>${g.waiting} em espera · ${g.present} presentes · ${g.withdrawals} cancelamentos</p></div>`).join('')}
        <button class="btn navy" id="csv">Baixar relatório completo ${icon('down')}</button>
        <p>CSV com totais por modalidade e por dia, sem dados pessoais.</p>
      </div></section>`;
    $('.back').onclick=back;
    $('#csv').onclick=()=>download('Metricas-BatataCore.csv',reportCSV(groups,data.days),'text/csv;charset=utf-8');
    function chart(){
      const count=Number($('#period').value);
      const today=new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Sao_Paulo'}).format(new Date());
      const days=Array.from({length:count},(_,i)=>{
        const day=new Date(Date.parse(today)+(i-count+1)*86400000).toISOString().slice(0,10);
        return {day:day.slice(8)+'/'+day.slice(5,7),n:data.days.find(x=>x.day===day)?.bookings||0};
      });
      const max=Math.max(1,...days.map(d=>d.n));
      $('#periodCount').textContent=days.reduce((a,d)=>a+d.n,0)+' inscrições de '+days[0].day+' a '+days.at(-1).day;
      $('#bars').innerHTML=`<svg role="img" aria-label="Inscrições por dia. Valores na contagem diária abaixo." viewBox="0 0 600 152" preserveAspectRatio="none">${days.map((d,i)=>{
        const w=600/count,h=140*d.n/max;
        return `<rect x="${(i+.12)*w}" y="${148-h}" width="${w*.76}" height="${Math.max(2,h)}" rx="3"><title>${d.day} · ${d.n}</title></rect>`;
      }).join('')}</svg>`;
      $('#numbers').innerHTML=days.map(d=>`<p>${d.day} · ${d.n}</p>`).join('');
    }
    $('#period').onchange=chart;
    chart();window.scrollTo(0,0);main.focus({preventScroll:true});
  }catch(err){
    if(button.isConnected){$('#error').textContent=err.message;button.disabled=false;}
  }
}

export function roster(rows,target,states){
  const filter=$('#filterState').value,q=normalize($('#findPerson').value);
  const subset=rows.filter(r=>(!filter||(filter==='present'?r.checked_at:filter===r.state))&&
    normalize([r.name,r.email,r.ticket_type].join(' ')).includes(q));
  $('#personCount').textContent=subset.length+' de '+rows.length+' inscrições';
  target.innerHTML=subset.map(r=>`<div><strong>${esc(r.name)}</strong> · ${r.checked_at?'Presente':states[r.state]}
    <p>${esc(r.ticket_type)}${r.email?' · '+esc(r.email):''}</p></div>`).join('')||'<p>Nenhuma inscrição encontrada.</p>';
}
