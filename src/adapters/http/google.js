import {createHash,randomBytes} from 'node:crypto';
import {requireThat} from '../../core/validacao.js';

// Supabase Auth owns the Google client secret and OAuth state. Only PKCE crosses this boundary.
export function googleLogin({url,key,origin,send=fetch}){
  const base=new URL('/auth/v1/',url);
  const callback=new URL('/api/v1/google/callback',origin);
  const headers={apikey:key,'Content-Type':'application/json'};
  async function request(path,body){
    const r=await send(new URL(path,base),{method:body?'POST':'GET',headers,redirect:'error',
      signal:AbortSignal.timeout(6500),body:body&&JSON.stringify(body)});
    requireThat(r.ok,'Google indisponível. Entre pelo e-mail.',503);
    return r.json();
  }
  return {
    async ready(){return (await request('settings').catch(()=>null))?.external?.google===true;},
    start(){
      const verifier=randomBytes(48).toString('base64url');
      const challenge=createHash('sha256').update(verifier).digest('base64url');
      const link=new URL('authorize',base);
      link.search=new URLSearchParams({provider:'google',redirect_to:callback.href,code_challenge:challenge,
        code_challenge_method:'s256',scopes:'openid email profile',prompt:'select_account'}).toString();
      return {url:link.href,verifier};
    },
    async complete(code,verifier){
      requireThat(typeof code==='string'&&code.length>0&&code.length<1024&&/^[\w-]{64}$/.test(verifier),'Recomece o acesso pelo Google.',401);
      const {user,access_token}=await request('token?grant_type=pkce',{auth_code:code,code_verifier:verifier});
      if(access_token)await send(new URL('logout?scope=local',base),{method:'POST',headers:{...headers,Authorization:'Bearer '+access_token},
        redirect:'error',signal:AbortSignal.timeout(3000)}).catch(()=>{});
      requireThat(user?.email_confirmed_at&&user.email&&!user.is_anonymous&&user.identities?.some(x=>x.provider==='google'&&
        x.identity_data?.email_verified===true&&x.identity_data.email?.toLowerCase()===user.email.toLowerCase()),
        'Use um endereço confirmado pelo Google.',401);
      return user.email;
    }
  };
}
