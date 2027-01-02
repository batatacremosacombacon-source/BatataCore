import {readFile} from 'node:fs/promises';
import {PDFDocument,rgb} from 'pdf-lib';
import fontkit from '@pdf-lib/fontkit';
import {dayCount,hasEntered} from '../../core/eventos/acesso43.js';
import {statement} from '../../core/eventos/numeros.js';
import {sums} from '../../core/eventos/indicadores.js';
import {money} from '../../core/planos/precos.js';

const asset=name=>readFile(new URL('./'+name,import.meta.url));
const navy=rgb(.055,.14,.29),muted=rgb(.28,.36,.47),gold=rgb(1,.63,.21),wash=rgb(.94,.96,.99);
const white=rgb(1,1,1),green=rgb(.05,.43,.34),berry=rgb(.72,.1,.22);
const pct=(n,d)=>d?Math.round(100*n/d)+'%':'—';

export async function summaryPDF(room){
  const doc=await PDFDocument.create(),page=doc.addPage([595,842]);
  doc.registerFontkit(fontkit);
  doc.setTitle('Relatório executivo • BatataCore');
  doc.setAuthor('BatataCore');
  doc.setLanguage('pt-BR');
  const [regular,bold,mark]=await Promise.all([
    ...[400,800].map(async weight=>doc.embedFont(await asset('nunito-'+weight+'.ttf'),{subset:true})),
    doc.embedPng(await asset('marca.png'))
  ]);
  const chars=new Set(regular.getCharacterSet());
  function put(value,x,y,max,size=11,font=regular,color=navy,right=false){
    const text=[...String(value).normalize('NFC').replace(/\s+/g,' ')].map(c=>chars.has(c.codePointAt(0))?c:'?').join('');
    const scale=Math.min(size,max/(font.widthOfTextAtSize(text,1)||1));
    page.drawText(text,{x:right?x+max-font.widthOfTextAtSize(text,scale):x,y:842-y,size:scale,font,color});
  }
  function rect(x,y,width,height,color){
    page.drawRectangle({x,y:842-y-height,width,height,color});
  }
  const d=room.details,s=sums(room.passes,d.capacity),f=statement(room.budget,s.total,s.confirmed);
  page.drawImage(mark,{x:38,y:784,width:145,height:32});
  put('RELATÓRIO EXECUTIVO     /     PRIVADO',290,47,267,10,bold,muted,true);
  rect(38,76,519,94,navy);rect(38,76,6,94,gold);
  put(d.title,58,116,481,23,bold,white);
  const date=new Date(d.starts_at).toLocaleString('pt-BR',{timeZone:'America/Sao_Paulo',dateStyle:'long',timeStyle:'short'});
  put(date+' (Brasília)   •   '+d.venue+'   /   '+d.city,58,146,481,11,regular,white);
  const blocks=[['Ocupação',pct(s.confirmed,s.capacity)],['Presenças',s.present+' de '+s.confirmed],
    ['Comparecimento',pct(s.present,s.confirmed)],['Nota média',s.average]];
  blocks.forEach(([k,v],i)=>{
    const x=38+132*i;rect(x,185,123,60,wash);
    put(k,x+10,206,103,10,bold,muted);put(v,x+10,231,103,17,bold);
  });
  put('Participação por modalidade',38,279,500,16,bold);
  const column=(values,y,heading=false)=>{
    const x=[38,206,271,351,432,557];
    values.forEach((v,i)=>put(v,x[i]+6,y,x[i+1]-x[i]-12,heading?9:11,heading?bold:regular,heading?white:navy,i>0));
  };
  rect(38,293,519,25,navy);
  column(['Modalidade','Vagas','Confirmados','Presenças','Receita simulada'],309,true);
  d.ticket_types.forEach((t,i)=>{
    const group=sums(room.passes.filter(p=>p.ticket_type===t.name),t.capacity);
    if(i%2===0)rect(38,318+25*i,519,25,wash);
    column([t.name,t.capacity,group.confirmed,group.present,money(group.total)],335+25*i);
  });
  rect(38,471,519,2,gold);
  column(['Total',s.capacity,s.confirmed,s.present,money(s.total)],492);
  put('Fila de espera · '+s.waiting+'      Pagamentos pendentes · '+s.pending+'      Cancelamentos · '+s.cancelled,38,520,519,10,bold,muted);
  if(dayCount(d)>1)put('Entradas por dia    '+[1,2,3].map(i=>'Dia '+i+' · '+room.passes.filter(p=>hasEntered(p,i)).length).join('       '),38,538,519,10,bold,muted);
  put('Resultado simulado',38,560,500,16,bold);
  const rows=[['Receita após descontos',f.gross],['Custos fixos',f.fixed],['Custos por inscrição',f.variable],['Tarifas',f.fee],['Despesas totais',f.expense]];
  rows.forEach(([title,value],i)=>{
    put(title,38,590+i*24,260);put(money(value),345,590+i*24,212,11,bold,navy,true);
  });
  rect(38,700,519,44,wash);
  put('Saldo    /    Margem '+(f.margin===null?'—':f.margin.toLocaleString('pt-BR')+'%'),50,728,260,13,bold);
  put(money(f.profit),301,728,244,15,bold,f.profit<0?berry:green,true);
  put('Tarefas concluídas    '+room.tasks.filter(t=>t.done).length+' de '+room.tasks.length,38,770,519,11,bold);
  put('Uso exclusivo   •   Inscrições confirmadas e custos informados. Sem movimentação financeira real.',38,803,519,10,regular,muted);
  return Buffer.from(await doc.save());
}
