import {position} from '../../core/eventos/lugares.js';
import {readFile} from 'node:fs/promises';
import {PDFDocument,rgb} from 'pdf-lib';
import fontkit from '@pdf-lib/fontkit';
import QRCode from 'qrcode';
import {requireThat} from '../../core/validacao.js';

const navy=rgb(.03,.12,.28),orange=rgb(.95,.4,.07),cream=rgb(1,.974,.915);
const white=rgb(1,1,1),gray=rgb(.25,.32,.43),green=rgb(.01,.37,.28);
const clock=new Intl.DateTimeFormat('pt-BR',{timeZone:'America/Sao_Paulo',hour:'2-digit',minute:'2-digit'});
const calendar=new Intl.DateTimeFormat('pt-BR',{timeZone:'America/Sao_Paulo',day:'2-digit',month:'long',year:'numeric'});
const asset=name=>readFile(new URL('./'+name,import.meta.url));
let resources;
export async function ticketPDF(row){
  requireThat(row.state==='confirmed' && !row.cancelled_at,'Só é possível baixar ingressos confirmados.',409);
  const code=row.entryCode||((row.sample||row.private)&&'BC3:'+row.ticket);
  requireThat(code,'Ingresso sem assinatura de entrada.',409);
  const doc=await PDFDocument.create();
  doc.registerFontkit(fontkit);
  doc.setTitle('Ingresso • BatataCore');
  doc.setAuthor('BatataCore');
  doc.setLanguage('pt-BR');
  resources??=Promise.all([asset('nunito-400.ttf'),asset('nunito-800.ttf'),asset('marca.png')]);
  const [regularBytes,boldBytes,mark]=await resources;
  const [regular,bold,logo,qr]=await Promise.all([
    doc.embedFont(regularBytes,{subset:true}),doc.embedFont(boldBytes,{subset:true}),doc.embedPng(mark),
    QRCode.toBuffer(code,{scale:16,margin:4,errorCorrectionLevel:'Q'}).then(buf=>doc.embedPng(buf))
  ]);
  const W=420,H=738;
  const page=doc.addPage([W,H]);
  const rect=(x,top,width,height,color)=>page.drawRectangle({x,y:H-top-height,width,height,color});
  const put=(value,x,top,size,font=regular,color=navy)=>{
    page.drawText(value,{x,y:H-top-size,size,font,color});
  };
  const center=(value,top,size,font=regular,color=navy)=>put(value,(W-font.widthOfTextAtSize(value,size))/2,top,size,font,color);
  const rule=top=>rect(34,top,352,.7,rgb(.84,.86,.89));
  // Reduzir antes de quebrar palavras longas, sempre dentro da mesma página.
  const fit=(value,top,initial,lines=2,font=bold)=>{
    const clean=String(value).normalize('NFC').replace(/[\x00-\x1f\x7f]/g,' ').trim();
    const supported=new Set(font.getCharacterSet());
    const text=[...clean].map(s=>supported.has(s.codePointAt(0))?s:'?').join('');
    let chunks=[],size=initial;
    for(;size>=6;size-=.5){
      chunks=[];let line='';
      for(const word of text.split(/\s+/)){
        const next=line?line+' '+word:word;
        if(font.widthOfTextAtSize(next,size)<=351){line=next;continue;}
        if(line)chunks.push(line);
        line='';
        for(const c of word){
          if(font.widthOfTextAtSize(line+c,size)>351){chunks.push(line);line='';}
          line+=c;
        }
      }
      if(line)chunks.push(line);
      if(chunks.length<=lines)break;
    }
    chunks.forEach((s,i)=>put(s,top>=122&&top<220?aligned(s,font,size):34,top+i*size*1.17,size,font));
  };
  const accents={oceano:rgb(.02,.33,.69),bosque:rgb(.03,.42,.32),uva:rgb(.40,.22,.68),
    cereja:rgb(.69,.1,.28),noite:navy,solar:orange};
  const brand=row.branding||{};
  function aligned(text,font,size){
    const offset=352-font.widthOfTextAtSize(text,size);
    return 34+offset*(brand.ticketAlign==='center'?0.5:brand.ticketAlign==='right'?1:0);
  }
  const type=row.ticket_types?.find(t=>t.name===row.ticket_type);
  const place=position(type,row.seat);
  const accent=accents[type?.accent||brand.color||row.theme]||orange;
  rect(0,0,W,H,cream);
  rect(15,15,390,708,white);
  rect(15,15,390,type?.accent?9:5,accent);
  if(place)rect(15,440,5,283,accent);
  if(brand.layout==='atlas'){
    rect(15,15,390,73,rgb(.94,.96,.99));
    rect(15,15,12,708,accent);
    for(let i=0;i<8;i++)rect(350+i*6,18,3,10+i%3*4,accent);
    for(let y=454;y<640;y+=18)page.drawCircle({x:382,y:H-y,size:2.3,color:accent,opacity:.48});
    rect(34,232,65,3,accent);
  }
  page.drawImage(logo,{x:31,y:H-73,width:170,height:37});
  put(row.private?'USO PRIVADO':row.sample?'DEMONSTRAÇÃO':row.checked_at?'JÁ UTILIZADO':'INGRESSO DIGITAL',268,46,11,bold,navy);
  if(brand.monogram){
    const tag=brand.monogram.replace(/[^A-Za-zÀ-ÿ0-9 .-]/g,'?');
    const size=Math.min(14,36/bold.widthOfTextAtSize(tag,1));
    page.drawCircle({x:234,y:H-54,size:22,color:navy});
    put(tag,234-bold.widthOfTextAtSize(tag,size)/2,53-size/2,size,bold,white);
  }else if(brand.logo)page.drawImage(await doc.embedJpg(brand.logo),{x:215,y:H-73,width:40,height:40});
  if(brand.layout==='festival'){
    for(let x=18;x<405;x+=19)page.drawCircle({x,y:H-19,size:4,color:accent});
    rect(15,30,4,382,accent);
    for(const x of [60,360])for(const top of [500,535,570]){
      page.drawCircle({x,y:H-top,size:14,color:accent,opacity:.13});
      page.drawCircle({x,y:H-top,size:5,color:accent,opacity:.55});
    }
  }
  const aurora=brand.layout==='aurora',orbit=brand.layout==='orbit';
  if(aurora||orbit){
    const foil=aurora?rgb(.95,.57,.16):rgb(.22,.77,.77);
    for(const x of [16,397])rect(x,21,7,695,navy);
    rect(24,228,372,5,foil);
    rect(24,710,372,6,foil);
    for(const x of [72,348]){
      if(aurora){
        for(let i=0;i<13;i++){
          const height=20+Math.abs(Math.sin(i*.49))*98;
          rect(x-32+i*5,547-height/2,3,height,i%3===0?foil:accent);
        }
      }else{
        for(let i=0;i<4;i++)page.drawCircle({x,y:H-547,size:34-8*i,borderWidth:1.4,borderColor:i%2?foil:accent});
        for(const [dx,dy] of [[-34,0],[0,18],[8,-24]])page.drawCircle({x:x+dx,y:H-547+dy,size:4,color:foil});
      }
    }
    for(let i=0;i<13;i++)rect(271+i*9,67,6,3,i%2?foil:accent);
    for(let i=0;i<3;i++)rect(337+i*16,283,11,3,i===1?foil:accent);
  }
  rule(88);
  fit('INGRESSO  /  '+(row.ticket_type||'Geral')+(type?.batches?.length?'  /  Lote '+(row.batch||1):'')+(place?'  /  '+place:''),96,10,2);
  rect(26,98,3,13,accent);
  const reversed=brand.ticketOrder==='name';
  fit(row.title,reversed?178:122,reversed?22:25);
  put('PARTICIPANTE',aligned('PARTICIPANTE',bold,9),reversed?122:183,9,bold,gray);
  fit(row.name,reversed?136:197,16);
  rule(241);
  put('DATA E HORA  /  BRASÍLIA',34,252,9,bold,gray);
  const start=new Date(row.starts_at);
  const festival=row.page?.festival==='sol43';
  const last=new Date(+start+172800000);
  fit(festival?calendar.format(start)+' a '+calendar.format(last)+'  •  '+clock.format(start):
    calendar.format(start)+'  •  '+clock.format(start)+'  •  '+row.duration+' min',266,14,1);
  put('LOCAL',34,298,9,bold,gray);
  fit(row.venue,312,14);
  fit(row.city,349,12,2,regular);
  put('ORGANIZAÇÃO',34,382,9,bold,gray);
  fit(row.organizer,395,12,2,regular);
  for(let x=16;x<403;x+=9)rect(x,434,4,1,gray);
  for(const x of [15,405])page.drawCircle({x,y:H-434,size:10,color:cream});
  center(festival&&row.private?'PASSE PRIVADO   /   3 DIAS   /   UMA ENTRADA POR DIA':row.private?(row.checked_at?'PRESENÇA PRIVADA REGISTRADA':'VÁLIDO SÓ NA SALA PRIVADA'):row.sample?'TESTE • SEM VALIDADE PARA ENTRADA':row.checked_at?'PRESENÇA REGISTRADA':'APRESENTE NA ENTRADA',451,11,bold,row.sample?navy:green);
  page.drawImage(qr,{x:126,y:H-631,width:168,height:168});
  center(row.private?'CÓDIGO PRIVADO':row.sample?'CÓDIGO DE TESTE':'CÓDIGO DE ENTRADA',632,9,bold,gray);
  if(row.entryCode) center(code,648,8,bold);
  else center(row.ticket,648,row.private?10:12,bold);
  center(row.private?'Leia o QR no painel. Sem validade comercial.':row.simulation?'Este QR funciona apenas no simulador desta sessão.':row.sample?'Exemplo para a equipe. Este QR não registra presença.':'Mantenha o código em sigilo. O ingresso é de uso individual.',678,10,regular,gray);
  if(type?.gate)fit(type.gate,664,10,1,bold);
  if(brand.note)fit(brand.note,694,10,1,regular);
  else if(!row.sample)center('A validade é conferida pela organização no check-in.',694,10,regular,gray);
  return Buffer.from(await doc.save());
}
