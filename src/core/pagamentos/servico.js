import {requireThat,uuid,identity} from '../validacao.js';
import {options} from '../eventos/regras.js';
import {quote,selling} from './regras.js';

const summary=row=>({id:row.id,state:row.state,expires_at:row.expires_at,cents:row.cents,ticket:row.state==='paid'?row.ticket:null});
const expired=row=>row.state==='pending'&&Date.parse(row.expires_at)<=Date.now();
export function commerce(store,provider){
  const merchant=org=>provider?.merchant(org);
  async function prepare(tx,email,input){
    const event=await tx.lockEvent(uuid(input.eventId));
    requireThat(event?.published&&!event.sample&&Date.parse(event.starts_at)>Date.now()+36*60000,'Venda encerrada ou indisponível.',409);
    const type=options(event).find(t=>t.name===input.ticketType);
    requireThat(type?.price,'Escolha um ingresso pago.');
    selling(type,new Date());
    const {slug:org}=await tx.seller(event.org_id);
    requireThat(merchant(org),'Pix indisponível para este organizador.',409);
    await tx.expire(event.id);
    requireThat(!await tx.liveTicket(event.id,email)&&!await tx.freeConflict(event.id,email),'Você já tem uma inscrição ou compra neste evento. Consulte Minha conta.',409);
    requireThat(await tx.taken(event.id,type.name)+(await tx.held(event.id,type.name)).n<type.capacity,'Este lote está esgotado.',409);
    return {org,type:type.name,eventId:event.id,...quote(type,(await tx.discounts(event.id))?.codes||[],input.coupon)};
  }
  async function apply(order,remote){
    const pid=String(remote.id);
    requireThat(remote.external_reference===order.id&&String(remote.collector_id)===order.merchant&&
      remote.currency_id==='BRL'&&remote.payment_method_id==='pix'&&
      Number.isFinite(remote.transaction_amount)&&Number(remote.transaction_amount.toFixed(2))===remote.transaction_amount&&
      Math.round(remote.transaction_amount*100)===order.cents,'Pagamento divergente. Solicite conferência.',409);
    return store.atomic(async tx=>{
      // Same lock order for checkout, reconciliation, edits and external receipts.
      const e=order.event_id?await tx.lockEvent(order.event_id):null;
      const proposal=order.request_id?await tx.proposal(order.request_id):null;
      const row=await tx.lockOrder(order.id);
      requireThat(row&&(!row.provider_id||row.provider_id===pid),'Referência Pix divergente.',409);
      if(!row.provider_id)await tx.attach(row.id,pid);
      if(row.state==='refunded')return row;
      const change=state=>tx.finishSale(row.id,state);
      if(['refunded','charged_back'].includes(remote.status)){
        if(row.receipt_id)await tx.reverse(row.request_id,row.receipt_id,'mercadopago');
        if(row.ticket){
          const ticket=await tx.ticket(row.ticket);
          if(ticket.checked_at)return change('review');
          if(await tx.cancel(row.ticket))await tx.notify('withdraw',e.id,row.ticket);
        }
        return change('refunded');
      }
      if(remote.transaction_amount_refunded>0||remote.status==='in_mediation')return change('review');
      if(['paid','review'].includes(row.state))return row;
      if(remote.status==='approved'){
        const approved=Date.parse(remote.date_approved);
        if(!Number.isFinite(approved)||approved>Date.parse(row.expires_at)||row.state!=='pending')return change('review');
        if(e){
          const type=options(e).find(t=>t.name===row.ticket_type);
          if(expired(row)||!e.published||!type?.price||Date.parse(e.starts_at)<=Date.now()||
            await tx.taken(e.id,type.name)>=type.capacity||await tx.liveTicket(e.id,row.email))return change('review');
          const reg=await tx.reserve(e,row,'confirmed',type.name);
          if(!reg)return change('review');
          if(row.reminder)await tx.optIn(reg.ticket);
          await tx.notify('booking',e.id,reg.ticket);
          return tx.finishSale(row.id,'paid',reg.ticket);
        }
        if(expired(row)||proposal?.stage!=='fechada'||proposal.agreed_cents!==row.cents||await tx.receipt(proposal.id))return change('review');
        const receipt=await tx.record(proposal.id,row.cents,'mercadopago');
        return receipt?tx.finishSale(row.id,'paid',null,receipt.id):change('review');
      }
      if(['rejected','cancelled'].includes(remote.status))return change('cancelled');
      return expired(row)?change('expired'):row;
    });
  }
  async function sync(order){
    requireThat(merchant(order.org)===order.merchant,'Recebedor indisponível. Fale com a organização.',503);
    let id=order.provider_id;
    if(!id){
      if(expired(order))return {...summary(order),state:'expired'};
      requireThat(order.state==='pending'&&Date.parse(order.expires_at)>Date.now()+30*60000,'Aguarde a expiração antes de tentar novamente.',409);
      const created=await provider.create(order);
      requireThat(created.external_reference===order.id,'Referência Pix inválida.',409);
      id=String(created.id);
      requireThat(await store.attach(order.id,id),'Cobrança em conferência.',409);
    }
    const remote=await provider.get(order.org,id);
    const data=summary(await apply(order,remote));
    if(data.state==='pending'&&remote.status==='pending'){
      const code=remote.point_of_interaction?.transaction_data?.qr_code;
      requireThat(typeof code==='string'&&code.startsWith('000201')&&code.length<2000,'Pix ainda em processamento.',503);
      data.code=code;
    }
    return data;
  }
  return {
    available:org=>!!merchant(org),
    async catalog(list){
      if(!list.some(e=>e.ticket_types?.some(t=>t.price)))return list;
      const held=await store.holds();
      for(const e of list)for(const t of e.ticket_types||[])if(t.price){
        const n=held.find(x=>x.event_id===e.id&&x.ticket_type===t.name)?.n||0;
        t.available=Math.max(0,t.available-n);
        t.disabled=!merchant(e.org_slug);
        e.available=Math.max(0,e.available-n);
      }
      return list;
    },
    async purchases(email){
      return {orders:(await store.purchases(email)).map(r=>expired(r)?{...r,state:'expired'}:r),
        proposals:merchant('batatacore')?await store.balances(email):[]};
    },
    async quote(email,input){
      const {cents,original}=await store.atomic(tx=>prepare(tx,email,input));
      return {cents,original};
    },
    async checkout(email,input){
      requireThat(input.consent===true,'Confira as condições da compra.');
      const order=await store.atomic(async tx=>{
        let data;
        if(input.requestId){
          const request=await tx.proposal(uuid(input.requestId));
          requireThat(request?.email.toLowerCase()===email&&request.stage==='fechada'&&request.agreed_cents>0&&
            !await tx.receipt(request.id),'Proposta indisponível.',409);
          await tx.expire(request.id);
          data={org:'batatacore',requestId:request.id,name:'Serviços',cents:request.agreed_cents,original:request.agreed_cents};
        }else{
          const person=identity({...input,email});
          data={...await prepare(tx,email,input),name:person.name,reminder:input.reminder};
        }
        requireThat(merchant(data.org)&&input.cents===data.cents,'Preço alterado ou Pix indisponível. Atualize antes de pagar.',409);
        const held=await tx.hold({...data,email,merchant:merchant(data.org)});
        requireThat(held,'Já existe uma compra. Confira seus pagamentos.',409);
        return {...held,org:data.org};
      });
      return sync(order);
    },
    async status(email,id){
      const order=await store.order(uuid(id));
      requireThat(order?.email===email,'Compra não encontrada.',404);
      return ['refunded','cancelled'].includes(order.state)?summary(order):sync(order);
    },
    async refund(email,id){
      requireThat(await store.requestRefund(uuid(id),email),'Compra indisponível.',409);
      return {requested:true};
    },
    async webhook(org,id,headers){
      requireThat(provider?.verify(org,id,headers),'Notificação inválida.',401);
      const remote=await provider.get(org,id);
      if(!/^[a-f0-9-]{36}$/i.test(remote.external_reference||''))return {received:false};
      const order=await store.order(uuid(remote.external_reference));
      if(!order||order.org!==org)return {received:false};
      await apply(order,remote);
      return {received:true};
    },
    async reconcile(org,id){
      const order=await store.order(uuid(id));
      requireThat(order?.org===org&&order.provider_id,'Movimento não encontrado.',404);
      return summary(await apply(order,await provider.get(org,order.provider_id)));
    },
    async ledger(org){
      const lines=(await store.ledger(org)).map(row=>expired(row)?{...row,state:'expired'}:row);
      const sum=state=>lines.filter(row=>row.state===state).reduce((a,r)=>a+r.cents,0);
      return {enabled:!!merchant(org),paid:sum('paid'),pending:sum('pending'),refunded:sum('refunded'),review:sum('review'),lines};
    }
  };
}
