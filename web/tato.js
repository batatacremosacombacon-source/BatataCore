import {puppet} from './mascote.js';
import {normalize} from './ui.js';

// O fone acompanha o mesmo movimento da cabeça em todas as poses.
const headset=`<g stroke="#071e46" fill="#8968ef" stroke-width="3.5">
  <path d="M-42 1C-51-65 48-69 42 1" fill="none" stroke-width="9"/>
  <path d="M-42 1C-51-65 48-69 42 1" fill="none" stroke="#cec0ff" stroke-width="4"/>
  <rect x="-48" y="-11" width="12" height="25" rx="6"/><rect x="36" y="-11" width="12" height="25" rx="6"/>
  <path d="M43 9Q43 25 23 25" fill="none"/><rect x="14" y="21" width="13" height="7" rx="4" fill="#ffb856"/>
  </g>`;
export const tato=puppet.replace(/<\/g>\s*<\/g><\/g><\/svg>$/,headset+'</g></g></g></svg>');

export function guidance(q,area,data={}){
  const text=normalize(q);
  const hint=(text,action,label)=>({text,action,label,links:[]});
  if(area==='room'){
    const closed=String(data.closed)==='true';
    if(data.private==='true'){
      if(/personaliz|identidade|visual|monograma|trocar capa/.test(text))return hint('Escolha a capa, a paleta e o estilo dos documentos desta edição. O rascunho continua intacto.','design49','Ver identidade');
      if(/escala|turno/.test(text))return hint('Crie uma credencial ativa e defina o dia, o posto e os horários. A escala não concede acesso ao painel.','desk44','Montar escala');
      if(/csv|fluxo de chegada|pico de entrada/.test(text))return hint('Filtre as presenças por modalidade e dia. O CSV inclui os horários de maior movimento e os totais por lote, sem nomes.','stats','Abrir relatório');
      if(/ensaio geral|diagnostico|testar (meu )?qr|ensaio da portaria/.test(text))return hint('Confira a preparação, leia o QR de um passe sem dar entrada e acompanhe o que já foi feito.','rehearsal','Ensaio geral');
      if(/comercial|patrocin|equilibrio|proposta|plano de venda/.test(text))return hint('Simule um plano por edição, acrescente apoio e compare a receita com as despesas. Salve o estudo para baixar a proposta.','business','Estudo comercial');
      if(/roteiro|agenda do ingresso|minhas atracoes/.test(text))return hint('Abra um passe confirmado para baixar as datas. No festival, escolha as atrações e salve no passe.','tickets','Abrir ingressos');
      if(/convite|credencial|equipe|staff/.test(text))return hint('Crie um convite ou uma credencial e verifique o código de equipe. O QR de participante vai na Portaria.','desk44','Convites e equipe');
      if(/ao vivo|painel|ocupacao|monitor|virada/.test(text))return hint('Confira ocupação, lotes e receita simulada por setor. Os totais são atualizados a cada cinco segundos.','live','Abrir ao vivo');
      if(/automa|regra/.test(text))return hint('Configure avisos e tarefas por edição. Cada regra é executada uma vez, sem e-mails.','rules','Ver automações');
      if(/offline|sem (rede|conexao|internet)|sincron/.test(text))return hint('Abra a portaria com internet e mantenha a aba aberta. As entradas provisórias precisam de sincronização antes do encerramento.','door','Abrir portaria');
      if(/festival|palco|atrac/.test(text)&&data.festival==='true')return hint('Escolha o dia e deslize o relógio para ver os palcos. Uma entrada por passe em cada dia.','festival','Ver programação');
      if(/simula.*(public|lotacao|fila)|fluxo/.test(text))return hint('Ajuste a procura, o comparecimento e o tempo por pessoa para dimensionar a portaria.','crowd','Simular público');
      if(/conquist|medalha|selo/.test(text))return hint('Veja quais etapas já renderam um selo e o que falta nesta edição.','badges','Ver conquistas');
      if(/tarefa|lembrete|prazo/.test(text))return hint('Agende tarefas em horário de Brasília. Os alertas aparecem na sala e na central do painel.','work','Abrir tarefas');
      if(/relatorio/.test(text))return hint(closed?'Abra o relatório para baixar o resumo em PDF ou filtrar os dados em CSV.':'Baixe o CSV agora. O resumo em PDF fica disponível depois do encerramento na Portaria.','stats','Ver indicadores');
    }
    if(/despesa|resultado|lucro|custo|financeir|receita|tarifa/.test(text))
      return data.private==='true'?hint('O resultado usa as confirmações após descontos. Informe as despesas e ajuste a meta de ocupação para simular o saldo.','balance','Ver resultado'):
        hint('O simulador de despesas fica na operação privada do proprietário. Aqui você pode acompanhar a receita fictícia por lote.','stats','Abrir indicadores');
    if(/proximo passo|agora|recomenda/.test(text)){
      if(closed)return hint('Confira as avaliações e a frequência final por modalidade.','stats','Ver indicadores');
      if(+data.pending)return hint('Há pagamentos simulados pendentes. Selecione a reserva na carteira para confirmar ou cancelar.','tickets','Abrir ingressos');
      if(+data.confirmed>+data.present)return hint('Há pessoas confirmadas que ainda não entraram. Na portaria, confira a lista antes de registrar a presença.','door','Ver portaria');
      if(+data.free)return hint('Ainda há lugares disponíveis. Experimente fazer uma reserva com um nome de teste.','event','Ver evento');
      return hint('Confira as presenças e os avisos antes de encerrar a edição pela portaria.','stats','Ver indicadores');
    }
    if(/vaga|lot[aã]|livre|quant|capacidade|fila|resumo|ocupac/.test(text))
      return hint(`${data.confirmed} confirmações, ${data.present} presenças, ${data.pending} pagamentos simulados pendentes e ${data.waiting} na fila. ${closed?'A edição está encerrada.':data.free+' lugares disponíveis.'}`,'stats','Ver indicadores');
    if(/mapa|setor|lugar|assento|cadeira|fileira/.test(text))
      return hint('Abra o mapa para ver a ocupação por setor. Para reservar, entre em Evento e escolha o lugar na modalidade desejada. O botão Primeiro livre ajuda na escolha.','map','Ver mapa');
    if(/aviso|mensag|recado|comunic/.test(text))
      return hint('Em Avisos você pode escolher o público do comunicado. Os recados ficam dentro desta edição, sem disparar e-mails.','news','Abrir avisos');
    if(/porta|entrada|check|presen|ler qr/.test(text)&&!closed)
      return hint('Na Portaria, selecione o nome ou informe o código e confira a reserva antes de confirmar. Cada ingresso permite uma entrada por dia de atividade.','door','Ir à portaria');
    if(/ingress|carteira|codigo|qr|certific|pagamento|pix|pdf|cancelar|avali/.test(text)||closed)
      return hint(closed?'Na carteira, abra um ingresso com presença para avaliar a experiência e consultar o certificado, quando disponível.':
        'Escolha uma reserva na carteira. Se for paga, simule o pagamento para liberar o ingresso. O PDF com QR fica disponível na edição privada. A demonstração usa um código fictício.','tickets','Abrir ingressos');
    return hint('Para começar, escolha uma modalidade e reserve com um nome de teste. Quando o setor gratuito lotar, a fila assume os lugares liberados por ordem de inscrição.','event','Ver evento');
  }
  if(area==='prep')return hint(data.task||'Confira as etapas da preparação.','advice','Ver próxima etapa');
  if(area==='wizard')return hint('Escolha o formato e informe o título. Vou sugerir duração, vagas, capa, programação e estilo. Revise as sugestões no editor antes de salvar.');
  if(area==='editor'){
    if(/selo|assinatura|modelo|documento|certific/.test(text))return hint('Configure a sigla, a assinatura e os modelos em Documentos. Para emitir o certificado, ative a opção em Informações.','identity','Abrir documentos');
    if(/mover|arrastar|organizar setor|planta/.test(text))return hint('Escolha um setor na planta e toque no destino ou arraste o setor. Se a posição estiver ocupada, os setores trocam de lugar.','floor','Organizar setores');
    if(/mapa|lugar|assento|setor|fileira|cor|ingress/.test(text))
      return hint('Em Ingressos, defina a cor e a quantidade de lugares por fileira. Dê um nome diferente a cada setor numerado. Use a aba Mapa para testar a escolha.','lots','Configurar modalidades');
    return hint('A prévia muda junto com o formulário. Você pode salvar o rascunho incompleto e voltar depois. Complete os dados antes de abrir a edição privada.','preview','Conferir prévia');
  }
  if(area==='simulation'){
    if(/scanner|portaria|entrada|ler|validar/.test(text))return hint('Em Scanner QR, leia a imagem do ensaio ou uma foto. Confira o nome e confirme a entrada. Uma nova leitura do mesmo ingresso será bloqueada.');
    if(/certific/.test(text))return hint('Marque a emissão no evento. Depois de confirmar a entrada, abra Certificados e baixe o modelo em PDF.');
    if(/inscri|qr|ingresso/.test(text))return hint('Em Inscrições, escolha um nome fictício e gere um ingresso. Cada QR vale apenas para uma entrada neste ensaio.');
    return hint('Escolha uma capa e a duração. No cronograma, as atividades se encaixam na ordem da lista. Ajuste os minutos antes de abrir inscrições.');
  }
  if(area==='desk'){
    if(/simulador|simular evento|area do cliente/.test(text))return hint('Monte o cronograma, gere um QR de ensaio e teste a entrada. Os registros ficam separados das edições privadas.','simulator47','Simular meu evento');
    if(/inteligencia|indicador|prioridade/.test(text))return hint('Compare a ocupação com a presença e confira o próximo passo de cada edição.','insight47','Ver indicadores');
    if(/retrospectiva|colecoes|nivel|mapa das experiencias/.test(text))return hint('Abra o BatataPass e escolha o perfil. Mapa, Coleções e Retrospectiva usam as entradas confirmadas.','passport46','Ver BatataPass');
    if(/batata ?pass|passaporte|medalha|memoria|figurino|cidades/.test(text))return hint('Crie um perfil, vincule um ingresso e registre a presença. Abra Memórias para guardar uma foto e Conquistas para ver os benefícios.','passport46','Abrir BatataPass');
    if(/tutorial|primeiros passos|por onde/.test(text))return hint('Vou mostrar onde criar uma edição, testar a entrada e abrir o BatataPass.','tour46','Começar tutorial');
    if(/carteira|ingresso|cracha/.test(text))return hint('Encontre ingressos de qualquer edição por nome ou evento. Abra um ingresso confirmado para baixar o crachá.','wallet44','Abrir carteira');
    if(/organizacao|organizador/.test(text))return hint('O perfil usa o nome e a apresentação da edição mais recente. Edite a identidade do rascunho antes de criar uma edição.','org44','Ver organizadores');
    if(/comparar|financeir|saldo/.test(text))return hint('Compare o saldo, a receita, as despesas e a ocupação das edições privadas.','compare','Comparar edições');
    if(/lembrete|prazo|central de tarefas/.test(text))return hint('Aqui ficam as tarefas em aberto de todas as edições, em ordem de prazo.','pending','Ver tarefas');
    if(/calendario|agenda|datas/.test(text))return hint('Consulte eventos e rascunhos com data no calendário. Você também pode baixar a data para seu aplicativo de agenda.','calendar','Abrir calendário');
    if(/aviso|notifica|mensagem/.test(text))return hint('Reuni os três avisos mais recentes de cada sala. Acesse uma edição para marcar os avisos como lidos.','inbox','Ver avisos');
    if(/prepara|tarefa|pendenc|proximo passo/.test(text))return hint('Confira o que falta em cada rascunho. Vou indicar se é hora de completar os dados, revisar a lista ou ensaiar a entrada.','tasks','Ver preparação');
    if(/com tato|guiad|me ajud|passo a passo/.test(text))return hint('Em três etapas, vou sugerir o formato do evento e preparar uma página para você revisar.','guided','Criar com Tato');
    if(/validac|pesquisa|entrevist|comercial/.test(text))
      return hint('Registre as respostas das entrevistas por categoria. Evite nomes e contatos pessoais.','research','Ver validação comercial');
    if(/criar|novo|come[cç]ar|montar/.test(text))
      return hint('Comece com título e categoria. Em cada modalidade, escolha uma cor, setor e número de assentos por fileira. Salve para preparar a edição.','create','Novo rascunho');
    if(/rascunho|editar|mapa|assento|setor/.test(text))
      return hint('Abra um rascunho, ajuste os setores e confira a prévia. Uma edição já aberta mantém os dados da versão em que foi criada.','drafts','Ver rascunhos');
    return hint('Em Operação privada, abra uma edição ou crie a oficina de exemplo. Lá você pode reservar, baixar o ingresso e testar a entrada. Os pagamentos são simulados.','rooms','Ver operação privada');
  }
  if(area==='panel')return hint('Para configurar setores, edite um rascunho. Para testar reserva e portaria, abra uma edição privada. A oficina de exemplo já vem com dois setores. Se estiver entrando pela primeira vez, use o e-mail do responsável em Primeiro acesso.');
  return null;
}

