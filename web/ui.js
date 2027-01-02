const paths={
  home:'M3 11L12 3L21 11V21H15V14H9V21H3Z',
  moon:'M20 14A9 9 0 0 1 10 3A9 9 0 1 0 20 14Z',
  passport:'M5 3h13a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5V3ZM3 7h4M3 12h4M3 17h4M16 10a3 3 0 1 1-6 0a3 3 0 0 1 6 0ZM10 16h6',
  user:'M16 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0M4 21v-1a6 6 0 0 1 6-6h4a6 6 0 0 1 6 6v1',
  heart:'M20.5 4.8a5.5 5.5 0 0 0-7.8 0L12 5.6l-.7-.8a5.5 5.5 0 1 0-7.8 7.8L12 21l8.5-8.4a5.5 5.5 0 0 0 0-7.8Z',
  arrow:'M4 12h16m-7-7 7 7-7 7',
  down:'M12 4v16m-7-7 7 7 7-7',
  diagonal:'M5 19 19 5M6 5h13v13',
  ticket:'M3 5h18v4a3 3 0 0 0 0 6v4H3v-4a3 3 0 0 0 0-6zM15 5v2m0 4v2m0 4v2',
  pin:'M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0M15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
  calendar:'M4 5h16v16H4zM4 10h16M8 3v4m8-4v4',
  clock:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 6v6l4 2',
  play:'M7 4v16l13-8Z', left:'m15 5-7 7 7 7', right:'m9 5 7 7-7 7',
  send:'m3 3 18 9-18 9 4-9-4-9Zm4 9h14',
  menu:'M3 6h18M3 12h18M3 18h18', x:'m5 5 14 14M5 19 19 5',
  search:'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0m-2 5 6 6',
  check:'m4 12 5 5L20 6', qr:'M3 3h6v6H3zM15 3h6v6h-6zM3 15h6v6H3zM15 15h2v2h-2zM21 15v6h-6',
  share:'M5 12v9h14v-9M12 16V3m-5 5 5-5 5 5',
  users:'M13 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0M2 20a7 6 0 0 1 14 0m0-16c5 1 5 7 0 8m2 3c2 1 3 3 3 5'
};
export const icon=name=>`<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="${paths[name]}" fill="${name==='play'?'currentColor':'none'}"/></svg>`;
export const esc=s=>String(s??'').replace(/[&<>"']/g,k=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[k]));
export const normalize=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
export const $=sel=>document.querySelector(sel);
export const all=sel=>[...document.querySelectorAll(sel)];
export const date=(iso,options={day:'numeric',month:'long',year:'numeric'})=>
  new Date(iso).toLocaleString('pt-BR',{timeZone:'America/Sao_Paulo',...options}).replaceAll('.','');
export const hour=iso=>date(iso,{hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
export const link=e=>'#evento/'+e.id;
export const notice=demo=>demo?'<p class="demo">Demonstração local. Use apenas dados fictícios.</p>':'';
export const goBack=(href='#inicio',label='Início')=>`<a class="back" href="${href}">${icon('left')} ${label}</a>`;
export const label=(title,name,params='')=>`<label>${title}<input name="${name}" ${params} required></label>`;
export const personal=()=>label('Nome completo','name','autocomplete="name" minlength="2" maxlength="100"')+label('E-mail','email','autocomplete="email" type="email" maxlength="254"');
export const consent='<label class="consent"><input type="checkbox" required name="consent"><span>Li o <a href="#privacidade" target="_blank" rel="noopener">aviso de privacidade</a> e autorizo o uso dos dados para este pedido.</span></label>';
export const alertArea='<p role="alert" class="feedback"></p>';
export const submit=text=>`<button type="submit" class="btn navy">${text} ${icon('arrow')}</button>${alertArea}`;
export const cleanCode=s=>s.trim().replace(/^BC3:/i,'');
import {offlineWallet} from './offline-store.js';
export async function api(path,body,token,binary=false) {
  const headers={};
  if(token==='@account')headers['X-BC-Access']='account';
  else if(token) headers.Authorization='Bearer '+token;
  if(body) headers['Content-Type']='application/json';
  let res;
  try {res=await fetch('/api/v1/'+path,{headers,method:body?'POST':'GET',body:body?JSON.stringify(body):undefined});}
  catch { throw Error('Conexão indisponível. Tente de novo em instantes.'); }
  if(binary&&res.ok)return res.blob();
  const data=await res.json();
  if(!res.ok) throw Error(data.error || 'Não foi possível concluir.');
  if(path==='wallet/logout'||path==='wallet/confirm')await offlineWallet({clear:true}).catch(()=>{});
  if(data?.isDemo===false&&data.ticket)await offlineWallet({tickets:[data]}).catch(()=>{});
  return data;
}
export function onSubmit(form,action) {
  form.addEventListener('submit',async event=>{
    event.preventDefault();
    const button=form.querySelector('[type=submit]');
    const status=form.querySelector('.feedback');
    if(button.disabled)return;
    button.disabled=true;
    status.textContent='';
    try{await action(Object.fromEntries(new FormData(form)),form);}
    catch(err){status.textContent=err.message;}
    finally{button.disabled=false;}
  });
}
