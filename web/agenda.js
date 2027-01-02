import {opening,showcase} from './vitrine46.js';
import {tato} from './tato.js';
import {sections,pageClass} from './pagina.js';
import {paid,starting,optionsHTML,purchaseForm} from './pix.js';
import {profileLink} from './colecao44.js';
import {dressed} from './tato.js';
import {galleryMotion,mascot,sample,rehearsal,burst} from './palco.js';
import {types,theme,themes,coverUrl,travel,calendarButton} from './evento.js';
import { $, all, date, hour, icon, esc, link, normalize, goBack, notice, personal, consent, submit, onSubmit, api } from './ui.js';

const cinema={
  "orbita": [
    "Lua sobre as montanhas. Uma sequência acelerada mostra a Lua surgindo entre rochas.",
    "Moon · Joshua Tree National Park, EUA",
    "https://commons.wikimedia.org/wiki/File:Moon_(30549457916).webm",
    "Domínio público",
    "https://commons.wikimedia.org/wiki/File:Moon_(30549457916).webm"
  ],
  "mare": [
    "A tartaruga na tela do cinema dá lugar a um voo sobre os recifes da ilha Lady Musgrave, Austrália.",
    "Green sea turtle by drone · Adam Fish",
    "https://commons.wikimedia.org/wiki/File%3AAerial_view_of_a_green_sea_turtle_%28Chelonia_mydas%29_swimming_in_the_reef_at_Lady_Musgrave_Island%2C_Queensland%2C_Australia.webm",
    "CC BY 3.0",
    "https://creativecommons.org/licenses/by/3.0/"
  ],
  "luzes": [
    "Fogos dourados e brancos iluminam o céu noturno. O vídeo contém flashes.",
    "Fireworks in summer · Joyful spherical creature",
    "https://commons.wikimedia.org/wiki/File%3AFireworks_in_summer.webm",
    "CC BY-SA 4.0",
    "https://creativecommons.org/licenses/by-sa/4.0/"
  ]
};
const descriptions={
  ...Object.fromEntries(Object.entries(cinema).map(([key,values])=>[key,values[0]])),
  conexao:'Conexão Criativa. Do rascunho ao palco. Ideias que ganham voz.',
  design:'Design na Prática. Cor, forma e textura. Crie o seu cartaz.',
  cafe:'Café com Código. Um projeto. Muitas mãos. Programe em dupla.'
};
const art=e=>e.media==='padrao'?(e.cover||'comunidade'):e.media;
const image=(e,loading='eager')=>`<img class="cover ${art(e)}" src="${esc(coverUrl(e))}" loading="${loading}" alt="">`;
const time=e=>e.showcase?esc(e.category):`<time datetime="${e.starts_at}">${date(e.starts_at,{day:'numeric',month:'short'})} · ${hour(e.starts_at)}</time>`;
const play=e=>e.sample?`<button type="button" class="play" data-video="${e.media}" aria-label="Ver vídeo${e.media==='luzes'?' · flashes':''} de ${esc(e.title)}">${icon('play')} <span>${e.media==='luzes'?'Ver vídeo · flashes':'Ver vídeo'}</span></button>`:'';

export function video(media) {
  if(!Object.hasOwn(descriptions,media)) return;
  const player=$('#movie video');
  const source=cinema[media],credits=$('#credits42');
  credits.closest('details').hidden=!source;
  credits.innerHTML=source?`Capa por IA · Trecho editado de <a href="${source[2]}" target="_blank" rel="noopener noreferrer">${esc(source[1])}</a> · <a href="${source[4]}" target="_blank" rel="noopener noreferrer">${source[3]}</a>${media==='luzes'?' · A mesma licença se aplica a esta montagem.':''}`:'';
  $('#movieTitle').textContent=media==='luzes'?'Vídeo com flashes':'Vídeo do evento';
  player.src='/filmes/'+media+'.mp4';
  $('#transcript').textContent='Vídeo de exemplo sem áudio. '+descriptions[media];
  $('#movie').showModal();
  if(media!=='luzes')player.play().catch(()=>{});
}