const controls={simulator47:'#simulator47',insight47:'#insight47',passport46:'#passport46',tour46:'#tour46',rehearsal:'[data-view="rehearsal"]',business:'[data-view="business"]',live:'[data-view="live"]',desk44:'[data-view="desk"]',wallet44:'#wallet44',org44:'#org44',rules:'[data-view="rules"]',festival:'[data-view="festival"]',crowd:'[data-view="crowd"]',badges:'[data-view="badges"]',work:'[data-view="work"]',compare:'#compare41',pending:'#pending41',
  stats:'[data-view="stats"]',map:'[data-view="map"]',news:'[data-view="news"]',door:'[data-view="door"]',
  tickets:'[data-view="tickets"]',event:'[data-view="event"]',lots:'[data-field="kind"]',preview:'[data-field="preview"]',
  calendar:'#calendar41',inbox:'#news41',tasks:'#tasks41',guided:'#guided41',advice:'#advice41',
  identity:'[data-field="identity"]',floor:'[data-field="floor"]',balance:'[data-view="balance"]',
  create:'#new',research:'#research38',drafts:'#drafts38',rooms:'#first40',design49:'[data-view="design"]'};

export function localGuide(){
  const nav=document.querySelector('main #nav39');
  const task=document.querySelector('main #task41');
  const area=document.querySelector('main .sim47')?'simulation':nav?'room':task?'prep':document.querySelector('main #wizard41')?'wizard':document.querySelector('main #compose')?'editor':document.querySelector('main #first40')?'desk':
    /^#painel(?:\/|$)/.test(location.hash)?'panel':'';
  const prompts={
    prep:['Próximo passo'],wizard:['Como funciona?'],
    room:['Próximo passo',...(nav?.dataset.private==='true'?['Ensaio geral','Proposta comercial','Simular despesas','Simular público','Tarefas','Conquistas','Relatório','Automações','Portaria offline',...(nav.dataset.festival==='true'?['Festival']:[])]:[]),'Quantas vagas?','Ver mapa','Meus ingressos','Abrir avisos',...(nav?.dataset.closed==='true'?[]:['Como faço check-in?'])],
    editor:['Configurar assentos','Mover setores','Documentos','Ver prévia'],
    simulation:['Montar cronograma','Gerar ingresso','Scanner de entrada','Certificado'],
    desk:['Simulador','Indicadores','BatataPass','Tutorial','Criar com Tato','Comparar edições','Central de tarefas','Preparação','Calendário','Avisos','Operação privada'],
    panel:['Como começar?','Como emitir ingressos?']
  };
  const intros={simulation:'Vamos testar o evento? Posso explicar o cronograma, o QR e o certificado.',prep:'Vamos revisar a preparação desta edição?',wizard:'Em três passos vamos preparar seu evento.',room:'Posso conferir os números desta edição e abrir o mapa ou a carteira.',
    editor:'Vamos preparar o evento? Posso ajudar com a prévia e os setores.',
    desk:'Qual é a tarefa de hoje? Posso te levar direto à ferramenta certa.',
    panel:'Posso te orientar no painel exclusivo.'};
  return {area,prompts:prompts[area],intro:intros[area],answer:q=>guidance(q,area,nav?.dataset||{task:task?.textContent}),
    target:key=>Object.hasOwn(controls,key)?document.querySelector('main '+controls[key]):null};
}

