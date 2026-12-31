const scales=[75,100,125,150,200];
export function zoomMap(view,title){
  const bar=document.createElement('div');
  bar.className='zoom43';
  bar.innerHTML=`<button type="button" aria-label="Reduzir ${title}">−</button><output aria-label="Zoom de ${title}">100%</output>
    <button type="button" aria-label="Ampliar ${title}">+</button><button type="button">Centralizar</button>`;
  view.before(bar);
  view.classList.add('pan43');view.tabIndex=0;
  view.setAttribute('aria-description','Use as setas ou arraste para mover o mapa.');
  const [minus,plus,reset]=bar.querySelectorAll('button');
  let step=1,start=null,blocked=false;
  const zoom=(n,center=false)=>{
    const x=(view.scrollLeft+view.clientWidth/2)/Math.max(1,view.scrollWidth);
    const y=(view.scrollTop+view.clientHeight/2)/Math.max(1,view.scrollHeight);
    step=n;view.dataset.zoom=scales[n];
    minus.disabled=!step;plus.disabled=step===scales.length-1;
    bar.querySelector('output').textContent=scales[n]+'%';
    view.scrollTo((center?0.5:x)*view.scrollWidth-view.clientWidth/2,(center?0.5:y)*view.scrollHeight-view.clientHeight/2);
  };
  minus.onclick=()=>zoom(step-1);plus.onclick=()=>zoom(step+1);reset.onclick=()=>zoom(1,true);
  view.onpointerdown=e=>{
    blocked=false;
    if(e.pointerType!=='mouse'||e.button!==0)return;
    start={x:e.clientX,y:e.clientY,left:view.scrollLeft,top:view.scrollTop};
  };
  view.onpointermove=e=>{
    if(!start||!(e.buttons&1))return;
    const dx=start.x-e.clientX,dy=start.y-e.clientY;
    if(!blocked&&Math.hypot(dx,dy)<6)return;
    if(!blocked){view.setPointerCapture(e.pointerId);blocked=true;}
    view.scrollTo(start.left+dx,start.top+dy);
  };
  view.onpointerup=view.onpointercancel=()=>{start=null;};
  view.addEventListener('click',e=>{
    if(blocked&&e.detail){e.preventDefault();e.stopImmediatePropagation();blocked=false;}
  },true);
}
