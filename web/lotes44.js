// O lote só avança. Cancelamentos devolvem a vaga ao preço corrente.
export function batchPrice(type,issued,highest=1,now=Date.now()){
  const levels=type.batches||[];
  let batch=1,price=type.price||0;
  for(const [i,step] of levels.entries()){
    if(highest<i+2&&!(step.after&&issued>=step.after)&&!(step.at&&now>=Date.parse(step.at)))break;
    batch=i+2;price=step.price;
  }
  return {batch,price,next:levels[batch-1]};
}
export function currentLot(type,passes,now=Date.now()){
  const rows=passes.filter(p=>p.ticket_type===type.name);
  return batchPrice(type,rows.length,rows.reduce((v,p)=>Math.max(v,p.batch||1),1),now);
}

export function batchEditor(t,local){
  return `<details class="steps44"><summary>Virada automática de lote</summary>
    <p>Use o preço acima para o primeiro lote. Em cada virada, informe o novo preço e uma quantidade acumulada, uma data de Brasília ou ambos. Vale o que chegar primeiro. Cancelamentos não voltam o lote.</p>
    ${[0,1].map(i=>{
      const step=t?.batches?.[i];
      return `<fieldset><legend>Lote ${i+2} · opcional</legend>
      <label>Preço em reais<input type="number" min="1" max="100000" step=".01" value="${step?step.price/100:''}"></label>
      <label>Após quantas reservas<input type="number" min="1" value="${step?.after||''}"></label>
      <label>Virada por horário<input type="datetime-local" value="${local(step?.at)}"></label></fieldset>`;
    }).join('')}</details>`;
}
export function readBatches(row){
  const steps=Array.from(row.querySelectorAll('.steps44 fieldset'),field=>{
    const [price,after,at]=Array.from(field.querySelectorAll('input'),el=>el.value);
    return price||after||at?{price:Math.round(Number(price)*100),...(after?{after:+after}:{}),...(at?{at:at+'-03:00'}:{})}:null;
  });
  while(steps.length&&steps.at(-1)===null)steps.pop();
  return steps;
}
