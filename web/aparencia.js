import {$} from './ui.js';
const media=matchMedia('(prefers-color-scheme: dark)');
const shade=$('#shade46');
const scheme=$('#scheme42'),size=$('#size42');
function apply(){
  const dark=scheme.value==='dark'||(scheme.value==='auto'&&media.matches);
  document.documentElement.toggleAttribute('data-night',dark);
  document.documentElement.dataset.shade=shade.value;
  document.querySelector('meta[name="theme-color"]').content=dark?({blue:'#101b30',plum:'#23152f',forest:'#0b2523'})[shade.value]:'#fffaf3';
  document.documentElement.toggleAttribute('data-big',size.value==='large');
}
for(const el of [scheme,size,shade]){
  try{
    const value=localStorage.getItem('bc-'+el.id);
    if([...el.options].some(o=>o.value===value))el.value=value;
  }catch{}
  el.onchange=()=>{
    apply();
    try{localStorage.setItem('bc-'+el.id,el.value);}catch{}
  };
}
media.addEventListener('change',apply);
document.addEventListener('click',e=>{
  if(e.target.closest('[data-look42]'))$('#look42').showModal();
});
apply();
