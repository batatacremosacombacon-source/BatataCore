import {analytics} from './relatorio49.js';
import {visual} from './visual49.js';
import {fullTicket,transition} from './experiencia46.js';
import {badges,crowd,monitor,tasksPanel} from './operacao42.js';
import {rehearsalView,walletExtras,bindWallet} from './ensaio45.js';
import {commercialView} from './comercial45.js';
import {controlBoard,deskView} from './desk44.js';
import {currentLot} from '../src/core/eventos/lotes44.js';
import {tato,dressed} from './tato.js';
import {festival,festivalView} from './festival43.js';
import {dayCount,dayDate,entries,entryCount} from '../src/core/eventos/acesso43.js';
import {workflows} from './fluxos43.js';
import {liveGate} from './portaria43.js';
import {examples,privateSample} from './exemplos.js';
import {finances} from './resultado.js';
import {floorPlan} from './planta.js';
import {seal,layout} from './identidade.js';
import {mountMap} from './mapa.js';
import {position,ticketTheme} from '../src/core/eventos/lugares.js';
import {api,esc,icon,label,onSubmit,submit,date,hour,goBack} from './ui.js';
import {puppet} from './mascote.js';
import {burst} from './palco.js';
import {theme,coverUrl,download} from './evento.js';
import {pageClass,sections} from './pagina.js';
import {money} from '../src/core/planos/precos.js';
import {demo39,example39} from './cenario.js';
import {charts,sums} from './graficos.js';

const states={confirmed:'Confirmado',waiting:'Na fila',pending:'Pagamento pendente',cancelled:'Cancelado'};
const areas={event:'Evento',map:'Mapa',tickets:'Ingressos',door:'Portaria',news:'Avisos',stats:'Indicadores'};
const audiences={team:'Equipe',all:'Todos',confirmed:'Confirmados',waiting:'Fila',present:'Presentes'};
const categories={message:'Comunicado',entry:'Entrada',booking:'Inscrição',system:'Operação'};
const stamp=t=>date(t,{day:'2-digit',month:'short'})+' · '+hour(t);
const buttons=(items,active,attr)=>Object.entries(items).map(([key,title])=>
  `<button data-${attr}="${key}" aria-pressed="${active===key}">${title}</button>`).join('');
const code=p=>(p.ticket.startsWith('TESTE-')?'':'PRV-')+p.ticket;
const space='admin/private';
export function showDemo(main){
  const sample=demo39();
  stage(main,sample.data,{publicDemo:true,save:async input=>sample.act(input),restart:()=>showDemo(main)});
}

