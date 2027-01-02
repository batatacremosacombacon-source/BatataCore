import {api,esc,icon,date,hour,onSubmit,submit} from './ui.js';
import {coverUrl,download} from './evento.js';
import {milestones47,adventures} from './viagens47.js';
import {achievements} from '../src/core/ingressos/conquistas46.js';
import {dressed} from './tato.js';
import {burst} from './palco.js';
import {prepare} from './editor.js';

const route='admin/private/passports';
const statuses={confirmed:'Confirmado',cancelled:'Cancelado',pending:'Pagamento simulado pendente',waiting:'Na fila'};
const artist=outfit=>dressed({studio:{outfit}});
const stampIcons=['ticket','heart','pin','user','calendar','check'];
const fields=(values,current)=>Object.entries(values).map(([v,label])=>`<option value="${esc(v)}" ${current===v?'selected':''}>${esc(label)}</option>`).join('');
const plural=(n,s,p)=>n+' '+(n===1?s:p);
const photoUrl=e=>coverUrl({cover:e.cover,media:'padrao'});
const bio=p=>`<option value="${p.id}">${esc(p.nickname)} · ${p.id.slice(0,6).toUpperCase()}</option>`;

export function passportView(host,access,open,startRef){
  const q=s=>host.querySelector(s);
  let id,profile,trips,awards,section='journeys',serial=0,pending=startRef,city='',working=false;
  const call=(path,body,binary=false)=>api(path,body,access,binary);
  const active=n=>host.isConnected&&serial===n;
  const message=(v,error=false)=>{
    const el=q(error?'#bad46':'#ok46');if(!el)return;
    el.textContent=v;
    if(error)el.scrollIntoView({block:'nearest'});
  };
  host.innerHTML=`<p>Carregando perfis…</p>`;
  async function load(preferred,notice=''){
    const n=++serial;
    try{
      const profiles=await call(route);
      if(!active(n))return;
      id=profiles.find(p=>p.id===preferred)?.id||profiles[0]?.id;
      host.innerHTML=`<div class="select46">
        ${id?`<label>Perfil do participante<select id="identity46">${profiles.map(bio).join('')}</select></label>`:''}
        <details ${id?'':'open'}><summary>Criar perfil</summary>
          <form id="create46"><p>Escolha um apelido. Os perfis são privados e não criam contas de acesso. Vincule apenas ingressos da mesma pessoa.</p>
          <label>Apelido do perfil<input name="nickname" minlength="2" maxlength="48" required autocomplete="off"></label>${submit('Criar BatataPass')}</form>
        </details></div><p id="ok46" role="status"></p><p class="feedback" role="alert" id="bad46"></p>
        <div id="book46"></div>`;
      onSubmit(q('#create46'),async v=>{
        const result=await call(route,v);
        if(!active(n))return;
        section='link';city='';await load(result.id,'Perfil criado. Vincule uma reserva para começar.');
      });
      if(!id){
        q('#book46').innerHTML=`<div class="empty46">${artist('explorer')}<div><h3>Um passaporte para seus encontros</h3><p>Reúna os ingressos de um participante, veja as cidades que ele visitou e guarde lembranças de cada experiência.</p></div></div>`;
        return;
      }
      const choose=q('#identity46');choose.value=id;
      choose.onchange=()=>{section=pending?'link':'journeys';city='';load(choose.value);};
      q('#book46').textContent='Abrindo BatataPass…';
      const result=await call(route+'/'+id);
      if(!active(n))return;
      ({profile,trips}=result);awards=achievements(trips);
      if(pending)section='link';
      if(!trips.length&&section==='journeys')section='link';
      draw();message(notice);
    }catch(err){if(active(n)){if(q('#bad46'))message(err.message,true);else host.textContent=err.message;}}
  }
  async function update(v,destination,notice){
    if(working)return;
    const n=serial;working=true;
    try{
      await call(route+'/'+id,{...v,revision:profile.revision});
      if(!active(n))return;
      pending=null;section=destination;city='';
      await load(id,notice);
      if(host.isConnected&&q('.passport46'))burst(q('.passport46'),'party');
    }catch(err){if(active(n))message(err.message,true);}
    finally{working=false;}
  }
  function draw(){
    const a=awards,p=profile,pass=q('#book46');
    const tabs={journeys:'Histórico',link:'Vincular ingresso',cities:'Cidades',map:'Mapa',themes:'Coleções',year:'Retrospectiva',album:'Memórias',certs:'Certificados',rewards:'Conquistas',look:'Personalizar'};
    pass.innerHTML=`<div class="duo46">
      <article class="passport46 ${p.color} foil46">
        <div class="serial46"><strong>BatataPass</strong><span>BC · ${p.id.slice(0,6).toUpperCase()}</span></div>
        <div class="user46"><button type="button" data-salute aria-label="Cumprimentar Tato no BatataPass">${artist(p.outfit)}</button>
        <div><small>Passaporte pessoal</small><h3>${esc(p.nickname)}</h3><span>${plural(a.earned,'medalha','medalhas')} · ${a.outfits[p.outfit]}</span></div></div>
        <div class="line46">${a.medals.map((m,i)=>`<span title="${m.title}" data-earned="${m.earned}">${icon(stampIcons[i])}</span>`).join('')}</div>
        <small>Uso privado · Apresente o ingresso na portaria</small>
      </article>
      <div class="metrics46">${[['journeys',a.visits.length===1?'Evento visitado':'Eventos visitados',a.visits.length],['cities',a.cities.length===1?'Cidade':'Cidades',a.cities.length],['certs',a.certificates.length===1?'Certificado':'Certificados',a.certificates.length],['album',a.memories.length===1?'Memória':'Memórias',a.memories.length]].map(([tab,label,total])=>
        `<button data-part="${tab}"><strong>${total}</strong>${label}</button>`).join('')}</div>
      </div>
      ${milestones47(trips)}
      <div class="tabs38 tabs46" role="group" aria-label="Seções do BatataPass">${Object.entries(tabs).map(([key,label])=>
        `<button data-part="${key}" aria-pressed="${key===section}">${label}</button>`).join('')}</div>
      <div id="part46" tabindex="-1"></div>`;
    pass.querySelector('[data-salute]').onclick=e=>{
      const el=e.currentTarget;el.classList.toggle('heart46');burst(el,'heart');message('O Tato mandou um abraço!');
    };
    for(const b of pass.querySelectorAll('[data-part]'))b.onclick=()=>{
      section=b.dataset.part;pending=null;city='';message('');message('',true);draw();
      q('#part46').focus({preventScroll:true});q('.tabs46').scrollIntoView({block:'nearest'});
    };
    const part=q('#part46');
    if(['map','themes','year'].includes(section))return adventures(part,section,trips,p,(t,b)=>open(t.id,b,'tickets',t.ticket));
    if(section==='link')return linking(part);
    if(section==='look'){
      part.innerHTML=`<form class="box" id="custom46"><h3>Seu estilo</h3>
        <label>Nome no passaporte<input name="nickname" minlength="2" maxlength="48" required value="${esc(p.nickname)}"></label>
        <div class="fieldPair"><label>Cor do passaporte<select name="color">${fields(a.colors,p.color)}</select></label>
        <label>Figurino do Tato<select name="outfit">${fields(a.outfits,p.outfit)}</select></label></div>
        <p>Veja em Conquistas como liberar mais opções. O figurino escolhido aparece no passaporte e acompanha o assistente enquanto o perfil estiver aberto.</p>
        ${submit('Salvar visual')}</form>`;
      const form=q('#custom46');
      const preview=()=>{
        const f=form.elements;
        q('.passport46').className='passport46 foil46 '+f.color.value;
        q('[data-salute]').innerHTML=artist(f.outfit.value);
        q('.user46 h3').textContent=f.nickname.value||'Seu nome';
        q('.user46 span').textContent=plural(a.earned,'medalha','medalhas')+' · '+a.outfits[f.outfit.value];
      };
      form.oninput=preview;form.onchange=preview;
      onSubmit(form,v=>update({...v,action:'customize'},'look','Visual atualizado.'));return;
    }
    if(section==='rewards'){
      part.innerHTML=`<h3>${a.earned} de 6 medalhas</h3>
        <div class="grid44 awards46">${a.medals.map((m,i)=>`<article data-earned="${m.earned}">
          <span>${icon(stampIcons[i])}</span><h3>${m.title}</h3><p>${m.hint}</p>
          <b>${m.earned?'Conquistada':m.n+' de '+m.goal}</b></article>`).join('')}</div>
        <h3>Benefícios do BatataPass</h3>
        <div class="unlock46">${[['explorer','Explorador','Uma presença'],['maestro','Maestro','Duas cidades ou três dias do festival'],['royal','Majestade','Quatro medalhas'],['aurora','Cor Aurora','Uma memória salva']].map(([key,label,hint])=>
          `<div>${key==='aurora'?'<span class="gradient46"></span>':artist(key)}<div><b>${label}</b><p>${a.outfits[key]||a.colors[key]?'Liberado em Personalizar':hint}</p></div></div>`).join('')}</div>`;
      return;
    }
    let rows=trips;
    if(section==='cities')rows=a.visits.filter(t=>!city||t.city.trim().toLowerCase()===city.trim().toLowerCase());
    if(section==='certs')rows=a.certificates;
    if(section==='album')rows=a.visits;
    const info={journeys:'Todas as reservas vinculadas, das mais recentes às mais antigas.',cities:'Cada cidade ganha um carimbo após a primeira entrada registrada.',
      album:'Guarde uma foto e uma anotação por evento visitado.',certs:'Disponíveis após o registro de entrada em uma edição com certificado.'};
    part.innerHTML=`<h3>${tabs[section]}</h3><p>${info[section]}</p>
      ${section==='cities'&&a.cities.length?`<div class="cities46">${['',...a.cities].map((v,i)=>
        `<button data-place="${i}" aria-pressed="${v===city}">${icon('pin')} ${esc(v||'Todas')}</button>`).join('')}</div>`:''}
      <div class="grid44">${rows.map((t,i)=>`<article class="box pass44">
        <img src="${esc(photoUrl(t))}" alt="" loading="lazy" ${t.has_photo&&section==='album'?`data-photo="${i}"`:''}>
        <div><p class="eyebrow">${t.checked_at?'Presença registrada':statuses[t.state]}</p>
        <h3>${esc(t.title)}</h3><b>${esc(t.name)} · ${esc(t.ticket_type)}</b>
        <p>${date(t.starts_at)} · ${hour(t.starts_at)} · ${esc(t.city)}</p>
        ${section==='album'?`<p>${esc(t.keepsake||'Adicione sua primeira lembrança desta edição.')}</p>
          <button class="btn outline" data-remember="${i}">${t.keepsake||t.has_photo?'Editar memória':'Guardar memória'}</button>`:''}
        <div class="actions"><button class="textBtn" data-visit46="${i}">Abrir ingresso ${icon('arrow')}</button>
        ${t.checked_at&&t.certificate?`<button class="textBtn" data-cert46="${i}">Certificado PDF ${icon('down')}</button>`:''}</div>
        ${section==='journeys'?`<details><summary>Gerenciar vínculo</summary>
          <p>O ingresso permanece na carteira. As conquistas serão recalculadas.</p>
          <button class="textBtn" data-remove46="${i}">Desvincular do perfil</button></details>`:''}</div></article>`).join('')||
        '<p>Nenhum registro nesta seção. Vincule um ingresso e registre a presença pela portaria.</p>'}</div>`;
    for(const b of part.querySelectorAll('[data-place]'))b.onclick=()=>{city=a.cities[+b.dataset.place-1]||'';draw();q('[data-place="'+b.dataset.place+'"]').focus({preventScroll:true});};
    for(const b of part.querySelectorAll('[data-visit46]'))b.onclick=()=>{
      const t=rows[b.dataset.visit46];open(t.id,b,'tickets',t.ticket);
    };
    for(const b of part.querySelectorAll('[data-remove46]'))b.onclick=()=>update({action:'unlink',ref:rows[b.dataset.remove46].ref},'journeys','Vínculo removido.');
    for(const b of part.querySelectorAll('[data-cert46]'))b.onclick=async()=>{
      b.disabled=true;
      try{
        const t=rows[b.dataset.cert46],file=await call('admin/private/'+t.id+'/document',{kind:'certificate',ticket:t.ticket},true);
        if(b.isConnected)download('Certificado-privado.pdf',file,'application/pdf');
      }catch(err){if(b.isConnected)message(err.message,true);}finally{b.disabled=false;}
    };
    for(const b of part.querySelectorAll('[data-remember]'))b.onclick=()=>memory(rows[b.dataset.remember]);
    const images=Array.from(part.querySelectorAll('[data-photo]'));
    if(images.length){
      const observer=new IntersectionObserver(entries=>{
        for(const item of entries)if(item.isIntersecting){
          const img=item.target;observer.unobserve(img);
          const trip=rows[img.dataset.photo];
          call(route+'/'+p.id+'/photos/'+trip.ref).then(data=>{if(img.isConnected){img.src=data.photo;img.alt='Memória de '+trip.title;}})
            .catch(()=>{img.alt='Foto indisponível';});
        }
      });
      for(const img of images)observer.observe(img);
    }
  }

  function memory(t){
    const dialog=document.createElement('dialog');
    dialog.className='memory46';dialog.setAttribute('aria-labelledby','remember46');
    dialog.innerHTML=`<div class="split"><h3 id="remember46">${esc(t.title)}</h3><button class="textBtn" data-close>Fechar ${icon('x')}</button></div>
      <form><label>Minha lembrança<textarea maxlength="280" rows="4" name="note">${esc(t.keepsake)}</textarea></label>
      <label>Foto opcional<input type="file" name="picture" accept="image/jpeg,image/png,image/webp"></label>
      <small>JPG, PNG ou WebP de até 6 MB. A prévia mostra o recorte 16:9. Use uma foto que você possa guardar.</small>
      <img hidden alt="Prévia da memória">
      ${t.has_photo?'<label class="erase46"><input name="clearPhoto" type="checkbox"> Remover foto ao salvar</label>':''}
      ${submit('Salvar memória')}</form>`;
    host.append(dialog);dialog.onclose=()=>dialog.remove();dialog.showModal();
    const form=dialog.querySelector('form'),pic=form.elements.picture,preview=form.querySelector('img');
    let photo;
    if(t.has_photo)call(route+'/'+id+'/photos/'+t.ref).then(data=>{
      if(dialog.isConnected&&photo===undefined){preview.src=data.photo;preview.hidden=false;}
    }).catch(()=>{form.querySelector('.feedback').textContent='Foto indisponível. Salvar só o texto preserva a foto.';});
    pic.onchange=async()=>{
      if(!pic.files.length)return;
      const btn=form.querySelector('[type=submit]');btn.disabled=pic.disabled=true;
      try{
        const result=await prepare(pic.files[0]);
        photo=preview.src=result;preview.hidden=false;
        if(form.elements.clearPhoto)form.elements.clearPhoto.checked=false;
        form.querySelector('.feedback').textContent='';
      }catch(err){form.querySelector('.feedback').textContent=err.message;pic.value='';}
      finally{btn.disabled=pic.disabled=false;}
    };
    onSubmit(form,async v=>{
      await call(route+'/'+id,{action:'memory',revision:profile.revision,ref:t.ref,note:v.note,photo:v.clearPhoto?null:photo});
      if(!dialog.isConnected)return;
      dialog.close();await load(id,'Memória atualizada.');
    });
  }
  function linking(part){
    let sequence=0;
    part.innerHTML=`<h3>Vincular a ${esc(profile.nickname)}</h3>
      <p>Confira o nome e a edição antes de vincular. Um ingresso só pode pertencer a um perfil.</p>
      <form class="wallet44"><label>Buscar na carteira<input type="search" name="q" maxlength="90" placeholder="Nome ou evento"></label>${submit('Buscar reservas')}</form><div id="options46"></div>`;
    const target=q('#options46');
    async function search(term,offset){
      const turn=++sequence;
      target.textContent='Consultando carteira…';
      try{
        const {items,more}=await call('admin/private/wallet',{q:term,offset,...(pending?{ref:pending}:{})});
        if(!target.isConnected||sequence!==turn)return;
        target.innerHTML=`<div class="links46">${items.map((t,i)=>`<article>
          <div><b>${esc(t.name)} · ${esc(t.title)}</b><p>${date(t.starts_at)} · ${esc(t.ticket_type)} · ${statuses[t.state]}</p></div>
          ${t.passport_id?`<small>${t.passport_id===id?'Neste perfil':'Já vinculado a outro perfil'}</small>`:t.state==='cancelled'?'<small>Indisponível</small>':`<button class="btn outline" data-add46="${i}" aria-label="Vincular ingresso de ${esc(t.name)} em ${esc(t.title)}">Vincular ingresso</button>`}</article>`).join('')||
            '<p>Nenhuma reserva encontrada. Crie uma reserva na operação privada para começar.</p>'}</div>
          <div class="actions">${pending?'<button class="textBtn" data-again>Ver todas as reservas</button>':''}
          ${offset?'<button class="textBtn" data-prev>Anterior</button>':''}${more?'<button class="textBtn" data-next>Próxima página</button>':''}</div>`;
        for(const b of target.querySelectorAll('[data-add46]'))b.onclick=()=>update({action:'link',ref:items[b.dataset.add46].ref},'journeys','Ingresso vinculado ao perfil.');
        for(const [key,delta] of [['prev',-12],['next',12],['again',0]]){
          const b=target.querySelector('[data-'+key+']');if(b)b.onclick=()=>{pending=null;search(term,offset+delta);};
        }
      }catch(err){if(turn===sequence)target.textContent=err.message;}
    }
    onSubmit(part.querySelector('form'),v=>{pending=null;return search(v.q,0);});
    search('',0);
  }
  return load();
}
