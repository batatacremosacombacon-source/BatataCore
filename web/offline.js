import {offlineWallet} from './offline-store.js';

const list=document.querySelector('#passes'),clear=document.querySelector('#clear');
const feedback=document.querySelector('#feedback');
const when=new Intl.DateTimeFormat('pt-BR',{timeZone:'America/Sao_Paulo',dateStyle:'long',timeStyle:'short'});
function text(tag,value){
  const node=document.createElement(tag);
  node.textContent=value;
  return node;
}
async function refresh(options){
  list.replaceChildren();
  clear.hidden=true;
  try{
    const {passes}=await offlineWallet(options);
    feedback.textContent=passes.length?'Mostre o QR na entrada. A equipe confere a validade online.':'Não há ingressos salvos neste aparelho. Se você baixou o PDF, procure nos arquivos do aparelho.';
    for(const pass of passes){
      const card=document.createElement('article'),image=document.createElement('img');
      image.src=pass.qr;
      image.alt='QR de entrada de '+pass.title;
      const details=document.createElement('details');
      details.append(text('summary','Código de entrada'),text('code',pass.entryCode));
      card.append(text('h2',pass.title),text('p',when.format(new Date(pass.starts_at))+' (Brasília)'),
        text('p',pass.venue+' · '+pass.city),image,details);
      list.append(card);
    }
    clear.hidden=!passes.length;
  }catch{feedback.textContent='Não foi possível acessar os ingressos deste aparelho. Procure seu PDF.';}
}
clear.onclick=()=>refresh({enabled:false});
window.addEventListener('pageshow',()=>refresh());
window.addEventListener('pagehide',()=>list.replaceChildren());
