import {uuid,identity,requireThat} from '../validacao.js';
import {options} from '../eventos/regras.js';
import {selling} from '../pagamentos/regras.js';
import {reservation,allowCheckIn} from './portaria.js';

export function tickets(store,clock,demo){
  const existing = row => {
    requireThat(row,'Ingresso não encontrado.',404);
    return row;
  };
  return {
    async register(id,input) {
      const person = identity(input);
      return store.atomic(async tx => {
        const event = await tx.lockEvent(uuid(id));
        requireThat(event,'Evento não encontrado.',404);
        requireThat(demo || !event.sample,'Eventos de exemplo não recebem inscrições.',409);
        const types=options(event);
        const type=input.ticketType===undefined && types.length===1?types[0]:types.find(t=>t.name===input.ticketType);
        requireThat(type,'Escolha uma modalidade disponível.');
        requireThat(!type.price,'Conclua o Pix para liberar este ingresso.',409);
        selling(type,clock());
        requireThat(!await tx.freeConflict(event.id,person.email),'Você já tem uma compra. Acesse Minha conta.',409);
        const status = reservation({...event,capacity:type.capacity},await tx.taken(event.id,type.name),clock());
        const result = await tx.reserve(event,person,status,type.name);
        requireThat(result,'Já existe uma inscrição ativa com este e-mail neste evento.',409);
        if(input.reminder===true)await tx.optIn(result.ticket);
        if(!demo) await tx.notify('booking',event.id,result.ticket);
        return tx.ticket(result.ticket);
      });
    },
    async ticket(token) { return existing(await store.ticket(uuid(token))); },
    async cancel(token) {
      uuid(token);
      return store.atomic(async tx => {
        const before = existing(await tx.ticket(token));
        const event = await tx.lockEvent(before.event_id);
        const row = existing(await tx.ticket(token));
        requireThat(new Date(event.starts_at)>clock(),'O evento já começou.',409);
        requireThat(!await tx.paidTicket(token),'Solicite a devolução em Minha conta → Pagamentos.',409);
        requireThat(await tx.cancel(token),'Esta inscrição já foi cancelada ou utilizada.',409);
        if(!demo) await tx.notify('withdraw',event.id,token);
        if(row.state==='confirmed') {
          const promoted=await tx.promote(event.id,row.ticket_type);
          if(promoted && !demo) await tx.notify('promotion',event.id,promoted.ticket);
        }
        return tx.ticket(token);
      });
    },
    async checkIn(org,id,registrationId) {
      return store.atomic(async tx => {
        const e=await tx.owned(org,uuid(id));
        requireThat(e,'Evento não encontrado.',404);
        requireThat(!e.cancelled_at,'Evento cancelado.',409);
        const row = await tx.checkTarget(org,uuid(id),uuid(registrationId));
        requireThat(!row?.sample||demo,'Este ingresso é de demonstração.',409);
        allowCheckIn(row,clock(),demo && row?.sample);
        const checked = await tx.check(row.id,row.certificate);
        requireThat(checked,'Esta presença já foi registrada.',409);
        if(!demo)await tx.arrival(row.id,row.certificate);
        return checked;
      });
    }
  };
}
