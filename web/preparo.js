import {taskCard} from './roteiro.js';
import {api,esc,icon,label,onSubmit,submit,date,hour} from './ui.js';
import {required,mailLoad} from '../src/core/eventos/piloto.js';
import {rehearse} from './ensaio.js';
import {startRoom} from './sala.js';
import {editEvent} from './editor.js';
import {money} from '../src/core/planos/precos.js';

const when=d=>d.starts_at?date(d.starts_at)+' · '+hour(d.starts_at)+' (Brasília)':'Data a definir';
const where=d=>esc([d.venue,d.city].filter(Boolean).join(' · ')||'Local a definir');
const template={title:'Oficina criativa',category:'Oficina',duration:90,city:'',venue:'',cover:'design',
  certificate:true,description:'Um encontro prático para experimentar materiais e criar um cartaz em grupo.',
  capacity:30,ticket_types:[{name:'Turma única',capacity:30,columns:6,sector:'Salão',accent:'oceano',gate:'Entrada principal'}]};

function script(d){
  const at=(offset,fallback)=>{
    if(!d.starts_at)return fallback;
    const t=new Date(Date.parse(d.starts_at)+offset*60000);
    return date(t,{day:'2-digit',month:'short'})+' · '+hour(t);
  };
  return `<article class="box brief38"><p class="eyebrow">BatataCore · Uso interno</p>
    <h2>Roteiro da equipe</h2><p>${esc(d.title)} · ${when(d)} · ${where(d)}</p>
    <ol>${[
      [at(-1440,'Na véspera'),'Conferir a lista na área privada, escalas, sinalização, rota acessível e contato de suporte.'],
      [at(-45,'45 min antes'),'Testar internet, bateria, câmera e acesso da recepção. Manter um aparelho reserva.'],
      [at(-15,'15 min antes'),'Abrir recepção. Validar o QR ou digitar o código. Encaminhar duplicidades à pessoa responsável.'],
      [at(0,'Início'),'Conferir lotação. Em caso de queda, usar um único ponto de controle e anotar apenas as exceções necessárias em local protegido.'],
      [at(d.duration,'Encerramento'),'Conciliar entradas pendentes e destruir anotações temporárias. '+(d.certificate?'Conferir os certificados. ':'')+'Reunir a equipe e registrar aprendizados.']
    ].map(([time,line])=>`<li><strong>${time}</strong> ${line}</li>`).join('')}</ol>
    <button id="print38" class="textBtn">Imprimir roteiro</button></article>`;
}
function capacity(d){
  return `<section class="box"><h2>Volume de e-mail</h2>
    <p>Pior dia previsto, com ${d.capacity} ingressos enviados. Ajuste as demais mensagens da mesma conta no período de 24 horas.</p>
    <div class="fieldPair">${label('Códigos e reenvios','codes','type="number" min="0" max="100000" value="10"')}
    ${label('Lembretes','reminders','type="number" min="0" max="100000" value="0"')}</div>
    ${label('Outros envios','other','type="number" min="0" max="100000" value="0"')}
    <p id="volume38" role="status"></p><p>Referência de planejamento para a conta pessoal do Google Apps Script. Confira a cota disponível antes de abrir.</p></section>`;
}

