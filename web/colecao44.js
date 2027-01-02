import {passportView} from './passaporte46.js';
import {api,date,esc,hour,icon,goBack,link,onSubmit,submit} from './ui.js';
import {theme,coverUrl} from './evento.js';
import {examples} from './exemplos.js';
import {dressed} from './tato.js';
import {money} from '../src/core/planos/precos.js';

const bios={
  orbita:'Um clube de observação na Mantiqueira. Nosso primeiro encontro começa com um mapa do céu e termina com o desenho de uma cratera.',
  mare:'Cinema na praia para olhar o litoral com outros olhos. A cada sessão, uma conversa com pessoas que estudam e protegem a vida marinha.',
  luzes:'Reunimos música, luz e cenografia em espetáculos ao ar livre. O ponto de encontro é a orla.',
  conexao:'Um espaço de troca para quem cria com tecnologia. Há lugar para primeiras apresentações, protótipos e café compartilhado.',
  design:'Oficinas de cartaz e experimentação visual com materiais simples. Cada pessoa volta para casa com uma peça feita à mão.'
};
export const profileLink=e=>'#organizacao/'+examples.find(a=>a.organizer===e.organizer)?.id;
function intro(e,title,bio,example){
  return `<header class="profile44 ${theme(e)}"><div><p class="eyebrow">${example?'Organização de exemplo':'Perfil privado'}</p>
    <h${example?1:2}>${esc(title)}</h${example?1:2}><p>${esc(bio)}</p></div>
    <button data-guide aria-label="Conversar com Tato">${dressed(e)}</button></header>`;
}
export function sampleProfile(main,id){
  const first=examples.find(e=>e.id===id);
  if(!first)return false;
  const events=examples.filter(e=>e.organizer===first.organizer);
  main.innerHTML=`<section class="wrap page">${goBack('#eventos','Eventos')}
    ${intro(first,first.organizer,bios[events[0].media],true)}
    <h2>Experiências do coletivo</h2><p>Programação ilustrativa, sem inscrições abertas.</p>
    <div class="grid44">${events.map(e=>`<a class="box pass44" href="${link(e)}"><img src="${coverUrl(e)}" alt="">
      <div><p class="eyebrow">${esc(e.category)}</p><h3>${esc(e.title)}</h3><p>${esc(e.city)} · ${e.duration} min</p>
      <b>Conhecer evento ${icon('arrow')}</b></div></a>`).join('')}</div></section>`;
  return true;
}

