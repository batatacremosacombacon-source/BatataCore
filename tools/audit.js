// Analisa a tela atual depois que a aplicação termina de renderizar.
const out=document.createElement('output');
out.id='a11y';
out.setAttribute('aria-label','Diagnóstico de acessibilidade');
document.body.prepend(out);
let pending=false;
async function audit() {
  if(pending || document.querySelector('main').getAttribute('aria-busy')!=='false')return;
  pending=true;
  const page=location.hash;
  try {
    await document.fonts.ready;
    const report=await axe.run({exclude:[['#a11y']]},{runOnly:['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']});
    out.textContent=`${page||'#inicio'} — ${report.passes.length} regras passaram. Problemas: ${report.violations.length}. `+
      report.violations.map(v=>v.id+' '+v.nodes.map(n=>n.target.join(' ')).join(', ')).join(' | ');
  }catch(e){out.textContent=e.message;}
  finally{pending=false;if(page!==location.hash)audit();}
}
const observer=new MutationObserver(audit);
observer.observe(document.querySelector('main'),{attributes:true,attributeFilter:['aria-busy']});
window.addEventListener('load',audit);
document.addEventListener('click',()=>requestAnimationFrame(audit));
