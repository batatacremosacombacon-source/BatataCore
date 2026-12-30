import jpeg from 'jpeg-js';
import {requireThat,DomainError} from '../../domain/rules.js';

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
