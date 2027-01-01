import {esc,icon} from './ui.js';
import {dressed} from './tato.js';

const looks=[
  ['explorer','Explorador','Registre a primeira presença.','jade'],
  ['maestro','Maestro','Visite duas cidades ou os três dias do festival.','midnight'],
  ['royal','Majestade','Junte quatro medalhas.','aurora']
];
export function showcase(cinema){
  return `<section class="wrap showcase46" aria-labelledby="sample46">
    <div><p class="eyebrow">BatataPass · Exemplo interativo</p><h2 id="sample46">Por onde você passou?</h2>
      <p>Cada entrada registrada conta uma história. Colecione cidades, guarde fotos e desbloqueie novos figurinos para o Tato.</p>
      <div class="actions"><button class="btn navy" id="try46">Trocar figurino ${icon('arrow')}</button>
      <a class="textBtn" href="#painel/passaporte">Abrir no painel ${icon('diagonal')}</a></div>
      <p id="tip46" role="status"></p></div>
    <button class="passport46 heroPass46 foil46" aria-describedby="try46"></button>
  </section>
  <details class="wrap credits46"><summary>Créditos dos filmes de abertura</summary>
    <p>Capas geradas por IA e trechos editados, sem áudio.</p>
    ${[cinema.orbita,cinema.mare].map(v=>`<p><a href="${v[2]}" target="_blank" rel="noopener noreferrer">${esc(v[1])}</a> · <a href="${v[4]}" target="_blank" rel="noopener noreferrer">${v[3]}</a></p>`).join('')}</details>`;
}

export function opening(){
  const gallery=document.querySelector('.cinema44'),demo=document.querySelector('.heroPass46');
  let i=0;
  function tryNext(){
    const [outfit,label,hint,color]=looks[i++%looks.length];
    demo.className='passport46 heroPass46 foil46 '+color;
    demo.dataset.feel=['joy','wow','hello'][i%3];
    demo.innerHTML=`<span class="serial46"><strong>BatataPass</strong><span>BC · DEMO</span></span>
      <span class="user46">${dressed({studio:{outfit}})}<span><small>Passaporte pessoal</small><strong>Lia Exemplo</strong>${label}</span></span>
      <span class="line46">${['ticket','heart','pin','user','calendar','check'].map((name,j)=>`<span data-earned="${j<4}">${icon(name)}</span>`).join('')}</span>
      <small>Perfil fictício · Sem valor de ingresso</small>`;
    document.querySelector('#tip46').textContent=label+' · '+hint;
  }
  demo.onclick=tryNext;document.querySelector('#try46').onclick=tryNext;tryNext();

  const film=gallery.querySelector('.screen46'),dots=gallery.querySelectorAll('[data-shot]');
  let inView=false,media='';
  const sync=()=>{
    const show=inView&&gallery.isConnected&&!document.hidden&&!document.querySelector('dialog[open]')
      &&document.documentElement.classList.contains('playing')&&!navigator.connection?.saveData
      &&['orbita','mare'].includes(media);
    if(!show){film.pause();film.classList.remove('on');return;}
    if(film.dataset.key!==media){
      film.classList.remove('on');film.dataset.key=media;
      film.src='/filmes/'+media+'.mp4';
    }
    film.play().catch(()=>film.classList.remove('on'));
  };
  film.muted=true;
  film.onplaying=()=>{if(!film.paused)film.classList.add('on');};
  const view=new IntersectionObserver(entries=>{inView=entries.at(-1).isIntersecting;sync();});
  view.observe(gallery);
  const changes=new MutationObserver(()=>{
    if(gallery.isConnected){sync();return;}
    view.disconnect();changes.disconnect();document.removeEventListener('visibilitychange',sync);
    film.pause();film.removeAttribute('src');film.load();
  });
  changes.observe(document.documentElement,{attributes:true,attributeFilter:['class']});
  changes.observe(document.querySelector('main'),{childList:true});
  changes.observe(document.body,{attributes:true,attributeFilter:['open'],subtree:true});
  document.addEventListener('visibilitychange',sync);
  return (key,index)=>{
    media=key;sync();
    dots.forEach((dot,i)=>dot.setAttribute('aria-pressed',String(i===index)));
    gallery.dataset.scene=media;
  };
}