async function guard(main,work,button){
  const node=main.firstElementChild;
  if(button)button.disabled=true;
  try{await work(node);}
  catch(err){
    const out=main.querySelector('#error');
    if(node.isConnected&&out){out.textContent=err.message;out.scrollIntoView({block:'nearest'});}
  }finally{if(button)button.disabled=false;}
}
export function openPrivate(main,access,back,scanner,button){
  return guard(main,async node=>{
    const rooms=await api(space,null,access);
    if(!node.isConnected)return;
    main.innerHTML=`<section class="wrap page room39"><button id="back39" class="back">${icon('left')} Voltar ao painel</button>
      <div class="hero39"><div><p class="eyebrow">Uso exclusivo · 4.9</p><h1>Operação privada</h1>
      <p>Crie uma oficina de exemplo ou abra uma cópia pela tela de um rascunho. Só você acessa as edições, os ingressos e as mensagens. Pagamentos são simulados.</p>
      <div class="actions"><button class="btn navy" id="add39">Criar oficina de exemplo ${icon('arrow')}</button></div></div>
      <div class="buddy39">${puppet}</div></div>
      <p class="feedback" id="error" role="alert"></p>
      <section class="feature43"><div><p class="eyebrow">Simulação de festival · 120 passes</p>
      <h2>Festival Sol de Dentro</h2><p>3 dias · 3 palcos · 21 atrações. Crie uma edição para montar seu roteiro e testar a portaria por dia.</p>
      <button class="btn orange" data-model="sol43">Criar festival de exemplo ${icon('arrow')}</button></div>
        <button class="dance43" data-dance43>${tato}<span class="motionOn43">Dançar com Tato</span><span class="motionOff43">Ativar animações do Tato</span></button></section>
      <h2>Testar outro formato</h2>
      <p>Cada modelo cria uma edição privada e um rascunho com uma data sugerida. Sem divulgação ou cobrança.</p>
      <div class="samples42">${examples.filter(e=>['orbita','mare','luzes'].includes(e.media)).map(e=>
        `<article class="box"><img src="${coverUrl(e)}" alt="" loading="lazy">
        <h3>${esc(e.title)}</h3><p>${e.capacity} vagas · ${e.media==='orbita'?'Mesas':'Camarotes'} e área acessível</p>
        <button class="textBtn" data-model="${e.media}" aria-label="Criar edição de ${esc(e.title)}">Criar edição ${icon('arrow')}</button></article>`).join('')}</div>
      <h2>Minhas edições</h2>
      <div class="adminList">${rooms.map(r=>`<article class="box"><p class="eyebrow">${r.closed?'Encerrada':'Aberta'} · ${r.unread} avisos novos</p>
        <h3>${esc(r.title)}</h3><p>${date(r.starts_at)} · ${hour(r.starts_at)} · Brasília</p>
        <p>${r.confirmed} de ${r.capacity} vagas confirmadas</p>
        <button class="textBtn" data-visit="${r.id}">Abrir edição ${icon('arrow')}</button></article>`).join('')||'<p>Comece pela oficina de exemplo ou use Rascunhos privados no painel.</p>'}</div></section>`;
    const list=()=>openPrivate(main,access,back,scanner);
    main.querySelector('#back39').onclick=back;
    for(const b of main.querySelectorAll('[data-visit]'))b.onclick=()=>visit(main,access,b.dataset.visit,list,scanner,b);
    for(const button of main.querySelectorAll('#add39,[data-model]'))button.onclick=({currentTarget:b})=>guard(main,async current=>{
      const draft=await api('admin/drafts',b.dataset.model==='sol43'?festival():b.dataset.model?privateSample(b.dataset.model):example39(),access);
      if(current.isConnected)await startRoom(main,access,draft,list,scanner,b);
    },b);
    main.focus();window.scrollTo(0,0);
  },button);
}
export function startRoom(main,access,row,back,scanner,b){
  return guard(main,async node=>{
    const {id}=await api(space,{draft:row.id,revision:row.revision},access);
    if(node.isConnected)await visit(main,access,id,back,scanner);
  },b);
}
export function visit(main,access,id,back,scanner,b,initial='event',initialTicket=''){
  return guard(main,async node=>{
    const url=space+'/'+id;
    const get=()=>api(url,null,access);
    const room=await get();
    if(!node.isConnected)return;
    stage(main,room,{back,scanner,get,initial,initialTicket,
      quote:revision=>api(url+'/quote',{revision},access,true),
      badges:body=>api(url+'/badges',body,access,true),
      board:()=>api(url+'/board',null,access),
      staff:id=>api(url+'/staff',{id},access),
      card:id=>api(url+'/card',{id},access,true),
      save:input=>api(url,input,access),
      pulse:()=>api(url+'/pulse',null,access),
      gate:items=>api(url+'/gate',{items},access),
      summary:()=>api(url+'/summary',{},access,true),
      qr:ticket=>api(url+'/qr',{ticket},access),
      document:(ticket,kind)=>api(url+'/document',{ticket,kind},access,true)});
  },b);
}

