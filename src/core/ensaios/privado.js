import {appearance,scheduleStaff} from './operacao49.js';
import {jpegUrl} from '../eventos/imagem.js';
import {proposalData,itineraryData} from './regras.js';
import {businessCase} from '../planos/negocio45.js';
import {editRoster,rosterItem,boardSnapshot} from './desk44.js';
import {currentLot} from '../eventos/lotes44.js';
import {automate,configure} from './automacao.js';
import {dayCount,hasEntered} from '../eventos/acesso43.js';
import {statement} from '../eventos/numeros.js';
import {budgetSettings,documentIdentity} from '../eventos/identidade.js';
import {uuid,text,number,requireThat} from '../validacao.js';
import {allowCheckIn} from '../ingressos/portaria.js';
import {newEvent} from '../eventos/regras.js';
import {occupied,position} from '../eventos/lugares.js';
import {quote,selling} from '../pagamentos/regras.js';

const outdated='Esta edição mudou. Atualize a sala para ver o estado atual.';
const code=s=>uuid(String(s||'').trim().replace(/^BC3:/i,'').replace(/^PRV-/i,''));
function valid(row){
  requireThat(row,'Edição privada não encontrada.',404);
  return row;
}
function find(passes,input){
  const ticket=code(input);
  const p=passes.find(t=>t.ticket===ticket);
  requireThat(p,'Ingresso de outra edição ou código incorreto.',404);
  return p;
}
export function privateService(store,clock){
  async function snapshot(email,id){
    return store.atomic(async tx=>{
      const row=valid(await tx.privateRoom(email,uuid(id)));
      const bannerUrl=row.banner?jpegUrl(row.banner):null;
      const {banner,...data}=row;
      return {...data,bannerUrl:data.custom_cover?null:bannerUrl,originalBanner:data.custom_cover?bannerUrl:null,passes:await tx.passes(id),news:await tx.news(id)};
    });
  }
  return {
    privateList:async email=>(await store.rooms(email)).map(({gross,budget,...r})=>({...r,
      financial:statement(budget,Number(gross),r.confirmed)})),
    async privateReport(email,id){
      const r=await snapshot(email,id);
      requireThat(r.closed,'Encerre a edição para gerar o relatório final.',409);
      return r;
    },
    privateRoom:snapshot,
    privateWallet:async(email,{q='',status='all',offset=0,ref=null})=>{
      requireThat(['all','confirmed','waiting','pending','cancelled'].includes(status)&&Number.isSafeInteger(offset)&&offset>=0&&offset<=10000000,'Filtro inválido.');
      requireThat(ref===null||typeof ref==='string'&&/^[1-9]\d{0,17}$/.test(ref),'Referência inválida.');
      const rows=await store.wallet(email,text(q,'Busca',0,90),status,offset,ref);
      return {items:rows.slice(0,12),more:rows.length>12};
    },
    privateBoard:(email,id)=>store.atomic(async tx=>{
      const row=valid(await tx.boardInfo(email,uuid(id)));
      return boardSnapshot(tx,row,email,clock());
    }),
    privateStaff:async(email,id,input)=>{
      const row=await store.staffInfo(email,uuid(id),uuid(input.id));
      if(!row)return {state:'unknown'};
      if(row.closed)return {state:'closed'};
      if(row.state!=='active')return {state:'revoked'};
      return {state:'active',name:row.name,role:row.role,note:row.note,...(row.shifts?{shifts:row.shifts}:{})};
    },
    async privateQuote(email,id,input){
      const room=await snapshot(email,id);
      requireThat(room.revision===input.revision,outdated,409);
      const settings=proposalData(room.proposal);
      return {settings,report:businessCase(room,settings,+clock()),title:room.details.title,starts:room.details.starts_at};
    },
    async privateBadges(email,id,input){
      const room=await snapshot(email,id);
      requireThat(room.revision===input.revision&&!room.closed,outdated,409);
      const {kind,refs}=input;
      requireThat(['staff','badge'].includes(kind)&&Array.isArray(refs)&&refs.length>0&&refs.length<=24&&new Set(refs).size===refs.length,'Selecione de 1 a 24 documentos diferentes.');
      return refs.map(ref=>{
        if(kind==='staff'){
          const staff=rosterItem(room,ref);
          requireThat(staff.kind==='staff'&&staff.state==='active','Credencial indisponível.',409);
          return {...staff,event:room.details};
        }
        const p=room.passes.find(p=>p.ref===ref);
        requireThat(p&&p.state==='confirmed','Selecione ingressos confirmados da edição.',409);
        return {kind,name:p.name,role:p.ticket_type,note:room.details.studio?.host||'BatataCore',code:'PRV-'+p.ticket,event:room.details};
      });
    },
    privateCard:(email,id,input)=>store.atomic(async tx=>{
      const row=valid(await tx.privateRoom(email,uuid(id),false,true));
      const card=rosterItem(row,input.id);
      requireThat(!row.closed&&['pending','active'].includes(card.state),'Documento encerrado ou revogado.',409);
      return {...card,event:row.details};
    }),
    privatePulse:async(email,id)=>valid(await store.pulse(email,uuid(id))),
    privateGate:(email,id,{items})=>store.atomic(async tx=>{
      const row=valid(await tx.privateRoom(email,uuid(id),true));
      requireThat(Array.isArray(items)&&items.length>0&&items.length<=50,'Envie de 1 a 50 entradas.');
      const batch=items.map(item=>{
        const day=item?.day;
        requireThat(Number.isInteger(day)&&day>=1&&day<=dayCount(row.details),'Dia inválido.');
        const lane=item.lane??null;
        requireThat(lane===null||(Number.isInteger(lane)&&lane>=0&&lane<row.details.ticket_types.length),'Posto de entrada inválido.');
        return {ticket:code(item.ticket),day,lane};
      });
      const passes=new Map((await tx.passes(id)).map(p=>[p.ticket,p]));
      const results=[];
      for(const {ticket,day,lane} of batch){
        const pass=passes.get(ticket);
        if(row.closed)results.push('closed');
        else if(!pass||pass.state!=='confirmed')results.push('invalid');
        else if(lane!==null&&row.details.ticket_types[lane].name!==pass.ticket_type)results.push('redirect');
        else if(hasEntered(pass,day)||!await tx.admitPrivate(id,ticket,day))results.push('duplicate');
        else{
          results.push('accepted');
          await tx.postNews(id,'entry',pass.name+' entrou no evento.'+(dayCount(row.details)>1?' Dia '+day+'.':''));
        }
      }
      if(results.includes('accepted')){
        await automate(tx,row,'check',clock());
        await tx.advanceRoom(id,false);
      }
      return {results};
    }),
    startPrivate:(email,input)=>store.atomic(async tx=>{
      const source=await tx.draft('batatacore',uuid(input.draft),true);
      requireThat(source&&!source.archived&&!source.event_id&&source.revision===input.revision,outdated,409);
      const d=source.details;
      newEvent({...d,startsAt:d.starts_at,ticketTypes:d.ticket_types},clock());
      const created=await tx.createRoom(email,source);
      if(!created)return tx.originalRoom(email,source);
      await tx.postNews(created.id,'system','Sala aberta. Inscrições visíveis só nesta área. Nenhuma mensagem ou cobrança externa.');
      return created;
    }),
    privateAction:(email,id,input)=>store.atomic(async tx=>{
      const row=valid(await tx.privateRoom(email,uuid(id),true)),d=row.details;
      requireThat(row.revision===input.revision,outdated,409);
      const action=input.action;
      requireThat(!row.closed||['message','seen','rate','budget','proposal','task','toggleTask','editTask'].includes(action),'Esta edição já foi encerrada.',409);
      const notify=(category,body,audience)=>tx.postNews(id,category,body,audience);
      let selected;
      if(action==='appearance'){
        await tx.savePresentation(id,appearance(d,input.settings));
      }else if(action==='shift'){
        scheduleStaff(row,input);
        await tx.saveRoster(id,row.roster);
      }else if(action==='proposal'){
        await tx.saveProposal(id,proposalData(input.settings));
      }else if(['issue','respond'].includes(action)){
        await editRoster(tx,row,input);
      }else if(action==='automations'){
        await tx.saveAutomation(id,configure(row.automations,input));
      }else if(['task','toggleTask','editTask'].includes(action)){
        const tasks=row.tasks,old=tasks.find(t=>t.id===input.id);
        if(action!=='task')requireThat(old,'Tarefa não encontrada.',404);
        if(action==='toggleTask'){
          requireThat(typeof input.done==='boolean','Confira a situação da tarefa.');
          old.done=input.done;
        }else{
          const time=Date.parse(input.due);
          requireThat(typeof input.due==='string'&&Number.isFinite(time)&&/Z$/.test(input.due)&&
            [0,15,60,1440,10080].includes(input.lead),'Revise o prazo e o lembrete.');
          const values={title:text(input.title,'Tarefa',2,100),due:new Date(time).toISOString(),lead:input.lead};
          if(action==='task'){
            requireThat(tasks.length<60,'O limite é de 60 tarefas por edição.');
            tasks.push({id:crypto.randomUUID(),done:false,...values});
          }else Object.assign(old,values);
        }
        await tx.saveTasks(id,tasks);
      }else if(action==='budget'){
        await tx.saveBudget(id,budgetSettings(input.budget));
      }else if(action==='seen'){
        await tx.readNews(id,number(Number(input.through),Number.MAX_SAFE_INTEGER));
      }else if(action==='message'){
        requireThat(['all','confirmed','present','waiting'].includes(input.audience),'Escolha um público.');
        await notify('message',text(input.body,'Mensagem',2,500),input.audience);
      }else{
        const passes=await tx.passes(id);
        if(action==='register'){
          const name=text(input.name,'Nome de demonstração',2,70);
          const type=d.ticket_types.find(t=>t.name===input.type);
          requireThat(type,'Escolha uma modalidade.');
          const now=clock();
          selling(type,now);
          const lot=currentLot(type,passes,+now);
          if(type.batches?.length)requireThat(lot.batch===input.batch,'O lote virou. Confira o novo preço antes de reservar.',409);
          if(input.invite!==undefined){
            const item=rosterItem(row,input.invite);
            requireThat(item.kind==='invite'&&item.state==='pending'&&item.name===name,'Convite indisponível ou nome diferente.',409);
            item.state='accepted';
            await tx.saveRoster(id,row.roster);
          }
          const active=passes.filter(p=>p.state!=='cancelled');
          requireThat(!active.some(p=>p.name.toLowerCase()===name.toLowerCase()),'Esse nome já está na lista. Use outro nome de teste.',409);
          const full=active.filter(p=>p.ticket_type===type.name&&p.state!=='waiting').length>=type.capacity;
          requireThat(!(full&&type.price),'Lote pago esgotado.',409);
          requireThat(type.price||!input.coupon,'Este lote é gratuito.');
          let seat=null;
          if(type.columns&&!full){
            requireThat(Number.isInteger(input.seat)&&input.seat>=1&&input.seat<=type.capacity,'Selecione um lugar disponível no mapa.');
            requireThat(!occupied(type,passes).has(input.seat),'Lugar já reservado. Escolha outro.',409);
            seat=input.seat;
          }else requireThat(input.seat==null,'Esta reserva não permite escolher um lugar.');
          const cents=type.price?quote({...type,price:lot.price},d.coupons,input.coupon).cents:0;
          const state=full?'waiting':cents?'pending':'confirmed';
          selected=(await tx.addPrivatePass(id,name,type.name,state,cents,seat,lot.batch)).ticket;
          await notify('booking',name+(full?' entrou na fila de espera.':cents?' aguarda pagamento simulado.':' confirmou a inscrição.')+(seat?' '+position(type,seat)+'.':''));
        }else if(action==='close'){
          requireThat(input.confirm===true,'Confirme o encerramento.');
          requireThat(!passes.some(p=>p.state==='pending'),'Resolva as reservas de pagamento pendentes antes de encerrar.',409);
          row.closed=true;
          await notify('system','Edição encerrada. A pesquisa está disponível para quem esteve presente.','present');
        }else{
          const pass=find(passes,input.ticket);
          selected=pass.ticket;
          if(action==='itinerary'){
            await tx.saveItinerary(id,pass.ticket,itineraryData(d,pass,input.picks));
          }else if(action==='pay'){
            requireThat(pass.state==='pending'&&pass.cents>0,'Não há pagamento pendente.',409);
            await tx.statePrivate(id,selected,'confirmed');
            await notify('booking','Pagamento simulado de '+pass.name+' confirmado. Ingresso disponível.');
          }else if(action==='cancel'){
            requireThat(!pass.checked_at&&pass.state!=='cancelled','Este ingresso não pode ser cancelado.',409);
            await tx.statePrivate(id,selected,'cancelled');
            await notify('booking',pass.name+' cancelou a reserva.'+(pass.cents&&pass.state==='confirmed'?' Estorno simulado.':''));
            const next=passes.find(p=>p.state==='waiting'&&p.ticket_type===pass.ticket_type);
            if(pass.state==='confirmed'&&next){
              await tx.promotePrivate(id,next.ticket,pass.seat);
              await notify('booking',next.name+' saiu da fila e ganhou a vaga.');
            }
          }else if(action==='check'){
            allowCheckIn({...pass,starts_at:d.starts_at,duration:d.duration},clock(),true);
            requireThat(await tx.admitPrivate(id,selected),'Presença já registrada.',409);
            await notify('entry',pass.name+' entrou no evento.'+(d.certificate?' Certificado privado liberado.':''));
          }else if(action==='rate'){
            requireThat(row.closed&&await tx.scorePrivate(id,selected,number(input.score,5)),'Avaliação indisponível ou já registrada.',409);
            await notify('system','Uma avaliação foi registrada nesta edição.');
          }else requireThat(false,'Ação inválida.');
        }
      }
      if(['register','cancel','pay','check','close'].includes(action))await automate(tx,row,action,clock());
      return {...await tx.advanceRoom(id,row.closed),selected};
    }),
    async privateDocument(email,id,input){
      const r=await snapshot(email,id);
      const p=find(r.passes,input.ticket);
      requireThat(p.state==='confirmed','A reserva ainda não foi confirmada.',409);
      const cert=input.kind==='certificate';
      requireThat(cert||input.kind==='ticket'||input.kind==='badge','Documento inválido.');
      requireThat(!cert||(r.details.certificate&&p.checked_at),'Certificado indisponível.',409);
      const org=await store.organization('batatacore');
      return {...r.details,...p,...documentIdentity(r.details,org,input.kind),private:true,isDemo:true,sample:true,
        ticket:'PRV-'+p.ticket,cert_code:'PRV-'+p.ticket};
    }
  };
}
