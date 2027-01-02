import {date,hour,esc,icon,onSubmit,submit} from './ui.js';
import {coverUrl,theme,themes} from './evento.js';
import {dressed} from './tato.js';
import {pageClass} from './pagina.js';

const covers={original:'Capa original',comunidade:'Comunidade',encontro:'Encontro',producao:'Produção',cafe:'Café',conexao:'Conferência',design:'Oficina',orbita:'Astronomia',luzes:'Palco',mare:'Cinema'};
const layouts={classic:'Clássico',festival:'Festival',atlas:'Atlas'};
const outfits={auto:'Automático',sky:'Céu',director:'Direção',show:'Palco',art:'Arte',tech:'Tecnologia',classic:'Clássico'};
function field(title,key,options,value){
  return `<label>${title}<select name="${key}">${Object.entries(options).map(([k,v])=>`<option value="${k}" ${value===k?'selected':''}>${v}</option>`).join('')}</select></label>`;
}

export function visual(host,room,save){
  const d=room.details,studio=d.studio||{};
  const cover=room.custom_cover?d.cover:'original';
  host.innerHTML=`<div class="studio49">
    <form class="box" id="design49"><p class="eyebrow">Identidade da edição</p><h2>Personalizar evento</h2>
      <p>O rascunho e as reservas ficam preservados. Você pode restaurar o visual original.</p>
      <fieldset ${room.closed?'disabled':''}>
      <label>Chamada da página<input maxlength="90" name="subtitle" placeholder="${esc(d.title)}" value="${esc(d.page?.subtitle)}"></label>
      <div class="pair49">${field('Capa','cover',covers,cover)}${field('Paleta','theme',themes,d.theme)}
      ${field('Página','style',{classic:'Clássica',studio:'Estúdio',poster:'Cartaz'},d.page?.style)}
      ${field('Tato','outfit',outfits,studio.outfit)}
      ${field('Ingresso','ticket',{...layouts,aurora:'Aurora',orbit:'Órbita'},studio.ticket)}
      ${d.certificate?field('Certificado','certificate',layouts,studio.certificate):''}</div>
      <label>Monograma<input maxlength="4" name="monogram" placeholder="BC" value="${esc(studio.monogram)}"></label>
      </fieldset>
      ${room.closed?'<p>Edição encerrada. Apenas consulta.</p>':`<div class="actions">${submit('Salvar identidade')}<button class="textBtn" type="reset">Desfazer ajustes</button></div>
      ${room.customized?'<details><summary>Restaurar identidade original</summary><button type="button" class="textBtn" id="restore49">Confirmar restauração</button></details>':''}`}
    </form>
    <aside class="preview49"><p class="eyebrow">Prévia em tempo real</p><div id="art49"></div>
      <p>O PDF usa os novos modelos no próximo download. A prévia ilustra a composição.</p>
      <button class="textBtn" data-tab="event">Ver página salva ${icon('arrow')}</button></aside></div>`;
  const form=host.querySelector('form'),preview=host.querySelector('#art49');
  const settings=()=>Object.fromEntries(new FormData(form));
  const paint=()=>{
    const v=Object.fromEntries([...form.elements].filter(el=>el.name).map(el=>[el.name,el.value]));
    const image=v.cover==='original'?room.originalBanner||room.bannerUrl||coverUrl({media:'padrao',cover:room.original_cover||d.cover}):coverUrl({media:'padrao',cover:v.cover});
    preview.className=theme(v)+' '+pageClass(v);
    preview.innerHTML=`<div class="art49 ${v.style}"><img src="${esc(image)}" alt=""><div>
      <small>${date(d.starts_at)} · ${hour(d.starts_at)}</small><h3>${esc(v.subtitle.trim()||d.title)}</h3>
      <span>${esc(d.venue)} · ${esc(d.city)}</span></div></div>
      <div class="stub49 ${v.ticket}"><b>${esc(v.monogram||'BC')}</b><div><small>Ingresso · ${esc(form.elements.ticket.selectedOptions[0].textContent)}</small>
      <h3>${esc(d.title)}</h3>${d.certificate?'Certificado · '+layouts[v.certificate]:''}</div>${dressed({...d,cover:v.cover==='original'?room.original_cover:v.cover,studio:{...studio,outfit:v.outfit}})}</div>`;
  };
  form.oninput=paint;form.onreset=()=>queueMicrotask(paint);paint();
  if(room.closed)return;
  onSubmit(form,()=>save(settings()));
  const reset=form.querySelector('#restore49');
  if(reset)reset.onclick=()=>save({reset:true});
}