function stage(main,room,ops){
  const demo=ops.publicDemo;
  const labels=demo?areas:{rehearsal:'Ensaio geral',...areas,stats:'Relatório',design:'Identidade',desk:'Convites e equipe',live:'Ao vivo',business:'Comercial',balance:'Resultado',work:'Tarefas',crowd:'Simulador',badges:'Conquistas',rules:'Automações',...(dayCount(room.details)>1?{festival:'Festival'}:{})};
  const tour={day:1,minute:0,picks:[]},verified=new Set();
  let invitation=null,tab='event',selected=ops.initialTicket||'',filter='all',busy=false,sequence=0;
  const find=s=>main.querySelector(s);
  const list=s=>main.querySelectorAll(s);
  let d=room.details;
  main.innerHTML=`<section class="wrap page room39 ${theme(d)}">
    <div class="tool39">${demo?goBack():`<button class="back" id="back39">${icon('left')} Voltar</button>`}
    <button class="textBtn" id="restart39">${demo?'Reiniciar demonstração':'Atualizar sala'}</button></div>
    <p class="eyebrow">${demo?'Demonstração · Dados fictícios':'Operação privada · Só você'}</p>
    <h1>${esc(d.title)}</h1>
    <p>${demo?'Experimente como participante e organizador. Tudo se apaga ao sair.':'Esta cópia é independente do rascunho e da agenda pública.'} Pagamentos simulados e avisos internos.</p>
    <div id="nav39" role="group" aria-label="Áreas do evento"></div>
    <p id="success39" role="status"></p><p id="error" class="feedback" role="alert"></p>
    <div id="body39" role="region" tabindex="-1" aria-label="Área selecionada"></div>
    ${demo?`<div class="actions"><a class="textBtn" href="#ensaio">Ensaio guiado ${icon('play')}</a><a class="textBtn" href="#planos">Simular um plano ${icon('arrow')}</a></div>`:''}
  </section>`;
  const host=find('#body39');
  if(!demo)find('#back39').onclick=()=>{ops.scanner.stop();ops.back();};
  find('#restart39').onclick=()=>demo?ops.restart():change(null,tab,'Dados atualizados.');
  const selectedPass=()=>room.passes.find(p=>p.ticket===selected);
  const message=(s,bad=false)=>{
    if(!host.isConnected)return;
    const p=find(bad?'#error':'#success39');p.textContent=s;
    if(bad)p.scrollIntoView({block:'nearest'});
  };
  function react(mood){
    const friend=document.querySelector('#help');
    friend.dataset.feel=mood;
    clearTimeout(react.timer);
    if(mood!=='waiting')react.timer=setTimeout(()=>delete friend.dataset.feel,2300);
  }
  async function change(input,destination,note){
    if(busy||!host.isConnected)return;
    busy=true;react('waiting');
    try{
      const result=input?await ops.save({...input,revision:room.revision}):{};
      if(result.selected)selected=result.selected;
      if(input?.action==='register')invitation=null;
      if(!demo)room=await ops.get();
      if(!host.isConnected)return;
      d=room.details;
      find('.room39').className='wrap page room39 '+theme(d);
      if(destination==='news')filter='all';
      render(destination);message(note);react(input?.action==='pay'?'wow':'joy');
      if(['check','pay','register','rate'].includes(input?.action))burst(find('.buddy39')||find('#success39'));
    }catch(err){message(err.message,true);react('doubt');}
    finally{busy=false;if(!host.isConnected)react('hello');}
  }
  function render(next,focus=true){
    ops.scanner?.stop();
    tab=next;sequence++;
    main.dispatchEvent(new CustomEvent('bc-section',{bubbles:true,detail:tab}));
    message('');find('#error').textContent='';
    const unread=room.news.filter(n=>!n.seen).length;
    const nav=find('#nav39');
    nav.dataset.private=String(!demo);nav.dataset.tab=tab;
    const titles={...labels,news:'Avisos'+(unread?' ('+unread+')':'')};
    nav.innerHTML=buttons(titles,tab,'view');
    if(!demo){
      const primary=['event','design','tickets','door','desk','stats'];
      for(const b of nav.querySelectorAll('[data-view]'))if(!primary.includes(b.dataset.view))b.classList.add('secondary45');
      const options=Object.entries(titles).map(([key,name])=>`<option value="${key}" ${key===tab?'selected':''}>${esc(name)}</option>`).join('');
      nav.insertAdjacentHTML('beforeend',`<label class="switch45"><span>Área da edição</span><select>${options}</select></label>
        <button class="more45" aria-expanded="false">Mais ferramentas ${icon('down')}</button>`);
      const menu=nav.querySelector('select'),more=nav.querySelector('.more45');
      for(const b of nav.querySelectorAll('.secondary45'))nav.append(b);
      menu.onchange=()=>render(menu.value);
      nav.classList.toggle('open45',!primary.includes(tab));
      const reflect=()=>{
        const expanded=nav.classList.contains('open45');
        more.setAttribute('aria-expanded',String(expanded));
        more.innerHTML=(expanded?'Recolher menu':'Mais ferramentas')+' '+icon('down');
      };
      more.onclick=()=>{nav.classList.toggle('open45');reflect();};reflect();
    }
    for(const b of list('[data-view]'))b.onclick=()=>render(b.dataset.view);
    if(!selectedPass())selected=room.passes.at(-1)?.ticket||'';
    const stats=sums(room.passes,d.capacity);
    Object.assign(nav.dataset,{tab,private:!demo,festival:dayCount(d)>1,confirmed:stats.confirmed,present:stats.present,pending:stats.pending,
      free:stats.capacity-stats.confirmed-stats.pending,waiting:stats.waiting,closed:room.closed});
    if(!demo&&tab==='design')visual(host,room,settings=>change({action:'appearance',settings},'design','Identidade da edição atualizada.'));
    if(tab==='event')eventView();
    if(tab==='balance'&&!demo)finances(host,room,budget=>change({action:'budget',budget},'balance','Despesas salvas nesta edição.'));
    if(tab==='map'){
      host.innerHTML=`<div class="scene39"><article class="box"><p class="eyebrow">Mapa de ocupação</p>
        <h2>Setores e lugares</h2><div id="area41"></div><label class="filter38">Setor<select id="sector40">${d.ticket_types.map((t,i)=>
        `<option value="${i}">${esc(t.name)} · ${esc(t.sector||'Livre')}</option>`).join('')}</select></label>
        <div id="floor40"></div></article><aside class="box"><h2>Capacidade por setor</h2>
        ${d.ticket_types.map(t=>{
          const s=sums(room.passes.filter(p=>p.ticket_type===t.name),t.capacity);
          return `<div class="meter40 palette ${ticketTheme(t,d)}"><b>${esc(t.name)}</b>
            <progress value="${s.confirmed+s.pending}" max="${t.capacity}" aria-label="Ocupação de ${esc(t.name)}"></progress>
            ${s.confirmed+s.pending} de ${t.capacity} reservados · ${s.waiting} na fila</div>`;
        }).join('')}
        ${room.closed?'':'<button class="btn navy" data-tab="event">Escolher ingresso</button>'}</aside></div>`;
      const picker=find('#sector40');
      picker.onchange=()=>{
        floorPlan(find('#area41'),d.ticket_types,d.studio,d.theme,{index:+picker.value,select:i=>{
          picker.value=i;picker.onchange();picker.focus({preventScroll:true});
        }});
        mountMap(find('#floor40'),d.ticket_types[+picker.value],room.passes,{theme:d.theme,bottom:d.studio?.stage==='bottom'});
      };
      picker.onchange();
    }
    if(tab==='tickets')walletView();
    if(tab==='news')newsView();
    if(tab==='door'&&demo)doorView();
    if(tab==='door'&&!demo){
      ops.scanner.preload?.().catch(()=>{});
      liveGate(host,room,ops,{day:tour.day,selected,setDay:day=>{tour.day=day;},pick:t=>{selected=t;},
        replace:r=>{
          room=r;d=r.details;
          const stats=sums(room.passes,d.capacity);
          Object.assign(nav.dataset,{present:stats.present,confirmed:stats.confirmed,pending:stats.pending,waiting:stats.waiting,
            free:d.capacity-stats.confirmed-stats.pending,closed:room.closed});
          const title='Avisos ('+room.news.filter(n=>!n.seen).length+')';
          find('[data-view="news"]').textContent=title;
          find('.switch45 option[value="news"]').textContent=title;
        },
        close:()=>change({action:'close',confirm:true},'stats','Evento encerrado. A pesquisa está disponível em Ingressos.')});
    }
    if(!demo&&tab==='rehearsal')rehearsalView(host,room,ops,selected,verified,key=>{selected=key;});
    if(!demo&&tab==='business')commercialView(host,room,ops,settings=>change({action:'proposal',settings},'business','Cenário salvo. A proposta simulada está disponível.'));
    if(!demo&&tab==='festival')festivalView(host,room,tour,selectedPass(),picks=>change({action:'itinerary',ticket:selected,picks},'tickets','Roteiro salvo no ingresso.'));
    if(!demo&&tab==='desk')deskView(host,room,ops,v=>change(v,'desk','Lista atualizada.'),item=>{invitation=item;render('event');});
    if(!demo&&tab==='live')controlBoard(host,room,ops.board);
    if(!demo&&tab==='rules')workflows(host,room,v=>change(v,'rules','Automações atualizadas.'));
    if(!demo){
      if(tab==='work')tasksPanel(host,room,data=>change(data,'work','Tarefas atualizadas.'));
      if(tab==='badges')badges(host,room);
      if(tab==='crowd')crowd(host,room);
      const tracker=find('[data-view="work"]');
      tracker.setAttribute('aria-live','polite');
      monitor(host,room.tasks,tracker,'Tarefas');
    }
    if(tab==='stats'){
      host.innerHTML='<div id="charts42"></div>';
      if(!demo){
        host.insertAdjacentHTML('afterbegin',room.closed?
          '<p><button class="btn navy" id="pdf42">Baixar relatório executivo em PDF</button></p>':
          '<p>Encerre a edição na Portaria para liberar o relatório executivo em PDF.</p>');
        if(room.closed)find('#pdf42').onclick=({currentTarget:b})=>guard(main,async()=>{
          const file=await ops.summary();
          if(b.isConnected)download('BatataCore-Resumo.pdf',file,'application/pdf');
        },b);
      }
      if(dayCount(d)>1)host.insertAdjacentHTML('afterbegin',`<div class="tiles42">${[1,2,3].map(i=>
        `<div><small>Dia ${i} · ${date(dayDate(d,i))}</small><strong>${entryCount(room.passes,i)}</strong></div>`).join('')}</div>
        <p>Os indicadores gerais contam cada participante uma única vez.</p>`);
      if(!demo){
        const details=document.createElement('details');
        details.className='box';details.innerHTML='<summary>Indicadores gerais da edição</summary>';
        details.append(find('#charts42'));host.append(details);
        const report=document.createElement('div');host.prepend(report);analytics(report,room);
      }
      charts(find('#charts42'),room);
    }
    host.setAttribute('aria-label',labels[tab]);transition(host);
    const friend=host.querySelector('.buddy39');
    if(friend){
      const tip=document.createElement('button');
      tip.type='button';tip.className=friend.className;
      tip.innerHTML=dressed(d)+'<span>Dica!</span>';tip.setAttribute('aria-label','Dica do Tato');
      friend.replaceWith(tip);
      const hints={
        event:['Escolha o lote. Se ele tiver um preço, confirme o pagamento simulado em Ingressos.', 'A fila é por modalidade. Cancele uma reserva gratuita para promover o próximo da fila.'],
        tickets:['Selecione a reserva e vá à Portaria para conferir o ingresso.','Abra Avisos e envie um recado para aparecer aqui.'],
        door:['Use a busca por nome para preencher o código da reserva.','O mesmo ingresso só entra uma vez. A pesquisa fica disponível após encerrar o evento.']
      };
      let n=0;
      tip.onclick=()=>{
        message(hints[tab][n%2]);
        tip.classList.toggle('love39');burst(tip,'heart');n++;
        find('#success39').scrollIntoView({block:'nearest'});
      };
    }
    for(const b of list('[data-daypass]'))b.onclick=()=>{tour.day=+b.dataset.daypass;render('festival');};
    for(const b of list('button[data-tab]'))b.onclick=()=>render(b.dataset.tab);
    if(focus){host.focus({preventScroll:true});nav.scrollIntoView({block:'start',behavior:'instant'});}
  }
  function eventView(){
    const s=sums(room.passes,d.capacity);
    const names=['Bia Exemplo','Luca Exemplo','Duda Exemplo','Noa Exemplo','Ivo Exemplo','Cris Exemplo','Sol Exemplo'];
    const inv=room.roster?.find(i=>i.id===invitation?.id&&i.state==='pending');
    const lots=new Map(d.ticket_types.map(t=>[t,currentLot(t,room.passes)]));
    const used=new Set(room.passes.filter(p=>p.state!=='cancelled').map(p=>p.name));
    const coupon=d.coupons?.length?d.coupons[0].code:'';
    host.innerHTML=`<div class="scene39 ${pageClass(d.page)}"><article>
      <div class="photo39"><img alt="" src="${esc(room.bannerUrl||coverUrl({media:'padrao',cover:d.cover}))}">
      <span>${esc(d.category)} · ${dayCount(d)>1?'3 dias':d.duration+' min'}</span></div>
      <div class="copy39">${seal(d.studio)}<p class="eyebrow">${date(d.starts_at)} · ${hour(d.starts_at)} · Brasília</p>
      <h2>${esc(d.page?.subtitle||d.title)}</h2>
      <p>${icon('pin')} ${esc(d.venue)} · ${esc(d.city)}</p>
      <p>${esc(d.description)}</p>
      ${dayCount(d)>1?`<p>De ${date(d.starts_at)} a ${date(dayDate(d,3))}. Uma entrada por dia.</p>
      <button class="btn navy" data-tab="festival">Explorar os três palcos ${icon('arrow')}</button>`:''}${sections(d.page)}</div></article>
      <aside class="box booking39"><div class="buddy39">${puppet}</div>
      <p class="eyebrow">${room.closed?'Encerrado':'Participante'}</p>
      <h2>${room.closed?'Veja como foi':'Escolha seu ingresso'}</h2>
      <p>${s.confirmed} de ${s.capacity} confirmados · ${s.waiting} na fila</p>
      ${room.closed?'<button class="btn navy" data-tab="stats">Ver indicadores</button>':`
      <form id="join39">
      ${inv?`<p>Convite de ${esc(inv.name)} · ${esc(inv.note)}</p><button type="button" class="textBtn" id="skip44">Reservar sem convite</button>`:''}
      ${demo?`<label>Nome fictício<select name="name" required>${names.filter(n=>!used.has(n)).map(n=>`<option>${n}</option>`).join('')}</select></label>`:
      label('Nome para o ingresso','name','maxlength="70" minlength="2" placeholder="Use seu nome ou um nome fictício"')}
      <fieldset><legend>Modalidade</legend>${d.ticket_types.map((t,i)=>{
        const {batch,price,next}=lots.get(t);
        const trigger=next?[next.after?'após '+next.after+' reservas':'',next.at?'em '+stamp(next.at)+' (Brasília)':''].filter(Boolean).join(' ou '):'';
        const free=t.capacity-room.passes.filter(p=>p.ticket_type===t.name&&['pending','confirmed'].includes(p.state)).length;
        return `<label class="lot39"><input type="radio" name="type" value="${esc(t.name)}" ${!i?'checked':''}>
          <span><b>${esc(t.name)} · ${t.batches?.length?'Lote '+batch+' · ':''}${price?money(price):'Grátis'}</b>
          ${next?`<small>Próximo lote · ${money(next.price)} ${trigger}</small>`:''}
          <small>${free?free+(free===1?' vaga disponível':' vagas disponíveis'):t.price?'Esgotado':'Fila de espera'} ${esc(t.detail)}</small></span></label>`;
      }).join('')}</fieldset>
      <div id="map40"></div>
      <label id="coupon39" hidden>Cupom opcional<input name="coupon" maxlength="24" placeholder="${esc(coupon)}"></label>
      <p id="price39" role="status"></p>${submit('Reservar ingresso')}</form>`}
      <button class="textBtn" data-tab="door">Assumir a portaria ${icon('arrow')}</button></aside></div>`;
    if(room.closed)return;
    const form=find('#join39');
    if(inv){
      form.elements.name.value=inv.name;form.elements.name.readOnly=true;
      find('#skip44').onclick=()=>{invitation=null;render('event');};
    }
    let seat=null,last;
    function price(){
      const t=d.ticket_types.find(t=>t.name===form.elements.type.value);
      if(t!==last){
        last=t;seat=null;
        mountMap(find('#map40'),t,room.passes,{theme:d.theme,bottom:d.studio?.stage==='bottom',select:n=>{seat=n;}});
      }
      const paid=!!t?.price;
      find('#coupon39').hidden=!paid||!coupon;
      form.elements.coupon.disabled=!paid||!coupon;
      const key=form.elements.coupon.value.trim().toUpperCase();
      const promo=d.coupons?.find(c=>c.code===key);
      find('#price39').textContent=paid?'Simulação · '+money(Math.round(lots.get(t).price*(100-(promo?.percent||0))/100))+
        (promo?' com desconto':coupon?' · Experimente '+coupon:''):'Sem cobrança. Uma reserva por nome nesta edição.';
    }
    form.oninput=price;price();
    form.addEventListener('change',e=>{if(e.target.name==='type')price();});
    onSubmit(form,v=>{
      const batch=lots.get(last).batch;
      if(currentLot(last,room.passes).batch!==batch)throw Error('O lote virou. Atualize a sala e confira o novo preço.');
      return change({...v,seat,action:'register',batch,invite:inv?.id},'tickets','Reserva registrada. Confira a situação do ingresso.');
    });
  }
  function walletView(){
    const p=selectedPass();
    if(!p){host.innerHTML='<div class="box"><h2>Nenhuma reserva</h2><button class="textBtn" data-tab="event">Escolher ingresso</button></div>';return;}
    const type=d.ticket_types.find(t=>t.name===p.ticket_type);
    const place=position(type,p.seat);
    const confirmed=p.state==='confirmed';
    const updates=room.news.filter(n=>n.category==='message'&&(n.audience==='all'||n.audience===p.state||(n.audience==='present'&&p.checked_at)));
    host.innerHTML=`<div class="scene39"><article class="box ticket39 foil46 palette ${ticketTheme(type,d)} ${layout(d.studio,'ticket')}">
      <div class="brand38">${icon('ticket')} BatataCore · ${demo?'Demonstração':'Privado'}</div>
      <p class="eyebrow">${p.checked_at?'Presença registrada':states[p.state]}</p>
      ${seal(d.studio)}<h2>${esc(p.name)}</h2><p>${esc(d.title)} · ${esc(p.ticket_type)} · ${type?.batches?.length?'Lote '+p.batch+' · ':''}${p.cents?money(p.cents):'Grátis'}</p>
      <p>${stamp(d.starts_at)} (Brasília) · ${esc(d.venue)} · ${esc(d.city)}</p>
      ${(place||type?.gate)&&['confirmed','pending'].includes(p.state)?`<div class="pass40"><strong>${esc(place||p.ticket_type)}</strong> ${esc(type.gate)}</div>`:''}
      ${dayCount(d)>1?`<div class="tabs38">${[1,2,3].map(i=>`<button data-daypass="${i}">Dia ${i} · ${entries(p).includes(i)?'Presente':date(dayDate(d,i),{day:'2-digit',month:'short'})}</button>`).join('')}</div>`:''}
      ${d.studio?.note?`<p>${esc(d.studio.note)}</p>`:''}
      ${confirmed?`<div class="stub39">${demo?'<p>Código fictício para a portaria</p>':'<img id="qr39" hidden alt="QR Code de entrada privada">'}
      <code>${code(p)}</code></div>
      <div class="actions">${demo?'':'<button class="btn navy" data-doc="ticket">Baixar ingresso em PDF</button><button class="btn outline" data-doc="badge">Baixar crachá</button><button id="show44" class="textBtn" hidden>Ingresso em tela cheia</button>'}
      ${!room.closed?`<button class="btn outline" data-tab="door">Ir à portaria ${icon('qr')}</button>`:''}</div>
      ${p.checked_at&&d.certificate?`<div class="result38"><h3>Certificado de participação</h3><p>${esc(p.name)} · ${d.duration} minutos · Sem validade externa</p>
        ${demo?'':'<button class="textBtn" data-doc="certificate">Baixar certificado em PDF</button>'}</div>`:''}
      ${p.checked_at&&room.closed?(p.score?`<p>Nota registrada · ${p.score}/5</p>`:`<p>Como foi o evento?</p><div class="tabs38">${[1,2,3,4,5].map(x=>`<button data-rate="${x}" aria-label="Nota ${x} de 5">${x}</button>`).join('')}</div>`):''}`:
      p.state==='pending'?`<p>Nenhum Pix será enviado ao banco. A confirmação libera o ingresso aqui.</p>
        <button class="btn navy" id="pay39">Simular pagamento de ${money(p.cents)}</button>`:
        p.state==='waiting'?'<p>A primeira pessoa na fila desta modalidade assume a próxima vaga liberada.</p>':'<p>Reserva encerrada.</p>'}
      ${p.state!=='cancelled'&&!p.checked_at&&!room.closed?`<details><summary>Cancelar reserva</summary>
        <p>O ingresso perderá a validade. A fila será atualizada.</p><button id="cancel39" class="textBtn">Confirmar cancelamento</button></details>`:''}
      </article>
      <aside class="box"><h2>Carteira da edição</h2>
        <label class="filter38">Ver outra reserva<select id="pick39">${room.passes.map(t=>`<option value="${t.ticket}" ${t===p?'selected':''}>${esc(t.name)} · ${states[t.state]}</option>`).join('')}</select></label>
        <button class="textBtn" data-tab="event">Voltar ao evento ${icon('arrow')}</button>
        ${!demo&&confirmed?walletExtras(room,p):''}
        <h3>Recados para ${esc(p.name)}</h3>${updates.map(n=>`<p>${esc(n.body)}</p>`).join('')||'<p>Nenhum comunicado para esta reserva.</p>'}
        <div class="buddy39 smile39">${puppet}</div>
      </aside></div>`;
    const serial=sequence;
    if(confirmed&&!demo)ops.qr(p.ticket).then(({qr})=>{
      if(!host.isConnected||serial!==sequence)return;
      const img=find('#qr39');img.src=qr;img.hidden=false;
      const zoom=find('#show44');zoom.hidden=false;
      zoom.onclick=()=>fullTicket(host,d,p,qr,stamp(d.starts_at)+' · Brasília');
    }).catch(err=>{if(sequence===serial)message(err.message,true);});
    if(confirmed&&!demo)bindWallet(host,room,p);
    find('#pick39').onchange=e=>{selected=e.target.value;render('tickets');find('#pick39').focus({preventScroll:true});};
    if(find('#pay39'))find('#pay39').onclick=()=>change({action:'pay',ticket:p.ticket},'tickets','Pagamento simulado. Ingresso liberado.');
    if(find('#cancel39'))find('#cancel39').onclick=()=>change({action:'cancel',ticket:p.ticket},'tickets','Cancelamento registrado.');
    for(const b of list('[data-rate]'))b.onclick=()=>change({action:'rate',ticket:p.ticket,score:+b.dataset.rate},'tickets','Avaliação registrada.');
    for(const b of list('[data-doc]'))b.onclick=()=>guard(main,async()=>{
      const file=await ops.document(p.ticket,b.dataset.doc);
      if(b.isConnected)download(b.dataset.doc==='ticket'?'Ingresso-privado.pdf':b.dataset.doc==='badge'?'Cracha-privado.pdf':'Certificado-privado.pdf',file,'application/pdf');
    },b);
  }
  function doorView(){
    const p=selectedPass(),s=sums(room.passes,d.capacity);
    host.innerHTML=`<div class="cols38"><div class="box"><p class="eyebrow">Portaria</p>
      <h2>Presenças · ${s.present} de ${s.confirmed}</h2>
      ${!room.closed?`<p>Use o código da reserva selecionada.</p>
      <form id="gate39">${label('Código de entrada','ticket',`autocomplete="off" maxlength="70" value="${p?.state==='confirmed'?code(p):''}"`)}
      ${submit('Confirmar entrada')}</form>`:'<p>A portaria foi encerrada.</p>'}
      ${p?`<p><b>${esc(p.name)}</b> · ${p.checked_at?'Presença registrada':states[p.state]}</p>
      <button class="textBtn" data-tab="tickets">${p.checked_at&&d.certificate?'Ver ingresso e certificado':'Ver ingresso'} ${icon('arrow')}</button>`:''}
      <div class="buddy39 ${p?.checked_at?'smile39':''}">${puppet}</div></div>
      <div class="box"><h2>Lista de participantes</h2><p>Selecione uma reserva para conferir na entrada.</p>
        <label class="filter38">Buscar por nome<input type="search" id="search39"></label>
        <div class="list39">${room.passes.map(t=>`<button data-pick="${t.ticket}" aria-pressed="${t===p}">
          <span>${esc(t.name)}<small> ${esc(position(d.ticket_types.find(k=>k.name===t.ticket_type),t.seat))}</small></span><small>${t.checked_at?'Presente':states[t.state]}</small></button>`).join('')||'<p>Aguardando reservas.</p>'}</div>
        ${room.closed?'':`<details><summary>Encerrar evento</summary><p>As reservas e a portaria serão fechadas. A pesquisa ficará disponível na carteira de quem participou.</p>
          <button class="textBtn" id="finish39">Confirmar encerramento</button></details>`}</div></div>`;
    find('#search39').oninput=e=>{
      const q=e.target.value.trim().toLowerCase();
      for(const b of list('[data-pick]'))b.hidden=!b.querySelector('span').textContent.toLowerCase().includes(q);
    };
    for(const b of list('[data-pick]'))b.onclick=()=>{selected=b.dataset.pick;render('door');};
    if(room.closed)return;
    const form=find('#gate39');
    onSubmit(form,({ticket})=>change({action:'check',ticket},'door','Entrada confirmada. Confira o nome na lista.'));
    find('#finish39').onclick=()=>change({action:'close',confirm:true},'stats','Evento encerrado. A pesquisa está disponível em Ingressos.');
  }
  function newsView(){
    const items=room.news.filter(n=>filter==='all'||(filter==='unread'?!n.seen:n.category===filter));
    const unread=room.news.some(n=>!n.seen);
    host.innerHTML=`<div class="scene39"><article class="box"><h2>Central de avisos</h2>
      <div class="tabs38">${buttons({all:'Todos',unread:'Não lidos',message:'Comunicados',booking:'Inscrições',entry:'Entradas'},filter,'filter')}</div>
      ${unread?'<button class="textBtn" id="read39">Marcar todos como lidos</button>':''}
      <div class="feed39">${items.map(n=>`<div class="${n.seen?'seen39':''}"><small>${n.seen?'':'Novo · '}${categories[n.category]} · ${stamp(n.created_at)} · ${audiences[n.audience]}</small><p>${esc(n.body)}</p></div>`).join('')||'<p>Sem avisos neste filtro.</p>'}</div></article>
      <form class="box" id="post39"><h2>Novo comunicado</h2><p>O recado aparece na carteira das reservas que correspondem ao grupo. Sem envio externo.</p>
        <label>Quem vê o recado<select name="audience">${Object.entries(audiences).slice(1).map(([k,title])=>`<option value="${k}">${title}</option>`).join('')}</select></label>
        <label>Mensagem<textarea name="body" required minlength="2" maxlength="500" rows="5" placeholder="A recepção abre 15 minutos antes.">${demo?'A oficina mudou para a sala azul. Até já!':''}</textarea></label>
        ${submit('Publicar na carteira')}</form></div>`;
    for(const b of list('[data-filter]'))b.onclick=()=>{filter=b.dataset.filter;render('news',false);find('[data-filter="'+filter+'"]').focus({preventScroll:true});};
    if(unread)find('#read39').onclick=()=>change({action:'seen',through:room.news[0].id},'news','Avisos marcados como lidos.');
    onSubmit(find('#post39'),v=>change({...v,action:'message'},'news','Comunicado salvo na carteira da edição.'));
  }
  render(ops.initial||'event',false);
  if(!demo){main.focus();window.scrollTo(0,0);}
}