const costumes={
  explorer:`<path fill="#048b7f" d="M-34 20Q3 41 33 20L25 34L5 39L-6 36L-27 45L-25 34Z"/>
    <path fill="#ffcd65" d="M-31-28L-25-43Q-23-49-6-46Q7-42 17-47L24-43L30-25Z"/>
    <path fill="#a95f31" d="M-29-32Q-6-27 28-35L30-26L-31-23Z"/>
    <path fill="#ffe4a9" d="M-41-24Q-35-31-3-28Q13-26 40-31Q51-18 9-18Q-43-14-41-24Z"/>
    <circle cx="-8" cy="32" r="7" fill="#fffde0"/><path d="M-10 36L-6 28" stroke="#f05037"/>`,
  maestro:`<path fill="#261b58" d="M-27-25L-35-47Q-1-57 27-49L24-24Z"/>
    <path stroke="#ea4867" stroke-width="6" d="M-25-31Q-4-26 23-32"/>
    <path fill="#452995" d="M-38-25Q-8-23 37-30L36-23Q-8-13-38-20Z"/>
    <path fill="#090f3b" d="M-31 23L-7 28L0 36L8 28L34 22L19 38H-17Z"/>
    <path fill="#fa416f" d="M-15 26L0 31L15 26L14 40L0 35L-14 40Z"/><circle cx="0" cy="33" r="4" fill="#ffcf37"/>`,
  royal:`<path fill="#9858cf" d="M-33 19Q1 37 34 19L26 39L7 37L0 44L-25 40Z"/>
    <path d="M-28 25Q-1 39 28 25" stroke="#fff" stroke-width="6" stroke-dasharray="4 4"/>
    <path fill="#ffe053" d="M-27-20L-34-47L-15-35L-5-53L10-37L28-50L23-24Q-5-18-27-20Z"/>
    <path fill="#ff4d6e" d="M-10-33L-4-41L3-33L-3-26Z"/><circle fill="#0ad5d4" cy="34" r="6"/>`,
  sky:`<path fill="#eaf7ff" d="M-36 20Q0 46 36 20L31 33Q0 49-31 33Z"/>
    <ellipse rx="38" ry="22" cy="-3" fill="#49cdff" fill-opacity=".2" stroke="#f1f7ff" stroke-width="4"/>
    <path d="M-29-9q5-9 18-10m4 0h3" stroke="white"/><rect x="-11" y="29" width="22" height="11" rx="4" fill="#2670d8"/>
    <circle class="glint44" cx="4" cy="34" r="2.5" stroke="none" fill="#7dffd0"/>`,
  director:`<path fill="#14264e" d="M-34 21Q0 36 34 21L17 36H-17Z"/>
    <path fill="#ff524e" d="M0 32L-13 25Q-21 24-16 42L0 35L16 42Q21 25 13 25Z"/>
    <circle fill="#ffd040" cy="33" r="5"/><path fill="#253b73" d="M-30-28Q-18-58 18-45L30-29Z"/>
    <path fill="#f5b340" d="M-29-30Q29-38 41-26Q18-17-29-30Z"/>`,
  show:`<path d="M-33 23Q1 42 33 23L23 36Q0 44-23 36Z" fill="#ff4494"/>
    <path fill="#322270" d="M-33-7H-2Q-2 14-18 12Q-30 12-33-7M33-7H2Q2 14 18 12Q30 12 33-7M-2-3H2"/>
    <path class="glint44" stroke="#ffc052" d="M-22-3l-4 5m12-5l-6 9M23-3l-6 9M15-3l-4 5"/>
    <path fill="#ffe347" d="M0 25l3 6 7 1-5 4 1 7-6-3-6 3 1-7-5-4 7-1Z"/>`,
  art:`<path fill="#e23754" d="M-32-25Q-52-38-15-47L-14-52L-6-54L-5-48Q32-47 30-33Z"/>
    <path fill="#0746b0" d="M-28 25Q0 34 28 25L19 38Q-4 41-28 31L-39 43L-46 34Z"/>
    <path stroke="#faf4ff" d="M-12 30v6M3 31v6M17 30v5"/>`,
  tech:`<path fill="#14be98" d="M-37 18L-9 28L0 35L10 28L37 18L23 36Q0 46-23 36Z"/>
    <path stroke="white" d="M-10 30v7m20-7v7"/>
    <g fill="none" stroke-width="3.6"><rect x="-33" y="-9" width="28" height="21" rx="8"/>
    <rect x="5" y="-9" width="28" height="21" rx="8"/><path d="M-5-2H5"/></g>`
};
export function dressed(event){
  const choice=event.studio?.outfit;
  const key=choice&&choice!=='auto'?choice:({orbita:'sky',mare:'director',luzes:'show',conexao:'tech',design:'art',cafe:'tech',encontro:'show',producao:'director',comunidade:'art'})[event.cover||event.media];
  if(!Object.hasOwn(costumes,key))return tato;
  return tato.replace(headset,`<g class="outfit44 outfit46 ${key}" data-costume="${key}" stroke="#071e46" stroke-width="2.7">${costumes[key]}</g>`+headset);
}
