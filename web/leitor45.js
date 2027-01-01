import {readCode} from './leitura.js';
import {icon} from './ui.js';

export function qrValue(decode,pixels,kind){
  const qr=readCode(decode,pixels.data,pixels.width,pixels.height)?.data;
  if(!qr)throw Error('Não consegui ler o QR. Use uma imagem nítida com um único código completo.');
  if(kind==='SIM'){
    if(!/^BC3:SIM-[A-F0-9]{16}$/.test(qr))throw Error('Use o QR de um ingresso do simulador.');
    return qr;
  }
  const type=qr.match(/^BC3:(STAFF|PRV)-[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i)?.[1]?.toUpperCase();
  if(!type)throw Error('QR sem validade para esta operação privada.');
  if(type!==kind)throw Error(type==='STAFF'?'QR da equipe. Use Convites e equipe.':'QR de participante. Use a Portaria.');
  return qr;
}
export async function readImage(source,preload,kind){
  await preload();
  const image=await createImageBitmap(source);
  try{
    const ratio=Math.min(1,1600/Math.max(image.width,image.height));
    const c=document.createElement('canvas');
    c.width=Math.max(1,Math.round(image.width*ratio));c.height=Math.max(1,Math.round(image.height*ratio));
    const ctx=c.getContext('2d',{willReadFrequently:true});
    ctx.fillStyle='white';ctx.fillRect(0,0,c.width,c.height);
    ctx.drawImage(image,0,0,c.width,c.height);
    return qrValue(window.jsQR,ctx.getImageData(0,0,c.width,c.height),kind);
  }finally{image.close();}
}
export function photoReader(target,scanner,kind,receive,reset){
  target.innerHTML=`<details class="upload45"><summary>${icon('qr')} Ler QR de uma imagem</summary>
    <p>Use uma captura de tela ou foto em PNG, JPEG ou WebP até 12 MB. A imagem fica neste aparelho.</p>
    <label>Imagem do QR<input type="file" accept="image/jpeg,image/png,image/webp"></label>
    <p role="status"></p></details>`;
  const input=target.querySelector('input'),status=target.querySelector('[role="status"]');
  input.onchange=async()=>{
    const file=input.files[0];if(!file)return;
    reset();input.disabled=true;status.textContent='Lendo no aparelho…';
    try{
      if(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>12*1024**2)throw Error('Escolha uma foto PNG, JPEG ou WebP de até 12 MB.');
      const code=await readImage(file,scanner.preload,kind);
      if(input.isConnected){
        await receive(code);status.textContent='Código lido. Confira o resultado.';
      }
    }catch(err){status.textContent=err instanceof DOMException?'Não foi possível abrir a imagem. Use outra captura.':err.message;}
    finally{input.value='';input.disabled=false;}
  };
}
export async function qrTrial(ops,pass){
  const {qr}=await ops.qr(pass.ticket);
  const image=new Image();image.src=qr;await image.decode();
  const code=await readImage(image,ops.scanner.preload,'PRV');
  if(code!=='BC3:PRV-'+pass.ticket)throw Error('O código lido não corresponde ao passe.');
}
