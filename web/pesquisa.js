import {$,api,esc,onSubmit,submit} from './ui.js';
import {burst} from './palco.js';
function rating(name,prompt){
  return `<fieldset class="rating35"><legend>${prompt}</legend>
    <div>${[1,2,3,4,5].map(i=>`<label><input required type="radio" name="${name}" value="${i}"><span>${i}</span></label>`).join('')}</div>
    <small>1 · Muito ruim &nbsp; 5 · Excelente</small></fieldset>`;
}
export function survey(t){
  if(!t.checked_at)return '';
  if(t.reviewed)return '<p class="success">Avaliação recebida. Obrigado por participar!</p>';
  if(!t.review_open)return '<p>Volte a este ingresso após o encerramento para avaliar a experiência.</p>';
  return `<form class="survey35" id="review">
    <h2>Como foi o encontro?</h2>
    ${rating('score','Experiência geral')}${rating('organization','Organização e recepção')}
    <label>Voltaria a participar?<select required name="again"><option value="">Selecione</option><option value="yes">Sim</option><option value="no">Não</option></select></label>
    <label>O que podemos melhorar? (opcional)<textarea maxlength="500" name="comment" rows="3"></textarea></label>
    <p>Uma resposta por ingresso. A organização recebe as médias e os comentários sem nome ou e-mail. Evite informações pessoais.</p>
    ${submit('Enviar avaliação')}</form>`;
}
export function connectSurvey(t){
  const node=$('#review');
  if(node)onSubmit(node,async data=>{
    await api('tickets/feedback',{ticket:t.ticket,score:Number(data.score),organization:Number(data.organization),again:data.again==='yes',comment:data.comment});
    if(!node.isConnected)return;
    node.innerHTML='<p role="status" class="success">Obrigado! Sua avaliação foi registrada.</p>';
    burst(node);
  });
}
export function results({survey:s,comments}){
  if(!s)return '';
  return `<div class="box results35"><h2>Pesquisa de satisfação</h2>
    ${s.total?`<div class="stats">${[['Respostas',s.total],['Experiência',s.score.toLocaleString('pt-BR')+' / 5'],['Organização',s.organization.toLocaleString('pt-BR')+' / 5'],['Voltariam',s.again+'%'],['Notas máximas',s.stars]].map(([k,v])=>`<div><p>${k}</p><strong>${v}</strong></div>`).join('')}</div>
    ${comments.length?`<details><summary>Comentários recentes (até 50)</summary>${comments.map(({comment})=>`<blockquote>${esc(comment)}</blockquote>`).join('')}</details>`:''}`:
    '<p>Ainda sem respostas. Quem fez check-in pode avaliar o evento pelo ingresso depois do encerramento.</p>'}</div>`;
}
