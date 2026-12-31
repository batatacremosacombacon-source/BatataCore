export function instalar(){
  let invite;
  if('serviceWorker' in navigator&&isSecureContext&&location.pathname==='/')
    navigator.serviceWorker.register('/sw.js').catch(()=>{});
  window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();invite=e;});
  const modal=document.createElement('dialog');
  modal.className='install40';modal.setAttribute('aria-labelledby','setup40');
  modal.innerHTML=`<img alt="" src="/assets/app192.png" width="76" height="76">
    <h2 id="setup40">BatataCore no celular</h2>
    <p>Abra o painel pela tela de início do aparelho. O acesso continua protegido e a operação depende de internet.</p>
    <p><b>iPhone e iPad</b> · No Safari, toque em Compartilhar e em Adicionar à Tela de Início.</p>
    <p><b>Android ou computador</b> · No menu do navegador, procure Instalar aplicativo ou Adicionar à tela inicial. As opções dependem do navegador.</p>
    <button class="btn navy" data-close>Entendi</button>`;
  document.body.append(modal);
  const done=()=>{
    invite=null;
    for(const el of document.querySelectorAll('[data-install]'))el.hidden=true;
  };
  window.addEventListener('appinstalled',done);
  document.addEventListener('click',async e=>{
    if(!e.target.closest('[data-install]'))return;
    if(invite){
      const prompt=invite;invite=null;
      try{await prompt.prompt();if((await prompt.userChoice).outcome==='accepted')done();return;}
      catch{/* O sistema pode limitar novos pedidos. */}
    }
    modal.showModal();
  });
}
