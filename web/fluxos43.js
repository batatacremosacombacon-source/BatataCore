import {esc,onSubmit,submit} from './ui.js';
import {tato} from './tato.js';
const rules=[
  ['welcome','Primeira confirmação','Exibir as boas-vindas na carteira das reservas confirmadas.'],
  ['capacity','Meta de ocupação','Criar uma tarefa para revisar a equipe da portaria.'],
  ['waiting','Primeira fila de espera','Criar uma tarefa para revisar vagas e modalidades.'],
  ['doors','Primeira presença','Avisar quem tem reserva confirmada de que a portaria abriu.'],
  ['wrap','Encerramento','Convidar os presentes a avaliar a edição pela carteira.']
];
export function workflows(host,room,save){
  const {active=[],threshold=80,greeting='Boas-vindas! Seu ingresso já está na carteira.',fired=[]}=room.automations;
  host.innerHTML=`<section class="scene39"><form class="box"><p class="eyebrow">Central de automações</p>
    <h2>Quando isso acontecer…</h2><p>Ative as regras antes de testar. Cada uma roda uma vez por edição, sem envio externo.</p>
    ${rules.map(([id,title,detail])=>`<label class="consent rule43"><input type="checkbox" value="${id}" name="rule"
      ${active.includes(id)?'checked':''} ${room.closed||fired.includes(id)?'disabled':''}>
      <span><strong>${title} ${fired.includes(id)?'· Executada':''}</strong>${detail}</span></label>`).join('')}
    ${room.closed?'<p>Edição encerrada.</p>':`<label>Meta de ocupação (%)<input type="number" name="threshold" min="1" max="100" required value="${threshold}"></label>
    <label>Mensagem de boas-vindas<textarea name="greeting" minlength="2" maxlength="180" required>${esc(greeting)}</textarea></label>
    ${submit('Salvar automações')}`}</form>
    <aside class="box"><div class="tip42"><div class="mood42">${tato}</div><h2>${fired.length} de ${rules.length} executadas</h2></div>
    <p>As tarefas vencem em uma hora e têm lembrete 15 minutos antes. Se a lista estiver cheia, registro um aviso na sala.</p>
    <p>Na próxima inscrição, confirmação ou desistência, verifico a ocupação e a fila. Quem tiver ingresso confirmado verá a mensagem de boas-vindas após o primeiro disparo.</p>
    <div class="actions"><button class="textBtn" data-tab="work">Ver tarefas</button><button class="textBtn" data-tab="news">Ver avisos</button></div></aside></section>`;
  if(!room.closed)onSubmit(host.querySelector('form'),(v,form)=>save({action:'automations',
    active:[...form.querySelectorAll('input[name=rule]:checked')].map(x=>x.value),threshold:Number(v.threshold),greeting:v.greeting}));
}