const states={all:'Todas',confirmed:'Confirmado',pending:'Pagamento pendente',waiting:'Na fila',cancelled:'Cancelado'};
const photo=e=>`<img src="${coverUrl({...e,media:'padrao'})}" alt="" loading="lazy">`;
export function collections(root,access,open){
  const q=s=>root.querySelector(s),panel=q('#collection44');
  const view=title=>{
    panel.hidden=false;
    panel.innerHTML=`<div class="split"><h2>${title}</h2><button class="textBtn" id="hide44">Fechar ${icon('x')}</button></div><div id="inside44">Consultando…</div>`;
    panel.focus();panel.scrollIntoView({block:'start'});
    q('#hide44').onclick=()=>{panel.replaceChildren();panel.hidden=true;q(title==='Carteira privada'?'#wallet44':title==='BatataPass'?'#passport46':'#org44').focus();};
    return q('#inside44');
  };
  const launch=ref=>passportView(view('BatataPass'),access,open,ref);
  q('#passport46').onclick=()=>launch();
  q('#org44').onclick=async()=>{
    const host=view('Organizadores');
    try{
      const rooms=await api('admin/private',null,access);
      if(!host.isConnected)return;
      if(!rooms.length){host.textContent='Crie uma edição na operação privada para abrir o primeiro perfil.';return;}
      const names=[...new Set(rooms.map(r=>r.organizer))];
      host.innerHTML=`<label>Organização<select id="choose44">${names.map(n=>`<option>${esc(n)}</option>`).join('')}</select></label><div id="profile44"></div>`;
      const chooser=q('#choose44');
      chooser.onchange=()=>{
        const list=rooms.filter(r=>r.organizer===names[chooser.selectedIndex]);
        const latest=list.reduce((a,b)=>Date.parse(a.created_at)>Date.parse(b.created_at)?a:b);
        q('#profile44').innerHTML=intro(latest,latest.organizer,latest.bio||'Personalize a apresentação em Identidade da edição no rascunho.',false)+
          `<div class="grid44">${list.map(r=>`<article class="box pass44">${photo(r)}<div>
          <p class="eyebrow">${r.closed?'Encerrada':'Em andamento'} · ${date(r.starts_at)}</p>
          <h3>${esc(r.title)}</h3><p>${esc(r.venue)} · ${esc(r.city)}</p>
          <button class="textBtn" data-visit="${r.id}">Abrir edição ${icon('arrow')}</button></div></article>`).join('')}</div>`;
        for(const b of host.querySelectorAll('[data-visit]'))b.onclick=()=>open(b.dataset.visit,b);
      };
      chooser.onchange();
    }catch(err){host.textContent=err.message;}
  };
  q('#wallet44').onclick=()=>{
    const host=view('Carteira privada');
    host.innerHTML=`<form class="wallet44"><label>Nome ou evento<input type="search" maxlength="90" name="q" placeholder="Buscar em todas as edições"></label>
      <label>Situação<select name="status">${Object.entries(states).map(([k,v])=>`<option value="${k}">${v}</option>`).join('')}</select></label>
      ${submit('Buscar ingressos')}</form>
      <div class="actions"><label>Estilo da carteira<select id="style44"><option value="photo">Capas</option><option value="compact">Lista compacta</option><option value="color">Cores dos eventos</option></select></label>
      <p role="status" id="count44"></p></div><div id="passes44"></div><div class="actions" id="pages44"></div>`;
    const form=host.querySelector('form'),style=q('#style44'),passes=q('#passes44'),pages=q('#pages44');
    try{const key=localStorage.getItem('bc-wallet-style');if(['compact','color'].includes(key))style.value=key;}catch{}
    passes.className='grid44 '+style.value;
    style.onchange=()=>{
      passes.className='grid44 '+style.value;
      try{localStorage.setItem('bc-wallet-style',style.value);}catch{}
    };
    let request=0;
    async function search(filters,offset){
      const serial=++request;
      pages.replaceChildren();passes.replaceChildren();q('#count44').textContent='Buscando…';
      try{
        const {items,more}=await api('admin/private/wallet',{...filters,offset},access);
        if(!host.isConnected||request!==serial)return;
        q('#count44').textContent=items.length?'Reservas '+(offset+1)+' a '+(offset+items.length):'Nenhum ingresso encontrado.';
        passes.innerHTML=items.map((p,i)=>`<article class="box pass44 foil46 ${theme(p)}">${photo(p)}
          <div><p class="eyebrow">${states[p.state]}${p.checked_at?' · Presente':''}${p.closed?' · Edição encerrada':''}</p>
          <h3>${esc(p.title)}</h3><b>${esc(p.name)}</b>
          <p>${date(p.starts_at)} · ${hour(p.starts_at)} · ${esc(p.city)}</p>
          ${p.festival==='sol43'&&p.state==='confirmed'?`<p>3 dias · ${p.itinerary.length} ${p.itinerary.length===1?'atração':'atrações'} no roteiro</p>`:''}
          <p>${esc(p.ticket_type)} · Lote ${p.batch} · ${p.cents?money(p.cents):'Grátis'}</p>
          <button class="textBtn" data-pass="${i}">Abrir ingresso ${icon('arrow')}</button>
          ${p.passport_id?'<small>Vinculado ao BatataPass</small>':p.state==='cancelled'?'':`<button class="textBtn" data-addpass="${i}">Vincular ao BatataPass</button>`}</div></article>`).join('');
        for(const b of passes.querySelectorAll('[data-addpass]'))b.onclick=()=>launch(items[b.dataset.addpass].ref);
        for(const b of passes.querySelectorAll('[data-pass]'))b.onclick=()=>{
          const item=items[b.dataset.pass];open(item.id,b,'tickets',item.ticket);
        };
        for(const [delta,title] of [[-12,'Anterior'],[12,'Próxima página']]){
          if(delta<0?!offset:!more)continue;
          const b=document.createElement('button');b.className='textBtn';b.textContent=title;
          b.onclick=()=>{panel.focus();panel.scrollIntoView({block:'start'});search(filters,offset+delta);};pages.append(b);
        }
      }catch(err){if(host.isConnected&&serial===request)q('#count44').textContent=err.message;}
    }
    onSubmit(form,v=>search(v,0));search({},0);
  };
}
