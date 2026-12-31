import {$} from './ui.js';

function pose(node,style){
  if(!node||!document.documentElement.classList.contains('playing'))return;
  node.classList.remove('tour43','party43','hello43');
  void node.offsetWidth;
  node.classList.add(style);
}
export function arrival(route){
  pose($('#help'),['eventos','demo','inicio'].includes(route)?'tour43':'hello43');
}
document.addEventListener('bc-section',e=>pose($('#help'),['festival','badges','tickets'].includes(e.detail)?'party43':'hello43'));
document.addEventListener('click',e=>{
  const actor=e.target.closest('[data-dance43],#mascot,.friend40,.helper');
  if(!actor)return;
  if(actor.matches('[data-dance43]')&&!document.documentElement.classList.contains('playing')){
    const pause=$('footer [data-pause]');
    pause?.click();
  }
  pose(actor.matches('.helper,.friend40')?$('#hello'):actor,'party43');
});
