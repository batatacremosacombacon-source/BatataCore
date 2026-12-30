// A página só existe no servidor privado de acessibilidade.
import {prepare} from '/editor.js';
const out=document.querySelector('output');
try{
  const checks=[];
  for(const name of ['encontro.webp','festa.png']){
    const file=await (await fetch('/assets/'+name)).blob();
    const result=await prepare(file,name==='festa.png');
    const img=new Image();
    img.src=result;
    await img.decode();
    if(!result.startsWith('data:image/jpeg;base64,') || result.length>800000 ||
      img.naturalWidth*9!==img.naturalHeight*16)throw Error('Imagem inválida');
    img.alt=name;img.width=400;
    document.body.append(img);
    checks.push(name+' em JPEG '+img.naturalWidth+' × '+img.naturalHeight);
  }
  out.textContent='Recortes aprovados. '+checks.join(' e ');
}catch(error){out.textContent=error.message;}
