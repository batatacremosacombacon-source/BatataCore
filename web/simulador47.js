import {api,esc,icon,onSubmit,submit} from './ui.js';
import {coverUrl,download} from './evento.js';
import {readImage,photoReader} from './leitor45.js';
import {burst} from './palco.js';
import {dressed} from './tato.js';
import {transition} from './experiencia46.js';
import {covers47,event47,suggestions,clock47,schedule47,participant47,reserve47,inspect47,admit47,canCertify} from '../src/core/ensaios/laboratorio47.js';

const banner=cover=>coverUrl({media:'padrao',cover});
const day=e=>e.starts_at.slice(0,10).split('-').reverse().join('/');
const labels=['Evento','Cronograma','Inscrições','Scanner QR','Certificados','Resultado'];
const guidance=[
  'Pense em um evento e escolha a capa. Tudo fica neste ensaio até você sair ou recarregar.',
  'Organize as atividades em sequência. Eu calculo o horário de cada uma.',
  'Agora faça o papel de participante. Use nomes fictícios e apresente um QR por pessoa.',
  'Confira o nome antes de liberar a entrada. Experimente repetir a leitura em seguida.',
  'O certificado é opcional. Ele só fica disponível depois da confirmação na entrada.',
  'Veja como a ocupação e a presença contam histórias diferentes.'
];
const initial=()=>({title:'Conexão Criativa',organizer:'Estúdio Horizonte',venue:'Espaço das Artes',city:'Recife, PE',
  starts_at:new Date(Date.now()+7*86400000).toISOString().slice(0,10)+'T14:00',duration:120,capacity:40,cover:'encontro',certificate:true});
const brief=e=>`<p>${day(e)} · ${clock47(e)} às ${clock47(e,e.duration)} · Brasília</p>
  <p>${esc(e.venue)} · ${esc(e.city)}</p>`;
