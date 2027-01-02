import {floorPlan,slots} from './planta.js';
import {dressed} from './tato.js';
import {batchEditor,readBatches} from '../src/core/eventos/lotes44.js';
import {identityEditor,readIdentity,certificatePreview,layout,seal} from './identidade.js';
import {tones,ticketTheme,position} from '../src/core/eventos/lugares.js';
import {mountMap} from './mapa.js';
import {$,all,esc,icon,label,notice,submit,onSubmit,api,date,hour} from './ui.js';
import {bindPage,pageEditor,readPage,sections,pageClass} from './pagina.js';
import {brl} from './pix.js';
import {themes,types,coverUrl} from './evento.js';

const images={orbita:'Astronomia',mare:'Cinema ao ar livre',luzes:'Festival de luzes',comunidade:'Festival',encontro:'Encontro',producao:'Recepção',cafe:'Tecnologia',design:'Criatividade',conexao:'Palestra'};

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

export function editEvent(main,demo,e,access,reload,brandColor,pix=false,draft=null){
  const prices=pix||!!draft;
  let custom=e?.has_banner,upload,busy=false;
  main.innerHTML=`<section class="wrap page editor"><button class="back">${icon('left')} ${draft?(e?.id?'Voltar à preparação':'Voltar aos rascunhos'):'Voltar ao painel'}</button>
    <h1>${draft?(e?.id?'Editar rascunho':'Novo rascunho'):e?'Editar evento':'Novo evento'}</h1>${notice(demo)}
    ${draft?'<p class="lead">Só a equipe de produção pode ver esta edição. Data, cidade, endereço e descrição podem ficar para depois.</p>':''}
    <div class="steps40" role="group" aria-label="Atalhos do editor">
      <button data-field="title">Informações</button><button data-field="cover">Visual</button>
      <button data-field="page">Blocos</button><button data-field="kind">Ingressos</button>
      ${draft?'<button data-field="identity">Documentos</button><button data-field="floor">Organizar setores</button>':''}<button data-field="preview">Prévia</button>
      <button data-guide>Ajuda do Tato</button>
    </div>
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
        <section class="box"><p class="eyebrow">03 · Inscrições e lotes</p><h2>Modalidades de ingresso</h2>
          <p>Cada lote tem vagas e datas próprias. A fila de espera vale para ingressos gratuitos. Horários de Brasília.</p>
          ${e&&!draft?'<p>Preserve os nomes das modalidades que já têm inscrições ativas.</p>':''}
          <p>${draft?'Preços em estudo. Nenhuma cobrança será criada.':pix?'O pagamento por Pix reserva uma vaga por 35 minutos. As vendas terminam pelo menos 36 minutos antes do evento.':'Para vender ingressos, ative o recebedor em Vendas por Pix.'}</p>
          <div id="classes"></div>
          ${prices?`<details><summary>Cupons de desconto</summary><label>Um por linha, no formato VILA10=10 para 10% de desconto<textarea id="coupons37" rows="3">${esc((e?.coupons||[]).map(c=>c.code+'='+c.percent).join('\n'))}</textarea></label><p>Até oito códigos. Válidos para todos os lotes pagos, sem limite de usos.</p></details>`:''}
          <button type="button" id="more" class="textBtn">+ Adicionar modalidade</button>
          <p id="total" role="status"></p>
        </section>
        ${pageEditor(e?.page)}
        ${draft?identityEditor(e?.studio):''}
        <p>${draft?'Salvar uma alteração reinicia a lista de preparo e o ensaio.':e?'Ao salvar, a agenda será atualizada e os inscritos receberão um aviso.':'Ao publicar, o evento ficará disponível na agenda e as inscrições serão abertas.'}</p>
        <button type="button" id="peek" class="textBtn">Conferir prévia ${icon('down')}</button>
        ${submit(draft?'Salvar rascunho':e?'Salvar alterações':'Publicar na agenda')}
      </form>
      <aside class="proof" tabindex="-1" aria-label="Prévia privada">
        <p class="eyebrow">Prévia privada</p>
        <div role="group" aria-label="Visualizar" class="tabs38">
          <button data-pane="page" aria-pressed="true">Página</button><button data-pane="ticket" aria-pressed="false">Ingresso</button>
          ${draft?'<button data-pane="map" aria-pressed="false">Mapa</button><button data-pane="certificate" aria-pressed="false">Certificado</button>':''}</div>
        <label class="filter38" hidden id="pickLot40">Modalidade da prévia<select id="lot40"></select></label>
        <div id="sample40" hidden></div>
        <div class="box" id="proofCard"><img alt=""><div>
          <div id="seal41"></div><p id="mockWhen"></p><h2></h2><p id="mockPlace"></p>
          <p id="mockDesc"></p><div id="mockTypes"></div><div id="mockSections"></div>
        </div></div>
        <button type="button" id="resume" class="textBtn">Voltar ao formulário</button>
      </aside>
    </div><p role="alert" id="error" class="feedback"></p></section>`;
  const form=$('#compose'),fields=form.elements,card=$('#proofCard');
  $('.back').onclick=reload;
  $('#peek').onclick=()=>$('.proof').focus();
  $('#resume').onclick=()=>form.querySelector('[type=submit]').focus();
  if(draft)for(const k of ['startsAt','venue','city','description'])fields[k].required=false;
  if(e){
    for(const key of ['title','category','duration','city','venue','description','cover'])fields[key].value=e[key];
    fields.certificate.checked=e.certificate;
    if(e.starts_at)fields.startsAt.value=new Date(Date.parse(e.starts_at)-10800000).toISOString().slice(0,16);
  }
  let pane='page',sampleSeat=null,positions=[...(e?.studio?.positions||[])];
  let features=[...(e?.studio?.features||Array(12).fill(''))];
  for(const b of all('[data-pane]'))b.onclick=()=>{
    pane=b.dataset.pane;
    for(const tab of all('[data-pane]'))tab.setAttribute('aria-pressed',String(tab===b));
    draw();
  };
  for(const b of all('[data-field]'))b.onclick=()=>{
    const k=b.dataset.field;
    const target=k==='page'?$('#layout39'):k==='floor'?$('#floor41 button'):k==='identity'?$('#identity41 select'):k==='preview'?$('.proof'):k==='kind'?$('.kind'):fields[k];
    target.focus({preventScroll:true});
    target.scrollIntoView({block:'center'});
  };
  $('#lot40').onchange=()=>{sampleSeat=null;draw();};
  function readTypes(){
    return all('.tier').map(row=>({
      ...(draft?{arrangement:row.querySelector('.arrange42').value,columns:+row.querySelector('.columns40').value,
        sector:row.querySelector('.sector40').value.trim(),gate:row.querySelector('.gate40').value.trim(),
        accent:row.querySelector('.accent40').value}:{}),
      name:row.querySelector('.kind').value.trim(),capacity:+row.querySelector('.seats').value,
      ...(draft?{batches:readBatches(row)}:{}),
      price:Math.round(Number(row.querySelector('.cost37').value)*100),
      opens:row.querySelector('.open37').value?row.querySelector('.open37').value+'-03:00':null,
      closes:row.querySelector('.close37').value?row.querySelector('.close37').value+'-03:00':null,
      detail:row.querySelector('.detail').value.trim()
    }));
  }
  function draw(){
    const entries=readTypes();
    const pick=$('#lot40'),idx=Math.min(+pick.value,entries.length-1);
    pick.innerHTML=entries.map((t,i)=>`<option value="${i}">${esc(t.name||'Modalidade '+(i+1))}</option>`).join('');
    pick.value=idx;
    const t=entries[idx],slot=$('#sample40');
    positions=slots(entries,positions,features);
    for(const i of positions)features[i]='';
    const s=draft?readIdentity(form,positions,features):{};
    if(draft){
      $('#look44').innerHTML=dressed({studio:s,cover:fields.cover.value});
      floorPlan($('#floor41'),entries,s,fields.theme.value,{move:next=>{positions=next;draw();},
        tool:$('#tool42').value,paint:(n,k)=>{features[n]=k;draw();}});
      $('#seal41').innerHTML=seal(s);
    }
    const showCard=pane==='page';
    card.hidden=!showCard;
    slot.hidden=showCard;$('#pickLot40').hidden=showCard||pane==='certificate';
    $('#mockDesc').textContent=fields.description.value;
    const total=entries.reduce((a,t)=>a+t.capacity,0);
    $('#total').textContent=total+(total===1?' vaga no total':' vagas no total');
    $('#more').hidden=entries.length>=6;
    all('.tier').forEach((row,i)=>{
      row.querySelector('legend').textContent='Modalidade '+(i+1);
      row.querySelector('button').hidden=entries.length===1;
    });
    const page=readPage(form);
    card.className='box palette '+fields.theme.value+' '+pageClass(page);
    $('#mockSections').innerHTML=`<p>${esc(page.subtitle)}</p>${sections(page)}`;
    card.querySelector('h2').textContent=fields.title.value||'Título do evento';
    const start=fields.startsAt.value;
    $('#mockWhen').textContent=(fields.category.value||'Categoria')+' · '+(start?date(start+':00-03:00')+' às '+hour(start+':00-03:00'):'Data a definir');
    $('#mockPlace').textContent=[fields.venue.value,fields.city.value].filter(Boolean).join(' · ')||'Local a definir';
    $('#mockTypes').innerHTML=entries.map(t=>`<p><b>${esc(t.name||'Ingresso')}</b> · ${t.capacity} ${t.capacity===1?'vaga':'vagas'} · ${t.price?brl(t.price):'Grátis'}</p>`).join('');
    const url=custom?(upload||e?.bannerUrl||coverUrl(e)):coverUrl({media:'padrao',cover:fields.cover.value});
    const img=card.querySelector('img');
    if(img.getAttribute('src')!==url)img.src=url;
    $('#restoreArt').hidden=!custom;
    if(pane==='certificate')certificatePreview(slot,s,card.querySelector('h2').textContent,
      $('#mockWhen').textContent,fields.duration.value,fields.certificate.checked,fields.theme.value);
    if(pane==='map'){
      sampleSeat=null;
      mountMap(slot,t,[],{bottom:s.stage==='bottom',theme:fields.theme.value,select:n=>{sampleSeat=n;}});
    }
    if(pane==='ticket'){
      const place=position({...t,sector:t.sector||(t.columns?t.name:'')},sampleSeat<=t.capacity&&sampleSeat?sampleSeat:1);
      slot.className='box ticket39 palette '+ticketTheme(t,{theme:fields.theme.value})+' '+layout(s,'ticket');
      slot.innerHTML=`<div class="brand38">${icon('ticket')} BatataCore · Prévia</div>${seal(s)}
        <p class="eyebrow">${esc(t.name||'Ingresso')} · ${t.price?brl(t.price):'Grátis'}</p>
        <div class="order42 ${s.ticketOrder==='name'?'flip42':''} align42-${s.ticketAlign||'left'}">
          <h2>${esc(card.querySelector('h2').textContent)}</h2><strong>Participante de teste</strong></div>
        <p>${esc($('#mockWhen').textContent)}</p><p>${esc($('#mockPlace').textContent)}</p>
        <div class="pass40"><strong>${esc(place||'Entrada livre')}</strong> ${esc(t.gate)}</div>
        <p>${esc(t.detail)}</p><p>${esc(s.note)}</p><small>Prévia sem validade. O QR aparece após a confirmação.</small>`;
    }
  }
  function add(t){
    const row=document.createElement('fieldset');
    row.className='tier';
    const local=d=>d?new Date(Date.parse(d)-10800000).toISOString().slice(0,16):'';
    row.innerHTML=`<legend></legend><div class="tierRow">
      <label>Nome<input class="kind" required maxlength="32" placeholder="Ex. Estudante" value="${esc(t?.name)}"></label>
      <label>Vagas<input type="number" class="seats" required min="1" max="100000" value="${t?.capacity??10}"></label></div>
      <label>Detalhes opcionais<input class="detail" maxlength="120" value="${esc(t?.detail)}" placeholder="Ex. Apresente a carteirinha na entrada"></label>
      <label>Preço em reais (0 para grátis)<input class="cost37" type="number" step=".01" min="0" max="100000" required value="${(t?.price||0)/100}" ${prices?'':'disabled'}></label>
      ${draft?batchEditor(t,local):''}
      <div class="dates37"><label>Abertura opcional<input class="open37" type="datetime-local" value="${local(t?.opens)}"></label>
      <label>Fim opcional<input class="close37" type="datetime-local" value="${local(t?.closes)}"></label></div>
      ${draft?`<div class="area40"><div class="fieldPair">
        <label>Cor do ingresso<select class="accent40"><option value="">Do evento</option>${Object.entries(tones).map(([k,v])=>`<option value="${k}" ${t?.accent===k?'selected':''}>${v}</option>`).join('')}</select></label>
        <label>Assentos<select class="columns40"><option value="0">Livres</option>${Array.from({length:11},(_,i)=>`<option value="${i+2}" ${t?.columns===i+2?'selected':''}>${i+2} por grupo</option>`).join('')}</select></label>
        </div><label>Organização dos lugares<select class="arrange42">
        ${Object.entries({rows:'Fileiras ou entrada livre',table:'Mesas',box:'Camarotes',access:'Fileiras acessíveis'}).map(([k,v])=>`<option value="${k}" ${t?.arrangement===k?'selected':''}>${v}</option>`).join('')}
        </select></label><label>Setor<input class="sector40" maxlength="32" value="${esc(t?.sector)}" placeholder="Ex. Plateia"></label>
        <label>Orientação de entrada<input class="gate40" maxlength="48" value="${esc(t?.gate)}" placeholder="Ex. Portão A, à direita"></label>
        <small>Use um setor diferente por modalidade numerada. Confira as fileiras na aba Mapa da prévia.</small></div>`:''}
      <button type="button" class="textBtn">Remover modalidade</button>`;
    if(draft){
      const group=row.querySelector('.arrange42'),cols=row.querySelector('.columns40');
      group.oninput=()=>{if(group.value!=='rows'&&!+cols.value)cols.value='4';};
      cols.oninput=()=>{if(!+cols.value)group.value='rows';};
    }
    $('#classes').append(row);
    row.querySelector('button').onclick=()=>{positions.splice(all('.tier').indexOf(row),1);sampleSeat=null;row.remove();draw();$('#more').focus();};
    if(!t)row.querySelector('input').focus();
  }
  (e?types(e):[{name:'Geral',capacity:50}]).forEach(add);
  $('#more').onclick=()=>{if(readTypes().length<6)add();draw();};
  if(draft){
    $('#reorder41').onclick=()=>{positions=[];features.fill('');$('#tool42').value='move';draw();};
    const flip=key=>{
      const el=form.querySelector(`[data-style="${key}"]`);
      el.selectedIndex=1-el.selectedIndex;
      el.dispatchEvent(new Event('input',{bubbles:true}));
    };
    $('#flip42').onclick=()=>flip('ticketOrder');
    $('#qr42').onclick=()=>flip('certSide');
    $('#identity41').oninput=e=>{
      const field=e.target.dataset.style;
      const target=['certSide','certificate','signature','heading'].includes(field)?'certificate':
        ['ticketOrder','ticketAlign','ticket','note'].includes(field)?'ticket':null;
      if(target&&pane!==target)$(`[data-pane="${target}"]`).click();
    };
  }
  bindPage(form,()=>{if(pane!=='page')$('[data-pane="page"]').click();else draw();});
  form.oninput=()=>{sampleSeat=null;draw();};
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
    const coupons=($('#coupons37')?.value||'').split('\n').filter(s=>s.trim()).map(s=>{
      const [code,pct,...rest]=s.split('=');
      if(rest.length||!pct)throw Error('Use o formato VILA10=10.');
      return {code,percent:Number(pct)};
    });
    const capacity=ticketTypes.reduce((n,t)=>n+t.capacity,0);
    if(capacity>100000)throw Error('O limite total é de 100 mil vagas.');
    const path=draft?'admin/drafts':'admin/events';
    const saved=await api(e?.id?path+'/'+e.id+'/edit':path,{...values,...(draft?{studio:readIdentity(form,positions,features)}:{}),page:readPage(form),coupons,ticketTypes,capacity,banner:upload,
      revision:e?.revision,startsAt:values.startsAt?values.startsAt+':00-03:00':null,duration:+values.duration,certificate:!!values.certificate},access);
    if(form.isConnected)await (draft?draft.saved(saved.id):reload());
  });
  window.scrollTo(0,0);
}
