import {esc,icon} from './ui.js';

const styles={classic:'Clássico',poster:'Cartaz',studio:'Estúdio'};
export const pageClass=page=>'layout39-'+(Object.hasOwn(styles,page?.style)?page.style:'classic');
const fields={
  host:['Quem conduz',120,'Nome e apresentação breve'],
  program:['Programação',700,'14h | Boas-vindas\n14h30 | Oficina prática'],
  access:['Acessibilidade e chegada',300,'Rota acessível, apoios disponíveis e ponto de encontro'],
  questions:['Perguntas frequentes',600,'O que levar? | Caderno e lápis'],
  highlights:['Destaques',400,'Uma novidade, um convidado ou uma experiência especial']
};
const order=page=>Array.isArray(page.order)&&page.order.length===5&&new Set(page.order).size===5&&page.order.every(k=>Object.hasOwn(fields,k))?page.order:Object.keys(fields);
export function reorder(list,from,to){
  const copy=list.slice();
  if([from,to].every(i=>Number.isInteger(i)&&i>=0&&i<list.length))copy.splice(to,0,...copy.splice(from,1));
  return copy;
}
export function pageEditor(page={}){
  return `<section class="box" id="page43" data-festival="${page.festival==='sol43'?'sol43':''}"><p class="eyebrow">04 · Página do evento</p><h2>Conte sua história</h2>
    <label>Estilo da página<select id="layout39">${Object.entries(styles).map(([key,v])=>`<option value="${key}" ${page.style===key?'selected':''}>${v}</option>`).join('')}</select></label>
    <label>Chamada curta<textarea id="page-subtitle" maxlength="90" rows="1" placeholder="O que torna esse encontro especial?">${esc(page.subtitle)}</textarea></label>
    <p>Arraste os blocos pela alça ou use as setas. Só os blocos com texto aparecem na página. Separe horário e atividade ou pergunta e resposta com |.</p>
    <div id="blocks43">${order(page).map(k=>{
      const [title,max,hint]=fields[k];
      return `<article data-block="${k}"><div class="handle43" draggable="true">
        <span aria-hidden="true">⠿</span><label for="page-${k}">${title}</label>
        <button type="button" aria-label="Subir ${title}" data-step="-1">↑</button>
        <button type="button" aria-label="Descer ${title}" data-step="1">↓</button></div>
        <textarea id="page-${k}" maxlength="${max}" rows="${max>200?3:1}" placeholder="${esc(hint)}">${esc(page[k])}</textarea></article>`;
    }).join('')}</div><p role="status"></p><button type="button" id="resetBlocks43" class="textBtn">Restaurar ordem</button></section>`;
}
export function bindPage(form,changed){
  const root=form.querySelector('#blocks43');
  const blocks=()=>[...root.children];
  const at=e=>blocks().indexOf(e.target.closest('[data-block]'));
  let from=-1;
  function buttons(){
    blocks().forEach((el,i)=>{for(const b of el.querySelectorAll('button'))b.disabled=i+Number(b.dataset.step)<0||i+Number(b.dataset.step)>=blocks().length;});
  }
  const move=(i,j)=>{
    if(i<0||j<0||j>=blocks().length)return;
    const copy=reorder(blocks(),i,j);
    root.replaceChildren(...copy);buttons();changed();
    copy[j].querySelector('button:not(:disabled)').focus({preventScroll:true});
    copy[j].scrollIntoView({block:'nearest'});
    root.nextElementSibling.textContent=fields[copy[j].dataset.block][0]+' · posição '+(j+1)+' de '+copy.length;
  };
  root.onclick=e=>{const b=e.target.closest('[data-step]');if(b)move(at(e),at(e)+Number(b.dataset.step));};
  root.ondragstart=e=>{
    if(!e.target.closest('.handle43'))return;
    from=at(e);e.dataTransfer.effectAllowed='move';e.dataTransfer.setData('text/plain',String(from));
  };
  const clear=()=>{for(const b of blocks())b.classList.remove('over43');};
  root.ondragover=e=>{if(from<0)return;e.preventDefault();clear();blocks()[at(e)]?.classList.add('over43');};
  root.ondrop=e=>{if(from<0)return;e.preventDefault();clear();move(from,at(e));from=-1;};
  root.ondragend=()=>{clear();from=-1;};
  form.querySelector('#resetBlocks43').onclick=()=>{
    root.replaceChildren(...Object.keys(fields).map(k=>root.querySelector(`[data-block="${k}"]`)));
    root.nextElementSibling.textContent='Ordem restaurada.';buttons();changed();
  };
  buttons();
}
export function readPage(form){
  const page={style:form.querySelector('#layout39').value,order:[...form.querySelectorAll('[data-block]')].map(b=>b.dataset.block)};
  if(form.querySelector('#page43').dataset.festival)page.festival='sol43';
  for(const k of ['subtitle',...Object.keys(fields)])page[k]=form.querySelector('#page-'+k).value.trim();
  return page;
}
const lines=s=>(s||'').split('\n').filter(x=>x.trim()).map(x=>{
  const i=x.indexOf('|');
  return i<0?['',esc(x.trim())]:[esc(x.slice(0,i).trim()),esc(x.slice(i+1).trim())];
});
export function sections(page={}){
  const {host,program,access,questions,highlights}=page;
  const blocks={
    host:`<p>${icon('user')} <strong>Com ${esc(host)}</strong></p>`,
    program:`<section><h3>Programação</h3><ol>${lines(program).map(([time,title])=>`<li><b>${time}</b> ${title}</li>`).join('')}</ol></section>`,
    access:`<section><h3>Acessibilidade e chegada</h3><p>${esc(access)}</p></section>`,
    questions:`<section><h3>Dúvidas frequentes</h3>${lines(questions).map(([q,a])=>`<details><summary>${q||'Informação'}</summary><p>${a}</p></details>`).join('')}</section>`,
    highlights:`<section class="highlight43"><h3>Destaques</h3><p>${esc(highlights)}</p></section>`
  };
  return `<div class="sections39">${order(page).filter(k=>page[k]).map(k=>blocks[k]).join('')}</div>`;
}
