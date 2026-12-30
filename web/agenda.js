import { $, all, date, hour, icon, esc, link, normalize, goBack, notice, personal, consent, submit, onSubmit, api } from './ui.js';

const descriptions={
  conexao:'Conexão Criativa. Do rascunho ao palco. Ideias que ganham voz.',
  design:'Design na Prática. Cor, forma e textura. Crie o seu cartaz.',
  cafe:'Café com Código. Um projeto. Muitas mãos. Programe em dupla.'
};
const art=e=>e.media==='padrao'?'mascote':e.media;
const image=(e,loading='eager')=>`<img class="cover ${art(e)}" src="/assets/${art(e)}.png" loading="${loading}" alt="">`;
const time=e=>e.showcase?esc(e.category):`<time datetime="${e.starts_at}">${date(e.starts_at,{day:'numeric',month:'short'})} · ${hour(e.starts_at)}</time>`;
const play=e=>e.sample?`<button type="button" class="play" data-video="${e.media}" aria-label="Ver vídeo de ${esc(e.title)}">${icon('play')} <span>Ver vídeo</span></button>`:'';

export function video(media) {
  if(!Object.hasOwn(descriptions,media)) return;
  const player=$('#movie video');
  player.src='/filmes/'+media+'.mp4';
  $('#transcript').textContent='Vídeo de exemplo sem áudio. '+descriptions[media];
  $('#movie').showModal();
  player.play().catch(()=>{});
}

function slide(e) {
  return `${image(e)}<div class="shade"></div>
    <div class="featureHead"><span class="badge">${e.sample?'Evento de exemplo':esc(e.category)}</span>${play(e)}</div>
    <div class="featureInfo">
      <p>${time(e)} <span>·</span> ${esc(e.city)}</p>
      <h2><a href="${link(e)}">${esc(e.title)} ${icon('diagonal')}</a></h2>
    </div>`;
}

function card(e) {
  return `<article class="card"><a href="${link(e)}">
    <div class="cardPhoto">${image(e,'lazy')}<span class="badge">${esc(e.category)}</span></div>
    <div class="cardText">
      <p class="when">${time(e)}${e.sample?' · Exemplo':''}</p>
      <h3>${esc(e.title)} ${icon('diagonal')}</h3>
      <p>${icon('pin')} ${esc(e.city)}</p>
      <p>${icon('ticket')} ${e.showcase?'Evento ilustrativo':e.available>0?`Gratuito · ${e.available} ${e.available===1?'vaga':'vagas'}`:'Lista de espera'}</p>
    </div></a></article>`;
}

