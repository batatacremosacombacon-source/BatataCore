import {jpegUrl} from '../eventos/imagem.js';
import {studioSettings,documentIdentity} from './identidade.js';
import {newEvent} from './regras.js';
import {requireThat,uuid,number} from '../validacao.js';
import {required,runSteps,options38} from './piloto.js';

const conflict='Outra pessoa atualizou este registro. Reabra o painel para conferir.';
const field=(value,max)=>{
  requireThat(Number.isInteger(value)&&value>=0&&value<=max,'Confira os valores informados.');
  return value;
};
const research=actor=>requireThat(actor.org==='batatacore'&&actor.role==='admin','Acesso exclusivo da administração central.',403);
function interviewData(input){
  const data={};
  for(const [key,choices] of Object.entries(options38)){
    requireThat(typeof input[key]==='string'&&Object.hasOwn(choices,input[key]),'Confira as opções da entrevista.');
    data[key]=input[key];
  }
  data.frequency=number(input.frequency,365);
  requireThat(data.plan!=='encontro'||data.frequency===1,'Use uma edição para o plano Encontro.');
  data.size=number(input.size);
  data.minutes=field(input.minutes,1440);
  data.hourly=field(input.hourly,1000000);
  data.extra=field(input.extra,10000000);
  data.piloted=input.phase==='lost'&&input.piloted===true;
  return data;
}
function cleanDraft(input){
  const starts=input.startsAt||null;
  const e=newEvent({...input,startsAt:starts||'2099-01-01T00:00:00Z',city:input.city||'A definir',
    venue:input.venue||'A definir',description:input.description||'Descrição em preparação.'},new Date(0));
  const {banner,startsAt,...details}=e;
  if(input.studio!==undefined)details.studio=studioSettings(input.studio,e.ticket_types.length);
  if(!input.venue)details.venue='';
  if(!input.city)details.city='';
  if(!input.description)details.description='';
  return {...details,starts_at:starts?startsAt.toISOString():null};
}
const open=d=>{
  requireThat(d,'Rascunho não encontrado.',404);
  return d;
};
function view(row){
  const {banner,...rest}=row;
  return {...rest,has_banner:!!banner,bannerUrl:banner?jpegUrl(banner):null};
}
export function preparationService(store,clock,prices){
  async function change(org,id,input,work){
    return store.atomic(async tx=>{
      const row=open(await tx.draft(org,uuid(id),true));
      requireThat(input.revision===row.revision&&!row.event_id,conflict,409);
      await work(row,tx);
      const saved=await tx.saveDraft(org,id,row.revision,row);
      requireThat(saved,conflict,409);
      return saved;
    });
  }
  return {
    drafts:org=>store.drafts(org),
    async draft(org,id){return view(open(await store.draft(org,uuid(id))));},
    async newDraft(org,input){
      const result=await store.addDraft(org,cleanDraft(input),input.banner);
      requireThat(result,'Organização não encontrada.',404);
      return result;
    },
    async copyDraft(org,id,source){
      requireThat(['draft','event'].includes(source),'Origem inválida.');
      return store.atomic(async tx=>{
        const item=open(source==='draft'?await tx.draft(org,uuid(id)):await tx.template(org,uuid(id)));
        const details={...item.details,starts_at:null,coupons:[],
          ticket_types:item.details.ticket_types.map(({opens,closes,...type})=>type)};
        return tx.addDraft(org,details,item.banner);
      });
    },
    editDraft:(org,id,input)=>change(org,id,input,row=>{
      requireThat(!row.archived,'Restaure o rascunho para editar.',409);
      row.details=cleanDraft(input);
      if(input.banner!==undefined)row.banner=input.banner;
      row.checks=[];row.rehearsed_at=null;
    }),
    prepareDraft:(org,id,input)=>change(org,id,input,row=>{
      if(input.action==='archive'||input.action==='restore'){
        row.archived=input.action==='archive';return;
      }
      requireThat(!row.archived,'Restaure o rascunho para continuar.',409);
      if(input.action==='rehearse'){
        requireThat(Array.isArray(input.steps)&&input.steps.length===runSteps.length&&runSteps.every((s,i)=>s===input.steps[i]),'Conclua todas as etapas do ensaio.');
        row.rehearsed_at=clock();return;
      }
      const allowed=required(row.details).map(([k])=>k);
      requireThat(input.action==='check'&&Array.isArray(input.checks)&&input.checks.every(key=>allowed.includes(key)),'Lista inválida.');
      row.checks=[...new Set(input.checks)];
    }),
    async proof(org,id,input={}){
      const {details:d}=open(await store.draft(org,uuid(id)));
      requireThat(d.starts_at&&d.city&&d.venue,'Complete data e local antes de baixar o exemplo.',409);
      const space=await store.organization(org);
      const kind=input.kind??'ticket',cert=kind==='certificate';
      requireThat(kind==='ticket'||(cert&&d.certificate),'Modelo indisponível.');
      const type=d.ticket_types[input.index??0];
      requireThat(Number.isInteger(input.index??0)&&type?.name,'Escolha uma modalidade.');
      return {...d,...documentIdentity(d,space,kind),state:'confirmed',ticket_type:type.name,seat:type.columns?1:null,
        ...(cert?{checked_at:clock(),cert_code:'ENSAIO-SEM-VALIDADE'}:{}),
        name:'Participante de teste',sample:true,isDemo:true,ticket:'ENSAIO-SEM-VALIDADE'};
    },
    release:(org,id,input)=>change(org,id,input,async(row,tx)=>{
      const d=row.details;
      requireThat(!row.archived&&input.confirm===true&&input.title===d.title,'Confirme o título e a publicação.',409);
      requireThat(row.rehearsed_at&&required(d).every(([key])=>row.checks.includes(key)),'Conclua o ensaio e a lista de preparação.',409);
      const e=newEvent({...d,banner:row.banner,startsAt:d.starts_at,ticketTypes:d.ticket_types},clock());
      prices(org,e);
      requireThat(e.ticket_types.every(t=>!t.closes||Date.parse(t.closes)>clock().getTime()),'Revise os lotes encerrados.');
      const event=await tx.publish(org,e);
      if(e.coupons.length)await tx.saveCodes(event.id,e.coupons);
      row.event_id=event.id;
    }),
    interviews(actor){
      research(actor);
      return store.interviews(actor.org);
    },
    async interview(actor,id,input){
      research(actor);
      if(id){uuid(id);number(input.revision,2147483646);}
      const result=await store.interview(actor.org,id,input.revision,interviewData(input));
      requireThat(result,conflict,409);
      return result;
    }
  };
}
