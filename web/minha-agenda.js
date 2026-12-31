import {$,api,date,hour,esc,goBack,icon} from './ui.js';
import {calendar,download} from './evento.js';
import {puppet} from './mascote.js';
import {burst} from './palco.js';
const key=d=>new Date(Date.parse(d)-10800000).toISOString().slice(0,10);
const recent=t=>!t.cancelled_at&&t.state!=='cancelled';
const eligible=t=>recent(t)&&t.state==='confirmed';
const badges=tickets=>[
  ['Primeiro ingresso','Garanta sua primeira vaga.',tickets.some(eligible)],
  ['Presença marcada','Faça check-in em um evento.',tickets.some(t=>t.checked_at)],
  ['Colecionador','Participe de três encontros.',tickets.filter(t=>t.checked_at).length>=3],
  ['Aprendiz','Conquiste um certificado.',tickets.some(t=>t.cert_code)]
];
export async function highlights(node){
  const data=await api('wallet');
  if(!node?.isConnected||!data.connected)return;
  const earned=badges(data.tickets),done=earned.filter(x=>x[2]).length;
  const notices=data.notices.filter(n=>n.unread).length;
  const next=data.tickets.filter(t=>eligible(t)&&Date.parse(t.starts_at)>Date.now()).at(-1);
  const phrase=next?'Seu próximo encontro é '+date(next.starts_at,{day:'numeric',month:'long'})+' às '+hour(next.starts_at)+'.':
    done?'Você já desbloqueou '+done+' de 4 conquistas.':'Vamos encontrar seu primeiro evento?';
  node.innerHTML=`<nav class="quick37" aria-label="Atalhos da conta">
    <a href="#conta/agenda">${icon('calendar')} Meu calendário</a>
    <a href="#carteira/avisos">${icon('ticket')} Avisos${notices?` <b>${notices} ${notices===1?'novo':'novos'}</b>`:''}</a>
    <a href="#conta/pagamentos">${icon('arrow')} Pagamentos</a></nav>
    <section class="badges37"><button type="button" class="friend37" aria-label="Pedir uma dica ao mascote">${puppet}</button>
      <div><p class="eyebrow">Conquistas · ${done}/4</p><h2 role="status">${esc(phrase)}</h2>
      <div class="badgeRow37">${earned.map(([title,tip,on],i)=>`<button type="button" data-badge="${i}" class="${on?'earned':''}">
        <span aria-hidden="true">${on?'★':'☆'}</span> ${title}<span class="sr">${on?' · conquistado':' · pendente'}</span></button>`).join('')}</div>
      <p>Toque em uma conquista para ver como funciona.</p></div></section>`;
  const friend=node.querySelector('.friend37'),headline=node.querySelector('h2');
  let count=0;
  function react(text,love){
    headline.textContent=text;
    friend.classList.toggle('love',love);
    if(document.documentElement.classList.contains('playing')){
      friend.animate([{transform:'rotate(-8deg)'},{transform:'translateY(-14px) rotate(10deg)'},{transform:'none'}],{duration:460});
      burst(friend,love?'heart':'party');
    }
  }
  friend.onclick=()=>react([notices?'Você tem avisos para ler na carteira.':'Siga uma organização para ver as novas datas.',
    next?'Salve o próximo evento na agenda do celular.':'Explore a agenda e procure uma atividade na sua cidade.',phrase][count++%3],count%2===1);
  node.querySelectorAll('[data-badge]').forEach(b=>b.onclick=()=>{
    const [title,tip,on]=earned[b.dataset.badge];react(on?title+' desbloqueado! '+tip:tip,on);
  });
}
export async function personalCalendar(scope,following){
  const data=await api('wallet');
  if(!scope.isConnected)return;
  const own=data.tickets.filter(recent),ids=new Set(own.map(t=>t.event_id));
  const list=[...own.map(t=>({...t,id:t.event_id,kind:t.state==='waiting'?'Na fila':'Inscrição'})),
    ...following.filter(e=>!ids.has(e.id)).map(e=>({...e,kind:'Seguindo'}))].sort((a,b)=>Date.parse(a.starts_at)-Date.parse(b.starts_at));
  const today=key(new Date().toISOString());
  let month=new Date(today.slice(0,7)+'-01T12:00:00Z'),selected='';
  scope.innerHTML=`<section class="wrap page">${goBack('#conta','Minha conta')}
    <p class="eyebrow">Horário de Brasília</p><h1>Meu calendário</h1>
    <div class="agenda37"><div class="box">
    <div class="month37"><button id="prev37" aria-label="Mês anterior">←</button><h2 id="month37" aria-live="polite"></h2><button id="next37" aria-label="Próximo mês">→</button></div>
    <div class="grid37" id="grid37"></div>
    <div class="actions"><button class="textBtn" id="today37">Hoje</button><button class="textBtn" id="monthAll37">Ver mês todo</button></div></div>
    <section><h2>Seus compromissos</h2><label>Mostrar<select id="filter37"><option value="">Tudo</option><option>Inscrição</option><option>Na fila</option><option>Seguindo</option></select></label>
    <div id="agendaItems37" aria-live="polite"></div><a class="textBtn" href="#eventos">Explorar eventos ${icon('arrow')}</a></section></div></section>`;
  function draw(){
    const prefix=key(month.toISOString()).slice(0,7);
    const items=list.filter(e=>key(e.starts_at).startsWith(prefix)&&(!$('#filter37').value||$('#filter37').value===e.kind));
    $('#month37').textContent=date(month.toISOString(),{month:'long',year:'numeric'});
    const days=new Date(Date.UTC(month.getUTCFullYear(),month.getUTCMonth()+1,0)).getUTCDate();
    $('#grid37').innerHTML=['D','S','T','Q','Q','S','S'].map(d=>`<span>${d}</span>`).join('')+
      '<span></span>'.repeat(month.getUTCDay())+Array.from({length:days},(_,i)=>{
        const day=prefix+'-'+String(i+1).padStart(2,'0'),n=items.filter(e=>key(e.starts_at)===day).length;
        return `<button data-day="${day}" class="${n?'marked':''}" aria-pressed="${selected===day}" ${day===today?'aria-current="date"':''} aria-label="Dia ${i+1}, ${n} ${n===1?'evento':'eventos'}">${i+1}</button>`;
      }).join('');
    $('#grid37').querySelectorAll('button').forEach(b=>b.onclick=()=>{
      const id=b.dataset.day;selected=selected===id?'':id;draw();$('#grid37 [data-day="'+id+'"]').focus();
    });
    const chosen=items.filter(e=>!selected||key(e.starts_at)===selected);
    $('#agendaItems37').innerHTML=chosen.map((e,i)=>`<article class="box"><p class="eyebrow">${e.kind} · ${date(e.starts_at,{day:'numeric',month:'short'})} · ${hour(e.starts_at)}</p>
      <h3>${esc(e.title)}</h3><p>${esc(e.city)}</p><div class="actions">
      <a class="textBtn" href="${e.kind==='Seguindo'?'#evento/'+e.id:'#carteira'}">${e.kind==='Seguindo'?'Ver evento':'Abrir carteira'}</a>
      ${eligible(e)?`<button class="textBtn" data-ics="${i}">Baixar .ics</button>`:''}</div></article>`).join('')||'<p>Sem atividades neste período. As inscrições e a agenda das organizações que você segue aparecem aqui.</p>';
    $('#agendaItems37').querySelectorAll('[data-ics]').forEach(b=>b.onclick=()=>download('BatataCore.ics',calendar(chosen[b.dataset.ics]),'text/calendar;charset=utf-8'));
  }
  for(const [id,n] of [['prev37',-1],['next37',1]])$('#'+id).onclick=()=>{month.setUTCMonth(month.getUTCMonth()+n);selected='';draw();};
  $('#monthAll37').onclick=()=>{selected='';draw();};
  $('#today37').onclick=()=>{selected=today;month=new Date(today.slice(0,7)+'-01T12:00:00Z');draw();};
  $('#filter37').onchange=draw;draw();
}
