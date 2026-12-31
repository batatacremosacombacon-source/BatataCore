import {api,date,esc,hour,icon} from './ui.js';
import {tato} from './tato.js';
import {visit} from './sala.js';

export function central(main,access,reload,scanner){
  const page=main.querySelector('.page');
  const root=document.createElement('div');
  root.className='desk40';
  root.innerHTML=`<aside class="side40" aria-label="Ferramentas do organizador">
    <p class="eyebrow">Meu espaço · 4.0</p>
    <button class="toggle40" aria-controls="tools40" aria-expanded="false">Ferramentas ${icon('menu')}</button>
    <div id="tools40"><div id="primary40"></div><div id="business40"><p>Comercial</p></div>
    <div id="extra40"><button data-install>Instalar aplicativo ${icon('down')}</button></div></div>
    </aside>
    <div class="workspace40">
      <section class="greeting40">
        <div><p class="eyebrow">Operação exclusiva</p><h2>Vamos preparar seu evento?</h2>
        <p>Suas edições ficam aqui. As cobranças são simuladas e a agenda continua fechada.</p>
        <div class="actions"><button class="btn navy" id="first40">Abrir operação privada ${icon('arrow')}</button>
        <button class="textBtn" data-guide>Falar com Tato</button></div></div>
        <button class="friend40" data-guide aria-label="Pedir ajuda ao Tato">${tato}</button>
      </section>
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
  find('#first40').onclick=()=>find('#private39').click();
  const summary=find('#summary40');
  api('admin/private',null,access).then(rooms=>{
    if(!root.isConnected)return;
    const open=rooms.filter(r=>!r.closed);
    const sum=k=>open.reduce((v,r)=>v+r[k],0);
    const items=[['Em andamento',open.length],['Confirmados',sum('confirmed')],['Presenças',sum('present')],['Na fila',sum('waiting')]];
    summary.innerHTML=`<div class="totals40">${items.map(([k,v])=>`<div><strong>${v}</strong>${k}</div>`).join('')}</div>
      <h2>Edições recentes</h2>
      ${rooms.slice(0,3).map(r=>`<article class="recent40"><div>
       <p class="eyebrow">${r.closed?'Encerrada':'Aberta'} · ${r.unread} avisos novos</p>
       <h3>${esc(r.title)}</h3><p>${date(r.starts_at)} · ${hour(r.starts_at)} · ${esc(r.venue)}</p>
       <p>${r.confirmed} de ${r.capacity} confirmados · ${r.present} presenças</p></div>
       <button class="textBtn" data-room="${r.id}">Abrir edição ${icon('arrow')}</button></article>`).join('')||
       `<p>Para testar a primeira reserva, abra a operação privada e escolha Criar oficina de exemplo.</p>`}`;
    for(const b of summary.querySelectorAll('[data-room]'))b.onclick=()=>visit(main,access,b.dataset.room,reload,scanner,b);
  }).catch(()=>{summary.textContent='Não foi possível atualizar as edições. Use Atualizar em Ferramentas.';})
    .finally(()=>summary.setAttribute('aria-busy','false'));
}
