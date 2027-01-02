import {esc,date,hour,icon} from './ui.js';
import {download} from './evento.js';
import {csv} from './metricas.js';
import {dayDate} from '../src/core/eventos/acesso43.js';
import {money} from '../src/core/planos/precos.js';
import {report49} from '../src/core/ensaios/indicadores49.js';

const pct=(a,b)=>b?Math.round(a*100/b)+'%':'—';
const windowLabel=s=>'Dia '+s.day+' · '+hour(s.start)+'–'+hour(s.start+900000);
export function export49(report,title,day){
  const rows=[['BatataCore',title,'Simulação privada',day?'Dia '+day:'Todos os dias'],
    ['Modalidade','Capacidade','Confirmados','Pendentes','Fila','Cancelados','Pessoas presentes','Entradas','Receita simulada (centavos)'],
    ...report.rows.map(r=>[r.label,r.capacity,r.confirmed,r.pending,r.waiting,r.cancelled,r.present,r.entries,r.gross]),[],
    ['Modalidade','Lote','Confirmados','Presentes','Receita simulada (centavos)'],
    ...report.batches.map(b=>[b.name,b.batch,b.confirmed,b.present,b.gross]),[],
    ['Dia do evento','Início do intervalo (Brasília)','Entradas em 15 min'],
    ...report.flow.map(s=>[s.day,date(s.start)+' '+hour(s.start),s.count])];
  return '\ufeff'+rows.map(r=>r.map(csv).join(';')).join('\r\n');
}

export function analytics(root,room){
  const d=room.details,days=report49(room).days;
  root.innerHTML=`<div class="box report49"><div class="heading49"><div><p class="eyebrow">${room.closed?'Fechamento':'Parcial'} · Dados de ensaio</p>
    <h2>Relatório de participação</h2></div><button class="btn navy" id="csv49">Baixar CSV ${icon('down')}</button></div>
    <div class="filters49"><label>Modalidade<select id="sector49"><option value="">Todas</option>${d.ticket_types.map(t=>`<option>${esc(t.name)}</option>`).join('')}</select></label>
    <label ${days===1?'hidden':''}>Presença por dia<select id="day49"><option value="0">Todos os dias</option>${Array.from({length:days},(_,i)=>`<option value="${i+1}">Dia ${i+1} · ${date(dayDate(d,i+1))}</option>`).join('')}</select></label></div>
    <div id="numbers49"></div></div>`;
  const q=s=>root.querySelector(s);
  function draw(){
    const day=Number(q('#day49').value),report=report49(room,day,q('#sector49').value);
    const {total:t,peak,flow,missing,average,scores,batches,rows}=report;
    const figures=[['Ocupação confirmada',pct(t.confirmed,report.capacity)],['Comparecimento',pct(t.present,t.confirmed)],
      [room.closed?'Ausentes':'A receber',missing],['Receita simulada',money(t.gross)]];
    q('#numbers49').innerHTML=`<div class="metrics49">${figures.map(([label,n])=>`<div><strong>${n}</strong>${label}</div>`).join('')}</div>
      <p role="status">${t.confirmed} ${t.confirmed===1?'confirmado':'confirmados'} · ${t.present} ${t.present===1?'pessoa presente':'pessoas presentes'} · ${t.entries} ${t.entries===1?'entrada':'entradas'} · ${t.waiting} na fila</p>
      ${days>1?'<small>O dia filtra presenças e entradas. Cada passe conta uma vez na ocupação e na receita.</small>':''}
      <h3>Fluxo de chegada</h3>
      ${peak?`<p>Maior movimento · ${windowLabel(peak)} · ${peak.count} ${peak.count===1?'entrada':'entradas'}</p>
        <div class="bars49">${flow.map(s=>`<div><span>${windowLabel(s)}</span><progress value="${s.count}" max="${peak.count}" aria-label="${windowLabel(s)}"></progress><b>${s.count}</b></div>`).join('')}</div>
        <small>Horário de Brasília · Confirmações no servidor, agrupadas a cada 15 minutos.</small>`:'<p>Nenhuma entrada com horário registrada nesta seleção.</p>'}
      <h3>Desempenho por lote</h3>${batches.map(b=>`<div class="batch49"><b>${esc(b.name)} · Lote ${b.batch}</b><span>${b.present} de ${b.confirmed} presentes · ${pct(b.present,b.confirmed)}</span><b>${money(b.gross)}</b></div>`).join('')||'<p>Aguardando a primeira confirmação.</p>'}
      ${rows.filter(r=>r.waiting).map(r=>`<p>${esc(r.label)} · ${r.waiting} na fila · ${r.available} vagas livres · ${r.pending} pagamentos pendentes</p>`).join('')}
      ${scores?`<p>Avaliação da edição · ${average.toFixed(1).replace('.',',')}/5 em ${scores} respostas na seleção de modalidades</p>`:''}`;
    q('#csv49').onclick=()=>download('BatataCore-participacao.csv',export49(report,d.title,day),'text/csv;charset=utf-8');
  }
  q('#sector49').onchange=q('#day49').onchange=draw;draw();
}