const scenes=[
  ['orbita','Grupo observa o céu com telescópios na serra'],
  ['mare','Cinema ao ar livre com uma tartaruga no telão'],
  ['producao','Organizadora recebendo uma pessoa na entrada do evento'],
  ['luzes','Público acompanha um espetáculo de fogos na orla'],
  ['encontro','Dois amigos sorrindo em um festival ao ar livre'],
  ['comunidade','Público reunido para uma palestra em um pátio ao ar livre']
];
const gallery=[scenes[0],scenes[1],scenes[3]];
const filmTitles=['Noite de telescópios','Cinema na maré','Luzes na orla'];
const photo=([name,alt],priority='auto')=>`<img src="/assets/${name}.webp" alt="${alt}" fetchpriority="${priority}">`;
function hero(prelaunch){
  return `<section class="cinema44 gallery" aria-label="Galeria de experiências">
    <div class="largePhoto">${photo(gallery[0],'high')}</div>
    <video class="screen46" muted loop playsinline preload="none" aria-hidden="true" disablepictureinpicture></video>
    <div class="wrap scene44">
      <div class="story44">
        <p class="edition44">${prelaunch?'Pré-lançamento · 4.8':'Eventos e experiências'}</p>
        <h1>Viva o encontro.<br><em>Guarde a história.</em></h1>
        <p>${prelaunch?'Viaje pelos eventos de exemplo, escolha seu lugar e teste a entrada com o Tato. Sem cadastro ou cobrança.':'Explore encontros, palestras e oficinas. Escolha o seu evento e leve o ingresso no celular.'}</p>
        <div class="actions"><a class="btn orange" href="#${prelaunch?'demo':'eventos'}">${prelaunch?'Explorar demonstração':'Explorar eventos'} ${icon('arrow')}</a>
          <button id="how">Como funciona ${icon('down')}</button></div>
      </div>
      ${mascot.replace(/<svg[\s\S]*?<\/svg>/,()=>dressed({media:'orbita'}))}
      <div><div class="shots46" role="group" aria-label="Cenas de abertura">${filmTitles.map((title,i)=>`<button data-shot="${i}" aria-label="Cena ${i+1} · ${title}"></button>`).join('')}</div>
      <div class="reel44">
        <button data-video="orbita" class="watch44">${icon('play')}<span><small>Ver filme de exemplo</small><b>${filmTitles[0]}</b></span></button>
        <div class="photoNav"><button data-shift="-1" aria-label="Foto anterior">${icon('left')}</button>
          <span id="position">01 / 03</span><button data-shift="1" aria-label="Próxima foto">${icon('right')}</button></div>
        <button class="polaroid" aria-label="Próxima foto da galeria">${photo(gallery[1])}</button>
        <button class="pauseMotion" data-pause>Pausar animações</button>
        <button class="ask44" data-guide>Conhecer o Tato ${icon('arrow')}</button>
      </div></div>
    </div>
  </section>`;
}

function afterList(){
  return `<div class="wrap"><section id="steps" tabindex="-1"><p class="eyebrow"><span></span>Para participantes</p>
    <h2>Da escolha à entrada</h2>${sample}<div class="guideGrid">
    ${[['search','Escolha um evento','Encontre uma atividade na sua cidade e confira a data e as vagas.'],
      ['ticket','Reserve a sua vaga','Escolha a modalidade de ingresso. Se a turma lotar, acompanhe a lista de espera pelo código.'],
      ['qr','Mostre o seu QR Code','Baixe o PDF ou mostre o QR no celular. O certificado, quando oferecido, sai após o check-in.']]
      .map(([art,title,lead])=>`<article><span>${icon(art)}</span><h3>${title}</h3><p>${lead}</p></article>`).join('')}
    </div><a class="textBtn" href="#ingresso">Consultar meu ingresso ${icon('arrow')}</a></section>
    <section class="hostBanner"><div>${photo(scenes[2],'low')}</div><article>
      <p class="eyebrow"><span></span>Para organizadores</p><h2>Seu evento começa com uma ideia.</h2>
      <p>Escolha uma capa, monte o cronograma e teste a entrada com QR Code. O simulador completo fica na área privada.</p>
      <div class="actions"><a class="btn orange" href="#painel/simulador">Simular meu evento ${icon('arrow')}</a><a class="textBtn" href="#planos">Simular preços</a></div></article></section></div>`;
}

