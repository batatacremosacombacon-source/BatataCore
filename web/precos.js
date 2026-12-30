// Tabela de lançamento em centavos, compartilhada pelo simulador e pela API.
export const money=cents=>new Intl.NumberFormat('pt-BR',{style:'currency',currency:'BRL',
  minimumFractionDigits:cents%100?2:0}).format(cents/100);
export function estimate(plan,n){
  if(!Number.isInteger(n)||n<1||n>365)return null;
  if(plan==='encontro')return n===1?0:null;
  if(plan==='parceria')return n*24900;
  if(plan==='serie')return n*(n>=6?3900:n>=3?4500:5900);
  return null;
}
export function priceText(plan,n){
  const total=estimate(plan,n);
  if(total===null)return plan==='encontro'?'Encontro cobre uma edição. Escolha Série para várias datas.':'A combinar';
  if(total===0)return 'Grátis · uma edição';
  return (plan==='parceria'?'A partir de ':'')+money(total)+' por '+n+(n===1?' edição':' edições')+
    (n>1?' · '+money(total/n)+' cada':'');
}
