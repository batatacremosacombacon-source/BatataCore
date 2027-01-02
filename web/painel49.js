import {esc,icon,date,hour,normalize} from './ui.js';
import {coverUrl,theme} from './evento.js';
import {priorities} from '../src/core/ensaios/indicadores49.js';

export function overview(root,rooms,open,create){
  const sorted=priorities(rooms);
  const active=sorted.filter(r=>!r.closed),sum=k=>active.reduce((v,r)=>v+r[k],0);
  const totals=[['Edições abertas',active.length,'calendar'],['Confirmados',sum('confirmed'),'ticket'],
    ['Presentes',sum('present'),'check'],['Na fila',sum('waiting'),'clock']];
  root.innerHTML=`<div class="metrics49">${totals.map(([name,n,i])=>`<div>${icon(i)}<strong>${n}</strong>${name}</div>`).join('')}</div>
    <div class="heading49"><h2>Minhas edições</h2><small>Totais das edições abertas</small></div>
    <div class="filters49"><label>Buscar edição<input type="search" placeholder="Evento, cidade ou local"></label>
    <label>Mostrar<select><option value="open">Abertas (${active.length})</option><option value="live">Em operação</option>
    <option value="attention">Requerem atenção (${active.filter(r=>r.attention).length})</option>
    <option value="closed">Encerradas</option><option value="all">Todas</option></select></label></div>
    <p class="count49" role="status"></p><div class="events49"></div><button class="textBtn" id="more49">Ver mais edições</button>`;
  const search=root.querySelector('input'),select=root.querySelector('select'),list=root.querySelector('.events49');
  const more=root.querySelector('#more49');
  if(!active.length)select.value='all';
  let count=5;
  function draw(){
    const filter=select.value,term=normalize(search.value);
    const result=sorted.filter(r=>(filter==='all'||(filter==='open'?!r.closed:r[filter]))&&normalize([r.title,r.venue,r.city].join(' ')).includes(term));
    root.querySelector('.count49').textContent=result.length?result.length+(result.length===1?' edição':' edições')+' · Em operação e pendências primeiro':'Nenhuma edição nesta seleção.';
    list.innerHTML=result.slice(0,count).map(r=>{
      const action=(tab,label,primary=false)=>`<button class="${primary?'btn navy':'textBtn'}" data-room="${r.id}" data-tab="${tab}">${label}${primary?icon('arrow'):''}</button>`;
      const status=r.closed?'Encerrada':r.live?'Em operação':r.start<Date.now()?'A conferir':'Programada';
      return `<article class="edition49 ${theme(r)}"><img alt="" loading="lazy" src="${esc(coverUrl({media:'padrao',cover:r.cover}))}">
        <div><p class="eyebrow">${status} · ${date(r.starts_at)} · ${hour(r.starts_at)}</p><h3>${esc(r.title)}</h3>
        <p>${esc(r.venue)} · ${esc(r.city)}</p>
        <progress aria-label="Vagas confirmadas" value="${r.confirmed}" max="${r.capacity}"></progress>
        <small>${r.confirmed}/${r.capacity} vagas · ${r.present} presentes${r.waiting?' · '+r.waiting+' na fila':''}</small></div>
        <div class="rowActions49">${r.closed?action('stats','Relatório',true):action('event','Abrir edição',true)}
        ${r.closed?action('balance','Resultado'):action('door','Portaria')+action('stats','Relatório')}</div>
        ${!r.closed&&(r.overdue||r.waiting||r.unread)?`<div class="alerts49">${r.overdue?action('work',r.overdue+(r.overdue===1?' tarefa em atraso':' tarefas em atraso')):''}${r.waiting?action('tickets','Revisar fila'):''}${r.unread?action('news','Avisos ('+r.unread+')'):''}</div>`:''}
      </article>`;
    }).join('')||`<button class="textBtn" id="empty49">${rooms.length?'Limpar filtros':'Criar uma edição de exemplo'} ${icon('arrow')}</button>`;
    more.hidden=count>=result.length;
    for(const b of list.querySelectorAll('[data-room]'))b.onclick=()=>open(b.dataset.room,b,b.dataset.tab);
    const empty=list.querySelector('#empty49');
    if(empty)empty.onclick=()=>{if(!rooms.length)return create();select.value='all';search.value='';search.focus();draw();};
  }
  more.onclick=()=>{count+=5;draw();};
  select.onchange=search.oninput=()=>{count=5;draw();};draw();
}
