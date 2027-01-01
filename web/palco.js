import {puppet} from './mascote.js';
import {$,all,icon} from './ui.js';
const motion=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
let choice;
try{choice=localStorage.getItem('bc-motion');}catch{}
const moving=()=>choice?choice==='on':!motion?.matches;
let timer,observer;
const effects=new Set();

export function resetStage(){
  clearInterval(timer);
  observer?.disconnect();
  for(const el of effects)el.remove();
  effects.clear();
}
function reflect(){
  document.documentElement.classList.toggle('still',!moving());
  document.documentElement.classList.toggle('playing',moving());
  for(const btn of all('[data-pause]')){
    btn.textContent=moving()?'Pausar animações':'Ativar animações';
  }
  const logo=$('.brand img');
  if(logo)logo.src=moving()?'/assets/assinatura.svg':'/assets/marca-estatica.svg';
  if(!moving()){
    for(const el of effects)el.remove();
    effects.clear();
    $('#mascot')?.classList.remove('cheer');
    if($('#hi'))$('#hi').textContent='Toca aqui!';
  }
}
export function setupStage(){
  motion?.addEventListener('change',reflect);
  document.addEventListener('click',event=>{
    if(!event.target.closest('[data-pause]'))return;
    choice=moving()?'off':'on';
    try{localStorage.setItem('bc-motion',choice);}catch{}
    reflect();
    if(moving()&&$('#mascot'))$('#mascot').click();
  });
  reflect();
}

// Partículas balísticas. A trajetória em cada quadro considera velocidade inicial e gravidade.
export function burst(el,kind='party'){
  if(!moving()||!el?.isConnected||!el.animate||effects.size>75)return;
  const r=el.getBoundingClientRect();
  const heart=kind==='heart',qty=heart?9:25;
  const x=r.left+r.width*.5,y=r.top+r.height*.4;
  for(let i=0;i<qty;i++){
    const dot=document.createElement('i');
    dot.className='spark spark'+(i%5)+(heart?' love':'');
    dot.setAttribute('aria-hidden','true');
    if(heart)dot.textContent='♥';
    document.body.append(dot);effects.add(dot);
    const vx=(Math.random()-.5)*(heart?145:420),vy=-(heart?68:120)-Math.random()*(heart?78:205);
    const angle=180+Math.random()*470;
    const frames=Array.from({length:20},(_,k)=>{
      const t=k/19;
      return {transform:`translate3d(${x+t*vx}px,${y+t*vy+(heart?70:370)*t*t}px,0) rotate(${heart?vx*t/2:t*angle}deg) scale(${.7+.5*Math.sin(t*Math.PI)})`,opacity:Math.min(1,(1-t)*4)};
    });
    dot.animate(frames,{duration:heart?790:1150,delay:i*4}).onfinish=()=>{dot.remove();effects.delete(dot);};
  }
}
export const mascot=`<button id="mascot">
  ${puppet}<span id="hi" aria-live="polite">Toca aqui!</span><span class="sr"> Cumprimentar o mascote</span></button>`;
export function galleryMotion(advance){
  const el=$('#mascot'),gallery=$('.gallery');
  let count=0;
  el.onclick=()=>{
    const labels=['Oba!','Adorei!','Bora lá!','Toca aqui!'];
    const pose=count++%labels.length;
    $('#hi').textContent=labels[pose];
    if(!moving()){
      $('.pauseMotion').focus({preventScroll:true});
      $('#hi').textContent='Ative o movimento!';
      return;
    }
    el.dataset.pose=['wink','love','wow','grin'][pose];
    el.classList.remove('cheer');void el.offsetWidth;el.classList.add('cheer');
    burst(el,pose===1?'heart':'party');
  };
  el.onanimationend=e=>{if(e.animationName==='salute')el.classList.remove('cheer');};
  gallery.addEventListener('pointermove',ev=>{
    if(!moving()||ev.pointerType!=='mouse')return;
    const r=gallery.getBoundingClientRect();
    const offset=(ev.clientX-r.left)/r.width-.5;
    $('.polaroid').style.rotate=offset*14+'deg';
    $('.polaroid').style.translate=offset*20+'px '+(ev.clientY-r.top-r.height*.5)*.05+'px';
  });
  gallery.onpointerleave=()=>{const p=$('.polaroid');p.style.rotate='';p.style.translate='';};
  timer=setInterval(()=>{
    if(moving()&&!document.hidden&&gallery.isConnected&&!document.querySelector('dialog[open]')&&!gallery.querySelector('.shots46:is(:focus-within,:hover),.watch44:is(:focus,:hover),.photoNav:is(:focus-within,:hover),.polaroid:is(:focus,:hover),#mascot:is(:focus,:hover)')&&gallery.getBoundingClientRect().bottom>0)advance(1,false);
  },6300);
}
export const sample=`<section class="rehearsal" aria-label="Simular ingresso">
  <div><p class="eyebrow">Experimente agora</p><h3>Do convite à primeira fila</h3>
  <p id="demoStatus" role="status">Faça um ensaio com o mascote. Sem cadastro ou inscrição real.</p>
  <button class="btn navy" id="tryPass">Simular inscrição ${icon('ticket')}</button></div>
  <div class="machine" aria-hidden="true">
    <div class="slot"></div>
    <div class="stub"><img src="/assets/icone.svg" alt=""><div><b>BatataCore</b><small>Ingresso de exemplo</small></div>${icon('ticket')}<strong>Check-in feito!</strong></div>
    <div class="beam"></div>
  </div>
</section>`;
export function rehearsal(){
  const btn=$('#tryPass'),status=$('#demoStatus'),stage=$('.machine');
  let step=0;
  const states=[
    ['Simular inscrição','Faça um ensaio com o mascote. Sem cadastro ou inscrição real.','ticket'],
    ['Simular entrada','Vaga confirmada no ensaio! Agora mostre o ingresso na recepção.','qr'],
    ['Repetir ensaio','Entrada registrada no ensaio. Em um evento com certificado, ele aparece na carteira.','check']
  ];
  btn.onclick=()=>{
    step=(step+1)%3;
    stage.dataset.step=String(step);
    status.textContent=states[step][1];
    btn.innerHTML=states[step][0]+' '+icon(states[step][2]);
    if(step===2)burst(stage);
  };
}
export function reveal(){
  reflect();
  if(!moving()||!('IntersectionObserver' in window))return;
  observer=new IntersectionObserver(entries=>entries.forEach(entry=>{
    if(!entry.isIntersecting)return;
    entry.target.classList.add('appeared');
    observer.unobserve(entry.target);
  }),{threshold:.08});
  for(const block of all('.guideGrid article,.hostBanner,.rehearsal,.planGrid article,.walletTile'))observer.observe(block);
}
