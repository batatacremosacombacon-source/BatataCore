import {zoomMap} from './zoom43.js';
import {esc} from './ui.js';
import {firstSeat,occupied,rowName,seatLabel,ticketTheme} from '../src/core/eventos/lugares.js';

export function mountMap(root,t,passes,{select,theme,bottom=false}={}){
  const taken=occupied(t,passes);
  const count=Math.min(100000,Math.max(0,Math.floor(t.capacity)||0));
  const cols=t.columns;
  root.className='map40 palette '+ticketTheme(t,{theme});
  if(!cols||!count){
    root.innerHTML=`<p>${count?'Entrada sem lugar marcado':'Defina a capacidade do setor.'} ${esc(t.gate)}</p>`;
    return;
  }
  const group={table:'Mesas',box:'Camarotes',access:'Fileiras acessíveis'}[t.arrangement]||'Fileiras';
  const row=i=>['table','box'].includes(t.arrangement)?String(i):rowName(i);
  root.classList.add('group42-'+(t.arrangement||'rows'));
  const first=firstSeat({...t,capacity:count},taken);
  const rows=Math.ceil(count/cols);
  const pageSize=6,pages=Math.ceil(rows/pageSize);
  let current=first?Math.floor((first-1)/cols/pageSize):0;
  let chosen=null;
  const caption=t.sector||t.name||'Setor';
  root.innerHTML=`<header><strong>${esc(caption)}</strong> · ${group} · ${count-taken.size} livres
    ${t.gate?`<small>${esc(t.gate)}</small>`:''}</header>
    <div class="stage40">Frente do palco</div>
    <div class="grid40" role="group" aria-label="Lugares de ${esc(caption)}"></div>
    <div class="paging40" ${pages===1?'hidden':''}>
      <button type="button" data-prev aria-label="Grupo anterior">←</button>
      <label>${group} <select aria-label="Faixa de lugares">${Array.from({length:pages},(_,i)=>
        `<option value="${i}">${row(i*pageSize+1)} – ${row(Math.min(rows,(i+1)*pageSize))}</option>`).join('')}</select></label>
      <button type="button" data-next aria-label="Próximo grupo">→</button>
    </div>
    <div class="key40"><span>Livre</span><span>Ocupado</span></div>
    ${select&&first?`<button type="button" data-auto class="textBtn">Primeiro livre</button>`:''}
    <p role="status">${!first?t.price?'Setor esgotado.':'Setor completo. A reserva entra na fila.':select?'Escolha um lugar.':'Mapa de ocupação'}</p>`;
  const find=s=>root.querySelector(s);
  const grid=find('.grid40');
  const jump=find('select');
  zoomMap(grid,'assentos');
  if(bottom)grid.after(find('.stage40'));
  function draw(){
    jump.value=current;
    find('[data-prev]').disabled=!current;
    find('[data-next]').disabled=current===pages-1;
    let html='';
    for(let r=current*pageSize;r<Math.min(rows,(current+1)*pageSize);r++){
      html+=`<div class="row40"><b>${row(r+1)}</b>`;
      for(let i=1;i<=cols;i++){
        const n=r*cols+i,used=taken.has(n);
        const gap=i===Math.floor(cols/2)+1&&cols>3?' alley40':'';
        if(n>count){html+=`<i class="${gap}"></i>`;continue;}
        const attrs=`class="spot40 ${used?'used40':''}${gap}" aria-label="${i} · ${seatLabel(t,n)} · ${used?'ocupado':'livre'}"`;
        html+=select?`<button type="button" ${attrs} data-seat="${n}" aria-pressed="${chosen===n}" ${used?'disabled':''}>${i}</button>`:
          `<span role="img" ${attrs}>${i}</span>`;
      }
      html+='</div>';
    }
    grid.innerHTML=html;
    if(bottom)grid.replaceChildren(...Array.from(grid.children).reverse());
  }
  function choose(n){
    chosen=n;
    select(n);
    current=Math.floor((n-1)/cols/pageSize);
    draw();
    find('[role=status]').textContent='Selecionado · '+caption+' · '+seatLabel(t,n);
    find(`[data-seat="${n}"]`).focus({preventScroll:true});
    find(`[data-seat="${n}"]`).scrollIntoView({block:'nearest',inline:'nearest'});
  }
  if(select)grid.onclick=e=>{
    const b=e.target.closest('[data-seat]');
    if(b&&!b.disabled)choose(+b.dataset.seat);
  };
  if(find('[data-auto]'))find('[data-auto]').onclick=()=>choose(first);
  find('[data-prev]').onclick=()=>{current--;draw();};
  find('[data-next]').onclick=()=>{current++;draw();};
  jump.onchange=()=>{current=+jump.value;draw();};
  draw();
}
