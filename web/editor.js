import {$,all,esc,icon,label,notice,submit,onSubmit,api,date,hour} from './ui.js';
import {themes,types,coverUrl} from './evento.js';

const images={comunidade:'Festival',encontro:'Encontro',producao:'Recepção',cafe:'Tecnologia',design:'Criatividade',conexao:'Palestra'};

export async function prepare(file,fit=false){
  if(!['image/jpeg','image/webp','image/png'].includes(file.type)||file.size>6*1024*1024)
    throw Error('Escolha um JPG, PNG ou WebP de até 6 MB.');
  const bitmap=await createImageBitmap(file).catch(()=>null);
  if(!bitmap)throw Error('Não foi possível ler a imagem.');
  try{
    const {width:w,height:h}=bitmap;
    if(w<320||h<180)throw Error('Use uma imagem com pelo menos 320 × 180 pixels.');
    const width=Math.min(w,h*16/9),height=width*9/16;
    const canvas=document.createElement('canvas');
    const ctx=canvas.getContext('2d');
    for(const size of [1280,960,640]){
      canvas.width=size;canvas.height=size*9/16;
      ctx.fillStyle='#fff';ctx.fillRect(0,0,size,canvas.height);
      if(fit){
        const scale=Math.min(size/w,canvas.height/h);
        ctx.drawImage(bitmap,(size-w*scale)/2,(canvas.height-h*scale)/2,w*scale,h*scale);
      }else ctx.drawImage(bitmap,(w-width)/2,(h-height)/2,width,height,0,0,size,canvas.height);
      const data=canvas.toDataURL('image/jpeg',.87);
      if(data.length<=800000)return data;
    }
    throw Error('Use uma imagem menor.');
  }finally{bitmap.close();}
}

