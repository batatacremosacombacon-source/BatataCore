import {uuid,text,requireThat} from '../domain/rules.js';
import {achievements} from '../../web/conquistas46.js';

function reference(v){
  requireThat(typeof v==='string'&&/^[1-9]\d{0,17}$/.test(v),'Escolha um ingresso.');
  return v;
}
async function read(tx,email,key,write=false){
  const profile=await tx.profile(email,uuid(key),write);
  requireThat(profile,'BatataPass não encontrado.',404);
  const trips=await tx.profileTrips(email,profile.id);
  return {profile,trips};
}
export function passportService(store){
  return {
    profiles:email=>store.profileList(email),
    newProfile:(email,data)=>store.createProfile(email,text(data.nickname,'Apelido',2,48)),
    passport:(email,id)=>store.atomic(tx=>read(tx,email,id)),
    async memoryPhoto(email,id,key){
      const item=await store.readMemory(email,uuid(id),reference(key));
      requireThat(item?.photo,'Foto indisponível.',404);
      return {photo:'data:image/jpeg;base64,'+Buffer.from(item.photo).toString('base64')};
    },
    updatePassport:(email,id,v)=>store.atomic(async tx=>{
      const {profile,trips}=await read(tx,email,id,true);
      requireThat(v.revision===profile.revision,'O BatataPass mudou. Reabra o perfil antes de salvar.',409);
      if(v.action==='customize'){
        const {colors,outfits}=achievements(trips);
        requireThat(typeof v.color==='string'&&typeof v.outfit==='string'&&Object.hasOwn(colors,v.color)&&Object.hasOwn(outfits,v.outfit),
          'Complete a conquista antes de usar esta opção.',409);
        Object.assign(profile,{nickname:text(v.nickname,'Apelido',2,48),color:v.color,outfit:v.outfit});
      }else{
        const ref=reference(v.ref);
        const p=await tx.linkable(email,ref);
        requireThat(p,'Ingresso indisponível.',404);
        if(v.action==='link'){
          requireThat(!p.passport_id&&p.state!=='cancelled','Ingresso já vinculado ou cancelado.',409);
          requireThat(!trips.some(t=>t.id===p.room_id&&t.state!=='cancelled'),'Este perfil já tem uma reserva para a edição.',409);
          await tx.setPassport(ref,profile.id);
        }else{
          const trip=trips.find(t=>t.ref===ref);
          requireThat(trip&&p.passport_id===profile.id,'Ingresso indisponível neste perfil.',404);
          if(v.action==='unlink'){
            requireThat(!trip.keepsake&&!trip.has_photo,'Antes de desvincular, remova a memória deste ingresso.',409);
            await tx.setPassport(ref,null);
          }else{
            requireThat(v.action==='memory','Ação inválida.');
            requireThat(trip.checked_at&&p.state==='confirmed','Registre a presença antes de guardar uma memória.',409);
            const note=text(v.note,'Lembrança',0,280);
            requireThat(await tx.saveMemory(profile.id,ref,note,v.photo),'Presença indisponível.',409);
          }
        }
        const {colors,outfits}=achievements(await tx.profileTrips(email,profile.id));
        if(!Object.hasOwn(colors,profile.color))profile.color='midnight';
        if(!Object.hasOwn(outfits,profile.outfit))profile.outfit='classic';
      }
      return tx.touchProfile(profile.id,profile);
    })
  };
}
