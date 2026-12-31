import {esc} from './ui.js';
const templates={classic:'Essencial',festival:'Festival',atlas:'Atlas'};
const tickets={...templates,aurora:'Aurora · especial',orbit:'Órbita · especial'};
const motifs={plain:'Liso',grid:'Quadriculado',rays:'Ondas'};
const props=[
  ['monogram','Sigla no selo',4,'Ex. LAB'],['host','Organização no documento',64,'Ex. Estúdio Horizonte'],
  ['note','Rodapé do ingresso',58,'Ex. Traga sua garrafa de água'],
  ['heading','Título do certificado',54,'Certificado de participação'],
  ['signature','Assinatura do certificado',70,'Nome da pessoa responsável']
];
export const choices=(key,title,items,value)=>`<label>${title}<select data-style="${key}">${Object.entries(items).map(([k,v])=>
  `<option value="${k}" ${k===value?'selected':''}>${v}</option>`).join('')}</select></label>`;
export function identityEditor(s={}){
  return `<section class="box" id="identity41"><p class="eyebrow">05 · Identidade da edição</p>
    <h2>Seu selo e seus documentos</h2>
    <p>A sigla substitui o logotipo da organização nesta edição. Deixe os textos vazios para usar os padrões da organização.</p>
    <div class="fieldPair">${choices('motif','Textura da página',motifs,s.motif)}
    ${choices('stage','Posição do palco',{top:'Acima',bottom:'Abaixo'},s.stage)}</div>
    <div class="fieldPair">${choices('ticket','Modelo do ingresso',tickets,s.ticket)}
    ${choices('certificate','Modelo do certificado',templates,s.certificate)}</div>
    <label>Sobre a organização<textarea data-style="bio" rows="3" maxlength="240" placeholder="Quem organiza e o que aproxima seu público?">${esc(s.bio)}</textarea></label>
    <div class="fieldPair">${choices('outfit','Figurino do Tato',{auto:'Pela capa do evento',sky:'Explorador espacial',director:'Diretor de cinema',show:'Estrela do festival',art:'Artista',tech:'Programador',classic:'Clássico'},s.outfit)}
    <div id="look44"></div></div><div class="position42">
      <h3>Composição dos documentos</h3>
      <p>Ajuste os blocos e confira a prévia. O QR do ingresso mantém a área livre para leitura.</p>
      ${choices('ticketOrder','Primeiro no ingresso',{title:'Nome do evento',name:'Participante'},s.ticketOrder)}
      ${choices('ticketAlign','Alinhar título e participante',{left:'À esquerda',center:'Ao centro',right:'À direita'},s.ticketAlign)}
      ${choices('certSide','QR do certificado',{right:'À direita',left:'À esquerda'},s.certSide)}
      <div class="actions"><button type="button" id="flip42" class="textBtn">⇅ Inverter blocos do ingresso</button>
      <button type="button" id="qr42" class="textBtn">⇄ Mover QR do certificado</button></div>
    </div>
    ${props.map(([key,label,max,hint])=>`<label>${label}<input data-style="${key}" value="${esc(s[key])}" maxlength="${max}" placeholder="${hint}"></label>`).join('')}
    <small>Confira os modelos na prévia. Para emitir certificados, marque a opção em Informações.</small></section>
    <section class="box"><p class="eyebrow">06 · Mapa</p><h2>Posicione os setores</h2>
    <p>Uma área por modalidade. A posição no salão é independente da numeração das cadeiras.</p>
    <label>Ferramenta da planta<select id="tool42">
      <option value="move">Mover setores</option><option value="aisle">Marcar corredor</option>
      <option value="access">Marcar área acessível</option><option value="">Limpar marcação</option>
    </select></label><small>As marcações orientam a circulação e não criam vagas. Configure as vagas acessíveis em Ingressos.</small>
    <div id="floor41"></div><button class="textBtn" type="button" id="reorder41">Restaurar posições</button></section>`;
}
export function readIdentity(form,positions,features){
  return {positions,features,...Object.fromEntries(Array.from(form.querySelectorAll('[data-style]'),el=>[el.dataset.style,el.value.trim()]))};
}
export const layout=(s,key)=>'doc41-'+(Object.hasOwn(key==='ticket'?tickets:templates,s?.[key])?s[key]:'classic');
export function seal(s){
  if(!s?.host&&!s?.monogram&&!s?.motif)return '';
  const motif=Object.hasOwn(motifs,s.motif)?s.motif:'plain';
  if(!s.host&&!s.monogram&&motif==='plain')return '';
  return `<div class="seal41 motif41-${motif}">${s.monogram?`<strong>${esc(s.monogram)}</strong>`:''}<b>${esc(s.host||'BatataCore')}</b></div>`;
}
export function certificatePreview(slot,s,title,date,duration,enabled,theme){
  slot.className='box certificate41 palette '+theme+' '+layout(s,'certificate');
  slot.innerHTML=`<small>${enabled?'Modelo · Sem validade':'Emissão desativada nesta edição'}</small>
    ${seal(s)}<h2>${esc(s.heading||'Certificado de participação')}</h2>
    <p>${esc(s.host||'Organização')} certifica que</p><h3>Participante de teste</h3>
    <p>participou de <b>${esc(title)}</b></p><p>${esc(date)} · ${Number(duration)} min</p>
    <strong>${esc(s.signature||s.host||'Organização responsável')}</strong>
    <div class="code42 ${s.certSide==='left'?'flip42':''}"><span>Código de exemplo</span><b>QR</b></div>`;
}
