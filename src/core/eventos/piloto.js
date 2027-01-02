import {estimate} from '../planos/precos.js';

export const checks=[
  ['owner','Responsável e canal de atendimento definidos'],
  ['venue','Local, capacidade, acessibilidade e autorizações conferidos'],
  ['privacy','Privacidade, cancelamentos e obrigações da oferta revisados'],
  ['mail','Remetente, cota e entrega dos avisos conferidos'],
  ['door','Recepção, conexão e alternativa sem internet combinadas'],
  ['after','Certificados, pesquisa e retorno da equipe planejados']
];
export const cashCheck=['money','Recebedor, tarifas, preços e devoluções homologados'];
export const required=d=>d.ticket_types.some(t=>t.price)?[...checks,cashCheck]:checks;
export const mailLoad=(size,codes,reminders,other=0)=>size+codes+reminders+other;
export const runSteps=['reserve','identify','admit','duplicate','close'];
export const options38={
  segment:{workshop:'Oficinas e cursos',group:'Comunidades',school:'Ensino',other:'Outro segmento'},
  channel:{partner:'Parceiro local',referral:'Indicação',direct:'Contato direto',social:'Redes sociais'},
  pain:{door:'Portaria',money:'Conferência de pagamentos',list:'Vagas e faltas',proof:'Certificados',help:'Dúvidas e reenvios',none:'Sem dificuldade clara'},
  phase:{interview:'Entrevista',scheduled:'Piloto combinado',pilot:'Piloto realizado',repeat:'Interesse em repetir',lost:'Sem continuidade'},
  plan:{encontro:'Encontro',serie:'Série',parceria:'Parceria'},
  interest:{unknown:'Sem resposta',yes:'Aceitaria o preço',maybe:'Precisa avaliar',no:'Recusou o preço'},
  blocker:{none:'Em avaliação',time:'Tempo',budget:'Orçamento',tools:'Prefere outra solução',access:'Precisa de outra função',timing:'Sem próxima data'}
};
export function model(input){
  const {plan,frequency:n,minutes,hourly,extra}=input;
  const cost=Math.round(minutes*hourly/60)+extra;
  const price=estimate(plan,n);
  const alternative=plan==='serie'?(Math.min(n,2)*5900+Math.min(Math.max(n-2,0),3)*4500+Math.max(n-5,0)*3900):price;
  return {price,alternative,cost,margin:price-cost*n,perEdition:Math.round(price/n)-cost};
}
export function interviewStats(rows){
  const pilots=rows.filter(r=>r.phase==='pilot'||r.phase==='repeat'||(r.phase==='lost'&&r.piloted));
  const returning=pilots.filter(r=>r.phase==='repeat').length;
  const channels=Object.entries(options38.channel).map(([key,title])=>{
    const selected=rows.filter(r=>r.channel===key);
    return {title,total:selected.length,tests:pilots.filter(r=>r.channel===key).length};
  });
  const pains=Object.entries(options38.pain).map(([key,title])=>({title,total:rows.filter(r=>r.pain===key).length})).sort((a,b)=>b.total-a.total);
  const times=pilots.map(r=>r.minutes).sort((a,b)=>a-b),i=Math.floor(times.length/2);
  return {total:rows.length,pilots:pilots.length,returning,channels,pains,
    median:times.length?(times[i]+times[times.length-1-i])/2:null,
    rate:pilots.length?Math.round(returning*100/pilots.length):null};
}
