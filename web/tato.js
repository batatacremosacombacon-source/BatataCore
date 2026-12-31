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
      return hint('Na Portaria, selecione o nome ou informe o código e confira a reserva antes de confirmar. Cada ingresso permite uma entrada.','door','Ir à portaria');
    if(/ingress|carteira|codigo|qr|certific|pagamento|pix|pdf|cancelar|avali/.test(text)||closed)
      return hint(closed?'Na carteira, abra um ingresso com presença para avaliar a experiência e consultar o certificado, quando disponível.':
        'Escolha uma reserva na carteira. Se for paga, simule o pagamento para liberar o ingresso. O PDF com QR fica disponível na edição privada. A demonstração usa um código fictício.','tickets','Abrir ingressos');
    return hint('Para começar, escolha uma modalidade e reserve com um nome de teste. Quando o setor gratuito lotar, a fila assume os lugares liberados por ordem de inscrição.','event','Ver evento');
  }
  if(area==='editor'){
    if(/mapa|lugar|assento|setor|fileira|cor|ingress/.test(text))
      return hint('Em Ingressos, defina a cor e a quantidade de lugares por fileira. Dê um nome diferente a cada setor numerado. Use a aba Mapa para testar a escolha.','lots','Configurar modalidades');
    return hint('A prévia muda junto com o formulário. Você pode salvar o rascunho incompleto e voltar depois. Complete os dados antes de abrir a edição privada.','preview','Conferir prévia');
  }
  if(area==='desk'){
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

const controls={stats:'[data-view="stats"]',map:'[data-view="map"]',news:'[data-view="news"]',door:'[data-view="door"]',
  tickets:'[data-view="tickets"]',event:'[data-view="event"]',lots:'[data-field="kind"]',preview:'[data-field="preview"]',
  create:'#new',research:'#research38',drafts:'#drafts38',rooms:'#private39'};

export function localGuide(){
  const nav=document.querySelector('main #nav39');
  const area=nav?'room':document.querySelector('main #compose')?'editor':document.querySelector('main #private39')?'desk':
    /^#painel(?:\/|$)/.test(location.hash)?'panel':'';
  const prompts={
    room:['Próximo passo','Quantas vagas?','Ver mapa','Meus ingressos','Abrir avisos',...(nav?.dataset.closed==='true'?[]:['Como faço check-in?'])],
    editor:['Configurar assentos','Ver prévia'],
    desk:['Criar evento','Meus rascunhos','Operação privada','Validação comercial'],
    panel:['Como começar?','Como emitir ingressos?']
  };
  const intros={room:'Posso conferir os números desta edição e abrir o mapa ou a carteira.',
    editor:'Vamos preparar o evento? Posso ajudar com a prévia e os setores.',
    desk:'Qual é a tarefa de hoje? Posso te levar direto à ferramenta certa.',
    panel:'Posso te orientar no painel exclusivo.'};
  return {area,prompts:prompts[area],intro:intros[area],answer:q=>guidance(q,area,nav?.dataset),
    target:key=>Object.hasOwn(controls,key)?document.querySelector('main '+controls[key]):null};
}
