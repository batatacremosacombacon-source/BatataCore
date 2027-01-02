import {localOnly,sensitive} from '../src/core/assistente-tato/privacidade.js';
import {tato,localGuide,dressed} from './tato.js';
import {converse} from './conversa.js';
import {normalize, date, hour,link,$,api} from './ui.js';

export function answer(question,events,lastId,prelaunch=false) {
  const q=normalize(question);
  const route=(text,href,label)=>({text,links:[{href,label}]});
  if(/\btato\b|mascote|quem e voce/.test(q))return route('Sou o Tato, o mascote do BatataCore. Posso te acompanhar do mapa de lugares até a portaria. Abra a demonstração e me chame lá.','#demo','Experimentar com Tato');
  if(/mapa|setor|assento|lugar marcado/.test(q))return route('Na oficina de exemplo, escolha a modalidade e um assento livre. O lugar aparece na carteira de ingressos e na portaria.','#demo','Conhecer o mapa');
  if (/demonstracao|sala privada|area privada|operacao privada/.test(q))return route('Na demonstração, escolha um lote, emita um ingresso fictício e assuma a portaria. A sala que salva os dados fica no painel exclusivo do proprietário.','#demo','Abrir demonstração');
  if (/rascunho|validacao comercial/.test(q))return route('No painel da organização, abra Rascunhos privados para preparar datas, testar a portaria e conferir o ingresso de exemplo. A pesquisa comercial fica com a administração central.','#painel','Abrir painel');
  if (/ensaio|pre.lancamento|experimentar|testar entrada/.test(q))return route('Faça uma inscrição fictícia, confira o código na portaria e tente entrar duas vezes. O ensaio é livre e não gera cobrança ou ingresso válido.','#ensaio','Fazer o ensaio');
  if(prelaunch&&/pix|pagar|comprar|inscr(e|i)|publicar|lancamento/.test(q))return route('Estamos em pré-lançamento. Inscrições reais, pagamentos e publicação estão fechados. Você pode testar a portaria com dados fictícios.','#ensaio','Experimentar agora');
  if(prelaunch&&/organizar|proposta|contratar|plano|orcamento|preco|valor/.test(q))return route('Os planos estão em estudo. Simule uma edição gratuita ou uma série de datas, sem enviar dados de contato.','#planos','Simular planos');
  if (/pix|financeiro/.test(q))return route('Nas organizações com Pix habilitado, entre com o e-mail da compra. Em Pagamentos você pode retomar uma cobrança e solicitar devolução.','#conta/pagamentos','Meus pagamentos');
  if (/seguir|seguindo/.test(q))return route('Na página de um evento, abra o nome da organização e escolha Seguir organização. As próximas datas aparecem em Minha conta.','#conta','Minha conta');
  if (/cadastrar organizacao|criar organizacao|meu espaco/.test(q))return route('Entre com seu e-mail, apresente a organização e acompanhe a análise na conta. Após a aprovação, o painel fica disponível ali.','#conta/organizar','Cadastrar organização');
  if (/lembrete|lembra[r ]/.test(q))return route('Em inscrições feitas com mais de um dia de antecedência, marque o lembrete. Você pode desativá-lo no ingresso. A mensagem só vai para vagas confirmadas.','#ingresso','Consultar ingresso');
  if (/avaliar|avaliacao|pesquisa|satisfacao/.test(q))return route('Depois do encerramento, abra o ingresso com presença registrada e responda à pesquisa. Há uma resposta por ingresso.','#carteira','Ver histórico');
  if (/criar conta|preciso de conta|cadastro/.test(q))return route((prelaunch?'O ensaio funciona sem cadastro.':'Você pode se inscrever sem cadastro.')+' Em Criar conta, informe nome e e-mail e confirme o código recebido. Na sua conta, edite o perfil, abra a carteira e solicite seu painel.','#conta/criar','Criar conta');
  if (/logo|identidade|modelo de certificado|estudio/.test(q))return route('No painel, abra Personalizar marca e documentos para editar a logo, as cores e os textos do ingresso e do certificado.','#painel','Abrir painel');
  if (/cancel|desist/.test(q)) return route('Antes do início, abra o ingresso pelo código e escolha Cancelar inscrição. A próxima pessoa da fila recebe a vaga automaticamente. Um ingresso com presença registrada não pode ser cancelado.','#ingresso','Consultar ingresso');
  if (/minha conta|carteira|recuperar ingresso|perdi|historico|perdi meu codigo|recuperar inscricao/.test(q))return route('Entre na carteira com o mesmo e-mail da inscrição. O código de oito dígitos abre seus ingressos, histórico, avisos e certificados. Nunca envie o código pelo chat.','#carteira','Minha carteira');
  if (/plano|contratar|orcamento/.test(q))return route('Encontro é grátis para uma data. Série custa de R$ 39 a R$ 59 por edição. Parceria começa em R$ 249 por edição. Simule o valor e peça uma proposta.','#planos','Comparar planos');
  if (/modalidade|tipo de ingresso|categorias de ingresso/.test(q))return route('Cada modalidade tem vagas e fila próprias. Escolha uma na página do evento e confira o que levar. O nome da modalidade também aparece no PDF.','#eventos','Ver eventos');
  if (/calendario|salvar na agenda|adicionar na agenda/.test(q))return route('Abra o evento ou seu ingresso confirmado e use Salvar na agenda. Abra o arquivo .ics no seu calendário.','#ingresso','Meu ingresso');
  if (/banner|paleta|personaliza/.test(q))return route('No painel, abra Novo evento ou Editar. Escolha uma cor, envie uma imagem de até 6 MB e confira o recorte na prévia antes de publicar.','#painel','Abrir painel');
  if (/espera|fila|lotad/.test(q)) return route('Se a turma lotar, entre na lista de espera. Assim que surgir uma vaga, a primeira inscrição da fila daquela modalidade será confirmada. Guarde o código para acompanhar pelo site.','#ingresso','Consultar situação');
  if (/valid|autentic/.test(q)) return route('Digite o código impresso no certificado para conferir evento e carga horária.','#validar','Validar certificado');
  if (/certif|carga hor/.test(q)) return route('Quando o evento oferece certificado, ele aparece no ingresso depois que a equipe confirma sua presença. Escolha Baixar certificado em PDF.','#ingresso','Abrir meu ingresso');
  if (/pague|pre[cç]o|pagamento|custo|taxa|valor/.test(q))return route('Confira o preço de cada lote na página do evento. Para organizar, há uma edição gratuita ou apoio por edição. Simule o valor sem compromisso.','#planos','Simular preços');
  if (/organizar|criar|publicar|proposta/.test(q))return route('Uma pessoa da organização pode solicitar uma proposta. Quem já tem acesso cadastra data, local e limite de vagas no painel.','#organizar','Conhecer o piloto');
  if (/painel|leitor|escanear/.test(q))return route('Entre na conta da sua organização e escolha Lista e check-in. A câmera só é ligada quando você pede a leitura. Também é possível digitar o código.','#painel','Ir ao painel');
  if (/qr|pdf|baixar|meu ingresso|meu codigo|perdi|check.?in/.test(q))return route('Após confirmar a vaga, use Baixar ingresso em PDF para guardar o QR no celular. Para baixar de novo, digite o código em Meu ingresso. Se perdeu o código, entre em Minha carteira com o e-mail da inscrição.','#ingresso','Meu ingresso');
  if (/batata|origem|historia/.test(q))return route('O BatataCore nasceu de um projeto acadêmico para simplificar inscrições em palestras e oficinas.','#sobre','Ler a história');
  const clean=q.replace(/\bbh\b/g,'belo horizonte');
  const words=clean.split(/\W+/).filter(w=>w.length>=3 && !['tem','para','uma','dos','nos','onde','com','que','das','qual','dia','aqui','mais','por'].includes(w));
  if(!events.length && /eventos|agenda|programacao|inscri|inscre|oficina|palestra|vagas|exemplo|cafe|design|conexao/.test(q))
    return route('No momento não há inscrições abertas. Você pode ver os vídeos de exemplo e planejar sua própria atividade.','#eventos','Ver exemplos');
  const scored=events.map(e=>{
    const target=normalize([e.title,e.city,e.category,e.venue].join(' '));
    return {event:e,score:words.filter(w=>target.includes(w)).length};
  });
  const high=Math.max(0,...scored.map(s=>s.score));
  let matches=high?scored.filter(s=>s.score===high).map(s=>s.event):[];
  if(!matches.length && lastId && /onde|quando|vagas|hora|local|endereco/.test(q))matches=events.filter(e=>e.id===lastId);
  if(!matches.length && /eventos|agenda|proxim|programacao|inscre|inscri|vagas/.test(q))matches=events;
  if(matches.length){
    const e=matches[0];
    return {
      text: matches.length===1 ? `${e.title} acontece em ${date(e.starts_at)}, às ${hour(e.starts_at)} (Brasília). Local de encontro em ${e.city}, ${e.venue}. ${e.available ? (e.available===1?'Resta uma vaga.':'Restam '+e.available+' vagas.') : 'Há lista de espera.'}`:
        'Estas são as próximas opções da agenda. Escolha uma para consultar as vagas.',
      links: matches.slice(0,4).map(item=>({href:link(item),label:item.title+' · '+date(item.starts_at,{day:'numeric',month:'short'})})),
      lastId:matches.length===1?e.id:null
    };
  }
  return route('Posso ajudar com eventos da agenda, inscrição, lista de espera, QR ou certificado. Pergunte pelo nome do evento ou pela cidade.','#eventos','Consultar agenda');
}

