import {readFile} from 'node:fs/promises';
import {PDFDocument,rgb} from 'pdf-lib';
import fontkit from '@pdf-lib/fontkit';
import QRCode from 'qrcode';
import {money} from '../../core/planos/precos.js';
import {planNames} from '../../core/planos/negocio45.js';
import {dayCount,dayDate} from '../../core/eventos/acesso43.js';

const navy=rgb(.04,.11,.26),orange=rgb(1,.69,.26),white=rgb(1,1,1),mint=rgb(.04,.36,.33),pale=rgb(.94,.96,.99);
const asset=name=>readFile(new URL('./'+name,import.meta.url));
const day=d=>new Date(d).toLocaleDateString('pt-BR',{timeZone:'America/Sao_Paulo'});
async function template(title){
  const doc=await PDFDocument.create();
  doc.registerFontkit(fontkit);doc.setLanguage('pt-BR');doc.setTitle(title);doc.setAuthor('BatataCore');
  const [normal,bold]=await Promise.all([400,800].map(async n=>doc.embedFont(await asset('nunito-'+n+'.ttf'),{subset:true})));
  const mark=await doc.embedPng(await asset('marca.png'));
  const chars=new Set(normal.getCharacterSet());
  const page=()=>doc.addPage([595.28,841.89]);
  function line(p,text,x,y,width,fs=12,font=bold,color=navy,center=false){
    const value=[...String(text).normalize('NFC').replace(/\s+/g,' ')].map(c=>chars.has(c.codePointAt(0))?c:'?').join('');
    const size=Math.min(fs,width/(font.widthOfTextAtSize(value,1)||1));
    p.drawText(value,{x:x+(center?(width-font.widthOfTextAtSize(value,size))/2:0),y,font,color,size});
  }
  return {doc,normal,bold,mark,page,line};
}

export async function sheetPDF(list){
  const {doc,page,mark,line,normal,bold}=await template('Folhas de credenciamento • teste privado');
  let p;
  for(const [i,row] of list.entries()){
    if(i%4===0)p=page();
    const staff=row.kind==='staff',d=row.event,color=staff?mint:navy;
    const x=i%2?308:32,y=i%4<2?431:27,w=255,h=383;
    p.drawRectangle({x,y,width:w,height:h,borderWidth:.6,borderColor:navy,borderDashArray:[3,3]});
    const mid=(s,top,size,font=bold,ink=navy)=>line(p,s,x+10,y+h-top,w-20,size,font,ink,true);
    p.drawImage(mark,{x:x+80,y:y+h-31,width:95,height:21});
    p.drawRectangle({x:x+5,y:y+h-91,width:w-10,height:54,color});
    mid(staff?'EQUIPE':'PARTICIPANTE',53,10,bold,orange);
    mid(d.title,76,16,bold,white);
    mid(row.name,121,21);mid(row.role,144,13,bold,color);mid(row.note,162,10,normal);
    const code=staff?'STAFF-'+row.id:row.code;
    const image=await doc.embedPng(await QRCode.toBuffer('BC3:'+code,{scale:8,margin:4,errorCorrectionLevel:'Q'}));
    p.drawImage(image,{x:x+63,y:y+82,width:129,height:129});
    mid(code,310,8);mid(day(d.starts_at)+(dayCount(d)>1?' a '+day(dayDate(d,3)):'')+'  •  '+d.city,329,10);
    mid(d.venue,344,10,normal);
    mid(staff?'PRIVADO  •  VERIFICAR EM CONVITES E EQUIPE':'PRIVADO  •  APRESENTAR NA PORTARIA',369,9,bold,color);
  }
  return Buffer.from(await doc.save());
}

export async function proposalPDF({title,starts,settings:s,report:r}){
  const {doc,page,mark,line,bold,normal}=await template('Proposta simulada • uso interno');
  const p=page();
  const strip=(y,height,color)=>p.drawRectangle({x:36,y,width:523,height,color});
  const text=(value,y,size=12,font=normal,color=navy)=>line(p,value,51,y,493,size,font,color);
  p.drawImage(mark,{x:43,y:768,width:154,height:33});
  line(p,'USO INTERNO    /    SIMULAÇÃO',350,780,200,11);
  strip(635,112,navy);
  text('PLANEJAMENTO COMERCIAL',721,11,bold,orange);
  text(title,687,25,bold,white);
  text((s.partner||'Organização em estudo')+'  •  '+day(starts),658,14,normal,white);
  text('Plano '+planNames[s.plan]+'   /   '+s.editions+(s.editions===1?' edição':' edições'),598,19,bold);
  text((s.plan==='parceria'?'A partir de ':'')+money(r.unit)+' por edição   •   '+money(r.price)+' no período',574,14,bold,mint);
  text('Patrocínio estimado por edição   '+money(s.sponsor),551);
  text('Cenários por edição',503,18,bold);
  strip(459,30,pale);
  const table=(cells,y,header=false)=>{
    const cols=[51,127,195,311,432,548];
    cells.forEach((c,i)=>line(p,c,cols[i],y,cols[i+1]-cols[i]-5,header?10:12,header||i===4?bold:normal));
  };
  table(['Meta','Pessoas','Ingressos','Custos e plano','Saldo'],470,true);
  const levels=[...new Set([Math.max(0,s.target-20),s.target,Math.min(100,s.target+20)])];
  if(levels.length<3)levels.splice(1,0,50);
  levels.sort((a,b)=>a-b).forEach((v,i)=>{
    const row=r.scenarios[v];
    if(v===s.target)strip(422-34*i,32,pale);
    table([v+'%',row.count,money(row.revenue),money(row.expenses),money(row.profit)],433-34*i);
  });
  text('Saldo para o período na meta de '+s.target+'%   •   '+money(r.series),322,14,bold,mint);
  text(r.balance?'Primeira meta sem prejuízo   •   '+r.balance.percent+'% ('+r.balance.count+(r.balance.count===1?' pessoa)':' pessoas)'):'Nenhuma meta cobre os custos previstos.',293,13,bold);
  text('Apoio adicional para cobrir a meta escolhida   •   '+money(r.needed),268);
  text('Como ler este estudo',216,15,bold);
  text('O saldo considera ingressos, apoio, despesas, tarifa e o plano por edição.',193);
  text('As demais datas repetem o cenário desta edição. A meta é proporcional por modalidade.',174);
  text('Os descontos das reservas são preservados. Vagas futuras seguem os lotes atuais.',155);
  text('Valores de referência em reais. Revise as despesas antes de usar as projeções.',136);
  strip(53,42,navy);
  text('SEM VALIDADE COMERCIAL    •    NENHUMA COBRANÇA OU ENVIO',70,11,bold,white);
  return Buffer.from(await doc.save());
}
