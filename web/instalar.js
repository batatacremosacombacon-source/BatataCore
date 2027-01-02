export function instalar(){
  let invite;
  const standalone=matchMedia('(display-mode: standalone)');
  const devices=[
    ['iPhone ou iPad','Abra no Safari e toque em Compartilhar.','Escolha Adicionar à Tela de Início e confirme em Adicionar.'],
    ['Android','Abra o menu do navegador, geralmente indicado por três pontos.','Escolha Instalar aplicativo ou Adicionar à tela inicial e confirme.'],
    ['Computador','Abra o site no navegador e procure o ícone de instalação na barra de endereço.','Se a opção estiver disponível, selecione Instalar. Você também pode adicionar a página aos favoritos.']
  ];
  const initial=/iPad|iPhone|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1)?0:/Android/.test(navigator.userAgent)?1:2;
  if('serviceWorker' in navigator&&isSecureContext)
    navigator.serviceWorker.register('/sw.js').catch(()=>{});
  window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();invite=e;});
  const modal=document.createElement('dialog');
  modal.className='install40';modal.setAttribute('aria-labelledby','setup40');
  modal.innerHTML=`<img alt="" src="/assets/app192.png" width="76" height="76">
    <h2 id="setup40">Instalar o BatataCore</h2>
    <p>Abra o painel pela tela de início do aparelho. Os ingressos salvos ficam disponíveis sem sinal. A confirmação de presença exige internet.</p>
    <label>Seu dispositivo<select id="device46">${devices.map(([label],i)=>`<option value="${i}">${label}</option>`).join('')}</select></label>
    <ol aria-live="polite"></ol>
    <button class="btn navy" data-close>Entendi</button>`;
  document.body.append(modal);
  const select=modal.querySelector('select');
  select.value=String(initial);
  select.onchange=()=>{modal.querySelector('ol').innerHTML=devices[Number(select.value)].slice(1).map(t=>`<li>${t}</li>`).join('');};
  select.onchange();
  const done=()=>{
    invite=null;document.documentElement.classList.add('installed46');
    for(const el of document.querySelectorAll('[data-install]'))el.hidden=true;
  };
  if(standalone.matches||navigator.standalone)done();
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
