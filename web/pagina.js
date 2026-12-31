import {esc,icon} from './ui.js';

const styles={classic:'Clássico',poster:'Cartaz',studio:'Estúdio'};
export const pageClass=page=>'layout39-'+(Object.hasOwn(styles,page?.style)?page.style:'classic');
const fields=[
  ['subtitle','Chamada curta',90,'O que torna esse encontro especial?'],
  ['host','Quem conduz',120,'Nome e apresentação breve'],
  ['program','Programação',700,'14h | Boas-vindas\n14h30 | Oficina prática'],
  ['access','Acessibilidade e chegada',300,'Rota acessível, apoios disponíveis e ponto de encontro'],
  ['questions','Perguntas frequentes',600,'O que levar? | Caderno e lápis']
];
export function pageEditor(page={}){
  return `<section class="box"><p class="eyebrow">04 · Página do evento</p><h2>Conte sua história</h2>
    <p>Seções opcionais. Na programação e nas perguntas, use uma linha por item e separe as duas partes com a barra vertical.</p>
    <label>Estilo da página<select id="layout39">${Object.entries(styles).map(([key,v])=>`<option value="${key}" ${page.style===key?'selected':''}>${v}</option>`).join('')}</select></label>
    ${fields.map(([key,title,max,hint])=>`<label>${title}<textarea id="page-${key}" maxlength="${max}" rows="${max>200?3:1}" placeholder="${esc(hint)}">${esc(page[key])}</textarea></label>`).join('')}</section>`;
}
export function readPage(form){
  const page={style:form.querySelector('#layout39').value};
  for(const [k] of fields)page[k]=form.querySelector('#page-'+k).value.trim();
  return page;
}
const lines=s=>(s||'').split('\n').filter(x=>x.trim()).map(x=>{
  const i=x.indexOf('|');
  return i<0?['',esc(x.trim())]:[esc(x.slice(0,i).trim()),esc(x.slice(i+1).trim())];
});
export function sections(page={}){
  const {host,program,access,questions}=page;
  return `<div class="sections39">
    ${host?`<p>${icon('user')} <strong>Com ${esc(host)}</strong></p>`:''}
    ${program?`<section><h3>Programação</h3><ol>${lines(program).map(([time,title])=>`<li><b>${time}</b> ${title}</li>`).join('')}</ol></section>`:''}
    ${access?`<section><h3>Acessibilidade e chegada</h3><p>${esc(access)}</p></section>`:''}
    ${questions?`<section><h3>Dúvidas frequentes</h3>${lines(questions).map(([q,a])=>`<details><summary>${q||'Informação'}</summary><p>${a}</p></details>`).join('')}</section>`:''}
  </div>`;
}
