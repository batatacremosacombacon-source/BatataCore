import {requireThat, identity, number, text, newEvent, uuid, reservation, allowCheckIn, options} from '../domain/rules.js';

// Portas injetadas na inicialização. Nenhuma regra de negócio conhece HTTP ou SQL.
export function events({store, clock = () => new Date(), demo=false}) {
  const existing = row => {
    requireThat(row,'Ingresso não encontrado.',404);
    return row;
  };
  async function revise(org,id,input,cancelled) {
    return store.atomic(async tx=>{
      const e=await tx.owned(org,uuid(id));
      requireThat(e,'Evento não encontrado.',404);
      requireThat(!e.cancelled_at && new Date(e.starts_at)>clock(),'Este evento já começou ou foi cancelado.',409);
      requireThat(input.revision===e.revision,'O evento mudou. Atualize o painel antes de continuar.',409);
      requireThat(!await tx.present(e.id),'Já existem presenças registradas.',409);
      if(cancelled) {
        requireThat(input.confirm===true,'Confirme o cancelamento.');
        if(!demo) await tx.notify('cancel',e.id);
        await tx.closeBookings(e.id);
        return tx.withdrawEvent(e.id);
      }
      const next=newEvent({theme:e.theme,...input},clock());
      const counts=await tx.allocation(e.id);
      for(const group of counts){
        const type=next.ticket_types.find(t=>t.name===group.ticket_type);
        requireThat(type,'Não remova nem renomeie modalidades com inscrições ativas.',409);
        requireThat(type.capacity>=group.confirmed,'Capacidade inferior às confirmações em '+type.name+'.',409);
      }
      const result=await tx.edit(e.id,next);
      if(!demo) await tx.notify('change',e.id);
      const promoted=[];
      for(const group of counts){
        if(!group.waiting)continue;
        const type=next.ticket_types.find(t=>t.name===group.ticket_type);
        promoted.push(...await tx.promoteMany(e.id,type.capacity-group.confirmed,type.name));
      }
      if(!demo) for(const row of promoted) await tx.notify('promotion',e.id,row.ticket);
      return {...result,promoted:promoted.length};
    });
  }
  return {
    edit:(org,id,input)=>revise(org,id,input,false),
    withdraw:(org,id,input)=>revise(org,id,input,true),
    stage:async(org,id,stage)=>{
      requireThat(org==='batatacore','Acesso restrito à equipe.',403);
      requireThat(['nova','conversa','fechada','arquivada'].includes(stage),'Etapa inválida.');
      const result=await store.stage(org,uuid(id),stage);
      requireThat(result,'Proposta não encontrada.',404);
      return result;
    },
    list: () => store.list(),
    async banner(id){
      const row=await store.banner(uuid(id));
      requireThat(row?.banner,'Capa indisponível.',404);
      return row.banner;
    },
    async report(org,id){
      const data=await store.report(org,uuid(id));
      requireThat(data,'Evento não encontrado.',404);
      return data;
    },
    async register(id,input) {
      const person = identity(input);
      return store.atomic(async tx => {
        const event = await tx.lockEvent(uuid(id));
        requireThat(event,'Evento não encontrado.',404);
        requireThat(demo || !event.sample,'Eventos de exemplo não recebem inscrições.',409);
        const types=options(event);
        const type=input.ticketType===undefined && types.length===1?types[0]:types.find(t=>t.name===input.ticketType);
        requireThat(type,'Escolha uma modalidade disponível.');
        const status = reservation({...event,capacity:type.capacity},await tx.taken(event.id,type.name),clock());
        const result = await tx.reserve(event,person,status,type.name);
        requireThat(result,'Já existe uma inscrição ativa com este e-mail neste evento.',409);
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
        requireThat(await tx.cancel(token),'Esta inscrição já foi cancelada ou utilizada.',409);
        if(!demo) await tx.notify('withdraw',event.id,token);
        if(row.state==='confirmed') {
          const promoted=await tx.promote(event.id,row.ticket_type);
          if(promoted && !demo) await tx.notify('promotion',event.id,promoted.ticket);
        }
        return tx.ticket(token);
      });
    },
    async checkIn(org,id,token) {
      return store.atomic(async tx => {
        const e=await tx.owned(org,uuid(id));
        requireThat(e,'Evento não encontrado.',404);
        requireThat(!e.cancelled_at,'Evento cancelado.',409);
        const row = await tx.checkTarget(org,uuid(id),uuid(token));
        allowCheckIn(row,clock(),demo && row?.sample);
        const checked = await tx.check(row.id,row.certificate);
        requireThat(checked,'Esta presença já foi registrada.',409);
        if(!demo)await tx.arrival(row.id,row.certificate);
        return checked;
      });
    },
    async validate(code) {
      const result = await store.certificate(uuid(code));
      requireThat(result,'Certificado não encontrado.',404);
      return result;
    },
    async publish(org,input) {
      const result = await store.publish(org,newEvent(input,clock()));
      requireThat(result,'Organização não cadastrada.',403);
      return result;
    },
    inbox: org => store.inbox(org),
    dashboard: org => store.eventsFor(org),
    participants: (org,id) => store.participants(org,uuid(id)),
    async request(input){
      const plan=input.plan??'orientacao';
      requireThat(['orientacao','encontro','serie','parceria'].includes(plan),'Escolha um plano disponível.');
      return store.request(identity(input),text(input.type,'Tipo do evento',3,80),number(input.size),plan,number(input.frequency??1,365));
    }
  };
}
