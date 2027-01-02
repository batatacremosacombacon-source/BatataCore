import {zoomMap} from './zoom43.js';
import {esc} from './ui.js';
import {ticketTheme} from '../src/core/eventos/lugares.js';

export function slots(types,previous=[],features=[]){
  const used=new Set();
  return types.map((_,i)=>{
    let n=previous[i];
    if(!Number.isInteger(n)||n<0||n>=12||used.has(n)){
      n=0;while(n<12&&(used.has(n)||features[n]||previous.includes(n)))n++;
      if(n===12){n=0;while(used.has(n))n++;}
    }
    used.add(n);return n;
  });
}
export function relocate(origin,destination,positions){
  const out=positions.slice(),index=out.indexOf(origin),other=out.indexOf(destination);
  if(index<0||!Number.isInteger(destination)||destination<0||destination>=12)return out;
  if(other>=0)out[other]=origin;
  out[index]=destination;
  return out;
}
const cell=n=>'ABCD'[Math.floor(n/3)]+(n%3+1);

export function floorPlan(root,types,studio,theme,{move,select,index=0,paint,tool='move'}){
  const positions=slots(types,studio?.positions);
  let selected=null,drag=null;
  const stage='<div class="platform41">Palco</div>';
  const bottom=studio?.stage==='bottom';
  root.className='plan41';
  root.innerHTML=`${bottom?'':stage}<div class="tiles41" role="group" aria-label="Posições dos setores"></div>
    ${bottom?stage:''}<p role="status"></p>`;
  const grid=root.querySelector('.tiles41'),status=root.querySelector('[role=status]');
  const marking=move&&tool!=='move';
  const hint=marking?'Toque em uma célula sem setor para aplicar a ferramenta.':move?'Arraste um setor ou selecione o setor e depois o destino. Dois setores podem trocar de posição.':'Escolha o setor para ver os lugares.';
  status.textContent=hint;
  for(let n=0;n<12;n++){
    const i=positions.indexOf(n),t=types[i];
    const el=document.createElement(move||t?'button':'span');
    if(el.tagName==='BUTTON')el.type='button';
    el.dataset.cell=n;
    el.className=t?'tile41 palette '+ticketTheme(t,{theme}):'gap41';
    if(t){
      el.innerHTML=`<small>${cell(n)} · ${t.capacity} vagas</small><b>${esc(t.sector||t.name||'Setor '+(i+1))}</b>`;
      if(move&&!marking)el.draggable=true;
      el.setAttribute('aria-pressed',String(!move&&index===i));
    }else if(studio?.features?.[n]){
      el.className+=' '+studio.features[n]+'42';
      el.textContent=cell(n)+(studio.features[n]==='aisle'?' · Corredor':' · Área acessível');
    }else if(move){el.textContent=cell(n);el.setAttribute('aria-label',cell(n)+' · espaço livre');}
    else el.setAttribute('aria-hidden','true');
    grid.append(el);
  }
  const at=n=>grid.querySelector(`[data-cell="${n}"]`);
  function apply(from,to){
    if(studio?.features?.[to]){status.textContent='Limpe a marcação antes de mover o setor.';return;}
    if(from!==to)move(relocate(from,to,positions));
    else{selected=null;at(from).setAttribute('aria-pressed','false');status.textContent=hint;return;}
    const active=root.querySelector(`[data-cell="${to}"]`);
    active?.focus({preventScroll:true});
    root.querySelector('[role=status]').textContent=`Setor movido para ${cell(to)}.`;
  }
  const target=e=>e.target.closest('[data-cell]');
  grid.onclick=e=>{
    const item=target(e);if(!item)return;
    const n=+item.dataset.cell;
    if(!move){if(positions.includes(n))select(positions.indexOf(n));return;}
    if(marking){
      if(positions.includes(n)){status.textContent='Este espaço já tem um setor.';return;}
      paint(n,tool);
      root.querySelector(`[data-cell="${n}"]`)?.focus({preventScroll:true});
      return;
    }
    if(selected!==null)return apply(selected,n);
    if(!positions.includes(n)){status.textContent='Escolha primeiro um setor.';return;}
    selected=n;item.setAttribute('aria-pressed','true');
    status.textContent='Selecione o destino de '+cell(n)+' ou toque novamente para cancelar.';
  };
  if(!move){
    const frame=document.createElement('div');
    frame.setAttribute('role','group');frame.setAttribute('aria-label','Planta da sala');
    grid.before(frame);frame.append(grid);
    zoomMap(frame,'planta');
    return;
  }
  grid.ondragstart=e=>{
    const el=target(e);if(!el?.draggable)return;
    drag=+el.dataset.cell;e.dataTransfer.effectAllowed='move';e.dataTransfer.setData('text/plain',cell(drag));
    el.classList.add('drag41');
  };
  grid.ondragover=e=>{
    if(drag===null)return;
    e.preventDefault();
    for(const el of grid.children)el.classList.toggle('over41',el===target(e));
  };
  grid.ondrop=e=>{
    e.preventDefault();const el=target(e);
    if(drag!==null&&el)apply(drag,+el.dataset.cell);
    drag=null;
  };
  grid.ondragend=()=>{
    drag=null;
    for(const el of grid.children)el.classList.remove('over41','drag41');
  };
}
