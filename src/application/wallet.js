import {createHash,randomBytes,randomInt,scrypt,timingSafeEqual} from 'node:crypto';
import {promisify} from 'node:util';
import {text,requireThat} from '../domain/rules.js';

const derive=promisify(scrypt);
const digest=value=>createHash('sha256').update(value).digest('hex');
function address(input){
  const email=text(input,'E-mail',5,254).toLowerCase();
  requireThat(/^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/.test(email),'Confira seu e-mail.');
  return email;
}
export function wallet(store){
  async function person(token){
    const p=token&&await store.session(digest(token));
    requireThat(p,'Entre novamente para abrir sua carteira.',401);
    return p;
  }
  return {
    async request(input){
      requireThat(input.consent===true,'Aceite o aviso de privacidade.');
      await store.request(address(input.email));
      return {pending:true};
    },
    // O segredo só é criado quando o remetente retira o trabalho. Nunca é gravado em texto puro.
    async mail(limit){
      return store.atomic(async tx=>{
        const list=[];
        for(const {id,email} of await tx.next(limit)){
          const code=String(randomInt(100000000)).padStart(8,'0');
          const proof=await derive(code,id,32);
          const {lease}=await tx.issue(id,proof.toString('hex'));
          list.push({id,lease,to:email,qr:null,subject:'BatataCore • Código de acesso à carteira',
            body:'Seu código de acesso é '+code+'.\n\nEle vale por 15 minutos e só pode ser usado uma vez. Digite-o na tela Minha carteira. Não compartilhe este código.\n\nSe você não pediu o acesso, ignore esta mensagem.'});
        }
        return list;
      });
    },
    async confirm(input){
      const email=address(input.email);
      const code=text(input.code,'Código',8,8);
      requireThat(/^\d{8}$/.test(code),'Digite os oito números recebidos.');
      const secret=randomBytes(32).toString('hex');
      const accepted=await store.atomic(async tx=>{
        const row=await tx.attempt(email);
        if(!row || !timingSafeEqual(Buffer.from(row.proof,'hex'),await derive(code,row.id,32)))return false;
        await tx.create(email,digest(secret));
        return true;
      });
      requireThat(accepted,'Código incorreto ou expirado. Confira a mensagem mais recente.',401);
      return secret;
    },
    logout:async token=>{if(token)await store.logout(digest(token));return {ok:true};},
    async read(token){
      if(!token)return {connected:false};
      const p=await store.session(digest(token));
      if(!p)return {connected:false};
      const [tickets,notices]=await Promise.all([store.tickets(p.email),store.notices(p.email)]);
      return {connected:true,email:p.email,name:p.display_name||'',tickets,
        notices:notices.map(n=>({...n,unread:!p.seen_at||new Date(n.created_at)>new Date(p.seen_at)}))};
    },
    async update(token,input){
      const p=await person(token);
      return store.profile(p.email,text(input.name,'Nome',2,80));
    },
    async seen(token){
      const p=await person(token);
      const [latest]=await store.notices(p.email);
      if(latest)await store.seen(p.email,latest.cursor);
      return {ok:true};
    }
  };
}
