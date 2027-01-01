import {passportService} from './passport.js';
import {privateService} from './private.js';
import {preparationService} from './preparation.js';
import {selling} from '../domain/sales.js';
import {communityService} from './community.js';
import {estimate} from '../../web/precos.js';
import {requireThat, identity, number, text, newEvent, uuid, reservation, allowCheckIn, options} from '../domain/rules.js';

// Portas injetadas na inicialização. Nenhuma regra de negócio conhece HTTP ou SQL.
export function events({store, clock = () => new Date(), demo=false,checkout}) {
  const existing = row => {
    requireThat(row,'Ingresso não encontrado.',404);
    return row;
  };
  function prices(org,event){
    requireThat(!event.ticket_types.some(t=>t.columns),'A reserva numerada está disponível somente na operação privada.',409);
    const paid=event.ticket_types.some(t=>t.price);
    requireThat(!paid||checkout?.available(org),'Ative o recebedor Pix da organização antes de vender ingressos.',409);
    requireThat(paid||!event.coupons.length,'Configure um lote pago para usar cupons.');
    for(const type of event.ticket_types)requireThat(!type.opens||Date.parse(type.opens)<event.startsAt.getTime()-(type.price?36*60000:0),'Confira a abertura do lote em relação ao início do evento.');
  }
  async function revise(org,id,input,cancelled) {
    return store.atomic(async tx=>{
      const e=await tx.owned(org,uuid(id));
      requireThat(e,'Evento não encontrado.',404);
      requireThat(!e.cancelled_at && new Date(e.starts_at)>clock(),'Este evento já começou ou foi cancelado.',409);
      requireThat(input.revision===e.revision,'O evento mudou. Atualize o painel antes de continuar.',409);
      requireThat(!await tx.present(e.id),'Já existem presenças registradas.',409);
      requireThat(!await tx.committed(e.id),'Há compras vinculadas. Conclua a conferência ou devolução antes de alterar o evento.',409);
      if(cancelled) {
        requireThat(input.confirm===true,'Confirme o cancelamento.');
        if(!demo) await tx.notify('cancel',e.id);
        await tx.closeBookings(e.id);
        return tx.withdrawEvent(e.id);
      }
      const next=newEvent({theme:e.theme,...input},clock());
      prices(org,next);
      const counts=await tx.allocation(e.id);
      for(const group of counts){
        const type=next.ticket_types.find(t=>t.name===group.ticket_type);
        requireThat(type,'Não remova nem renomeie modalidades com inscrições ativas.',409);
        requireThat(!type.price,'Crie um lote novo para cobrar ingressos. Preserve as modalidades com inscrições gratuitas.',409);
        requireThat(type.capacity>=group.confirmed,'Capacidade inferior às confirmações em '+type.name+'.',409);
      }
      const result=await tx.edit(e.id,next);
      await tx.saveCodes(e.id,next.coupons);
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
    ...communityService(store,clock),
    ...preparationService(store,clock,prices),
    ...privateService(store,clock),...passportService(store),
    edit:(org,id,input)=>revise(org,id,input,false),
    withdraw:(org,id,input)=>revise(org,id,input,true),
    async organization(org){
      const space=await store.organization(org);
      requireThat(space,'Organização não encontrada.',404);
      return space;
    },
    async logo(org){
      requireThat(/^[a-z0-9-]{2,64}$/.test(org),'Organização inválida.');
      const logo=(await store.organization(org))?.branding?.logo;
      requireThat(logo,'Imagem indisponível.',404);
      return logo;
    },
    async design(org,input){
      const {color,layout,logo}=input;
      requireThat(['solar','oceano','bosque','uva','cereja','noite'].includes(color),'Escolha uma paleta.');
      requireThat(['classico','festival'].includes(layout),'Escolha um modelo.');
      const branding={color,layout,logo:logo||null,
        tagline:text(input.tagline??'','Apresentação',0,90),
        note:text(input.note??'','Nota do ingresso',0,58),
        signature:text(input.signature??'','Assinatura',0,55),
        heading:text(input.heading||'Certificado de participação','Título do certificado',3,42)};
      const row=await store.saveDesign(org,number(input.revision,2147483646),branding);
      requireThat(row,'A identidade mudou. Abra novamente o editor antes de salvar.',409);
      return row;
    },
    async provision(org,id,input){
      requireThat(org==='batatacore','Acesso restrito à equipe.',403);
      const name=text(input.name,'Nome da organização',2,80);
      requireThat(input.confirm===true,'Confirme o e-mail e a organização.');
      return store.atomic(async tx=>{
        const request=await tx.proposal(uuid(id));
        requireThat(request?.stage==='fechada' && !request.workspace,'Selecione uma proposta fechada sem espaço ativo.',409);
        const space=await tx.newSpace(name);
        requireThat(await tx.addMember(space.id,request.email),'Este e-mail já pertence a uma organização.',409);
        return tx.linked(request.id,space.slug);
      });
    },
    async feedback(input){
      requireThat(typeof input.again==='boolean','Indique se voltaria.');
      const result=await store.feedback(uuid(input.ticket),{
        score:number(input.score,5),organization:number(input.organization,5),
        again:input.again,comment:text(input.comment??'','Comentário',0,500)});
      requireThat(result,'Pesquisa indisponível ou já respondida. Confira a presença e o fim do evento.',409);
      return {ok:true};
    },
    async stopReminder(ticket){
      await store.optOut(uuid(ticket));
      return {ok:true};
    },
    stage:async(org,id,stage,amount=null)=>{
      requireThat(org==='batatacore','Acesso restrito à equipe.',403);
      requireThat(['nova','conversa','fechada','arquivada'].includes(stage),'Etapa inválida.');
      requireThat(amount===null || (Number.isSafeInteger(amount)&&amount>=0&&amount<=999999999),'Valor inválido.');
      const result=await store.atomic(async tx=>{
        const row=await tx.proposal(uuid(id));
        requireThat(row,'Proposta não encontrada.',404);
        if(await tx.receipt(id)||await tx.committed(id))requireThat(stage==='fechada'&&amount===row.agreed_cents,'Corrija a baixa antes de mudar a proposta.',409);
        return tx.stage(org,id,stage,amount);
      });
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
      return {...data,survey:await store.satisfaction(org,id),comments:await store.comments(org,id)};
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
      const event=newEvent(input,clock());
      prices(org,event);
      return store.atomic(async tx=>{
        const result=await tx.publish(org,event);
        requireThat(result,'Organização não cadastrada.',403);
        if(event.coupons.length)await tx.saveCodes(result.id,event.coupons);
        return result;
      });
    },
    inbox: org => store.inbox(org),
    dashboard: org => store.eventsFor(org),
    participants: (org,id) => store.participants(org,uuid(id)),
    async request(input){
      const plan=input.plan??'orientacao';
      requireThat(['orientacao','encontro','serie','parceria'].includes(plan),'Escolha um plano disponível.');
      const n=number(input.frequency??1,365);
      requireThat(plan!=='encontro'||n===1,'Escolha Série para mais de uma edição.');
      return store.request(identity(input),text(input.type,'Tipo do evento',3,80),number(input.size),plan,n,estimate(plan,n));
    }
  };
}
