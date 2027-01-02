import {readFile} from 'node:fs/promises';
import {examples} from '../../core/eventos/exemplos.js';
import {coverUrl} from '../../core/eventos/capa.js';
import {requireThat} from '../../core/validacao.js';

const esc=value=>String(value??'').replaceAll('&','&amp;').replaceAll('<','&lt;')
  .replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;');
const clock=new Intl.DateTimeFormat('pt-BR',{dateStyle:'long',timeStyle:'short',timeZone:'America/Sao_Paulo'});
const date=e=>e.showcase?'Exemplo · sem inscrições':clock.format(new Date(e.starts_at))+' (Brasília)';
const path=e=>'/evento/'+encodeURIComponent(e.id);
const summary=e=>[date(e),e.venue,e.city].join(' · ');
let template;

export function agendaHTML(list=examples){
  return `<section class="wrap page" data-catalog>
    <h1>${list[0]?.showcase?'Eventos de exemplo':'Próximos eventos'}</h1>
    <div class="catalogGrid">${list.map(e=>`<article class="card">
      <a href="${path(e)}"><img class="cover" alt="" src="${esc(coverUrl(e))}" loading="lazy">
      <div class="catalogBody"><h2>${esc(e.title)}</h2><p>${esc(summary(e))}</p></div></a></article>`).join('')}</div>
    <a class="textBtn" href="/eventos">Consultar a agenda completa</a>
  </section>`;
}

export function catalogHandler({service,origin,phase,preview}){
  const live=phase==='live'&&!preview;
  const base=origin||'http://localhost';
  return async(req,res)=>{
    const id=req.params.id;
    const sample=examples.find(e=>e.id===id);
    // O modo privado nunca consulta a lista de produção para compor o HTML.
    const rows=sample||(!live&&phase!=='local')?[]:await service.list();
    const list=rows.filter(e=>!e.cancelled_at&&!e.showcase&&(!e.sample||phase==='local')&&
      e.published!==false&&new Date(e.starts_at)>new Date());
    const event=sample||list.find(e=>e.id===id);
    requireThat(!id||event,'Evento indisponível.',404);
    const indexable=live&&!sample&&list.length>0;
    const url=new URL(event?path(event):'/eventos',base).href;
    const title=(event?.title||'Eventos')+' · BatataCore';
    const description=event?summary(event)+' · '+event.description:'Explore a agenda de eventos do BatataCore.';
    const image=new URL(event?coverUrl(event):'/assets/app192.png',base).href;
    const schema=event&&indexable?{
      '@context':'https://schema.org','@type':'Event',name:event.title,description:event.description,
      url,image:[image],startDate:new Date(event.starts_at).toISOString(),
      endDate:new Date(+new Date(event.starts_at)+event.duration*60000).toISOString(),
      location:{'@type':'Place',name:event.venue,address:event.city},
      organizer:{'@type':'Organization',name:event.organizer}
    }:null;
    const meta=`<title>${esc(title)}</title>
      <link rel="canonical" href="${esc(url)}">
      ${indexable?'':'<meta name="robots" content="noindex, nofollow">'}
      <meta property="og:type" content="website">
      <meta property="og:locale" content="pt_BR">
      <meta property="og:title" content="${esc(title)}">
      <meta property="og:url" content="${esc(url)}">
      <meta property="og:description" content="${esc(description.slice(0,300))}">
      <meta property="og:image" content="${esc(image)}">
      <meta name="twitter:card" content="summary_large_image">
      ${schema?`<script type="application/ld+json">${JSON.stringify(schema).replaceAll('<','\\u003c')}</script>`:''}`;
    const content=event?`<article class="wrap page narrow" data-catalog>
      <a href="/eventos">Todos os eventos</a>
      <h1>${esc(event.title)}</h1><p>${esc(summary(event))}</p>
      <img class="cover" src="${esc(coverUrl(event))}" alt="">
      <p>${esc(event.description)}</p><p>${esc(event.duration)} minutos · ${esc(event.organizer)}</p>
      <noscript>Ative o JavaScript para usar os recursos interativos.</noscript>
    </article>`:agendaHTML(list.length?list:examples);
    template??=await readFile(new URL('../../../web/index.html',import.meta.url),'utf8');
    const html=template.replace(/<title>[^<]+<\/title>/,()=>meta)
      .replace(/<meta name="description"[^>]+>/,()=>`<meta name="description" content="${esc(description.slice(0,220))}">`)
      .replace(/<p class="wrap loading"[^>]*>[^<]+<\/p>/,()=>content);
    return res.type('text/html; charset=utf-8').header('Cache-Control','no-store').send(html);
  };
}