export function preparation(main,demo,access,reload,actor,color,scanner){
  const call=(path='',body,binary)=>api('admin/drafts'+path,body,access,binary);
  const find=sel=>main.querySelector(sel);
  async function safe(work,button){
    const node=main.firstElementChild;
    if(button)button.disabled=true;
    try{await work(node);}
    catch(e){if(node.isConnected)find('#error').textContent=e.message;}
    finally{if(button)button.disabled=false;}
  }
  function page(content,back,caption='Voltar ao painel'){
    main.innerHTML=`<section class="wrap page prep38"><button class="back">${icon('left')} ${caption}</button>
      ${content}<p role="alert" class="feedback" id="error"></p></section>`;
    find('.back').onclick=back;
    main.focus();window.scrollTo(0,0);
  }
  function edit(item){
    editEvent(main,demo,item,access,()=>item?.id?room(item.id):list(),color,actor.pix,{saved:room});
  }
  function copy(id,source,button){
    return safe(async node=>{
      const result=await call('/'+id+'/copy',{source});
      if(node.isConnected)await room(result.id);
    },button);
  }
  function list(){
    return safe(async node=>{
      const rows=await call();
      if(!node.isConnected)return;
      page(`<p class="eyebrow">Só para a equipe</p><h1>Rascunhos privados</h1>
        <p>Monte uma edição do zero ou use a oficina de 30 vagas como ponto de partida. As cópias mantêm a arte e os lotes, sem datas, cupons ou participantes.</p>
        <div class="actions"><button id="blank38" class="btn navy">Novo rascunho</button><button id="seed38" class="btn outline">Usar modelo de oficina</button></div>
        <div class="adminList">${rows.map(r=>`<article class="box">
          <p class="eyebrow">${r.event_id?'Publicado':r.archived?'Arquivado':r.rehearsed_at?'Ensaio realizado':'Em preparo'} · Revisão ${r.revision}</p>
          <h2>${esc(r.details.title)}</h2><p>${when(r.details)} · ${r.details.capacity} vagas</p>
          <div class="actions">${r.event_id?'':`<button class="textBtn" data-open="${r.id}">${r.archived?'Ver arquivo':'Preparar edição'} ${icon('arrow')}</button>`}
          <button class="textBtn" data-clone="${r.id}">Duplicar</button></div></article>`).join('')||'<p>Você ainda não tem rascunhos.</p>'}</div>`,reload);
      find('#blank38').onclick=()=>edit();
      find('#seed38').onclick=()=>edit(template);
      for(const b of main.querySelectorAll('[data-open]'))b.onclick=()=>room(b.dataset.open);
      for(const b of main.querySelectorAll('[data-clone]'))b.onclick=()=>copy(b.dataset.clone,'draft',b);
    });
  }
  function room(id,message=''){
    return safe(async node=>{
      const base='/'+id,r=await call(base);
      if(!node.isConnected)return;
      if(r.event_id)return list();
      const d=r.details,items=required(d);
      const complete=d.starts_at&&d.city&&d.venue&&d.description&&Date.parse(d.starts_at)>Date.now();
      const total=items.length+2,n=items.filter(([k])=>r.checks.includes(k)).length+Number(!!r.rehearsed_at)+Number(!!complete);
      const allow=actor.phase==='live'&&actor.role==='admin';
      const paid=d.ticket_types.some(t=>t.price);
      const ready=allow&&n===total&&(!paid||actor.pix);
      const revise=async(action,extra={})=>{
        const current=main.firstElementChild;
        await call(base+'/prepare',{revision:r.revision,action,...extra});
        if(!current.isConnected)return;
        if(action==='archive')return list();
        await room(id,action==='rehearse'?'Ensaio registrado.':'Preparação atualizada.');
      };
      page(`<p class="eyebrow">${r.archived?'Arquivo':'Rascunho privado'} · Revisão ${r.revision}</p><h1>${esc(d.title)}</h1>
        <p>${when(d)} · ${where(d)} · ${d.duration} min · ${d.capacity} vagas</p>
        <p role="status">${esc(message)}</p>${actor.owner?taskCard(r):''}
        <div class="actions">${r.archived?'':`<button id="change38" class="btn outline">Editar rascunho</button>
        ${actor.owner&&complete?'<button id="open39" class="btn navy">Abrir edição privada</button>':''}
        <button class="btn outline" id="run38">Ensaiar a entrada ${icon('play')}</button>
        `}
        <button id="file38" class="textBtn">${r.archived?'Restaurar':'Arquivar'}</button></div>
        ${r.archived?'':`<div class="cols38">
          <div><form class="box" id="checks38"><h2>Preparação · ${n} de ${total}</h2>
          <progress value="${n}" max="${total}" aria-label="Preparação concluída"></progress>
          <p>${complete?(actor.owner?'Dados preenchidos. A edição privada usa uma cópia desta revisão, sem alterar a agenda.':'Dados preenchidos.'):'Complete a descrição, o endereço, a cidade e a data futura para abrir a edição.'}
          ${r.rehearsed_at?'Ensaio registrado em '+date(r.rehearsed_at)+'.':'Ensaio pendente.'}</p>
          ${items.map(([key,name])=>`<label class="consent"><input type="checkbox" name="${key}" ${r.checks.includes(key)?'checked':''}><span>${name}</span></label>`).join('')}
          ${submit('Salvar lista')}</form>
          <section class="box"><h2>Conferência do ingresso</h2>
            ${d.ticket_types.map(t=>`<p>${esc(t.name)} · ${t.capacity} vagas · ${t.price?money(t.price):'Grátis'}</p>`).join('')}
            ${d.starts_at&&d.city&&d.venue?`<label class="filter38">Modalidade de teste<select id="proofLot41">${d.ticket_types.map((t,i)=>`<option value="${i}">${esc(t.name)}</option>`).join('')}</select></label>
            <div class="actions"><button class="textBtn" id="pdf38" data-proof="ticket">Baixar ingresso de teste em PDF</button>
            ${d.certificate?'<button class="textBtn" data-proof="certificate">Baixar certificado de teste em PDF</button>':''}</div>
            <small>Os PDFs usam dados fictícios e QR sem validade.</small>`:'<p>Preencha data, cidade e local para baixar o PDF de teste.</p>'}
            <p>${allow?(paid&&!actor.pix?'Falta habilitar o recebedor Pix.':ready?'A edição está pronta para revisão final.':'Conclua os preparativos antes de publicar.'):actor.phase==='live'?'Somente a administração pode publicar.':'Publicação bloqueada durante o pré-lançamento.'}</p>
            ${ready?`<form id="release38">${label('Digite o título completo para publicar','title')}
              <label class="consent"><input type="checkbox" name="confirm" required> Confirmo a abertura das inscrições públicas.</label>${submit('Publicar na agenda')}</form>`:''}
          </section></div>
          <div>${script(d)}${capacity(d)}</div></div>`}`,list,'Rascunhos privados');
      find('#file38').onclick=({currentTarget:b})=>safe(()=>revise(r.archived?'restore':'archive'),b);
      if(r.archived)return;
      const data={...d,id,revision:r.revision,has_banner:r.has_banner,bannerUrl:r.bannerUrl};
      find('#change38').onclick=()=>edit(data);
      if(find('#open39'))find('#open39').onclick=({currentTarget:b})=>startRoom(main,access,r,()=>room(id),scanner,b);
      find('#run38').onclick=()=>rehearse(main,data,steps=>revise('rehearse',{steps}),()=>room(id));
      if(find('#advice41'))find('#advice41').onclick=()=>{
        const step=find('[data-step]').dataset.step;
        if(step==='edit')return find('#change38').click();
        if(step==='run')return find('#run38').click();
        const target=step==='checks'?find('#checks38 input:not(:checked)'):find('#open39');
        if(target){target.focus({preventScroll:true});target.scrollIntoView({block:'center'});}
      };
      for(const b of main.querySelectorAll('[data-proof]'))b.onclick=()=>safe(async()=>{
        const file=await call(base+'/proof',{kind:b.dataset.proof,index:+find('#proofLot41').value},true);
        if(!b.isConnected)return;
        const link=document.createElement('a');
        link.href=URL.createObjectURL(file);link.download=b.dataset.proof==='ticket'?'Ensaio-BatataCore.pdf':'Certificado-Ensaio.pdf';link.click();
        setTimeout(()=>URL.revokeObjectURL(link.href),60000);
      },b);
      find('#print38').onclick=()=>window.print();
      onSubmit(find('#checks38'),values=>revise('check',{checks:Object.keys(values)}));
      if(ready)onSubmit(find('#release38'),async({title},form)=>{
        await call(base+'/release',{revision:r.revision,title,confirm:true});
        if(form.isConnected)await reload();
      });
      const fields=['codes','reminders','other'].map(k=>find('[name="'+k+'"]'));
      function update(){
        const count=mailLoad(d.capacity,...fields.map(f=>Number(f.value)));
        find('#volume38').textContent=fields.every(f=>f.validity.valid)?
          count+' de 100 destinatários estimados. '+(count>100?'Excede a referência. Reduza o lote ou revise o serviço de envio.':'Folga estimada de '+(100-count)+'.'):'Confira as quantidades.';
      }
      for(const field of fields)field.oninput=update;
      update();
    });
  }
  return {list,copy,edit,room};
}