export function setupAssistant(){
  const chat=$('#chat'),history=$('#history'),form=$('#ask');
  let list=[],lastId=null,context=[],busy=false,session={},cloud=false,prelaunch=true;
  api('config').then(cfg=>{cloud=cfg.assistant;prelaunch=cfg.prelaunch;}).catch(()=>{});
  $('#clearChat').onclick=()=>{if(busy)return;context=[];session={};lastId=null;history.replaceChildren();form.elements.question.focus();};
  for(const avatar of document.querySelectorAll('.tato40'))avatar.innerHTML=tato;
  const hello=$('#hello');
  function reset(){
    context=[];session={};lastId=null;history.replaceChildren();form.reset();
    hello.classList.remove('happy40');delete hello.dataset.feel;
  }
  chat.onclose=reset;
  window.addEventListener('hashchange',()=>chat.close());
  window.addEventListener('pagehide',()=>{chat.close();reset();});
  document.addEventListener('click',e=>{if(e.target.closest('[data-guide]'))$('#help').click();});
  $('#help').onclick=()=>{
    reset();
    const costume=document.querySelector('.passport46 [data-salute] .outfit46')?.dataset.costume;
    hello.innerHTML=costume?dressed({studio:{outfit:costume}}):tato;
    const guide=localGuide();
    $('#allowAI').parentElement.hidden=!!guide.area||!cloud;
    $('#mode').textContent=guide.area?'Guia local · Só neste navegador':'Guia do BatataCore';
    say('Oi, sou o Tato! '+(guide.intro||'Quer conhecer a oficina de exemplo ou entender como funciona o ingresso?'));
    const chips=chat.querySelector('.suggestions');
    chips.replaceChildren();
    for(const title of guide.prompts||['Como escolher assento?','Operação privada','Próximos eventos','Meu QR Code','Certificado']){
      const b=document.createElement('button');b.textContent=title;b.onclick=()=>ask(title);chips.append(b);
    }
    form.elements.question.placeholder=guide.area?'Como posso ajudar?':'Ex. Como funciona o ingresso?';
    chat.showModal();form.elements.question.focus({preventScroll:true});
  };
  function say(text,fromUser=false) {
    const p=document.createElement('p');p.textContent=text;
    if(fromUser)p.className='userMessage';
    history.appendChild(p);
    history.scrollTop=history.scrollHeight;
    return p;
  }
  async function ask(q){
    if(!q.trim()||busy)return;
    busy=true;$('#clearChat').disabled=true;form.querySelector('button').disabled=true;
    say(q,true);hello.dataset.feel='waiting';
    const out=say('Consultando…');
    try {
      const guide=localGuide();
      if(guide.area){
        const result=guide.answer(q);
        out.textContent=result.text;
        const target=guide.target(result.action);
        if(target){
          const jump=document.createElement('button');jump.className='textBtn';jump.textContent=result.label+' →';
          jump.onclick=()=>{chat.close();if(target.isConnected)target.click();};
          out.append(jump);
        }
        return;
      }
      const useAI=$('#allowAI').checked;
      const local=localOnly(q);
      const reply=useAI&&cloud&&!local?await api('assistant',{question:q,context}).catch(()=>null):null;
      if(!out.isConnected)return;
      const result=(!/mascote|\btato\b|assento|mapa|operacao privada/.test(normalize(q))&&!local&&converse(q,session,prelaunch))||answer(q,list,lastId,prelaunch);
      if(reply?.text){
        result.text=reply.text;
        context=[...context,{role:'user',text:q},{role:'assistant',text:reply.text}].slice(-4);
      }else if(useAI)context=[];
      $('#mode').textContent=reply?.text?'IA · Agenda pública':useAI?'IA local':'Guia local';
      if('lastId' in result)lastId=result.lastId;
      out.textContent=(sensitive(q)?'Por segurança, evite informar dados pessoais aqui. ':'')+result.text;
      for (const item of result.links) {
        const a=document.createElement('a');a.href=item.href;a.textContent=item.label;
        a.onclick=()=>chat.close();out.appendChild(a);
      }
    }catch{out.textContent='Não consegui atualizar a agenda. Tente novamente em instantes.';}
    finally{
      busy=false;$('#clearChat').disabled=false;form.querySelector('button').disabled=false;
      if(out.isConnected){hello.dataset.feel=/nao consegui|nao entendi|qual|duvida/.test(normalize(out.textContent))?'doubt':'joy';hello.classList.add('happy40');history.scrollTop=history.scrollHeight;}
    }
  }
  form.onsubmit=event=>{event.preventDefault();ask(form.elements.question.value);form.reset();};
  return events=>{list=events;};
}
