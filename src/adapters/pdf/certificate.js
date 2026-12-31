import {readFile} from 'node:fs/promises';
import {PDFDocument,rgb} from 'pdf-lib';
import fontkit from '@pdf-lib/fontkit';
import QRCode from 'qrcode';
import {requireThat} from '../../domain/rules.js';
const asset=name=>readFile(new URL('./'+name,import.meta.url));
const color=hex=>rgb(...hex.match(/../g).map(v=>parseInt(v,16)/255));
const tones={solar:'994000',oceano:'124da0',bosque:'085b48',uva:'5b3398',cereja:'a91b46',noite:'122650'};
export async function certificatePDF(row){
  requireThat(row.state==='confirmed'&&row.checked_at&&row.cert_code&&!row.cancelled_at,'Certificado indisponível.',409);
  const doc=await PDFDocument.create(),page=doc.addPage([842,595]);
  doc.registerFontkit(fontkit);
  doc.setTitle('Certificado • BatataCore');
  doc.setAuthor('BatataCore');
  doc.setLanguage('pt-BR');
  const brand=row.branding||{},navy=color('10274b'),accent=color(tones[brand.color||row.theme]||tones.solar);
  const url='https://batata-core.vercel.app/#validar/'+row.cert_code;
  const [regular,bold,mark,qr]=await Promise.all([
    ...['nunito-400.ttf','nunito-800.ttf'].map(async filename=>doc.embedFont(await asset(filename),{subset:true})),
    doc.embedPng(await asset('marca.png')),
    QRCode.toBuffer(row.private?'BC3-CERT-PRIVADO:'+row.cert_code:row.sample?'EXEMPLO SEM VALIDADE':url,{margin:4,width:384}).then(b=>doc.embedPng(b))
  ]);
  function line(value,y,start,font=regular,ink=navy,x=null,max=705,center=421){
    if(brand.layout==='atlas'&&y>=300&&y<=390)max=Math.min(max,564);
    const set=new Set(font.getCharacterSet());
    const text=[...String(value).normalize('NFC').replace(/\s+/g,' ')].map(s=>set.has(s.codePointAt(0))?s:'?').join('');
    const w=font.widthOfTextAtSize(text,1);
    const size=Math.min(start,max/(w||1));
    page.drawText(text,{x:x??center-w*size/2,y,size,font,color:ink});
  }
  page.drawRectangle({x:16,y:16,width:810,height:563,borderColor:accent,borderWidth:3});
  if(brand.layout==='atlas'){
    for(const x of [22,795])page.drawRectangle({x,y:22,width:25,height:551,color:accent});
    for(const x of [65,713])for(let y=303;y<390;y+=13){
      page.drawRectangle({x,y,width:64,height:2,color:accent,opacity:.19});
    }
    page.drawRectangle({x:335,y:179,width:172,height:2,color:accent});
  }else if(brand.layout==='festival'){
    for(const x of [35,807])for(let y=42;y<=560;y+=22)page.drawCircle({x,y,size:3,color:accent});
    for(const x of [99,743])page.drawCircle({x,y:412,size:15,color:accent,opacity:.15});
  }else page.drawRectangle({x:25,y:25,width:792,height:545,borderColor:accent,borderWidth:.65});
  page.drawImage(mark,{x:64,y:500,width:160,height:35});
  if(brand.monogram){
    page.drawCircle({x:741,y:519,size:30,color:accent});
    line(brand.monogram,512,18,bold,rgb(1,1,1),null,50,741);
  }else if(brand.logo)page.drawImage(await doc.embedJpg(brand.logo),{x:719,y:491,width:56,height:56});
  line(row.private?'USO PRIVADO • SEM VALIDADE EXTERNA':row.sample?'DEMONSTRAÇÃO • SEM VALIDADE':'PARTICIPAÇÃO CONFIRMADA',480,10,bold,accent);
  line(brand.heading||'Certificado de participação',419,36,bold,accent);
  line(row.organizer,378,17,bold);
  line('certifica que',353,14);
  line(row.name,302,30,bold);
  line('participou de',270,14);
  line(row.title,237,20,bold);
  const day=new Date(row.starts_at).toLocaleDateString('pt-BR',{timeZone:'America/Sao_Paulo',dateStyle:'long'});
  line(day+'   •   '+row.duration+' minutos   •   '+row.city,202,14);
  line(brand.signature||row.organizer,153,15,bold,accent,null,510);
  line('Organização responsável',133,10);
  const flip=brand.certSide==='left',origin=flip?196:66;
  page.drawImage(qr,{x:flip?65:673,y:42,width:104,height:104});
  line(row.private?'CÓDIGO PRIVADO':row.sample?'CÓDIGO DE EXEMPLO':'VERIFIQUE EM BATATA-CORE.VERCEL.APP  /  VALIDAR CERTIFICADO',90,10,bold,accent,origin,580);
  line(row.cert_code,68,11,regular,navy,origin,580);
  return Buffer.from(await doc.save());
}