function card(e,saved) {
  return `<article class="card ${theme(e)}"><a href="${link(e)}">
    <div class="cardPhoto">${image(e,'lazy')}<span class="badge">${esc(e.category)}</span>${e.media==='luzes'?'<span class="flash42">Vídeo com flashes</span>':''}</div>
    <div class="cardText">
      <p class="when">${e.showcase?'Evento de exemplo':time(e)}</p>
      <h3>${esc(e.title)} ${icon('diagonal')}</h3>
      <p>${icon('pin')} ${esc(e.city)}</p>
      <p>${icon('clock')} ${e.duration} min · ${e.showcase?'Atividade ilustrativa':paid(e)?starting(e):e.available>0?`Gratuito · ${e.available} ${e.available===1?'vaga':'vagas'}`:'Lista de espera'}</p>
    </div></a>
    <button class="save" data-save="${e.id}" aria-pressed="${saved.has(e.id)}" aria-label="Favoritar ${esc(e.title)}">${icon('heart')}</button>
    ${e.sample?play(e):''}</article>`;
}

function initGallery() {
  let index=0;
  const scene=opening();scene(gallery[0][0],0);
  const advance=(step,manual=true)=>{
    index=(index+step+gallery.length)%gallery.length;
    const holder=$('.largePhoto'),old=holder.lastElementChild;
    holder.insertAdjacentHTML('beforeend',photo(gallery[index]));
    const next=holder.lastElementChild;
    if(manual)$('#announce').textContent=gallery[index][1];
    if(document.documentElement.classList.contains('still'))old.remove();
    else{
      old.alt='';
      next.className=step>0?'panLeft':'panRight';
      const done=()=>old.remove();
      next.addEventListener('animationend',done,{once:true});
      next.addEventListener('animationcancel',done,{once:true});
      setTimeout(done,2400);
    }
    $('.polaroid').innerHTML=photo(gallery[(index+1)%gallery.length]);
    $('#position').textContent='0'+(index+1)+' / 03';
    const movie=$('.watch44'),media=gallery[index][0];
    movie.dataset.video=media;scene(media,index);
    movie.querySelector('small').textContent=media==='luzes'?'Ver filme · contém flashes':'Ver filme de exemplo';
    movie.querySelector('b').textContent=filmTitles[index];
    $('#mascot svg').outerHTML=dressed({media});
    $('#hi').textContent=['Toca aqui!','Luz, câmera…','Bora brilhar!'][index];
  };
  galleryMotion(advance);
  all('[data-shot]').forEach(btn=>btn.onclick=()=>{if(+btn.dataset.shot!==index)advance(+btn.dataset.shot-index);});
  rehearsal();
  all('[data-shift]').forEach(b=>b.onclick=()=>advance(Number(b.dataset.shift)));
  $('.polaroid').onclick=()=>advance(1);
  $('#how').onclick=()=>{$('#steps').focus({preventScroll:true});$('#steps').scrollIntoView({behavior:document.documentElement.classList.contains('still')?'instant':'smooth'});};
  let x;
  $('.largePhoto').ontouchstart=e=>{x=e.touches[0].clientX;};
  $('.largePhoto').ontouchend=e=>{const shift=e.changedTouches[0].clientX-x;if(Math.abs(shift)>55)advance(shift<0?1:-1);};
}

