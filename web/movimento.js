// Cada reação termina em pose estática. O GIF em loop fica disponível para download.
const reduced=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
const running=new Map();
export function greet(img,name,button){
  if(!img || (!button && document.documentElement.classList.contains('still')))return;
  if(running.has(img)){running.get(img)();return;}
  const still=img.getAttribute('src');
  const label=button?.textContent;
  const stop=()=>{
    clearTimeout(timer);
    img.src=still;
    if(button)button.textContent=label;
    running.delete(img);
  };
  if(button)button.textContent='Parar';
  const timer=setTimeout(stop,2530);
  running.set(img,stop);
  img.src='/assets/'+name+'.gif';
}
function stopAll(){
  for(const stop of running.values())stop();
}
reduced?.addEventListener('change',stopAll);
globalThis.document?.addEventListener('click',e=>{if(e.target.closest('[data-pause]'))stopAll();});
globalThis.window?.addEventListener('pagehide',stopAll);
globalThis.window?.addEventListener('hashchange',stopAll);
