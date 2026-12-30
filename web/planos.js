import {$,all,goBack,icon} from './ui.js';
import {burst} from './palco.js';

const offers={
  encontro:{name:'Encontro',tag:'Uma data especial',text:'Para quem vai reunir a turma em uma palestra, oficina ou encontro.',items:['Uma edição','Página com a sua identidade','Ingressos e recepção por QR']},
  serie:{name:'Série',tag:'Calendário recorrente',text:'Para cursos, comunidades e equipes que organizam várias edições.',items:['Várias datas independentes','Modalidades e filas por edição','Relatórios por evento']},
  parceria:{name:'Parceria',tag:'Operação sob medida',text:'Para organizações que precisam combinar o fluxo de entrada com a equipe.',items:['Escopo definido em conjunto','Planejamento da recepção','Acompanhamento a combinar']}
};
export const names={orientacao:'Quero orientação',...Object.fromEntries(Object.entries(offers).map(([k,p])=>[k,p.name]))};
export function plans(main){
  main.innerHTML=`<div class="wrap page plans">${goBack()}
    <section class="plansTop"><div><p class="eyebrow">Para organizadores</p>
      <h1>Qual é o seu próximo encontro?</h1>
      <p class="lead">Compare formatos e peça uma proposta. A inscrição dos participantes continua gratuita.</p>
      <p>Valores sob consulta. O pedido não gera contrato nem cobrança.</p></div>
      <div class="planner box"><label for="frequency">Quantas edições por ano?</label>
      <output id="qty" for="frequency">1</output>
      <input type="range" id="frequency" min="1" max="52" value="1">
      <label class="support"><input id="helpTeam" type="checkbox"> Quero apoio na organização</label>
      <p id="pick" role="status"></p></div></section>
    <div class="planGrid">${Object.entries(offers).map(([id,p],i)=>`
      <article class="box planCard" data-offer="${id}">
        <div class="planBand"><span>0${i+1}</span><span class="badge">Sugerido</span></div>
        <p class="eyebrow">${p.tag}</p><h2>${p.name}</h2><p>${p.text}</p>
        <ul>${p.items.map(t=>`<li>${icon('check')}${t}</li>`).join('')}</ul>
        <a class="btn navy" href="#organizar/${id}">Pedir proposta<span class="sr"> de ${p.name}</span> ${icon('arrow')}</a>
      </article>`).join('')}</div>
    <div class="actions"><a class="textBtn" href="#organizar">Quero ajuda para escolher ${icon('arrow')}</a>
    <a class="textBtn" href="#painel">Já tenho acesso ao painel ${icon('arrow')}</a></div></div>`;
  function recommend(){
    const n=Number($('#frequency').value);
    const plan=$('#helpTeam').checked?'parceria':n===1?'encontro':'serie';
    $('#qty').textContent=n;
    $('#pick').textContent='Nossa sugestão para você é '+offers[plan].name+'.';
    all('[data-offer]').forEach(card=>{
      card.classList.toggle('preferred',plan===card.dataset.offer);
      card.querySelector('a').href='#organizar/'+card.dataset.offer+'-'+(card.dataset.offer==='encontro'?1:n);
    });
  }
  $('#frequency').oninput=recommend;
  $('#helpTeam').onchange=()=>{recommend();burst($('.preferred .badge'));};
  recommend();
}
