import {intelligence} from './inteligencia47.js';
import {simulator} from './simulador47.js';
import {collections} from './colecao44.js';
import {organizer} from './organizador.js';
import {guidedCreator} from './roteiro.js';
import {api,date,esc,hour,icon} from './ui.js';
import {tato} from './tato.js';
import {visit} from './sala.js';

import {dashboardGuide} from './experiencia46.js';
export function central(main,access,reload,scanner,prep){
  const page=main.querySelector('.page');
  const root=document.createElement('div');
  root.className='desk40';
  root.innerHTML=`<aside class="side40" aria-label="Ferramentas do organizador">
    <p class="eyebrow">Meu espaço · 4.8</p>
    <button class="toggle40" aria-controls="tools40" aria-expanded="false">Ferramentas ${icon('menu')}</button>
    <div id="tools40"><div id="primary40"></div><div id="business40"><p>Comercial</p></div>
    <div id="extra40"><button id="insight47">Central de inteligência</button><button data-look42>Aparência</button><button data-install>Instalar aplicativo ${icon('down')}</button></div></div>
    </aside>
    <div class="workspace40">
      <section class="greeting40">
        <div><p class="eyebrow">Operação exclusiva</p><h2>Vamos preparar seu evento?</h2>
        <p>Suas edições ficam aqui. As cobranças são simuladas e a agenda continua fechada.</p>
        <div class="actions"><button class="btn orange" id="simulator47">Simular meu evento ${icon('play')}</button>
        <button class="btn navy" id="first40">Abrir operação privada ${icon('arrow')}</button>
        <button class="btn passBtn46" id="passport46">BatataPass ${icon('passport')}</button>
        <button class="btn outline" id="wallet44">Carteira privada ${icon('ticket')}</button>
        <button class="textBtn" id="org44">Organizadores</button>
        <button class="textBtn" id="tour46">Tutorial com Tato</button>
        <button class="textBtn" id="guided41">Criar com Tato ${icon('diagonal')}</button></div></div>
        <button class="friend40" data-guide aria-label="Pedir ajuda ao Tato">${tato}</button>
      </section>
      <section id="collection44" class="box" tabindex="-1" hidden></section><div id="organizer41"></div>
      <details class="box" id="advice47"><summary>Central de inteligência</summary><div id="insights47">Calculando indicadores…</div></details>
      <section id="summary40" aria-label="Resumo privado" aria-busy="true"><p>Consultando edições…</p></section>
      <details class="public40"><summary>Agenda pública</summary><p>Os totais abaixo excluem as edições privadas.</p></details>
    </div>`;
  const find=s=>root.querySelector(s);
  const move=(group,selectors)=>{
    for(const s of selectors){
      const el=page.querySelector(s);
      if(el)find(group).append(el);
    }
  };
  const hub=page.querySelector('.hub38');
  const actions=page.querySelector('#reload').parentElement;
  move('#primary40',['#new','#private39','#drafts38','[data-admin="team"]']);
  move('#business40',['#research38','#sales37','[data-admin="applications"]','[data-admin="finance"]','#requests']);
  move('#extra40',['#reload']);
  move('.public40',['.stats','.adminList']);
  move('.workspace40',['#orgHead','#delivery','#error']);
  hub.replaceWith(root);
  actions.remove();
  const toggle=find('.toggle40');
  toggle.onclick=()=>toggle.setAttribute('aria-expanded',String(toggle.getAttribute('aria-expanded')!=='true'));
  find('#simulator47').onclick=()=>simulator(main,access,reload,scanner);
  find('#first40').onclick=()=>find('#private39').click();
  find('#guided41').onclick=()=>guidedCreator(main,item=>prep().edit(item),reload);
  const open=(id,b,tab,ticket)=>visit(main,access,id,reload,scanner,b,tab,ticket);
  collections(root,access,open);
  dashboardGuide(main);
  find('#insight47').onclick=()=>{
    const el=find('#advice47');el.open=true;el.querySelector('summary').focus();el.scrollIntoView({block:'start'});
  };
  const summary=find('#summary40');
  api('admin/private',null,access).then(rooms=>{
    if(!root.isConnected)return;
    intelligence(find('#insights47'),rooms,open,()=>find('#first40').click());
    const active=rooms.filter(r=>!r.closed);
    const sum=k=>active.reduce((v,r)=>v+r[k],0);
    const items=[['Em andamento',active.length],['Confirmados',sum('confirmed')],['Presenças',sum('present')],['Na fila',sum('waiting')]];
    summary.innerHTML=`<div class="totals40">${items.map(([k,v])=>`<div><strong>${v}</strong>${k}</div>`).join('')}</div>
      <h2>Edições recentes</h2>
      ${rooms.slice(0,3).map(r=>`<article class="recent40"><div>
       <p class="eyebrow">${r.closed?'Encerrada':'Aberta'} · ${r.unread} ${r.unread===1?'aviso novo':'avisos novos'}</p>
       <h3>${esc(r.title)}</h3><p>${date(r.starts_at)} · ${hour(r.starts_at)} · ${esc(r.venue)}</p>
       <p>${r.confirmed} de ${r.capacity} confirmados · ${r.present} ${r.present===1?'presença':'presenças'}</p></div>
       <div><button class="textBtn" data-room="${r.id}">Abrir edição ${icon('arrow')}</button>
       <button class="textBtn" data-room="${r.id}" data-tab="rehearsal">Ensaio geral</button>
       <button class="textBtn" data-room="${r.id}" data-tab="business">Estudo comercial</button>
       <button class="textBtn" data-room="${r.id}" data-tab="balance">Ver resultado</button></div></article>`).join('')||
       `<p>Para testar a primeira reserva, abra a operação privada e escolha Criar oficina de exemplo.</p>`}`;
    for(const b of summary.querySelectorAll('[data-room]'))b.onclick=()=>open(b.dataset.room,b,b.dataset.tab);
    const target=find('#organizer41');
    api('admin/drafts',null,access).then(drafts=>{
      if(root.isConnected)organizer(target,rooms,drafts,open,id=>prep().room(id));
    }).catch(()=>{target.textContent='Não foi possível atualizar o calendário. Use Atualizar no menu.';});
  }).catch(()=>{find('#insights47').textContent='Atualize o painel para consultar os indicadores.';summary.textContent='Não foi possível atualizar as edições. Use Atualizar em Ferramentas.';})
    .finally(()=>summary.setAttribute('aria-busy','false'));
}