export function agenda(main,events,home) {
  const cats=['Todos',...new Set(events.map(e=>e.category))];
  main.innerHTML=`${home?`<section class="hero"><div class="wrap heroGrid">
    <div class="intro">
      <p class="eyebrow"><span></span> Eventos e experiências</p>
      <h1>Seu próximo<br>evento começa<br><em>aqui.</em><svg class="rays" aria-hidden="true" viewBox="0 0 60 56"><path d="M11 35 18 9M24 40 47 21M31 52l22-2"/></svg></h1>
      <p>Descubra palestras, oficinas e encontros. Faça sua inscrição e leve o ingresso no celular.</p>
      <a class="btn orange" href="#eventos">Explorar eventos ${icon('arrow')}</a>
    </div>
    ${events.length?`<div class="spot" role="region" aria-label="Eventos em destaque">
      <div class="feature" aria-live="polite">${slide(events[0])}</div>
      ${events.length>1?`<div class="switches"><button type="button" data-step="-1" aria-label="Evento anterior">${icon('left')}</button><button type="button" data-step="1" aria-label="Próximo evento">${icon('right')}</button></div>`:''}
    </div>`:'<img class="aboutImg" alt="Mascote do BatataCore" src="/assets/mascote.png">'}
    </div></section>`:''}
    <section class="wrap list">
      <div class="listHead">${events[0]?.showcase?(home?'<h2>Eventos de exemplo</h2>':'<h1>Eventos de exemplo</h1>'):home?'<h2>Próximos eventos</h2>':'<h1>Explorar eventos</h1>'}
        <label class="search">${icon('search')}<input type="search" placeholder="Buscar evento ou cidade" aria-label="Buscar evento ou cidade"></label>
      </div>
      <div class="filters" role="group" aria-label="Categorias">${cats.map((cat,i)=>`<button data-cat="${i}" aria-pressed="${i===0}">${esc(cat)}</button>`).join('')}</div>
      <div id="cards" class="cards"></div>
      <div class="bottomNote"><p>Quer trazer seu evento para cá?</p><a href="#organizar">Conheça o piloto para organizadores ${icon('arrow')}</a></div>
    </section>`;
  let featured=0,cat=0;
  all('[data-step]').forEach(b=>b.onclick=()=>{
    featured=(featured+Number(b.dataset.step)+events.length)%events.length;
    $('.feature').innerHTML=slide(events[featured]);
  });
  function update(){
    const term=normalize($('.search input').value);
    const filtered=events.filter(e=>(!cat||e.category===cats[cat])&&normalize([e.title,e.city,e.venue,e.category].join(' ')).includes(term));
    $('#cards').innerHTML=filtered.map(card).join('')||`<div class="empty">${events.length?'Nenhum resultado. Tente outra categoria ou cidade.':'Ainda não há eventos com inscrições abertas.'}</div>`;
    $('#announce').textContent=filtered.length+' evento(s) na agenda.';
  }
  all('[data-cat]').forEach(b=>b.onclick=()=>{
    cat=Number(b.dataset.cat);
    all('[data-cat]').forEach(x=>x.setAttribute('aria-pressed',x===b));
    update();
  });
  $('.search input').oninput=update;
  update();
}

export function detail(main,e,demo,showTicket) {
  if(!e) {
    main.innerHTML=`<section class="wrap page">${goBack('#eventos','Eventos')}<h1>Este evento não está disponível.</h1></section>`;
    return;
  }
  main.innerHTML=`<div class="wrap page">${goBack('#eventos','Todos os eventos')}
    <div class="split"><article>
      <div class="detailPhoto">${image(e)}${play(e)}</div>
      <p class="eyebrow">${esc(e.category)} ${e.sample?' · Exemplo':''}</p>
      <h1>${esc(e.title)}</h1>
      <p class="lead">${esc(e.description)}</p>
      <ul class="info">
        ${e.showcase?'':`<li>${icon('calendar')} ${date(e.starts_at)} · ${hour(e.starts_at)} (Brasília)</li>`}
        <li>${icon('pin')} ${esc(e.venue)} · ${esc(e.city)}</li>
        <li>${icon('clock')} ${e.duration} min ${e.certificate?'· Certificado com presença':''}</li>
        <li>${icon('users')} ${esc(e.organizer)}</li>
      </ul>
      <button class="textBtn" id="share">${icon('share')} Copiar link</button>
    </article>
    ${e.showcase?`<aside class="box"><h2>Como seria o seu evento?</h2><p>Esta atividade é fictícia e não recebe inscrições. Veja o vídeo e conte o que você quer organizar.</p>
      <a href="#organizar" class="btn navy">Planejar meu evento ${icon('arrow')}</a></aside>`:
    `<aside class="box"><h2>${e.available?'Inscrição gratuita':'Lista de espera'}</h2>
      <p>${e.available?`${e.available} de ${e.capacity} vagas disponíveis.`:'Se houver uma desistência, a vaga passa para a próxima pessoa na fila.'}</p>
      ${notice(demo)}
      <form id="book">${personal()}${consent}${submit(e.available?'Confirmar inscrição':'Entrar na fila')}</form>
    </aside>`}</div></div>`;
  $('#share').onclick=async ev=>{
    const btn=ev.currentTarget;
    try {await navigator.clipboard.writeText(location.href);btn.textContent='Link copiado';}
    catch {btn.textContent=location.href;}
  };
  if(e.showcase)return;
  onSubmit($('#book'),async (input,form)=>{
    const ticket=await api('events/'+e.id+'/registrations',{...input,consent:input.consent==='on'});
    if(form.isConnected)showTicket(ticket);
  });
}
