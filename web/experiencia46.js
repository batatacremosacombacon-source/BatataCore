import {icon,esc} from './ui.js';
import {dressed} from './tato.js';
import {burst} from './palco.js';

const motion=()=>document.documentElement.classList.contains('playing');
export function tour46(main){
  const dialog=document.createElement('dialog');
  dialog.className='tour46';dialog.setAttribute('aria-labelledby','welcome46');
  const signed=!!main.querySelector('#passport46');
  const steps=signed?[
    ['Sua primeira edição','Use uma oficina de exemplo para testar ou conte sua ideia ao Tato. Ele prepara um rascunho. Revise os dados antes de criar a edição privada.','director','Criar com Tato','#guided41'],
    ['Da reserva à entrada','Crie um festival de exemplo e abra Ensaio geral. Reserve um ingresso e confira o QR antes de registrar a presença na Portaria.','show','Abrir operação','#first40'],
    ['Seu BatataPass','Crie o perfil de um participante e vincule a reserva. Cada visita pode render um carimbo, uma memória ou um figurino para o Tato.','explorer','Abrir BatataPass','#passport46']
  ]:[
    ['Prepare seu acesso','A área privada é exclusiva do proprietário. Escolha Primeiro acesso para definir sua senha com o e-mail já autorizado.','classic'],
    ['Confirme seu e-mail','Abra o link de confirmação recebido no endereço autorizado. Depois, volte ao painel e entre com sua senha.','tech'],
    ['Faça um ensaio privado','Depois de entrar, abra Operação privada para criar um exemplo. Os pagamentos do ensaio são simulados e nenhum evento é divulgado.','show']
  ];
  let i=0;
  function draw(){
    const [title,body,outfit,cta,target]=steps[i];
    dialog.innerHTML=`<div class="split"><p class="eyebrow">Tato · ${i+1} de ${steps.length}</p><button class="textBtn" data-close>Pular tutorial</button></div>
      <div class="guide46" data-feel="${['hello','doubt','joy'][i]}">${dressed({studio:{outfit}})}</div>
      <progress max="3" value="${i+1}" aria-label="Progresso do tutorial"></progress>
      <h2 id="welcome46" tabindex="-1">${title}</h2><p>${body}</p>
      <div class="actions">${i?'<button class="textBtn" data-prev>Voltar</button>':''}
      <button class="btn navy" data-next>${i===2?'Concluir':'Próximo'} ${icon('arrow')}</button>
      ${target?`<button class="textBtn" data-jump>${cta}</button>`:''}</div>`;
    const q=s=>dialog.querySelector(s);
    if(i)q('[data-prev]').onclick=()=>{i--;draw();};
    q('[data-next]').onclick=()=>{if(i===2){dialog.close();return;}i++;draw();};
    if(target)q('[data-jump]').onclick=()=>{dialog.close();main.querySelector(target)?.click();};
    if(dialog.open)q('h2').focus();
  }
  draw();main.append(dialog);
  dialog.onclose=()=>dialog.remove();dialog.showModal();
}

export function dashboardGuide(main){
  main.querySelector('#tour46').onclick=()=>tour46(main);
  if(location.hash==='#painel/simulador'){
    history.replaceState(null,'',location.pathname+'#painel');
    queueMicrotask(()=>main.querySelector('#simulator47')?.click());return;
  }
  if(location.hash==='#painel/passaporte'){
    history.replaceState(null,'',location.pathname+'#painel');main.querySelector('#passport46').click();return;
  }
  try{
    if(!localStorage.getItem('bc-tutorial46')){
      localStorage.setItem('bc-tutorial46','seen');tour46(main);
    }
  }catch{}
}

export function entranceGuide(main,activate){
  const form=main.querySelector('form');
  if(!form)return;
  const password=form.elements.password;
  form.insertAdjacentHTML('beforebegin',`<div class="hello46" data-feel="hello">${dressed({cover:'cafe'})}<button class="textBtn" type="button" data-tutorial>Guia do primeiro acesso ${icon('arrow')}</button></div>`);
  main.querySelector('[data-tutorial]').onclick=()=>tour46(main);
  password.closest('label').insertAdjacentHTML('afterend',`<button type="button" class="textBtn" data-show-password>Mostrar senha</button>
    ${activate?'<p id="length46" role="status">Use pelo menos 12 caracteres.</p>':''}`);
  const toggle=form.querySelector('[data-show-password]');
  toggle.onclick=()=>{
    password.type=password.type==='password'?'text':'password';
    toggle.textContent=password.type==='password'?'Mostrar senha':'Ocultar senha';
  };
  if(activate)password.oninput=()=>{
    const missing=12-password.value.length;
    form.querySelector('#length46').textContent=missing>0?'Caracteres que faltam para o mínimo · '+missing:'Comprimento mínimo atingido.';
  };
}

