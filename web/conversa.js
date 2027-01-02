import {priceText} from '../src/core/planos/precos.js';
import {normalize} from './ui.js';

// Classificador de intenções por vizinhos mais próximos, com vetores TF-IDF de palavras e trigramas.
const samples={
  plan:['quero organizar um evento','como planejar minha primeira oficina','gostaria de montar uma palestra','como realizar um encontro para pessoas','criar um curso','preciso de uma proposta comercial','ajuda para produzir um evento','quero oferecer uma aula','pretendo fazer uma oficina para alunos','divulgar meu evento'],
  password:['esqueci minha senha','nao lembro do acesso','redefinir senha','recuperar minha conta','trocar a senha','perdi senha do painel'],
  change:['editar meu evento','remarcar uma palestra','mudar a data','alterar o local da oficina','ampliar capacidade de vagas','cancelar meu evento como organizador'],
  attendance:['registrar a entrada de pessoas','como recepcionar a turma','ler o ingresso na porta','scanner de check in','marcar presença na recepção','conferir qr dos alunos'],
  saved:['favoritar','guardar eventos para depois','onde vejo meus favoritos','salvar uma atividade','o que faz o coracao'],
  delivery:['ingresso nao chegou no email','nao recebi o bilhete','mandam o ingresso por email','caixa de entrada vazia','preciso imprimir o ingresso','quanto demora a mensagem'],
  ticket:['baixar ingresso em pdf','salvar bilhete em pdf','meu qr code','onde fica meu ingresso','perdi o codigo','consultar minha inscricao','como pego o bilhete'],
  schedule:['proximos eventos','quais oficinas estao abertas','quero participar de uma palestra','agenda','quando tem encontro','tem vagas na cidade','inscrever na oficina','buscar curso'],
  greeting:['ola','bom dia','boa tarde','boa noite','oi tudo bem','como pode me ajudar']
};
function terms(input){
  const words=normalize(input).split(/[^a-z0-9]+/).filter(w=>w.length>=2&&!['de','do','da','para','me','em','um','uma','na','no','como'].includes(w));
  const set=new Set();
  for(const w of words){
    set.add(':'+w);
    const padded=' '+w+' ';
    for(let i=0;i+3<=padded.length;i++)set.add(padded.slice(i,i+3));
  }
  return [...set];
}
const corpus=Object.entries(samples).flatMap(([intent,texts])=>texts.map(text=>({intent,features:terms(text)})));
const freq=new Map();
for(const row of corpus)for(const t of row.features)freq.set(t,(freq.get(t)||0)+1);
function vector(words){
  const v=new Map(words.map(t=>[t,(t.startsWith(':')?1.6:1)*Math.log(1+corpus.length/(freq.get(t)||1))]));
  const length=Math.hypot(...v.values())||1;
  for(const [key,val] of v)v.set(key,val/length);
  return v;
}
for(const row of corpus)row.v=vector(row.features);
export function classify(q){
  const v=vector(terms(q)),scores=new Map();
  const ranked=corpus.map(row=>{
    let s=0;
    for(const [t,w] of row.v)s+=w*(v.get(t)||0);
    return {intent:row.intent,s};
  }).sort((a,b)=>b.s-a.s);
  for(const {intent,s} of ranked.slice(0,3))scores.set(intent,(scores.get(intent)||0)+s*s);
  return ranked[0].s<0.29?'other':[...scores].sort((a,b)=>b[1]-a[1])[0][0];
}
const responses={
  greeting:['Olá! Posso consultar a agenda ou planejar uma turma com você. Que tipo de atividade está procurando?','eventos','Explorar eventos'],
  password:['No painel, escolha Esqueci minha senha. Use o e-mail da sua conta e abra o link recebido para definir a nova senha.','painel','Recuperar acesso'],
  change:['Em Meus eventos, use Editar ou Cancelar evento antes do início e da primeira presença. Ao aumentar a capacidade, as vagas passam para a fila em ordem de chegada.','painel','Abrir painel'],
  attendance:['No painel, escolha Lista e check-in e leia o QR com a câmera ou digite o código. A entrada abre duas horas antes da atividade.','painel','Registrar presença'],
  saved:['Toque no coração de uma atividade para guardá-la neste navegador. Você pode removê-la tocando de novo.','favoritos','Ver favoritos'],
  delivery:['Confira o spam. Se o envio estiver ativo, a fila é consultada a cada cinco minutos. O código da tela de confirmação também abre o ingresso.','ingresso','Meu ingresso']
};
export function converse(question,session,prelaunch=false){
  const q=normalize(question);
  const quantity=q.match(/\b(\d{1,3})\s+(?:edicoes|edicao|datas?|eventos?)\b/);
  if(quantity&&/preco|custa|valor|plano|serie|orcamento|parceria/.test(q)){
    const n=Number(quantity[1]);
    if(n>0&&n<=365){
      const plan=/parceria|apoio/.test(q)?'parceria':n===1&&!/serie/.test(q)?'encontro':'serie';
      const name={serie:'Série',encontro:'Encontro',parceria:'Parceria'}[plan];
      return {text:name+' · '+priceText(plan,n)+'. Estimativa sujeita à confirmação da equipe.',links:[{label:prelaunch?'Simular meu evento':'Pedir proposta',href:'#organizar/'+plan+'-'+n}]};
    }
  }
  if(/pix|financeiro|seguir|seguindo|cadastrar organizacao|criar organizacao|pesquisa|avaliar|lembrete|preciso de conta|criar conta|estudio|plano|orcamento|preco|valor|certificado/.test(q))return;
  const intent=classify(q);
  const type=q.match(/\b(oficina|palestra|encontro|aula|curso|workshop|festival)\b/)?.[1];
  const n=Number(q.match(/\b\d{1,5}\b/)?.[0]);
  const route=([text,href,label])=>({text,links:[{href:'#'+href,label}]});
  if(intent==='plan'||(session.planning && (n||type||/^(sim|quero|pode|vamos)/.test(q)))){
    session.planning=true;
    if(n)session.size=n;
    if(type)session.type=type;
    const kind=session.type||'evento';
    const size=session.size;
    if(!size)return route(['Vamos planejar. Quantas pessoas você espera para a atividade?','organizar',prelaunch?'Simular meu evento':'Solicitar proposta']);
    const groups=Math.ceil(size/5);
    const tip=kind==='oficina'?'Separe os materiais para até '+groups+' grupos de cinco e reserve dez minutos para a recepção.':'Confirme a capacidade do local e teste o leitor de QR antes de abrir as portas.';
    return route(['Para '+kind+' com '+size+' pessoas, comece com '+size+' vagas e deixe a lista de espera absorver a procura extra. '+tip,'organizar/'+kind+'-'+size,'Continuar com esses dados']);
  }
  if(intent!=='other')session.planning=false;
  if(responses[intent])return route(responses[intent]);
}
