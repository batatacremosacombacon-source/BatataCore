import {requireThat, identity, number, text, newEvent, uuid, reservation, allowCheckIn} from '../domain/rules.js';

// Portas injetadas na inicialização. Nenhuma regra de negócio conhece HTTP ou SQL.
export function events({store, clock = () => new Date(), demo=false}) {
  const existing = row => {
    requireThat(row,'Ingresso não encontrado.',404);
    return row;
  };
  return {
    list: () => store.list(),
    async register(id,input) {
      const person = identity(input);
      return store.atomic(async tx => {
        const event = await tx.lockEvent(uuid(id));
        requireThat(event,'Evento não encontrado.',404);
        requireThat(demo || !event.sample,'Eventos de exemplo não recebem inscrições.',409);
        const status = reservation(event, await tx.taken(event.id),clock());
        const result = await tx.reserve(event,person,status);
        requireThat(result,'Já existe uma inscrição ativa com este e-mail neste evento.',409);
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
        if (row.state === 'confirmed') await tx.promote(event.id);
        return tx.ticket(token);
      });
    },
    async checkIn(org,id,token) {
      return store.atomic(async tx => {
        const row = await tx.checkTarget(org,uuid(id),uuid(token));
        allowCheckIn(row,clock(),demo && row?.sample);
        const checked = await tx.check(row.id,row.certificate);
        requireThat(checked,'Esta presença já foi registrada.',409);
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
    request: input => store.request(identity(input),text(input.type,'Tipo do evento',3,80),number(input.size))
  };
}