export function fullTicket(host,d,p,qr,caption){
  const dlg=document.createElement('dialog');
  dlg.className='full46';dlg.setAttribute('aria-labelledby','ticketTitle46');
  dlg.innerHTML=`<article>
    <div class="split"><b>BatataCore · Privado</b><button class="textBtn" data-close>Fechar ${icon('x')}</button></div>
    <h2 id="ticketTitle46">${esc(d.title)}</h2><p>${esc(caption)} · ${esc(d.city)}</p>
    <img alt="QR Code de entrada privada"><b>${esc(p.name)}</b><p>${esc(p.ticket_type)} · ${esc(d.venue)}</p>
    <code>PRV-${esc(p.ticket)}</code><button class="btn navy" data-fullscreen hidden>Tela cheia</button></article>`;
  host.append(dlg);dlg.querySelector('img').src=qr;
  // Um dialog modal já ocupa a janela. O navegador pode permitir ocultar suas barras.
  const inside=dlg.firstElementChild,btn=dlg.querySelector('[data-fullscreen]');
  if(inside.requestFullscreen&&document.fullscreenEnabled){
    btn.hidden=false;
    btn.onclick=async()=>{try{
      if(document.fullscreenElement)await document.exitFullscreen();else await inside.requestFullscreen();
    }catch{btn.hidden=true;}};
    inside.onfullscreenchange=()=>{btn.textContent=document.fullscreenElement?'Sair da tela cheia':'Tela cheia';};
  }
  dlg.onclose=()=>{if(document.fullscreenElement===inside)document.exitFullscreen().catch(()=>{});dlg.remove();};
  dlg.showModal();
}

export function experience(main){
  const dock=document.createElement('nav');dock.className='dock46';
  dock.setAttribute('aria-label','Atalhos no celular');
  document.body.append(dock);
  const q=s=>main.querySelector(s);
  let lastKey;
  function refresh(){
    const area=q('#nav39[data-private="true"]');
    const panel=q('#passport46'),route=location.hash.slice(1).split('/')[0]||'inicio';
    const inPanel=route==='painel';
    const entries=area?[
      ['Voltar','left','#back39'],['Evento','calendar','[data-view="event"]'],['Ingresso','ticket','[data-view="tickets"]'],['Portaria','qr','[data-view="door"]'],['Ao vivo','clock','[data-view="live"]']
    ]:panel?[
      ['Painel','home','top'],['Edições','calendar','#first40'],['Carteira','ticket','#wallet44'],['BatataPass','passport','#passport46'],['Tema','moon','look']
    ]:inPanel&&q('#screen47,.room39,.editor,.creator41,#compose,#wizard41')?[]:[
      ['Início','home','#inicio'],['Eventos','search','#eventos'],['Favoritos','heart','#favoritos'],['Painel','user','#painel'],['Tema','moon','look']
    ];
    const key=[route,area?'room':'',area?.dataset.tab,panel?'dashboard':'',entries.length].join('/');
    if(key===lastKey)return;
    lastKey=key;
    dock.hidden=!entries.length;
    document.body.classList.toggle('withDock46',!!entries.length);
    dock.innerHTML=entries.map(([title,art,action])=>{
      const content=icon(art)+'<span>'+title+'</span>';
      if(action==='look')return `<button data-look42>${content}</button>`;
      if(!area&&!panel)return `<a href="${action}" ${action==='#'+route?'aria-current="page"':''}>${content}</a>`;
      return `<button data-go46="${esc(action)}" ${area&&action==='[data-view="'+area.dataset.tab+'"]'?'aria-current="page"':''}>${content}</button>`;
    }).join('');
  }
  const areaButton=action=>action.startsWith('[data-view=')&&q('#nav39');
  dock.onclick=e=>{
    const btn=e.target.closest('[data-go46]');if(!btn)return;
    const action=btn.dataset.go46;
    if(action==='top'){q('#hide44')?.click();window.scrollTo(0,0);}
    else q(action)?.click();
    if(areaButton(action))q('#nav39').scrollIntoView({block:'start'});
    if(q('#passport46'))for(const b of dock.querySelectorAll('[data-go46]'))b===btn?b.setAttribute('aria-current','page'):b.removeAttribute('aria-current');
  };
  new MutationObserver(refresh).observe(main,{childList:true});
  main.addEventListener('bc-section',()=>queueMicrotask(refresh));
  document.addEventListener('click',e=>{
    const toggle=e.target.closest('#wallet44,#passport46,#hide44,#org44');
    if(toggle)for(const b of dock.querySelectorAll('[data-go46]')){
      if(b.dataset.go46==='#'+toggle.id)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current');
    }
  });
  refresh();
  const cards='.foil46,.card:has(.cardPhoto)';
  main.addEventListener('pointermove',e=>{
    if(!motion()||e.pointerType!=='mouse')return;
    const el=e.target.closest(cards);if(!el)return;
    const rect=el.getBoundingClientRect();
    const x=(e.clientX-rect.left)/rect.width,y=(e.clientY-rect.top)/rect.height;
    for(const [k,v] of Object.entries({px:x*100+'%',py:y*100+'%',ax:(.5-y)*6+'deg',ay:(x-.5)*8+'deg'}))el.style.setProperty('--'+k,v);
  });
  main.addEventListener('pointerout',e=>{
    const el=e.target.closest(cards);if(el&&!el.contains(e.relatedTarget))for(const k of ['px','py','ax','ay'])el.style.removeProperty('--'+k);
  });
  let taps=0;
  document.addEventListener('click',e=>{
    const friend=e.target.closest('#mascot,[data-salute],.dance43,.heroPass46');
    if(!friend||!motion())return;
    if(++taps%3===0){
      burst(friend,'heart');
      const chip=document.createElement('span');chip.className='secret46';chip.textContent='Batata dourada!';
      friend.append(chip);setTimeout(()=>chip.remove(),1800);
    }
  });
}

export function transition(main){
  if(!motion()||!main.animate)return;
  main.animate([{transform:'translateY(12px)'},{transform:'none'}],{duration:285,easing:'ease-out'});
}
