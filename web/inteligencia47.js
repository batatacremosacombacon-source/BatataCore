import {esc,date,icon} from './ui.js';
import {money} from '../src/core/planos/precos.js';

const percentage=(n,d)=>d?Math.round(n/d*100)+'%':'—';
export function insights47(rooms,filter='all',now=Date.now()){
  const rows=rooms.filter(r=>filter==='all'||(filter==='closed'?r.closed:!r.closed));
  const sum=field=>rows.reduce((n,r)=>n+Number(r[field]||0),0);
  const started=rows.filter(r=>r.closed||Date.parse(r.starts_at)<=now);
  const kpi={
    occupancy:percentage(sum('confirmed'),sum('capacity')),
    turnout:percentage(started.reduce((n,r)=>n+r.present,0),started.reduce((n,r)=>n+r.confirmed,0)),
    waiting:sum('waiting'),gross:sum('gross')
  };
  const priorities=rows.map(r=>{
    const hours=(Date.parse(r.starts_at)-now)/3600000;
    if(r.closed)return [5,'Revise o resultado. Inscrições sem registro de entrada · '+Math.max(0,r.confirmed-r.present)+'.','balance','Ver resultado'];
    if(r.waiting>0)return [0,'Há '+r.waiting+' na fila. Revise vagas e desistências por modalidade.','live','Ver ocupação'];
    if(hours>=-r.duration/60&&hours<=1)return [1,'A edição está próxima ou em andamento. Prepare o leitor e confira as entradas.','door','Abrir portaria'];
    if(hours<0)return [2,'O horário previsto terminou. Confira presenças e pendências antes de encerrar.','balance','Conferir resultado'];
    if(r.unread>0)return [3,'Confira os avisos pendentes antes de preparar a equipe.','news','Ler avisos'];
    if(!r.confirmed)return [4,'Ainda não há reservas. Ensaie a primeira inscrição e a leitura do QR.','rehearsal','Fazer ensaio'];
    if(r.confirmed>=r.capacity*.9)return [3,'Ocupação de pelo menos 90%. Confira os limites por setor.','live','Ver ocupação'];
    return [4,'Faltam '+Math.max(0,r.capacity-r.confirmed)+' reservas para completar a lotação. Revise a simulação comercial.','business','Revisar estudo'];
  }).map(([weight,reason,tab,label],i)=>({weight,reason,tab,label,room:rows[i]}))
    .sort((a,b)=>a.weight-b.weight||Date.parse(a.room.starts_at)-Date.parse(b.room.starts_at));
  return {kpi,priorities};
}
export function intelligence(box,rooms,open,newEvent){
  box.innerHTML=`<div class="simHead47"><h2>Central de inteligência</h2>
    <label>Comparar edições<select><option value="all">Todas</option><option value="open">Abertas</option><option value="closed">Encerradas</option></select></label></div>
    <p>Somente edições privadas salvas. A receita é simulada. A taxa de presença considera edições que começaram ou foram encerradas.</p><div id="analysis47"></div>`;
  const sel=box.querySelector('select'),area=box.querySelector('#analysis47');
  function refresh(){
    const {kpi:k,priorities}=insights47(rooms,sel.value);
    if(!priorities.length){
      area.innerHTML=`<p role="status">Nenhuma edição neste filtro. Crie uma edição privada para acompanhar os números.</p>
        <button class="btn navy">Abrir operação privada ${icon('arrow')}</button>`;
      area.querySelector('button').onclick=newEvent;return;
    }
    area.innerHTML=`<div class="totals40">${[['Ocupação',k.occupancy],['Presença',k.turnout],['Na fila',k.waiting],['Receita simulada',money(k.gross)]].map(([label,value])=>`<div><strong>${value}</strong>${label}</div>`).join('')}</div>
      <h3>Próximas ações</h3>
      ${priorities.map(({room:r,reason,label},i)=>`<article class="next47"><div><p class="eyebrow">${date(r.starts_at)} · ${r.closed?'Encerrada':'Aberta'}</p>
        <h3>${esc(r.title)}</h3><p>${reason}</p></div>
        <div><small>${r.confirmed} de ${r.capacity} vagas · ${r.present} ${r.present===1?'presença':'presenças'}</small>
        <progress aria-label="Ocupação de ${esc(r.title)}" max="${r.capacity}" value="${r.confirmed}"></progress>
        <button class="textBtn" data-insight="${i}">${label} ${icon('arrow')}</button></div></article>`).join('')}`;
    for(const b of area.querySelectorAll('[data-insight]'))b.onclick=()=>{
      const item=priorities[b.dataset.insight];open(item.room.id,b,item.tab);
    };
  }
  sel.onchange=refresh;refresh();
}
