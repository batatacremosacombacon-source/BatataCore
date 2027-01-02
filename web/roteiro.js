import {tato,dressed} from './tato.js';
import {esc,icon} from './ui.js';
import {required} from '../src/core/eventos/piloto.js';
import {money} from '../src/core/planos/precos.js';

const styles={
  workshop:['Oficina','design','uva','studio','grid',90,30,true],
  talk:['Palestra','conexao','oceano','classic','plain',60,80,true],
  culture:['Encontro cultural','comunidade','cereja','poster','rays',120,100,false],
  meetup:['Encontro de comunidade','encontro','bosque','studio','grid',90,40,false]
};
export function guidedDraft(v){
  const [category,cover,theme,style,motif]=styles[v.genre];
  const title=v.title.trim(),capacity=Number(v.capacity),price=Math.round(Number(v.value)*100);
  const columns=Number(v.columns),template=style==='poster'?'festival':style==='studio'?'atlas':'classic';
  return {title,category,theme,cover,city:v.city.trim(),venue:v.venue.trim(),duration:Number(v.duration),
    starts_at:v.start?new Date(v.start+'-03:00').toISOString():null,certificate:v.proof==='on',
    capacity,description:v.about.trim(),page:{style,program:'Início | Recepção e boas-vindas\nAtividade | '+title+'\nFinal | Encerramento'},
    studio:{monogram:title.split(/\s+/).map(s=>s[0]).join('').toUpperCase().slice(0,3),motif,ticket:template,certificate:template},
    ticket_types:[{name:'Geral',capacity,price,columns,sector:columns?'Plateia':'',gate:'Entrada principal'}]};
}
export function nextTask(r,now=Date.now()){
  const d=r.details;
  if(r.archived||r.event_id)return null;
  const missing=[!d.description&&'descrição',!d.venue&&'local',!d.city&&'cidade',!(Date.parse(d.starts_at)>now)&&'data futura'].filter(Boolean);
  if(missing.length)return {task:'Complete '+missing.join(', ')+'.',action:'edit',label:'Editar rascunho'};
  const left=required(d).filter(([key])=>!r.checks.includes(key));
  if(left.length)return {task:'Confira o próximo item da lista. '+left[0][1]+'.',action:'checks',label:'Ver lista'};
  if(!r.rehearsed_at)return {task:'A lista está pronta. Agora ensaie a entrada e teste uma leitura duplicada.',action:'run',label:'Ensaiar a entrada'};
  return {task:'Preparação concluída. Você já pode testar a edição privada.',action:'ready',label:'Ver opções da edição'};
}
export function guidedCreator(main,edit,back){
  main.innerHTML=`<section class="page wrap creator41">
    <button class="back">${icon('left')} Voltar ao painel</button>
    <div class="lead41"><div>${tato}</div><div><p class="eyebrow">Criar com Tato</p>
    <h1>Vamos montar seu evento?</h1><p id="prompt41" role="status"></p></div></div>
    <progress value="1" max="3" aria-label="Etapa da criação"></progress>
    <form class="box" id="wizard41">
    <fieldset><legend>1 · O encontro</legend><label>Formato<select name="genre">${Object.entries(styles).map(([k,[name]])=>`<option value="${k}">${name}</option>`).join('')}</select></label>
      <label>Nome do evento<input name="title" required minlength="3" maxlength="90" placeholder="Ex. Clube de cerâmica"></label>
      <label>Sobre a atividade<textarea rows="3" name="about" minlength="15" maxlength="1500" placeholder="O que as pessoas vão fazer ou aprender?"></textarea></label>
    </fieldset>
    <fieldset hidden><legend>2 · Quando e onde</legend>
      <div class="fieldPair"><label>Início em Brasília<input type="datetime-local" name="start"></label>
      <label>Duração em minutos<input type="number" name="duration" min="1" max="1440" required></label></div>
      <label>Cidade e estado<input name="city" minlength="2" maxlength="100"></label>
      <label>Espaço e endereço<input name="venue" minlength="2" maxlength="100"></label>
    </fieldset>
    <fieldset hidden><legend>3 · Ingressos</legend>
      <div class="fieldPair"><label>Vagas<input type="number" name="capacity" min="1" max="100000" required></label>
      <label>Preço em reais<input type="number" name="value" min="0" max="100000" step=".01" value="0" required></label></div>
      <label>Assentos<select name="columns"><option value="0">Entrada livre</option>${[4,6,8,10,12].map(n=>`<option value="${n}">${n} por fileira</option>`).join('')}</select></label>
      <label class="consent"><input name="proof" type="checkbox"> Emitir certificado após a entrada</label>
      <p id="quote41"></p><p>Vou preparar uma página com cores, capa, programação e documentos. Você pode alterar tudo antes de salvar o rascunho.</p>
    </fieldset>
    <div class="actions"><button type="button" class="textBtn" id="before41">Anterior</button>
    <button class="btn navy" type="submit">Continuar</button></div></form></section>`;
  const form=main.querySelector('form'),f=form.elements,steps=Array.from(form.querySelectorAll('fieldset'));
  const button=form.querySelector('[type=submit]'),prev=form.querySelector('#before41');
  let page=0;
  main.querySelector('.back').onclick=back;
  const suggest=()=>{
    const s=styles[f.genre.value];
    f.duration.value=s[5];f.capacity.value=s[6];f.proof.checked=s[7];f.columns.value=s[7]?'6':'0';
  };
  function estimate(){
    const cost=Math.round(+f.value.value*100);
    form.querySelector('#quote41').textContent=cost?'Com lotação máxima, a receita bruta simulada é '+money(cost*Number(f.capacity.value))+'.':'A entrada será gratuita. A fila começa quando as vagas esgotam.';
  }
  function show(){
    steps.forEach((node,i)=>{node.hidden=node.disabled=i!==page;});
    prev.hidden=!page;
    main.querySelector('progress').value=page+1;
    const genre=styles[f.genre.value][0].toLowerCase();
    const guide=main.querySelector('.lead41>div');
    guide.innerHTML=dressed({cover:styles[f.genre.value][1]});
    guide.dataset.feel=['hello','doubt','joy'][page];
    main.querySelector('#prompt41').textContent=[
      'Conte o que está imaginando. Vou sugerir duração, vagas e um estilo para os documentos.',
      'Para '+genre+', sugiro '+styles[f.genre.value][5]+' minutos. Se ainda não souber a data ou o local, complete depois.',
      'Comecei com '+styles[f.genre.value][6]+' vagas. Ajuste a turma e escolha se quer lugares marcados.'
    ][page];
    button.textContent=page===2?'Revisar no editor':'Continuar';
    estimate();steps[page].querySelector('input,select').focus({preventScroll:true});window.scrollTo(0,0);
  }
  f.genre.onchange=()=>{suggest();const guide=main.querySelector('.lead41>div');guide.innerHTML=dressed({cover:styles[f.genre.value][1]});};
  form.oninput=estimate;
  form.addEventListener('invalid',()=>{main.querySelector('.lead41>div').dataset.feel='doubt';},true);
  prev.onclick=()=>{page--;show();};
  form.onsubmit=e=>{
    e.preventDefault();
    f.title.setCustomValidity(f.title.value.trim().length<3?'Use pelo menos três caracteres.':'');
    if(page===0&&!f.title.reportValidity())return;
    if(page<2){page++;show();return;}
    steps.forEach(n=>{n.disabled=false;});
    edit(guidedDraft(Object.fromEntries(new FormData(form))));
  };
  f.title.oninput=()=>f.title.setCustomValidity('');
  suggest();show();
}

export function taskCard(row){
  const item=nextTask(row);
  if(!item)return '';
  return `<div class="task41" data-step="${item.action}"><div>${tato}</div>
    <div><p class="eyebrow">Tato · Próxima etapa</p><p id="task41">${esc(item.task)}</p>
    <button id="advice41" class="textBtn">${item.label} ${icon('arrow')}</button></div></div>`;
}
