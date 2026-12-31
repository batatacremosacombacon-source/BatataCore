import { DomainError, requireThat } from '../../domain/rules.js';

const denied = 'Confira seu e-mail, senha e a autorização da organização.';
const unavailable = 'Autenticação indisponível. Tente novamente mais tarde.';

export function supabaseAuth({url, key, store, origin, send = fetch}) {
  if (!key || !url || new URL(url).protocol !== 'https:') throw Error('Configure o Supabase Auth.');
  const base = new URL('/auth/v1/', url);
  async function auth(path, body, token, method) {
    const headers = {apikey:key, 'Content-Type':'application/json'};
    if (token) headers.Authorization = 'Bearer ' + token;
    let response;
    try {
      response = await send(new URL(path,base), {
        headers, method:method || (body?'POST':'GET'), body:body && JSON.stringify(body),
        redirect:'error', signal:AbortSignal.timeout(8000)
      });
    } catch { throw new DomainError(503,unavailable); }
    requireThat(response.status!==429,'Limite de tentativas. Aguarde alguns minutos.',429);
    requireThat(response.status<500, unavailable,503);
    requireThat(response.ok,denied,401);
    return response.status===204 ? null : response.json();
  }
  async function resolve(token) {
    requireThat(typeof token==='string' && token.length>0 && token.length<6000,denied,401);
    const user = await auth('user',undefined,token);
    requireThat(user?.id && user.email_confirmed_at && user.email && !user.is_anonymous,denied,403);
    const actor=await store.membership(user.id,user.email.toLowerCase());
    requireThat(actor?.org&&actor.role,denied,403);
    return actor;
  }
  const identify=async token=>(await resolve(token)).org;
  return {
    identify,resolve,
    async recover({email}){
      requireThat(typeof email==='string' && email.length<=254 && email.includes('@'),'Informe seu e-mail.');
      try { await auth('recover?redirect_to='+encodeURIComponent(origin+'/'),{email:email.trim().toLowerCase()}); }
      catch(err){ if(err.statusCode!==401) throw err; }
      return {pending:true};
    },
    async reset(token,{password}){
      requireThat(typeof password==='string' && password.length>=12 && password.length<=256,'Use de 12 a 256 caracteres.');
      await identify(token);
      await auth('user',{password},token,'PUT');
      await auth('logout?scope=global',{},token).catch(()=>{});
      return {ok:true};
    },
    async session({email,password}, signup=false) {
      requireThat(typeof email==='string' && email.length<=254 && typeof password==='string' &&
        password.length>=1 && password.length<=256,denied,400);
      email=email.trim().toLowerCase();
      if(signup) {
        requireThat(password.length>=12,'Use pelo menos 12 caracteres.');
        if(await store.invited(email)) {
          await auth('signup?redirect_to='+encodeURIComponent(origin+'/#painel'),{email,password});
        }
        return {pending:true};
      }
      const data = await auth('token?grant_type=password',{email,password});
      const actor=await resolve(data.access_token);
      return {token:data.access_token,inbox:actor.org==='batatacore'&&actor.role==='admin'};
    },
    async logout(token) {
      if(token) await auth('logout?scope=local',{},token);
      return {ok:true};
    }
  };
}
