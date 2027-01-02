import {esc,icon,goBack} from './ui.js';
import {burst} from './palco.js';
import {puppet} from './mascote.js';
import {coverUrl} from './evento.js';
import {runSteps} from '../src/core/eventos/piloto.js';

const samples=[
  {title:'Design na Prática',cover:'design',capacity:20,certificate:true},
  {title:'Café com Código',cover:'cafe',capacity:32,certificate:true},
  {title:'Conexão Criativa',cover:'conexao',capacity:60}
];
const cue=[
  ['Uma vaga sobrando','Você é Lia. Garanta a última vaga e veja o ingresso aparecer.','Reservar última vaga'],
  ['Agora você está na portaria','Lia chegou. Confira o código no ingresso e escolha a mesma sequência abaixo.',''],
  ['Código encontrado','O ingresso é desta edição. Confira o nome de Lia e registre a entrada.','Confirmar entrada'],
  ['E se alguém tentar de novo?','Uma cópia do mesmo ingresso chegou à portaria. Passe o código mais uma vez.','Conferir outra vez'],
  ['Entrada repetida bloqueada','O registro anterior foi preservado. Você pode orientar a pessoa e encerrar o turno.','Encerrar ensaio'],
  ['Tudo certo na porta!','Uma reserva, uma presença e uma tentativa repetida bloqueada.','']
];
export function rehearse(main,draft=null,finish=null,back=null){
  let event=draft||samples[0],step=0;
  const done=[];
  main.innerHTML=`<section class="wrap page lab38">
    ${draft?`<button class="back" id="leave38">${icon('left')} Voltar ao rascunho</button>`:goBack()}
    <p class="eyebrow">${draft?'Treino da equipe':'Simulação interativa'} · Sem validade</p>
    <h1>Da vaga à portaria</h1>
    <p class="lead">Cinco passos com uma participante fictícia. Sem cadastro, pagamento ou envio de e-mail.</p>
    ${draft?'':`<div class="tabs38" role="group" aria-label="Escolher cenário e recomeçar">${samples.map((e,i)=>`<button data-scene="${i}" aria-pressed="${i===0}">${e.title}</button>`).join('')}</div>`}
    <div id="play38"></div>
    <p role="alert" id="error" class="feedback"></p>
    <div class="actions"><button class="textBtn" id="again38">Recomeçar</button>${draft?'':'<a class="textBtn" href="#organizar">Planejar meu evento '+icon('arrow')+'</a>'}</div>
  </section>`;
  const play=main.querySelector('#play38'),error=main.querySelector('#error');
  if(back)main.querySelector('#leave38').onclick=back;
  const restart=()=>{step=0;done.length=0;error.textContent='';render(true);};
  main.querySelector('#again38').onclick=restart;
  const tabs=main.querySelectorAll('[data-scene]');
  for(const b of tabs)b.onclick=()=>{
    event=samples[b.dataset.scene];
    for(const tab of tabs)tab.setAttribute('aria-pressed',String(tab===b));
    restart();
  };
  function render(focus){
    const [title,body,next]=cue[step];
    const code='BC-'+(380+event.capacity%10);
    const status=['Última vaga','Reservado','Identificado','Presente','Já utilizado','Presença única'][step];
    play.innerHTML=`<div class="stage38 s${step}">
      <div class="set38">
        <img class="backdrop38" alt="" src="${esc(event.bannerUrl||coverUrl({media:'padrao',cover:event.cover}))}">
        <div class="pass38">
          <div><span class="brand38">${icon('ticket')} BatataCore</span><h2>${esc(event.title)}</h2>
            <p id="holder38">Lia Exemplo · ${step?code:'Sem reserva'}</p><b>${status}</b>
          </div><span class="stub38">ENSAIO</span>
        </div>
        <div class="host38">${puppet}</div>
      </div>
      <div class="cue38"><p class="eyebrow">${step===5?'Concluído':'Passo '+(step+1)+' de 5'} · ${step?'Turma completa':'1 de '+event.capacity+' livre'}</p>
        <progress max="5" value="${step}" aria-label="Etapas concluídas"></progress>
        <h2 tabindex="-1" id="cue38" ${step===1?'aria-describedby="holder38"':''}>${title}</h2><p>${body}</p>
        ${step===1?`<div class="actions">${[code,event.capacity%3?'BC-830':'BC-308'].sort().map(c=>`<button class="btn outline" data-code="${c}">${c}</button>`).join('')}</div>`:
        next?`<button class="btn navy" id="next38">${next} ${icon('arrow')}</button>`:
        `<p>${event.certificate?'Com a presença confirmada, Lia poderia receber o certificado após o evento.':'Nesta edição, a presença fica na lista da organização.'} O ensaio não emite documentos.</p>
        ${draft?'<button class="btn navy" id="done38">Registrar ensaio no rascunho</button>':'<a class="btn navy" href="#planos">Simular planos '+icon('arrow')+'</a>'}`}
        <p role="status" id="hint38"></p>
      </div></div>`;
    const cueHead=play.querySelector('#cue38');
    if(focus){
      cueHead.focus({preventScroll:true});
      if(step===1)play.scrollIntoView({block:'center',behavior:'instant'});
    }
    if(step===1||step===5)burst(play.querySelector('.pass38'));
    function advance(){
      done.push(runSteps[step]);step++;render(true);
    }
    if(next)play.querySelector('#next38').onclick=advance;
    for(const b of play.querySelectorAll('[data-code]'))b.onclick=()=>{
      if(b.dataset.code===code)advance();
      else play.querySelector('#hint38').textContent='Código desconhecido. A entrada continua fechada. Compare os três números com o ingresso de Lia.';
    };
    if(step===5&&draft)play.querySelector('#done38').onclick=async({currentTarget:b})=>{
      b.disabled=true;
      try{await finish([...done]);}catch(err){error.textContent=err.message;b.disabled=false;}
    };
  }
  render(false);
  if(draft){window.scrollTo(0,0);main.focus();}
}
