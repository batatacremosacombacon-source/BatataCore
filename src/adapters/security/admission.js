import {createHmac,randomBytes,timingSafeEqual} from 'node:crypto';
import {requireThat,uuid} from '../../core/validacao.js';

const localSecret=randomBytes(32);
// A inscrição identifica a presença. A credencial de autoatendimento nunca sai no QR.
export function admissionCodes(phase,key){
  const live=phase==='live';
  if(live&&!/^[a-f0-9]{64}$/i.test(key||''))throw new Error('Configure BC_ADMISSION_KEY com 32 bytes em hexadecimal.');
  const secret=live?Buffer.from(key,'hex'):localSecret;
  const scope=live?'live':'local';
  const tag=(event,payload)=>createHmac('sha256',secret)
    .update(['BC3:S1',scope,uuid(event),payload].join('|')).digest();
  function sign(row){
    requireThat(!live||!row.sample,'Ingresso de demonstração.',409);
    const payload=Buffer.from(uuid(row.admission_id).replaceAll('-',''),'hex').toString('base64url');
    return 'BC3:S1.'+payload+'.'+tag(row.event_id,payload).toString('base64url');
  }
  function verify(event,value){
    const parts=typeof value==='string'&&/^BC3:S1\.([A-Za-z0-9_-]{22})\.([A-Za-z0-9_-]{43})$/.exec(value.trim());
    const error='QR inválido para este evento. Abra o ingresso atualizado.';
    requireThat(parts,error);
    const id=Buffer.from(parts[1],'base64url'),mac=Buffer.from(parts[2],'base64url');
    requireThat(id.toString('base64url')===parts[1]&&mac.toString('base64url')===parts[2]&&
      timingSafeEqual(tag(event,parts[1]),mac),error);
    return id.toString('hex').replace(/^(.{8})(.{4})(.{4})(.{4})(.{12})$/,'$1-$2-$3-$4-$5');
  }
  return {sign,verify};
}
