import {readFile} from 'node:fs/promises';
import {PDFDocument,rgb} from 'pdf-lib';
import fontkit from '@pdf-lib/fontkit';
import QRCode from 'qrcode';
import {dayCount,dayDate} from '../../core/eventos/acesso43.js';

const asset=path=>readFile(new URL('./'+path,import.meta.url));
const navy=rgb(.045,.11,.25),white=rgb(1,1,1),gold=rgb(1,.73,.29);
const tones={noite:'233764',oceano:'164E99',uva:'6034A5',cereja:'A42A53',bosque:'086553',solar:'9D4100'};
export async function cardPDF({kind,name,note,role,event,code,id}){
  const invite=kind==='invite',staff=kind==='staff';
  const doc=await PDFDocument.create();
  doc.registerFontkit(fontkit);doc.setAuthor('BatataCore');doc.setLanguage('pt-BR');
  doc.setTitle(invite?'Convite privado':staff?'Credencial de equipe':'Crachá de participante');
  const [body,bold,logo]=await Promise.all([400,800].map(async weight=>doc.embedFont(await asset('nunito-'+weight+'.ttf'),{subset:true}))
    .concat([asset('marca.png').then(b=>doc.embedPng(b))]));
  const chars=new Set(body.getCharacterSet());
  const page=doc.addPage([360,540]);
  const tone=rgb(...(tones[event.theme]||tones.noite).match(/../g).map(v=>parseInt(v,16)/255));
  function line(value,top,size,font=bold,color=navy,width=310){
    const txt=[...String(value).normalize('NFC').replace(/\s+/g,' ')].map(c=>chars.has(c.codePointAt(0))?c:'?').join('');
    const fs=Math.min(size,width/(font.widthOfTextAtSize(txt,1)||1));
    page.drawText(txt,{x:(360-font.widthOfTextAtSize(txt,fs))/2,y:540-top,size:fs,font,color});
  }
  const rect=(x,top,w,h,color)=>page.drawRectangle({x,y:540-top-h,width:w,height:h,color});
  rect(0,0,360,540,navy);rect(9,9,342,522,white);rect(9,63,342,93,tone);rect(9,155,342,4,gold);
  page.drawImage(logo,{x:115,y:494,width:130,height:28});
  for(const x of [34,326])for(let i=0;i<3;i++)page.drawCircle({x:x+(i-1)*8,y:506,size:2,color:tone});
  line(invite?'C O N V I T E':staff?'E Q U I P E':'P A R T I C I P A N T E',88,10,bold,white);
  line(event.title,119,21,bold,white);
  const fmt=new Intl.DateTimeFormat('pt-BR',{timeZone:'America/Sao_Paulo',dateStyle:'short'});
  const start=dayDate(event,1);
  const date=fmt.format(start)+(dayCount(event)>1?' a '+fmt.format(dayDate(event,3)):'');
  const time=start.toLocaleTimeString('pt-BR',{timeZone:'America/Sao_Paulo',hour:'2-digit',minute:'2-digit'});
  line(date+'  •  '+time+' (Brasília)',140,11,body,white);
  line(name,201,27);
  line(invite?'Você está na nossa lista de convidados':role,226,15,bold,tone);
  if(invite){
    const lines=[];
    for(const word of note.trim().split(/\s+/)){
      if(!lines.length||lines.at(-1).length+word.length>=40)lines.push(word);
      else lines[lines.length-1]+=' '+word;
    }
    lines.forEach((s,i)=>line(s,265+i*17,12,body,navy,280));
    line('Confirme sua presença com a organização.',415,12,bold,tone);
    line('O convite não reserva vaga nem permite a entrada.',434,10,body);
  }else{
    line(note,249,12,body);
    const payload='BC3:'+(staff?'STAFF-'+id:code);
    const qr=await doc.embedPng(await QRCode.toBuffer(payload,{scale:12,margin:4,errorCorrectionLevel:'Q'}));
    page.drawImage(qr,{x:104,y:121,width:152,height:152});
    line(staff?'STAFF-'+id:code,429,9);
  }
  line(event.venue+'  •  '+event.city,465,12);
  line(event.studio?.host||'BatataCore',484,11,body);
  rect(9,500,342,31,navy);
  line(staff?'USO PRIVADO  •  VERIFICAR EM CREDENCIAIS':invite?'USO PRIVADO  •  SEM VALIDADE COMERCIAL':'USO PRIVADO  •  APRESENTE NA PORTARIA',521,9,bold,white);
  return Buffer.from(await doc.save());
}
