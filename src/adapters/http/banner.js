import jpeg from 'jpeg-js';
import {requireThat,DomainError} from '../../core/validacao.js';

// O navegador recorta a arte em 16:9. Decodificar e regravar descarta EXIF e outros anexos.
export function eventInput(body={}){
  const input={...body};
  const value=input.banner;
  if(value===undefined || value===null)return input;
  requireThat(typeof value==='string' && value.length<=800000 && /^data:image\/jpeg;base64,[a-zA-Z0-9+/]+=*$/.test(value),
    'Use uma capa em formato de imagem válido.');
  try{
    const {data,width,height}=jpeg.decode(Buffer.from(value.split(',')[1],'base64'),
      {maxResolutionInMP:1.1,maxMemoryUsageInMB:48,tolerantDecoding:false});
    if(width<320 || width>1280 || Math.abs(width*9-height*16)>16)throw Error();
    input.banner=jpeg.encode({data,width,height},86).data;
    if(input.banner.length>1048576)throw Error();
    return input;
  }catch{throw new DomainError(400,'Não foi possível processar a capa. Escolha outra imagem.');}
}

export function designInput(body={}){
  const logo=body?.logo;
  if(logo==null)return {...body,logo:null};
  try{
    if(typeof logo!=='string'||logo.length>135000||!/^data:image\/jpeg;base64,[a-zA-Z0-9+/]+=*$/.test(logo))throw Error();
    const img=jpeg.decode(Buffer.from(logo.split(',')[1],'base64'),{maxResolutionInMP:.2,maxMemoryUsageInMB:24,tolerantDecoding:false});
    if(img.width!==img.height||img.width>320||img.width<64)throw Error();
    return {...body,logo:'data:image/jpeg;base64,'+jpeg.encode(img,87).data.toString('base64')};
  }catch{throw new DomainError(400,'A marca deve ser uma imagem quadrada válida.');}
}
