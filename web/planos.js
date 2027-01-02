import {$,all,goBack,icon} from './ui.js';
import {money,priceText,estimate} from '../src/core/planos/precos.js';
import {burst} from './palco.js';

const offers={
  encontro:{name:'Encontro',tag:'Uma data especial',text:'Para quem vai reunir a turma em uma palestra, oficina ou encontro.',items:['Uma edição com gestão própria','Página, QR e check-in','Pesquisa e certificado digital']},
  serie:{name:'Série',tag:'Calendário recorrente',text:'Para cursos, comunidades e equipes que organizam várias edições.',items:['Recursos do Encontro','Preparação do calendário com a equipe','Revisão de páginas por edição']},
  parceria:{name:'Parceria',tag:'Operação sob medida',text:'Para organizações que precisam combinar o fluxo de entrada com a equipe.',items:['Recursos da Série','Ensaio da recepção com a equipe','Plano de operação por edição']}
};
export const names={orientacao:'Quero orientação',...Object.fromEntries(Object.entries(offers).map(([k,p])=>[k,p.name]))};
export function plans(main,prelaunch=false){
  main.innerHTML=`<div class="wrap page plans">${goBack()}
    <section class="plansTop"><div><p class="eyebrow">Para organizadores</p>
      <h1>Seu evento, no seu ritmo.</h1>
      <p class="lead">${prelaunch?'Simule o custo de uma edição ou de um ano inteiro. Os planos estão em estudo e a contratação ainda está fechada.':'Comece com uma edição gratuita. Se precisar de ajuda na preparação, simule o valor para o seu calendário.'}</p>
      <p>O organizador define os ingressos gratuitos ou pagos. Valores de lançamento sujeitos à confirmação, sem cobrança automática.</p></div>
      <div class="planner box"><label for="frequency">Quantas edições por ano?</label>
      <output id="qty" for="frequency">1</output>
      <input type="range" id="frequency" min="1" max="52" value="1">
      <label class="support"><input id="helpTeam" type="checkbox"> Quero apoio na organização</label>
      <div class="estimate35" role="status"><p id="pick"></p><strong id="totalPrice"></strong><p id="saving"></p></div></div></section>
    <div class="planGrid">${Object.entries(offers).map(([id,p],i)=>`
      <article class="box planCard" data-offer="${id}">
        <div class="planBand"><span>0${i+1}</span><span class="badge">Sugerido</span></div>
        <p class="eyebrow">${p.tag}</p><h2>${p.name}</h2>
        <p class="rate35">${i===0?'Grátis':i===1?'<b id="editionPrice"></b> por edição':'A partir de <b>'+money(estimate('parceria',1))+'</b> por edição'}</p><p>${p.text}</p>
        <ul>${p.items.map(t=>`<li>${icon('check')}${t}</li>`).join('')}</ul>
        <a class="btn navy" href="#organizar/${id}">${prelaunch?'Simular':'Pedir proposta'}<span class="sr"> ${prelaunch?'plano':'de'} ${p.name}</span> ${icon('arrow')}</a>
      </article>`).join('')}</div>
    <section class="pricingNote"><h2>Como calculamos o valor?</h2>
    <p>Na Série, cada edição custa ${money(estimate('serie',1))} para uma ou duas datas, ${money(estimate('serie',3)/3)} de três a cinco e ${money(estimate('serie',6)/6)} a partir de seis. O desconto vale para todas as datas combinadas na mesma proposta.</p>
    <p>Na Parceria, o orçamento depende do tamanho da equipe e da operação. A contratação e a forma de pagamento são combinadas com você. ${prelaunch?'A simulação não pede dados de contato.':'Você pode pedir uma proposta sem criar conta.'}</p></section>
    <div class="actions"><a class="textBtn" href="#organizar">${prelaunch?'Planejar um evento':'Quero ajuda para escolher'} ${icon('arrow')}</a>
    <a class="textBtn" href="#painel">Já tenho acesso ao painel ${icon('arrow')}</a></div></div>`;
  function recommend(){
    const n=Number($('#frequency').value);
    const plan=$('#helpTeam').checked?'parceria':n===1?'encontro':'serie';
    $('#qty').textContent=n;
    $('#pick').textContent='Sugestão · '+offers[plan].name;
    $('#totalPrice').textContent=priceText(plan,n);
    $('#editionPrice').textContent=money(estimate('serie',n)/n);
    const saved=n*estimate('serie',1)-estimate('serie',n);
    $('#saving').textContent=plan==='serie'&&saved>0?'Economia de '+money(saved)+' sobre o valor individual.':'';
    $('#totalPrice').classList.remove('react35');void $('#totalPrice').offsetWidth;$('#totalPrice').classList.add('react35');
    all('[data-offer]').forEach(card=>{
      card.classList.toggle('preferred',plan===card.dataset.offer);
      card.querySelector('a').href='#organizar/'+card.dataset.offer+'-'+(card.dataset.offer==='encontro'?1:n);
    });
  }
  $('#frequency').oninput=recommend;
  $('#helpTeam').onchange=()=>{recommend();burst($('.preferred .badge'));};
  recommend();
}
