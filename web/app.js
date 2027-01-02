import './aparencia.js';
import {experience,transition} from './experiencia46.js';
import {arrival} from './movimento43.js';
import {accountPage,publicOrganization,headerAccount} from './conta.js';
import {setupStage,resetStage,reveal} from './palco.js';
import {walletPage} from './carteira.js';
import {plans} from './planos.js';
import {greet} from './movimento.js';
import { icon, $, all, api, goBack } from './ui.js';
import {sampleProfile} from './colecao44.js';
import { examples } from './exemplos.js';
import { agenda, detail, video } from './agenda.js';
import { instalar } from './instalar.js';
import { setupAssistant } from './assistant.js';
import { login, leavePanel } from './painel.js';
import { ticketPage, checkCertificate, organize } from './participant.js';

// Remover credenciais do histórico antes de montar a interface.
let resetToken='';
if(/^#(?:access_token|error_description|error)=/.test(location.hash)){
  const params=new URLSearchParams(location.hash.slice(1));
  if(params.get('type')==='recovery')resetToken=params.get('access_token')||'';
  history.replaceState(null,'',location.pathname+'#painel');
}
const main=$('main');
import {rehearse} from './ensaio.js';
const titles={demo:'Demonstração completa',ensaio:'Ensaio de evento',conta:'Minha conta',organizacao:'Organização',carteira:'Minha carteira',planos:'Planos',inicio:'Início',favoritos:'Favoritos',eventos:'Explorar eventos',evento:'Detalhes do evento',organizar:'Organizar evento',sobre:'Sobre',privacidade:'Privacidade',painel:'Painel',ingresso:'Meu ingresso',validar:'Validar certificado'};
let pendingTicket,certificateFocus=false,walletTab='',version=0;
all('[data-icon]').forEach(el=>el.innerHTML=icon(el.dataset.icon));
function menu(open){
  $('#nav').classList.toggle('open',open);
  $('#menu').setAttribute('aria-expanded',open);
  $('#menu').innerHTML=icon(open?'x':'menu');
}
$('#menu').onclick=()=>menu(!$('#nav').classList.contains('open'));
document.addEventListener('keydown',event=>{
  if(event.key==='Escape'&&$('#nav').classList.contains('open')){menu(false);$('#menu').focus();}
});
$('.skip').onclick=event=>{event.preventDefault();main.focus();};
document.addEventListener('click',event=>{
  if(event.target.closest('a'))menu(false);
  if(event.target.closest('[data-close]'))event.target.closest('dialog').close();
  const play=event.target.closest('[data-video]');
  if(play)video(play.dataset.video);
});
$('#movie').onclose=()=>$('#movie video').pause();
$('#contrast').onclick=()=>{
  const on=document.body.classList.toggle('contrast');
  $('#contrast').setAttribute('aria-pressed',on);
  try{localStorage.setItem('bc-contrast',String(on));}catch{}
};
try{if(localStorage.getItem('bc-contrast')==='true')$('#contrast').click();}catch{}
const updateAssistant=setupAssistant();
instalar();
setupStage();
experience(main);

function about(){
  main.innerHTML=`<div class="wrap page">${goBack()}<div class="split about">
    <article>
      <p class="eyebrow">Sobre o BatataCore</p>
      <h1>Do projeto acadêmico ao dia do evento.</h1>
      <p class="lead">O BatataCore começou como um projeto acadêmico para facilitar as inscrições em palestras, oficinas e outros eventos.</p>
      <p>A primeira pergunta era simples. Como ajudar alguém a encontrar a atividade certa e garantir uma vaga? Ao acompanhar o caminho de quem organiza, o projeto passou a incluir a recepção, a lista de presença e os certificados.</p>
      <p>O mascote acompanha essa história desde as primeiras páginas. Agora ele ganhou um nome, Tato, e um fone de ouvido. Ele ajuda a escolher um lugar, consultar a ocupação e encontrar a portaria.</p>
      <div class="actions"><a href="#eventos" class="btn orange">Ver eventos ${icon('arrow')}</a><a class="textBtn" href="#organizar">Organizar evento</a></div>
    </article>
    <div class="mascotArt"><img class="aboutImg" src="/assets/festa.png" alt="O mascote, uma batata com creme e bacon, pula, pisca e mostra seu ingresso."></div></div>
    <section class="studio" aria-labelledby="mascotTitle">
      <p class="eyebrow"><span></span>Kit BatataCore</p>
      <h2 id="mascotTitle">Uma batata, muitas reações.</h2>
      <p>Escolha uma animação para convidar a turma ou comemorar uma vaga garantida.</p>
      <div class="reactions">${[
        ['aceno','Boas-vindas','O mascote acena com a mão'],
        ['salto','Vaga garantida!','O mascote salta sob uma chuva de confetes'],
        ['assinatura','Marca animada','O símbolo e o nome do BatataCore']
      ].map(([name,title,alt])=>`<article>
        <div><img loading="lazy" src="/assets/${name==='assinatura'?'marca-estatica':name}.svg" alt="${alt}"></div>
        <h3>${title}</h3><div class="actions">
          <button class="btn navy" data-motion="${name}">Animar</button>
          <a class="textBtn" download href="/assets/${name}.gif">Baixar GIF <span class="sr">${title}</span>${icon('down')}</a>
        </div>
      </article>`).join('')}</div>
      <div class="actions"><a class="textBtn" download href="/assets/assinatura.svg">Logo animada em SVG ${icon('down')}</a>
      <a class="textBtn" download href="/assets/marca-estatica.svg">Logo estática em SVG ${icon('down')}</a></div>
    </section></div>`;
  all('[data-motion]').forEach(button=>{
    button.onclick=()=>greet(button.closest('article').querySelector('img'),button.dataset.motion,button);
  });
}

