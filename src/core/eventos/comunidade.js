import {identity,text,requireThat,uuid} from '../validacao.js';
import {pixRehearsal} from '../pagamentos/pix.js';

const platform=actor=>requireThat(actor.org==='batatacore'&&actor.role==='admin','Restrito à equipe BatataCore.',403);
const manager=actor=>requireThat(actor.role==='admin','Apenas a administração pode gerenciar esta equipe.',403);
export function communityService(store,clock){
  return {
    async publicPage(slug){
      requireThat(typeof slug==='string'&&/^[a-z0-9-]{2,64}$/.test(slug),'Organização inválida.');
      const data=await store.profilePage(slug);
      requireThat(data,'Organização não encontrada.',404);
      return data;
    },
    async team(actor){
      manager(actor);
      return store.team(actor.org);
    },
    async assign(actor,input){
      manager(actor);
      const {email}=identity({name:'Equipe',email:input.email,consent:true});
      const {role,enabled}=input;
      requireThat(['reception','producer','admin'].includes(role)&&typeof enabled==='boolean','Selecione a função e o acesso.');
      requireThat(actor.email!==email,'Você não pode alterar o seu próprio acesso.',409);
      return store.atomic(async tx=>{
        const org=await tx.lockTeam(actor.org);
        requireThat(org,'Organização indisponível.',404);
        const members=await tx.team(actor.org);
        const prior=members.find(m=>m.email===email);
        if(actor.org==='batatacore')requireThat(role!=='admin'&&prior?.role!=='admin','A administração central é reservada.',403);
        if(actor.email)requireThat(members.some(m=>m.email===actor.email&&m.enabled&&m.role==='admin'),'Seu acesso mudou.',403);
        requireThat(prior||enabled,'Pessoa não encontrada.',404);
        requireThat(!prior||prior.role!=='admin'||(role==='admin'&&enabled)||members.some(m=>m.email!==email&&m.role==='admin'&&m.enabled),'Mantenha um administrador ativo.',409);
        const result=await tx.assign(org.id,email,role,enabled);
        requireThat(result,'Esse endereço não está disponível para esta equipe.',409);
        return result;
      });
    },
    applications(actor){platform(actor);return store.applications();},
    async decide(actor,id,{status}){
      platform(actor);
      requireThat(['approved','declined'].includes(status),'Decisão inválida.');
      return store.atomic(async tx=>{
        const row=await tx.decide(uuid(id),status);
        requireThat(row,'Este pedido já foi analisado ou não existe.',409);
        if(status==='approved'){
          const space=await tx.newSpace(row.name);
          requireThat(await tx.addMember(space.id,row.email),'O e-mail já tem uma organização. Confira antes de recusar o pedido.',409);
        }
        return {status};
      });
    },
    async finance(actor){
      platform(actor);
      const data=await store.finance();
      const total={requests:0,closed:0,agreed:0,paid:0,due:0};
      const plans={};
      for(const row of data){
        const line=plans[row.plan]??={requests:0,closed:0,agreed:0,paid:0,due:0};
        for(const s of [line,total]){
          s.requests++;
          if(row.stage==='fechada'){
            s.closed++;
            s.agreed+=row.agreed_cents||0;
            s.paid+=row.paid||0;
            s.due+=(row.agreed_cents||0)-(row.paid||0);
          }
        }
      }
      return {total,plans,items:await store.outstanding(),pix:'simulation'};
    },
    async payment(actor,id,input){
      platform(actor);
      return store.atomic(async tx=>{
        const row=await tx.proposal(uuid(id));
        requireThat(row?.stage==='fechada'&&row.agreed_cents>0,'A proposta deve estar fechada e ter valor positivo.',409);
        const previous=await tx.receipt(id);
        const user=actor.email||'local';
        if(input.action==='void'){
          requireThat(input.confirm===true&&previous&&previous.id===input.receipt,'Confira o registro atual.',409);
          requireThat(!await tx.linkedPayment(previous.id),'Recebimento Pix. Confira a devolução no provedor.',409);
          return tx.reverse(id,previous.id,user);
        }
        requireThat(!previous,'O recebimento já está registrado.',409);
        if(input.action==='simulate')return pixRehearsal(row,clock());
        requireThat(input.action==='record'&&input.confirm===true&&input.cents===row.agreed_cents,'Confirme o valor integral recebido fora da plataforma.',409);
        requireThat(!await tx.committed(id),'Há um Pix em andamento para esta proposta.',409);
        const result=await tx.record(id,row.agreed_cents,user);
        requireThat(result,'Recebimento já registrado.',409);
        return result;
      });
    }
  };
}
