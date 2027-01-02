import {uuid,number,requireThat} from '../validacao.js';

// Modelo de cobrança imediata para a integração futura. Este módulo não abre conexões.
export function chargeSpec(id,cents,key){
  const txid='BC'+uuid(id).replaceAll('-','');
  number(cents,999999999);
  requireThat(typeof key==='string'&&key.length>0,'Falta a chave de recebimento.');
  return {method:'PUT',path:'/cob/'+txid,txid,body:{
    calendario:{expiracao:1800},valor:{original:(cents/100).toFixed(2)},chave:key,
    solicitacaoPagador:'Serviços de organização BatataCore'
  }};
}
export function pixRehearsal({id,agreed_cents},now){
  const spec=chargeSpec(id,agreed_cents,'SIMULACAO-SEM-CHAVE');
  return {mode:'simulation',txid:spec.txid,amount:spec.body.valor.original,
    expires:new Date(now.getTime()+spec.body.calendario.expiracao*1000).toISOString(),
    payable:false};
}
