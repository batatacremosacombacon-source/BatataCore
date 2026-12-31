import {$,all,api,esc,icon,onSubmit,submit} from './ui.js';
import {theme,themes} from './evento.js';
import {burst} from './palco.js';

export async function resize(file,crop=false){
  if(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>4000000)throw Error('Use JPG, PNG ou WebP de até 4 MB.');
  const source=await createImageBitmap(file);
  try{
    const canvas=document.createElement('canvas');
    canvas.width=canvas.height=256;
    const ctx=canvas.getContext('2d');
    ctx.fillStyle='#fff';ctx.fillRect(0,0,256,256);
    const scale=crop?256/Math.min(source.width,source.height):250/Math.max(source.width,source.height);
    const w=source.width*scale,h=source.height*scale;
    ctx.drawImage(source,(256-w)/2,(256-h)/2,w,h);
    return canvas.toDataURL('image/jpeg',.87);
  }finally{source.close();}
}
export const orgMark=brand=>brand?.logo?`<img class="orgMark" src="${esc(brand.logo)}" alt="">`:'';
export function studio(main,org,token,back){
  const data=org.branding;
  let logo=data.logo||null,version=0;
  main.innerHTML=`<section class="wrap page studio"><button class="back">${icon('left')} Voltar ao painel</button>
    <p class="eyebrow">${esc(org.name)}</p><h1>Estúdio da organização</h1>
    <p class="lead">Ajuste a identidade dos eventos e veja seus documentos com dados de exemplo. Os documentos de quem já fez check-in mantêm o modelo anterior.</p>
    <div class="studioGrid"><form class="box">
    <label>Logo da organização<input id="uploadLogo" type="file" accept="image/jpeg,image/png,image/webp"></label>
    <p>PNG, JPG ou WebP de até 4 MB. A marca fica sobre fundo branco.</p>
    <button type="button" id="clearLogo" class="textBtn">Remover logo</button>
    <label>Frase de apresentação<input maxlength="90" name="tagline" placeholder="Uma frase para a página do evento"></label>
    <div class="fieldPair"><label>Cor da marca<select name="color">${Object.entries(themes).map(([k,v])=>`<option value="${k}">${v}</option>`).join('')}</select></label>
    <label>Modelo<select name="layout"><option value="classico">Clássico</option><option value="festival">Festival</option></select></label></div>
    <label>Nota no ingresso<input name="note" maxlength="58" placeholder="Ex. Traga sua garrafa de água"></label>
    <label>Título do certificado<input name="heading" minlength="3" maxlength="42" placeholder="Certificado de participação"></label>
    <label>Assinatura da equipe<input name="signature" maxlength="55" placeholder="${esc(org.name)}"></label>
    <p>${document.body.classList.contains('exclusive39')?'Durante o pré-lançamento a marca fica restrita ao painel e aos documentos privados. Revise a identidade antes de abrir o site.':'Ao salvar, a marca e a apresentação ficam públicas nos seus eventos. Use uma imagem autorizada.'}</p>
    ${submit('Salvar identidade')}<p role="status" id="saved"></p></form>
    <aside class="preview35">
      <div class="actions"><button class="btn outline" data-sheet="ticket" aria-pressed="true">Ingresso</button>
      <button class="btn outline" data-sheet="certificate" aria-pressed="false">Certificado</button></div>
      <div id="paper"></div><p>Prévia ilustrativa · sem validade</p>
    </aside></div></section>`;
  const form=$('main form'),fields=form.elements,paper=$('#paper'),saved=$('#saved');
  let sheet='ticket',revision=org.design_revision;
  for(const key of ['tagline','color','layout','note','heading','signature'])if(data[key])fields.namedItem(key).value=data[key];
  function paint(){
    saved.textContent='';
    const draft=Object.fromEntries(new FormData(form));
    const label=esc(org.name);
    paper.className=theme({theme:draft.color})+' '+draft.layout+' '+sheet;
    const header=`<div class="sheetHead"><img src="/assets/marca-estatica.svg" alt="BatataCore">${orgMark({logo})}</div>`;
    paper.innerHTML=header+(sheet==='ticket'?`
      <p class="eyebrow">Ingresso digital</p><h2>Encontro criativo</h2>
      <p>Joana Exemplo</p><p>12 de maio · 14h · Auditório</p><p>${label}</p>
      <div class="tear">${icon('qr')}<b>EXEMPLO</b></div>
      <small>${esc(draft.note)||'A validade é conferida pela organização no check-in.'}</small>`:`
      <p class="eyebrow">Participação confirmada</p><h2>${esc(draft.heading)||'Certificado de participação'}</h2>
      <p>${label} certifica que</p><h3>Joana Exemplo</h3>
      <p>participou de Encontro criativo · 60 minutos</p>
      <b>${esc(draft.signature)||label}</b>`);
  }
  for(const b of all('[data-sheet]'))b.onclick=()=>{
    sheet=b.dataset.sheet;
    for(const tab of all('[data-sheet]'))tab.setAttribute('aria-pressed',String(tab===b));
    paint();
  };
  $('.back').onclick=back;
  form.oninput=ev=>{
    if(['heading','signature'].includes(ev.target.name)&&sheet==='ticket')$('[data-sheet=certificate]').click();
    if(ev.target.name==='note'&&sheet!=='ticket')$('[data-sheet=ticket]').click();
    paint();
  };
  const file=$('#uploadLogo'),submitBtn=form.querySelector('[type=submit]');
  file.onchange=async()=>{
    if(!file.files[0])return;
    const n=++version;
    submitBtn.disabled=true;
    try{
      const image=await resize(file.files[0]);
      if(n===version){logo=image;paint();}
    }catch{saved.textContent='Não foi possível abrir a marca. Confira o formato e o limite de 4 MB.';file.value='';}
    finally{if(n===version)submitBtn.disabled=false;}
  };
  $('#clearLogo').onclick=()=>{version++;file.value='';logo=null;submitBtn.disabled=false;paint();};
  onSubmit(form,async input=>{
    const result=await api('admin/space',{...input,logo,revision},token);
    if(!form.isConnected)return;
    revision=result.design_revision;
    saved.textContent='Identidade salva. Volte ao painel para ver a nova marca.';
    burst(submitBtn);
  });
  paint();window.scrollTo(0,0);
}