export function editEvent(main,demo,e,access,reload,brandColor){
  let custom=e?.has_banner,upload,busy=false;
  main.innerHTML=`<section class="wrap page editor"><button class="back">${icon('left')} Voltar ao painel</button>
    <h1>${e?'Editar evento':'Novo evento'}</h1>${notice(demo)}
    <div class="editorGrid">
      <form id="compose">
        <section class="box"><p class="eyebrow">01 · Informações</p><h2>Seu evento</h2>
          ${label('Título','title','maxlength="90" minlength="3" placeholder="Ex. Festival do Parque"')}
          ${label('Categoria','category','maxlength="40" minlength="2" placeholder="Ex. Festival"')}
          <div class="fieldPair">${label('Início em Brasília','startsAt','type="datetime-local"')}
          ${label('Duração em minutos','duration','type="number" min="1" max="1440" value="90"')}</div>
          ${label('Cidade e estado','city','minlength="2" maxlength="100"')}
          ${label('Local e endereço','venue','minlength="2" maxlength="100"')}
          <label>Descrição<textarea name="description" required minlength="15" maxlength="1500" placeholder="Conte o que vai acontecer, para quem é e o que levar."></textarea></label>
          <label class="consent"><input type="checkbox" name="certificate"> Certificado após check-in</label>
        </section>
        <section class="box"><p class="eyebrow">02 · Identidade visual</p><h2>A cara do encontro</h2>
          <fieldset class="swatches"><legend>Cor da página e do ingresso</legend>
          ${Object.entries(themes).map(([key,title])=>`<label class="palette ${key}"><input type="radio" name="theme" value="${key}" ${(e?.theme||brandColor||'solar')===key?'checked':''}><span>${title}</span></label>`).join('')}</fieldset>
          <label>Imagem da coleção<select name="cover">${Object.entries(images).map(([key,name])=>`<option value="${key}">${name}</option>`).join('')}</select></label>
          <label class="fileArea">Enviar banner personalizado<input id="art" type="file" accept="image/png,image/jpeg,image/webp">
          <span>JPG, PNG ou WebP de até 6 MB. A capa tem proporção 16:9.</span></label>
          <label>Enquadramento da nova imagem<select id="fit">
            <option value="crop">Preencher a capa pelo centro</option>
            <option value="fit">Mostrar a imagem inteira em fundo branco</option>
          </select></label>
          <button type="button" class="textBtn" id="restoreArt" hidden>Usar imagem da coleção</button>
          <p id="artState" role="status"></p>
        </section>
        <section class="box"><p class="eyebrow">03 · Inscrições gratuitas</p><h2>Modalidades de ingresso</h2>
          <p>Cada modalidade tem vagas e fila próprias. Cada pessoa escolhe uma opção por evento.</p>
          ${e?'<p>Preserve os nomes das modalidades que já têm inscrições ativas.</p>':''}
          <div id="classes"></div>
          <button type="button" id="more" class="textBtn">+ Adicionar modalidade</button>
          <p id="total" role="status"></p>
        </section>
        <p>${e?'Ao salvar, a agenda será atualizada e os inscritos receberão um aviso.':'Ao publicar, o evento ficará disponível na agenda e as inscrições serão abertas.'}</p>
        <button type="button" id="peek" class="textBtn">Conferir prévia ${icon('down')}</button>
        ${submit(e?'Salvar alterações':'Publicar na agenda')}
      </form>
      <aside class="proof" tabindex="-1" aria-label="Prévia privada">
        <p class="eyebrow">Prévia privada</p>
        <div class="box" id="proofCard"><img alt=""><div>
          <p id="mockWhen"></p><h2></h2><p id="mockPlace"></p>
          <div id="mockTypes"></div><strong>Inscrição gratuita</strong>
        </div></div>
        <button type="button" id="resume" class="textBtn">Voltar ao formulário</button>
      </aside>
    </div><p role="alert" id="error" class="feedback"></p></section>`;
  const form=$('#compose'),fields=form.elements,card=$('#proofCard');
  $('.back').onclick=reload;
  $('#peek').onclick=()=>$('.proof').focus();
  $('#resume').onclick=()=>form.querySelector('[type=submit]').focus();
  if(e){
    for(const key of ['title','category','duration','city','venue','description','cover'])fields[key].value=e[key];
    fields.certificate.checked=e.certificate;
    fields.startsAt.value=new Date(Date.parse(e.starts_at)-10800000).toISOString().slice(0,16);
  }
  function readTypes(){
    return all('.tier').map(row=>({
      name:row.querySelector('.kind').value.trim(),capacity:+row.querySelector('.seats').value,
      detail:row.querySelector('.detail').value.trim()
    }));
  }
  function draw(){
    const entries=readTypes();
    const total=entries.reduce((a,t)=>a+t.capacity,0);
    $('#total').textContent=total+(total===1?' vaga no total':' vagas no total');
    $('#more').hidden=entries.length>=6;
    all('.tier').forEach((row,i)=>{
      row.querySelector('legend').textContent='Modalidade '+(i+1);
      row.querySelector('button').hidden=entries.length===1;
    });
    card.className='box palette '+fields.theme.value;
    card.querySelector('h2').textContent=fields.title.value||'Título do evento';
    const start=fields.startsAt.value;
    $('#mockWhen').textContent=(fields.category.value||'Categoria')+' · '+(start?date(start+':00-03:00')+' às '+hour(start+':00-03:00'):'Data a definir');
    $('#mockPlace').textContent=[fields.venue.value,fields.city.value].filter(Boolean).join(' · ')||'Local a definir';
    $('#mockTypes').innerHTML=entries.map(t=>`<p><b>${esc(t.name||'Ingresso')}</b> · ${t.capacity} ${t.capacity===1?'vaga':'vagas'}</p>`).join('');
    const url=custom?(upload||coverUrl(e)):coverUrl({media:'padrao',cover:fields.cover.value});
    const img=card.querySelector('img');
    if(img.getAttribute('src')!==url)img.src=url;
    $('#restoreArt').hidden=!custom;
  }
  function add(t){
    const row=document.createElement('fieldset');
    row.className='tier';
    row.innerHTML=`<legend></legend><div class="tierRow">
      <label>Nome<input class="kind" required maxlength="32" placeholder="Ex. Estudante" value="${esc(t?.name)}"></label>
      <label>Vagas<input type="number" class="seats" required min="1" max="100000" value="${t?.capacity??10}"></label></div>
      <label>Detalhes opcionais<input class="detail" maxlength="120" value="${esc(t?.detail)}" placeholder="Ex. Apresente a carteirinha na entrada"></label>
      <button type="button" class="textBtn">Remover modalidade</button>`;
    $('#classes').append(row);
    row.querySelector('button').onclick=()=>{row.remove();draw();$('#more').focus();};
    if(!t)row.querySelector('input').focus();
  }
  (e?types(e):[{name:'Geral',capacity:50}]).forEach(add);
  $('#more').onclick=()=>{if(readTypes().length<6)add();draw();};
  form.oninput=draw;
  function restore(){
    custom=false;upload=null;$('#art').value='';
    $('#artState').textContent='Imagem da coleção selecionada.';draw();
  }
  fields.cover.onchange=restore;
  $('#restoreArt').onclick=restore;
  $('#fit').onchange=$('#art').onchange=async()=>{
    const picker=$('#art'),file=picker.files[0];
    if(!file)return;
    const status=$('#artState');
    const controls=[picker,$('#fit'),fields.cover,$('#restoreArt'),form.querySelector('[type=submit]')];
    busy=true;controls.forEach(el=>el.disabled=true);status.textContent='Preparando a arte…';
    try{
      upload=await prepare(file,$('#fit').value==='fit');custom=true;
      status.textContent='Banner pronto. Confira o recorte na prévia.';
    }catch(error){status.textContent=error.message;picker.value='';}
    finally{busy=false;controls.forEach(el=>el.disabled=false);if(form.isConnected)draw();}
  };
  draw();
  onSubmit(form,async values=>{
    if(busy)return;
    const ticketTypes=readTypes();
    const capacity=ticketTypes.reduce((n,t)=>n+t.capacity,0);
    if(capacity>100000)throw Error('O limite total é de 100 mil vagas.');
    await api(e?'admin/events/'+e.id+'/edit':'admin/events',{...values,ticketTypes,capacity,banner:upload,
      revision:e?.revision,startsAt:values.startsAt+':00-03:00',duration:+values.duration,certificate:!!values.certificate},access);
    if(form.isConnected)await reload();
  });
  window.scrollTo(0,0);
}