export function agenda(main,events,home,onlySaved=false,prelaunch=false) {
  const cats=['Todos',...new Set(events.map(e=>e.category))];
  const cities=[...new Set(events.map(e=>e.city))].sort();
  const examples=events[0]?.showcase;
  const title=onlySaved?'Meus favoritos':examples?'Eventos de exemplo':home?'Próximos eventos':'Explorar eventos';
  let saved=new Set();
  try{saved=new Set(JSON.parse(localStorage.getItem('bc-favorites')||'[]'));}catch{}
  main.innerHTML=`${home?hero(prelaunch):''}
    <section class="wrap list">
      <div class="listHead">${home?`<h2>${title}</h2>`:`<h1>${title}</h1>`}
        <div class="findBar"><label class="search">${icon('search')}<input type="search" placeholder="Buscar evento" aria-label="Buscar evento"></label>
        <label class="city">${icon('pin')}<select aria-label="Cidade"><option value="">Todas as cidades</option>${cities.map(city=>`<option>${esc(city)}</option>`).join('')}</select></label></div>
      </div>
      ${examples&&!home?`<div class="guide43"><button data-dance43 class="dance43">${tato}<span class="motionOn43">Dançar com Tato</span><span class="motionOff43">Ativar animações do Tato</span></button>
      <p><strong>Conheça os eventos com Tato</strong><br>Veja os vídeos nas capas. As inscrições destes exemplos ficam fechadas.</p></div>`:''}
      <div class="filters" role="group" aria-label="Categorias">${cats.map((cat,i)=>`<button data-cat="${i}" aria-pressed="${i===0}">${esc(cat)}</button>`).join('')}
      <a class="savedLink" href="${onlySaved?'#eventos':'#favoritos'}">${icon('heart')} ${onlySaved?'Ver todos':'Favoritos'} <span id="savedCount"></span></a></div>
      <div id="cards" class="cards"></div>
    </section>${home?showcase(cinema)+afterList():'<div class="wrap bottomNote"><p>Quer trazer seu evento para cá?</p><a href="#organizar">Conheça o piloto para organizadores '+icon('arrow')+'</a></div>'}`;
  if(home)initGallery();
  let cat=0;
  function count(){ $('#savedCount').textContent=onlySaved?'':'('+events.filter(e=>saved.has(e.id)).length+')'; }
  function update(){
    const term=normalize($('.search input').value);
    const city=$('.city select').value;
    const filtered=events.filter(e=>(!onlySaved||saved.has(e.id))&&(!city||e.city===city)&&(!cat||e.category===cats[cat])&&normalize([e.title,e.city,e.venue,e.category,...types(e).map(t=>t.name)].join(' ')).includes(term));
    $('#cards').innerHTML=filtered.map(e=>card(e,saved)).join('')||`<div class="empty">${onlySaved&&!events.some(e=>saved.has(e.id))?'Use o coração em um evento para salvá-lo neste navegador.':'Nenhum resultado. Tente outra categoria ou cidade.'}</div>`;
    $('#announce').textContent=filtered.length+' evento(s) na agenda.';
    count();
  }
  $('#cards').onclick=event=>{
    const btn=event.target.closest('[data-save]');
    if(!btn)return;
    const id=btn.dataset.save;
    if(saved.has(id))saved.delete(id);else saved.add(id);
    btn.setAttribute('aria-pressed',saved.has(id));
    if(saved.has(id))burst(btn,'heart');
    $('#announce').textContent=saved.has(id)?'Adicionado aos favoritos.':'Removido dos favoritos.';
    try{localStorage.setItem('bc-favorites',JSON.stringify([...saved]));}catch{}
    if(onlySaved){update();$('.savedLink').focus();}else count();
  };
  all('[data-cat]').forEach(b=>b.onclick=()=>{
    cat=Number(b.dataset.cat);
    all('[data-cat]').forEach(x=>x.setAttribute('aria-pressed',x===b));
    update();
  });
  $('.search input').oninput=update;
  $('.city select').onchange=update;
  update();
}
export function detail(main,e,demo,showTicket,wallet=false) {
  if(!e) {
    main.innerHTML=`<section class="wrap page">${goBack('#eventos','Eventos')}<h1>Este evento não está disponível.</h1></section>`;
    return;
  }
  main.innerHTML=`<div class="wrap page">${goBack('#eventos','Todos os eventos')}
    <div class="split eventPage ${theme(e)} ${pageClass(e.page)}"><article>
      <div class="detailPhoto">${image(e)}${play(e)}</div>
      <p class="eyebrow">${esc(e.category)} ${e.sample?' · Exemplo':''}</p>
      <h1>${esc(e.title)}</h1>
      ${!e.showcase?`<a href="#organizacao/${esc(e.org_slug)}" class="orgLine ${theme({theme:e.brand_color||e.theme})}">
        ${e.has_logo?`<img class="orgMark" alt="" src="/api/v1/logos/${esc(e.org_slug)}?v=${e.brand_revision}">`:''}
        <div><b>${esc(e.organizer)}</b>${e.tagline?`<p>${esc(e.tagline)}</p>`:''}</div>${icon('arrow')}</a>`:`<a class="orgLine cast44 ${theme(e)}" href="${profileLink(e)}">${dressed(e)}<div><b>${esc(e.organizer)}</b><p>Conhecer a organização</p></div>${icon('arrow')}</a>`}
      ${e.page?.subtitle?`<h2>${esc(e.page.subtitle)}</h2>`:''}<p class="lead eventIntro">${esc(e.description)}</p>${sections(e.page)}
      <ul class="info">
        ${e.showcase?'':`<li>${icon('calendar')} ${date(e.starts_at)} · ${hour(e.starts_at)} (Brasília)</li>`}
        <li>${icon('pin')} ${esc(e.venue)} · ${esc(e.city)}</li>
        <li>${icon('clock')} ${e.duration} min ${e.certificate?'· Certificado com presença':''}</li>
        ${e.showcase?`<li>${icon('users')} ${esc(e.organizer)}</li>`:''}
      </ul>
      ${e.showcase?'':travel(e)}
      <button class="textBtn" id="share">${icon('share')} Copiar link</button>
    </article>
    ${e.showcase?`<aside class="box"><h2>Como seria o seu evento?</h2><p>Esta atividade é fictícia e não recebe inscrições. Veja o vídeo ou <a class="textBtn" href="#ensaio">experimente a portaria</a>.</p>
      <label class="themeDemo">Experimente uma cor para seu evento<select id="tryTheme">${Object.entries(themes).map(([key,name])=>`<option value="${key}" ${key===e.theme?'selected':''}>${name}</option>`).join('')}</select></label>
      <a href="#organizar" class="btn navy">Planejar meu evento ${icon('arrow')}</a></aside>`:
    `<aside class="box"><h2>${paid(e)?'Ingressos':e.available?'Inscrição gratuita':'Lista de espera'}</h2>
      <p>${e.available?`${e.available} de ${e.capacity} ${e.capacity===1?'vaga disponível':'vagas disponíveis'}.`:paid(e)?'Confira as modalidades abaixo.':'Se houver uma desistência, a vaga passa para a próxima pessoa na fila.'}</p>
      ${notice(demo)}
      <form id="book"><fieldset class="choices"><legend>Selecione o ingresso</legend>${optionsHTML(e)}</fieldset><p id="choiceNote" role="status"></p><div id="purchase37" hidden><p>Pagamentos por Pix via Mercado Pago. Enviamos seu e-mail para emitir a cobrança. A reserva dura 35 minutos. Você pode retomar em <a href="#conta/pagamentos">Pagamentos</a>.</p><a id="login37" class="btn outline" href="#conta/evento-${e.id}">Entre para comprar</a><label>Cupom opcional<input maxlength="24" id="coupon37" autocomplete="off"></label><strong id="price37" role="status"></strong></div>${personal()}
      ${Date.parse(e.starts_at)-Date.now()>86400000?`<label class="consent"><input type="checkbox" name="reminder">Quero receber um lembrete por e-mail nas 24 horas antes do evento, se minha vaga estiver confirmada.</label>`:''}
      ${consent}${submit(e.available?'Confirmar inscrição':'Entrar na fila')}</form>
    </aside>`}</div></div>`;
  $('#share').onclick=async ev=>{
    const btn=ev.currentTarget;
    const url=new URL('/evento/'+encodeURIComponent(e.id),location.origin).href;
    try {await navigator.clipboard.writeText(url);btn.textContent='Link copiado';}
    catch {btn.textContent=url;}
  };
  if(e.showcase){
    $('#tryTheme').onchange=ev=>$('.eventPage').className='split eventPage '+theme({theme:ev.target.value});
    return;
  }
  calendarButton(e);
  const book=$('#book'),purchase=purchaseForm(book,e);
  let touched=false;
  book.addEventListener('input',()=>{touched=true;},{once:true});
  if(wallet)api('account').then(p=>{
    if(!p.connected||!book.isConnected)return;
    purchase.connect(p);
    if(touched)return;
    book.elements.email.value ||=p.email;
    book.elements.namedItem('name').value ||=p.name;
    if(book.elements.reminder)book.elements.reminder.checked=p.prefer_reminder;
  }).catch(()=>{});
  onSubmit($('#book'),async (input,form)=>{
    if(await purchase.handle(input))return;
    const ticket=await api('events/'+e.id+'/registrations',{...input,reminder:input.reminder==='on',consent:input.consent==='on'});
    if(form.isConnected)showTicket(ticket);
  });
}
