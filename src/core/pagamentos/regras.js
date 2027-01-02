import {requireThat,text} from '../validacao.js';
export function selling(item,now){
  requireThat(!item.opens||Date.parse(item.opens)<=now.getTime(),'Este lote ainda não abriu.',409);
  requireThat(!item.closes||Date.parse(item.closes)>now.getTime(),'Este lote já encerrou.',409);
}
export function quote(type,codes,entered){
  const coupon=text(entered??'','Cupom',0,24).toUpperCase();
  const percent=coupon?codes.find(c=>c.code===coupon)?.percent:0;
  requireThat(!coupon||percent,'Cupom inválido para este evento.');
  const original=type.price;
  const cents=Math.round(original*(100-percent)/100);
  requireThat(cents>=100,'Este desconto deixa o valor abaixo do mínimo de R$ 1.');
  return {original,cents,coupon:coupon||null};
}