const goto=(i,label=labels[i])=>`<button class="btn navy" data-go="${i}">${label} ${icon('arrow')}</button>`;
const pdfButton=kind=>`<button class="btn outline" data-proof="${kind}">Baixar ${kind==='ticket'?'ingresso':'certificado'} em PDF ${icon('down')}</button>`;
const roster=passes=>passes.map((p,i)=>`<option value="${i}">${esc(p.name)} · ${p.code.slice(-5)} · ${p.entered?'Presente':'Reservado'}</option>`).join('');
export function simulator(main,access,reload,scanner){
  let event=initial(),blocks=suggestions(event.duration),passes=[],chosen=0,step=0,unlocked=0,denied=0;
  const proof=(kind,name,pass)=>api('admin/private/simulator',{kind,event,activities:blocks,name,code:pass?.code,entered:pass?.entered},access,kind!=='issue');
  main.innerHTML=`<section class="wrap page sim47">
    <div class="simHead47"><button class="back" id="exit47">${icon('left')} Voltar ao painel</button><button class="textBtn" id="restart47">Recomeçar ensaio</button></div>
    <p class="eyebrow">Área do cliente · Ensaio privado</p><h1>Simulador do organizador</h1>
    <nav aria-label="Etapas do simulador" class="path47"></nav>
    <div class="coach47"><button id="actor47" data-guide aria-label="Falar com Tato"></button><div><p id="hint47"></p><button data-guide class="textBtn">Pedir ajuda ao Tato</button></div></div>
    <div id="screen47" tabindex="-1"></div><p class="feedback" role="alert" id="error"></p>
    </section>`;
  const root=main.querySelector('.sim47'),q=s=>root.querySelector(s),host=q('#screen47');
  const problem=m=>{q('#error').textContent=m;if(m)q('#error').scrollIntoView({block:'nearest'});};
  const quantity=(n,one,many)=>n+' '+(n===1?one:many);
  const active=el=>root.isConnected&&el.isConnected;
  const picked=()=>passes[chosen];
  function reset(){
    scanner.stop();event=initial();blocks=suggestions(event.duration);passes=[];chosen=unlocked=denied=0;render(0);
  }
  function leave(exit){
    scanner.stop();
    if(step===3)render(3);
    const dlg=document.createElement('dialog');
    dlg.setAttribute('aria-label',exit?'Sair do simulador':'Reiniciar o ensaio');
    dlg.innerHTML=`<h2>${exit?'Sair do simulador?':'Começar de novo?'}</h2>
      <p>Os dados desta simulação serão descartados. Suas edições privadas continuam salvas.</p><div class="actions"><button class="btn outline" data-close>Continuar ensaio</button><button class="btn navy" data-confirm>${exit?'Voltar ao painel':'Recomeçar'}</button></div>`;
    root.append(dlg);dlg.onclose=()=>dlg.remove();
    dlg.querySelector('[data-confirm]').onclick=()=>{dlg.close();if(exit)reload();else reset();};dlg.showModal();
  }
  q('#exit47').onclick=()=>leave(true);q('#restart47').onclick=()=>leave(false);
  root.addEventListener('click',e=>{
    const b=e.target.closest('[data-go]');if(!b||b.disabled)return;
    const to=Number(b.dataset.go);
    if(step===0&&!passes.length&&!saveEvent())return;
    if(step===1&&!passes.length){
      readRows();
      if(to!==0&&!finishRows())return;
    }
    if(to<=unlocked)render(to);
  });
  function render(tab){
    step=tab;scanner.stop();problem('');
    q('.path47').innerHTML=labels.map((label,i)=>`<button data-go="${i}" ${i===step?'aria-current="step"':''} ${i>unlocked?'disabled':''}><span>${i+1}</span> ${label}</button>`).join('');
    q('#hint47').textContent=passes.length&&tab<2?'Você já emitiu ingressos. Para mudar os dados, recomece o ensaio.':guidance[tab];
    q('#actor47').dataset.feel=tab===5?'joy':'hello';
    q('#actor47').innerHTML=dressed({studio:{outfit:['director','tech','art','show','maestro','royal'][tab]}});
    [setup,program,register,gate,certificates,summary][tab]();
    const select=q('#person47');
    if(select){select.value=String(chosen);select.onchange=()=>{chosen=Number(select.value);render(tab);};}
    for(const b of host.querySelectorAll('[data-proof]'))b.onclick=async()=>{
      const p=picked(),kind=b.dataset.proof;
      if(!p||kind==='certificate'&&!canCertify(event,p))return;
      b.disabled=true;problem('');
      try{
        const file=await proof(kind,p.name,p);
        if(active(b))download((kind==='ticket'?'Ingresso':'Certificado')+'-SIM-'+p.code.slice(-5)+'.pdf',file,'application/pdf');
      }catch(err){if(active(b))problem(err.message);}finally{b.disabled=false;}
    };
    transition(host);host.focus({preventScroll:true});root.scrollIntoView({block:'start'});
  }
  function setup(){
    const field=(label,key,max)=>`<label>${label}<input name="${key}" value="${esc(event[key])}" required minlength="2" maxlength="${max}"></label>`;
    host.innerHTML=`<form id="make47" class="work47">
      <section class="box"><h2>Monte seu evento</h2>
        <fieldset ${passes.length?'disabled':''}>
        ${field('Nome do evento','title',90)}${field('Organização','organizer',70)}
        <label>Início no horário de Brasília<input name="starts_at" type="datetime-local" required min="2000-01-01T00:00" max="2099-12-31T23:59" value="${event.starts_at}"></label>
        <div class="pair47"><label>Duração em minutos<input name="duration" type="number" min="1" max="1440" required value="${event.duration}"></label>
          <label>Vagas<input name="capacity" type="number" min="1" max="10000" required value="${event.capacity}"></label></div>
        ${field('Local','venue',80)}${field('Cidade e UF','city',70)}
        <label class="toggle47"><input type="checkbox" name="certificate" ${event.certificate?'checked':''}> Oferecer certificado de participação</label>
        </fieldset></section>
      <section class="box"><h2>Banner do evento</h2>
        <div class="hero47"><img alt="" src="${banner(event.cover)}"><div><small>Prévia do participante</small><strong></strong><span></span></div></div>
        <fieldset class="covers47" ${passes.length?'disabled':''}><legend>Escolha uma capa pronta</legend>
        ${covers47.map(([key,title])=>`<label><input type="radio" name="cover" value="${key}" ${event.cover===key?'checked':''}><img src="${banner(key)}" alt=""><span>${title}</span></label>`).join('')}</fieldset>
        ${submit('Montar cronograma')}</section></form>`;
    const form=q('#make47'),fields=form.elements;
    const preview=()=>{
      q('.hero47 img').src=banner(fields.cover.value);q('.hero47 strong').textContent=fields.title.value;
      q('.hero47 span').textContent=fields.city.value+' · '+fields.duration.value+' min';
    };
    form.oninput=preview;preview();
    onSubmit(form,()=>{if(saveEvent()){unlocked=Math.max(unlocked,1);render(1);}});
  }
  function saveEvent(){
    if(passes.length)return true;
    const form=q('#make47');if(!form.reportValidity())return false;
    const data=Object.fromEntries(new FormData(form));
    try{
      const next=event47({...data,duration:+data.duration,capacity:+data.capacity,certificate:!!data.certificate});
      if(next.duration!==event.duration){
        if(JSON.stringify(blocks)===JSON.stringify(suggestions(event.duration)))blocks=suggestions(next.duration);
        unlocked=1;
      }
      event=next;return true;
    }catch(e){problem(e.message);return false;}
  }
  function readRows(){
    blocks=[...host.querySelectorAll('.block47')].map(row=>({title:row.querySelector('[name=activity]').value,
      minutes:Number(row.querySelector('[name=length]').value),host:row.querySelector('[name=speaker]').value}));
  }
  function finishRows(){
    try{schedule47(event,blocks);return true;}catch(e){problem(e.message);return false;}
  }
  function program(){
    host.innerHTML=`<section class="box"><div class="simHead47"><h2>Cronograma</h2><b>${clock47(event)} às ${clock47(event,event.duration)} · ${event.duration} min</b></div>
      <div id="blocks47"></div><p id="left47" role="status"></p>
      <div class="actions">${passes.length?'':`<button class="btn outline" id="newBlock47">Adicionar atividade</button>
        <button class="textBtn" id="fit47">Ajustar última duração</button>`}
        <button class="btn navy" id="open47">Abrir inscrições ${icon('arrow')}</button></div></section>`;
    const list=q('#blocks47');
    function count(){
      let start=0;
      for(const [i,label] of [...list.querySelectorAll('b')].entries()){
        const before=start;start+=Math.min(1440,Math.max(0,Math.trunc(blocks[i].minutes)||0));
        label.textContent=clock47(event,before)+' – '+clock47(event,start);
      }
      const diff=event.duration-start;
      q('#left47').textContent=diff===0?'Cronograma completo · '+start+' min':diff>0?'Faltam '+diff+' min':'Excedeu em '+(-diff)+' min';
    }
    function draw(){
      list.innerHTML=blocks.map((row,i)=>`<fieldset class="block47" ${passes.length?'disabled':''}><legend>Atividade ${i+1}</legend><b></b>
        <label>Atividade ${i+1}<input name="activity" value="${esc(row.title)}" maxlength="80" required></label>
        <label>Minutos ${i+1}<input type="number" name="length" min="1" max="1440" value="${row.minutes}" required></label>
        <label>Responsável ${i+1}<input name="speaker" maxlength="64" value="${esc(row.host)}" placeholder="Opcional"></label>
        ${passes.length?'':`<div>${[['Subir',i===0],['Descer',i===blocks.length-1],['Excluir',blocks.length===1]].map(([title,disabled],op)=>`<button aria-label="${title} atividade ${i+1}" data-move="${op}" data-index="${i}" ${disabled?'disabled':''}>${title}</button>`).join('')}</div>`}</fieldset>`).join('');
      count();
    }
    draw();
    list.oninput=()=>{problem('');readRows();count();};
    list.onclick=e=>{
      const b=e.target.closest('[data-move]');if(!b||passes.length)return;
      const i=+b.dataset.index,op=+b.dataset.move,j=i+(op===0?-1:1);
      if(op===2)blocks.splice(i,1);else [blocks[i],blocks[j]]=[blocks[j],blocks[i]];
      draw();list.children[Math.min(blocks.length-1,op===2?i:j)].querySelector('input').focus();
    };
    if(!passes.length){
      q('#newBlock47').onclick=()=>{
        if(blocks.length>=48)return problem('Limite de 48 atividades.');
        const left=event.duration-blocks.reduce((n,b)=>n+b.minutes,0);
        blocks.push({title:'',minutes:left>0?left:10,host:''});draw();list.lastElementChild.querySelector('input').focus();
      };
      q('#fit47').onclick=()=>{
        const rest=event.duration-blocks.slice(0,-1).reduce((n,b)=>n+b.minutes,0);
        if(rest<1||rest>1440)return problem('Ajuste as atividades anteriores para deixar pelo menos um minuto livre.');
        blocks.at(-1).minutes=rest;problem('');draw();
      };
    }
    q('#open47').onclick=()=>{readRows();if(finishRows()){unlocked=Math.max(2,unlocked);render(2);}};
  }
  function people(){return `<label>Participante do ensaio<select id="person47">${roster(passes)}</select></label>`;}
  function register(){
    const p=picked();
    host.innerHTML=`<div class="work47"><section class="box"><div class="hero47"><img src="${banner(event.cover)}" alt=""><div><small>${esc(event.organizer)}</small><strong>${esc(event.title)}</strong></div></div>
      ${brief(event)}<p>${passes.length} de ${event.capacity} vagas · ${event.certificate?'Com certificado':'Sem certificado'}</p>
      <details><summary>Ver programação</summary>${schedule47(event,blocks).map(b=>`<p><b>${clock47(event,b.start)} – ${clock47(event,b.end)}</b> · ${esc(b.title)} ${esc(b.host)}</p>`).join('')}</details>
      ${passes.length<event.capacity?`<form><label>Nome do participante<input name="name" value="${p?'':'Lia Exemplo'}" minlength="2" maxlength="70" required></label>${submit('Gerar ingresso')}</form>`:'<b>Turma completa</b>'}</section>
      <section class="box">${p?`${people()}<div class="sample47 foil46"><b>BatataCore · Simulação</b><h2>${esc(p.name)}</h2>
        <p>${esc(event.title)}</p><img width="440" height="440" alt="QR do ingresso simulado" src="${p.qr}"><code>${p.code}</code></div>
        <p>Apresente este QR na entrada. Ele só funciona nesta sessão, uma vez por pessoa inscrita.</p>
        <div class="actions">${pdfButton('ticket')}<a href="${p.qr}" download="QR-Ensaio.png" class="textBtn">Salvar QR em PNG</a>${goto(3,'Ir ao scanner')}</div>`:
        `<h2>Como funciona o ingresso?</h2><p>Preencha o nome para gerar o PDF e um QR individual. O scanner consegue ler a imagem nesta tela, sem câmera.</p><p>Depois de ler o QR, você confere o nome e decide se libera a entrada.</p>`}</section></div>`;
    const form=q('form');
    if(form)onSubmit(form,async v=>{
      const result=await proof('issue',participant47(v.name));
      if(!active(form))return;
      reserve47(event,passes,result);chosen=passes.length-1;unlocked=5;render(2);
      const ticket=q('.sample47');
      ticket.scrollIntoView({block:'center',behavior:'instant'});burst(ticket);
    });
  }
  function gate(){
    const p=picked();
    host.innerHTML=`<div class="work47"><section class="box"><h2>Scanner de QR Code</h2>${people()}
      <div class="scan47"><img width="440" height="440" alt="QR para leitura de teste" src="${p.qr}"><video playsinline muted hidden></video></div>
      <div class="actions"><button class="btn navy" id="probe47">${icon('qr')} Ler QR deste ingresso</button>
        <button class="textBtn" id="camera47">Usar câmera</button></div>
      <div id="photo47"></div>
      <form><label>Código manual<input name="code" maxlength="64" placeholder="SIM-…" required autocomplete="off"></label>${submit('Verificar código')}</form></section>
      <section class="box"><h2>Controle de entrada</h2><p id="counter47"></p><div role="status" id="result47"></div>
      <p>Leia a imagem de teste, use uma captura do QR ou aponte a câmera para outro monitor. A leitura não libera a entrada automaticamente.</p>
      <div class="actions">${goto(2,'Ver ingressos')}${goto(4)}</div></section></div>`;
    const result=q('#result47'),video=q('video'),button=q('#camera47');
    const counter=()=>{q('#counter47').textContent='Presenças · '+passes.filter(t=>t.entered).length+' de '+passes.length+' · '+quantity(denied,'bloqueio','bloqueios');};
    const stop=()=>{scanner.stop();video.hidden=true;video.srcObject=null;q('.scan47 img').hidden=false;button.textContent='Usar câmera';};
    let generation=0;
    const clear=()=>{generation++;stop();result.className='';result.textContent='Aguardando leitura.';problem('');};
    counter();clear();
    function show(code){
      if(!active(result))return;
      clear();
      try{
        const person=inspect47(passes,code);
        chosen=passes.indexOf(person);q('#person47').value=String(chosen);
        q('.scan47 img').src=person.qr;
        result.className='valid47';
        result.innerHTML=`<b>Ingresso válido no ensaio</b><h3>${esc(person.name)}</h3><p>${esc(event.title)}</p><code>${person.code}</code>
          <div class="actions"><button class="btn navy" id="admit47">Confirmar entrada</button><button class="textBtn" id="decline47">Cancelar leitura</button></div>`;
        q('#decline47').onclick=clear;
        q('#admit47').onclick=()=>{
          try{
            admit47(passes,person.code);counter();
            q('#person47').innerHTML=roster(passes);q('#person47').value=String(chosen);
            result.innerHTML=`<h3>Entrada liberada</h3><p>${esc(person.name)} · Presença confirmada.</p>
              <button class="textBtn" id="repeat47">Testar entrada repetida</button>`;
            q('#repeat47').onclick=()=>q('#probe47').click();
            burst(result);q('#actor47').dataset.feel='joy';
          }catch(e){reject(e.message);}
        };
      }catch(e){reject(e.message);}
      result.scrollIntoView({block:'nearest'});
    }
    function reject(message){
      denied++;counter();q('#actor47').dataset.feel='doubt';
      result.className='denied47';result.textContent=message;
    }
    q('#probe47').onclick=async()=>{
      clear();const n=generation;
      try{
        const image=q('.scan47 img');await image.decode();
        const value=await readImage(image,scanner.preload,'SIM');
        if(n===generation)show(value);
      }catch(e){if(active(result)&&n===generation)reject(e.message);}
    };
    button.onclick=async()=>{
      const running=!video.hidden;clear();if(running)return;
      const n=generation;button.disabled=true;
      try{
        if(!navigator.mediaDevices?.getUserMedia)throw Error();
        await scanner.start(video,code=>{if(n===generation)show(code);});
        if(!active(video))return;
        if(n!==generation){stop();return;}
        q('.scan47 img').hidden=true;button.textContent='Parar câmera';
      }catch{if(active(video)){stop();problem('Câmera indisponível. Leia o QR deste ingresso, uma imagem ou digite o código.');}}
      finally{button.disabled=false;}
    };
    photoReader(q('#photo47'),scanner,'SIM',show,clear);
    onSubmit(q('form'),v=>show(v.code));
    q('form input').oninput=clear;
  }
  function certificates(){
    const p=picked();
    host.innerHTML=`<div class="work47"><section class="box"><h2>Certificados</h2>${people()}
      ${!event.certificate?'<p>Emissão desativada na criação. A presença fica no resumo. Para testar a emissão, recomece com a opção de certificado marcada.</p>':
        canCertify(event,p)?`<p>Presença confirmada. O PDF mostra nome, organização, evento, cidade, data e carga horária. O modelo não tem validade externa.</p>${pdfButton('certificate')}`:
        '<p>O certificado só é liberado depois da entrada. Abra o scanner para ler e confirmar o ingresso.</p>'}
      <div class="actions">${goto(3,'Voltar ao scanner')}${goto(5,'Ver resultado')}</div></section>
      <article class="box diploma47"><img src="/assets/marca-estatica.svg" alt="BatataCore">
      ${canCertify(event,p)?`<p>Certificado de participação</p><h2>${esc(p.name)}</h2><p>${esc(event.title)}</p>
        <b>${day(event)} · ${event.duration} minutos</b><p>${esc(event.organizer)} · ${esc(event.city)}</p>`:
        `<h2>${event.certificate?'Aguardando presença':'Somente lista de presença'}</h2><p>${esc(event.title)}</p>`}
      <small>Simulação · Sem validade externa</small></article></div>`;
  }
  function summary(){
    const present=passes.filter(p=>p.entered).length;
    host.innerHTML=`<section class="box"><h2>${esc(event.title)}</h2>${brief(event)}
      <div class="totals40">${[['Inscrições',passes.length],['Presenças',present],['Bloqueios',denied],['Certificados liberados',event.certificate?present:0]].map(([label,n])=>`<div><strong>${n}</strong>${label}</div>`).join('')}</div>
      <p>Ocupação · ${Math.round(100*passes.length/event.capacity)}% das vagas reservadas</p>
      <progress max="${event.capacity}" value="${passes.length}" aria-label="Vagas reservadas"></progress>
      <p>Comparecimento · ${Math.round(100*present/passes.length)}% dos inscritos</p>
      <progress max="${passes.length}" value="${present}" aria-label="Comparecimento"></progress>
      <h3>Lista do ensaio</h3>
      ${passes.map(p=>`<p>${esc(p.name)} · ${p.code.slice(-5)} · ${p.entered?'Presente':'Sem entrada'}</p>`).join('')}
      <div class="actions">${goto(2,'Ver inscrições')}${goto(3,'Abrir scanner')}<button class="textBtn" id="end47">Encerrar simulação</button></div></section>`;
    q('#end47').onclick=()=>leave(true);
  }
  root.addEventListener('focusin',e=>{if(e.target.closest('.coach47')&&step===3&&!q('video').hidden)q('#camera47').click();});
  render(0);
}