async function show(){
  resetStage();
  const current=++version;
  const deepLink=/^\/(eventos|evento\/[a-z0-9-]+)\/?$/i.exec(location.pathname);
  if(deepLink&&location.hash)history.replaceState(null,'','/'+location.hash);
  let [route,id]=(location.hash.slice(1)||deepLink?.[1]||'inicio').split('/');
  if(!Object.hasOwn(titles,route))route='inicio';
  leavePanel();
  all('dialog[open]').forEach(d=>d.close());
  all('#nav a').forEach(a=>a.hash==='#'+route?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current'));
  if(!deepLink||route!=='evento')document.title=titles[route]+' · BatataCore';
  main.setAttribute('aria-busy','true');
  const initialPage=current===1&&['inicio','evento','eventos'].includes(route)&&main.querySelector('[data-catalog]');
  if(!initialPage)main.innerHTML='<p class="wrap loading" role="status">Carregando…</p>';
  try {
    const ticket=pendingTicket;
    pendingTicket=null;
    const [{demo,individual,preview,wallet,prelaunch,exclusive},list]=await Promise.all([
      api('config'),
      ['inicio','eventos','evento','favoritos','organizacao'].includes(route)?api('events'):Promise.resolve([])
    ]);
    if(version!==current)return;
    document.body.classList.toggle('exclusive39',!!exclusive);
    if(exclusive){
      $('.ticketLink').href='#painel';
      $('#accountLabel').textContent='Área privada';
    }
    if(['inicio','eventos','evento','favoritos','organizacao'].includes(route))updateAssistant(exclusive?[]:list);
    const catalog=exclusive?examples:list.length||demo?list:examples;
    if(route==='inicio'||route==='eventos'||route==='favoritos')agenda(main,catalog,route==='inicio',route==='favoritos',prelaunch);
    if(route==='demo'){
      const {showDemo}=await import('./sala.js');
      if(version!==current)return;
      showDemo(main);
    }
    if(route==='ensaio')rehearse(main);
    if(route==='evento')detail(main,[...list,...examples].find(e=>e.id===id),demo,created=>{pendingTicket=created;location.hash='ingresso';},wallet);
    if(current===1&&wallet&&!exclusive&&route!=='conta')api('account').then(person=>{if(current===version)headerAccount(person.connected);}).catch(()=>{});
    if(route==='conta')await accountPage(main,wallet,id);
    if(route==='organizacao'&&!sampleProfile(main,id))await publicOrganization(main,id,list,wallet);
    if(current!==version)return;
    if(route==='planos')plans(main,prelaunch);
    if(route==='carteira'){
      const section=id==='avisos'?'avisos':walletTab;walletTab='';
      await walletPage(main,wallet,(record,cert,tab)=>{
        pendingTicket=record;certificateFocus=cert;walletTab=tab;location.hash='ingresso';
      },section);
      if(current!==version)return;
    }
    if(route==='ingresso'){
      ticketPage(main,demo,ticket);
      if(certificateFocus&&$('#certificate')){
        const certificate=$('#certificate');
        requestAnimationFrame(()=>{if(certificate.isConnected){certificate.tabIndex=-1;certificate.focus();certificate.scrollIntoView({block:'center'});}});
      }
      certificateFocus=false;
    }
    if(route==='validar')checkCertificate(main,id);
    if(route==='organizar')organize(main,demo,id,prelaunch);
    if(route==='painel')await login(main,demo,individual,false,resetToken,id==='conta'&&wallet);
    resetToken='';
    if(route==='sobre')about();
    if(route==='privacidade')main.innerHTML=`<article class="wrap page narrow prose">${goBack()}
      <h1>Privacidade</h1>
      <p>Durante o pré-lançamento, o acesso operacional é exclusivo do responsável. O simulador do organizador mantém a lista de participantes na memória da página. A API privada recebe dados fictícios para gerar o QR e os modelos de documentos, sem salvar a simulação no banco. A demonstração pública também é descartável. A sala privada salva edições, nomes de teste, presenças, avaliações e comunicados separadamente. Os comunicados ficam dentro da sala.</p>
      <p>O ensaio público usa dados fictícios. A simulação de planos no pré-lançamento acontece no navegador. A equipe pode registrar respostas de entrevistas por categorias e números, sem campos de nome ou contato.</p>
      <p>${demo?'Este ambiente é uma demonstração local. Use nomes e e-mails de teste. O banco está neste computador.':'A plataforma registra os dados no servidor para atender a sua solicitação.'}</p>
      <h2>Inscrições</h2><p>O nome identifica o participante e o e-mail evita duplicidade no evento. A equipe responsável pode consultar os inscritos e marcar a presença. Quem tem o código do ingresso pode consultá-lo ou cancelá-lo antes do evento. Guarde esse código em local privado.</p>
      <h2>Conta e organização</h2><p>A foto, os interesses e as organizações seguidas são privados. Suas preferências ajudam a mostrar eventos e a preencher a inscrição. A equipe do BatataCore recebe o pedido de organização com o e-mail confirmado. Após a aprovação, o nome da organização fica público. A administração da organização pode liberar e revogar o acesso de membros da equipe por e-mail. A recepção vê nomes e modalidades sem o endereço de e-mail.</p>
      <h2>Lembretes e pesquisa</h2><p>Se você optar pelo lembrete, usamos o e-mail da inscrição para avisar quando o evento estiver próximo. Você pode desativá-lo no ingresso antes do envio. Após o evento, a pesquisa opcional vincula a resposta à inscrição para impedir duplicidade. A organização vê indicadores e comentários sem o nome e o e-mail. Evite dados pessoais no comentário.</p>
      <h2>Minha carteira</h2><p>O primeiro acesso com o código enviado ao e-mail cria a conta do participante. A carteira reúne todas as inscrições desse endereço, inclusive as anteriores ao cadastro. A sessão usa um cookie de acesso restrito por até oito horas. Em um aparelho compartilhado, selecione Sair quando terminar. Os avisos na carteira registram mudanças de inscrição e de presença.</p>
      <h2>Pagamentos e login</h2><p>Para emitir um Pix, enviamos ao Mercado Pago o e-mail, valor e referência da compra. O sistema registra a confirmação, o lote, o desconto e pedidos de devolução. A organização consulta os dados financeiros de suas vendas. Quando disponível, o login pelo Google usa o Supabase para confirmar seu e-mail. A agenda e as conquistas usam as suas inscrições, presenças e organizações seguidas.</p>
      <h2>Propostas e assistente</h2><p>As solicitações de proposta incluem nome, e-mail, tipo de atividade, público estimado, plano e frequência. A equipe pode registrar o valor negociado, anotar recebimentos externos e liberar o acesso do responsável ao painel de sua organização. O assistente próprio interpreta perguntas no navegador. Os atalhos são locais. Quando disponível, a IA externa só recebe perguntas abertas com a opção ativada, além de trechos recentes da conversa e informações públicas da agenda. Evite informar dados pessoais. A câmera do organizador processa as imagens no próprio navegador.</p>
      <h2>Armazenamento</h2><p>O cancelamento mantém o registro com a situação atualizada. Ao abrir um ingresso confirmado, o navegador salva uma cópia do QR de entrada e dados públicos do evento para uso offline. Qualquer pessoa com acesso a este aparelho poderá vê-los. Você pode apagar as cópias e desativar essa opção na carteira. Elas são removidas ao sair da conta ou na próxima consulta após o prazo de entrada. O navegador guarda suas preferências de aparência, contraste, movimento e favoritos. Para o envio de ingressos e avisos, o serviço do BatataCore usa o Google para entregar as mensagens no endereço informado. Para pedir revisão ou exclusão dos dados, procure a organização responsável pelo evento.</p>
      </article>`;
    if(preview){
      const notice=document.createElement('p');
      notice.className='wrap demo';
      notice.textContent='Prévia para revisão. Formulários e login estão desativados.';
      main.prepend(notice);
      main.querySelectorAll('form button[type=submit]').forEach(b=>b.disabled=true);
    }
  } catch(error) {
    if(version!==current)return;
    if((!navigator.onLine||error.message?.startsWith('Conexão indisponível'))&&navigator.serviceWorker?.controller){
      location.replace('/offline.html');
      return;
    }
    if(initialPage?.isConnected)return;
    main.innerHTML='<section class="wrap page"><h1>Não foi possível abrir esta página.</h1><button class="btn navy">Tentar novamente</button></section>';
    $('main button').onclick=show;
  } finally {
    if(version===current){
      reveal();arrival(route);transition(main);
      main.setAttribute('aria-busy','false');
      window.scrollTo(0,0);
      if(current>1)main.focus({preventScroll:true});
    }
  }
}
window.addEventListener('pagehide',leavePanel);
window.addEventListener('hashchange',()=>{
  if(/^#(?:access_token|error_description|error)=/.test(location.hash))location.reload();
  else show();
});
show();
