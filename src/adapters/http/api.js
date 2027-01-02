import {localOnly} from '../../core/assistente-tato/privacidade.js';
import {catalogHandler} from './catalog.js';
import {admissionCodes} from '../security/admission.js';
import {sharedModules} from '../../shared.js';
import {eventInput,designInput} from './banner.js';
import Fastify from 'fastify';
import {simulationProof} from '../../core/ensaios/simulador.js';
import rateLimit from '@fastify/rate-limit';
import { timingSafeEqual } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { readFile } from 'node:fs/promises';
import QRCode from 'qrcode';
import {DomainError,requireThat} from '../../core/validacao.js';

const file = relative => fileURLToPath(new URL('../../../'+relative,import.meta.url));
function organizerKeys(entries) {
  const used = new Set();
  for(const [org,key] of Object.entries(entries)) {
    if (!/^[a-z0-9-]{2,64}$/.test(org) || typeof key !== 'string' || key.length < 32 || used.has(key))
      throw new Error('Defina chaves distintas de pelo menos 32 caracteres por organização.');
    used.add(key);
  }
  return Object.entries(entries).map(([org,key])=>[org,Buffer.from(key)]);
}

export async function createApi({service,signingKey,organizers={},origin,demo=false,assets=true,auth,account,checkout,google,phase='rehearsal',ownerCheck,preview=false,mail,assistant}) {
  const api=Fastify({logger:false,bodyLimit:8192,trustProxy:!assets ? 1 : false});
  const admission=admissionCodes(phase,signingKey);
  const keys=organizerKeys(organizers);
  const closed=!['live','local'].includes(phase)||preview;
  const exclusive=!!ownerCheck&&closed&&!preview;
  const permitted=email=>typeof email==='string'&&email.length<=254&&ownerCheck(email.trim().toLowerCase());
  const requireLaunch=()=>requireThat(!closed,'Pré-lançamento. Esta ação ainda está fechada.',403);
  api.addHook('onRequest',async (req,res)=>{
    res.header('Content-Security-Policy', "default-src 'self'; img-src 'self' data:; media-src 'self' blob:; frame-ancestors 'none'; object-src 'none'; base-uri 'none'; form-action 'self'");
    res.header('X-Content-Type-Options','nosniff');
    res.header('Referrer-Policy','no-referrer');
    res.header('Permissions-Policy','camera=(self), microphone=(), geolocation=()');
    if(req.url.startsWith('/api/')) {
      const publicBanner=/^\/api\/v1\/logos\/[a-z0-9-]{2,64}(?:\?v=\d+)?$/.test(req.url)||/^\/api\/v1\/events\/[a-f0-9-]{36}\/banner(?:\?v=\d+)?$/i.test(req.url);
      res.header('Cache-Control','no-store');
      const publicOrg=/^\/api\/v1\/organizations\/[a-z0-9-]{2,64}$/.test(req.url);
      if(preview && !/^\/api\/v1\/public(?:\/[a-z0-9-]+)?$/i.test(req.url) && (!['GET','HEAD'].includes(req.method) || (!publicOrg && !publicBanner && !['/api/v1/config','/api/v1/events'].includes(req.url)))) throw new DomainError(403,'Prévia somente para leitura.');
      if(origin && req.headers.origin && req.headers.origin !== origin) throw new DomainError(403,'Origem não autorizada.');
      if(origin && demo && req.headers.host !== new URL(origin).host) throw new DomainError(403,'Demonstração local.');
    }
  });
  await api.register(rateLimit,{global:false});
  api.setErrorHandler((err,req,reply)=>{
    if(err instanceof DomainError) return reply.code(err.statusCode).send({error:err.message});
    if(err.statusCode===429){
      const seconds=Number(reply.getHeader('retry-after'));
      const minutes=Math.ceil(seconds/60);
      const delay=minutes>0?(minutes===1?'um minuto':minutes+' minutos'):'alguns minutos';
      return reply.code(429).send({error:'Muitas tentativas. Aguarde '+delay+' e tente novamente.'});
    }
    if(err.statusCode>=400 && err.statusCode<500) return reply.code(err.statusCode).send({error:'Confira o formato dos dados.'});
    console.error('Falha na requisição',req.id,err.code || err.name);
    reply.code(500).send({error:'Não foi possível concluir. Tente novamente.'});
  });
  const limited = {config:{rateLimit:{max:20,timeWindow:'1 minute'}}};
  const bearer = req => /^Bearer ([^\s]+)$/.exec(req.headers.authorization||'')?.[1];
  const secure=origin?.startsWith('https://')!==false;
  const cookie=secure?'__Host-bcwallet':'bcwallet';
  const session=req=>req.headers.cookie?.split(/;\s*/).find(v=>v.startsWith(cookie+'='))?.slice(cookie.length+1);
  const operator = request => {
    if(account&&request.headers['x-bc-access']==='account'&&!request.headers.authorization)return account.operator(session(request));
    if(auth) return auth.resolve(bearer(request));
    const credentials=Buffer.from((request.headers.authorization||'').replace(/^Bearer /,''));
    const match=keys.find(([,key])=>key.length===credentials.length && timingSafeEqual(key,credentials));
    if(!match) throw new DomainError(401,'Chave do organizador inválida.');
    return {org:match[0],role:'admin',email:null};
  };
  const withRoles=(...roles)=>({config:{rateLimit:{max:90,timeWindow:'1 minute'}},preHandler: async req=>{
    req.actor=await operator(req);
    requireThat(roles.includes(req.actor.role),'Sua função não permite esta ação.',403);
    req.org=req.actor.org;
    req.owner=!!ownerCheck&&req.org==='batatacore'&&req.actor.role==='admin'&&
      !!(await permitted(req.actor.email))&&!preview;
    requireThat(!exclusive||req.owner,'Acesso reservado ao proprietário.',403);
  }});
  const privateRoute=withRoles('admin');
  const productionRoute=withRoles('admin','producer');
  const venueRoute=withRoles('admin','producer','reception');
  function withEntry(row){
    const {admission_id,...view}=row;
    const isDemo=phase!=='live'||!!row.sample;
    const valid=!closed&&row.state==='confirmed'&&!row.cancelled_at&&!(phase==='live'&&row.sample);
    return {...view,isDemo,entryCode:valid?admission.sign(row):null};
  }
  async function pass(row){
    const view=withEntry(row);
    const qr=view.entryCode?await QRCode.toDataURL(view.entryCode,{width:312,margin:4,errorCorrectionLevel:'M'}):null;
    return {...view,qr};
  }
  async function present(row) {
    return {...await pass(row),mail:!!mail && await mail.status().catch(()=>false)};
  }
  api.get('/api/v1/config',async()=>({demo,preview,individual:!!auth,version:'4.8.0',exclusive,prelaunch:closed,wallet:!!account,assistant:!!assistant}));
  if(exclusive)api.addHook('preHandler',async(req,res)=>{
    const path=req.url.slice('/api/v1/'.length).split('?')[0];
    if(['activate','recover','wallet/request'].includes(path)&&!await permitted(req.body?.email))
      return res.send({pending:true});
    if(['login','wallet/confirm'].includes(path))requireThat(await permitted(req.body?.email),'Acesso privado. Confira os dados.',403);
    if(['account/apply','admin/team','google/start','google/callback'].includes(path)&&req.method!=='GET')
      throw new DomainError(403,'Novos acessos estão fechados.');
    if(account&&session(req)&&/^(account|wallet)(\/|$)/.test(path)&&!['wallet/logout','wallet/request','wallet/confirm'].includes(path)){
      const email=await account.email(session(req)).catch(()=>null);
      if(email)requireThat(await permitted(email),'Acesso reservado ao proprietário.',403);
    }
  });
  if(account && !preview){

    const setSession=(reply,value)=>reply.header('Set-Cookie',
      cookie+'='+value+'; Path=/; HttpOnly; SameSite=Strict; Max-Age='+(value?28800:0)+(secure?'; Secure':''));
    const codeLimit={config:{rateLimit:{max:5,timeWindow:'5 minutes'}}};
    if(exclusive)api.get('/api/v1/google/status',limited,async()=>({enabled:false}));
    if(google&&!exclusive){
      const proof='__Host-bcgoogle';
      const transient=value=>proof+'='+value+'; Max-Age='+(value?600:0)+'; SameSite=Lax; HttpOnly; Secure; Path=/';
      api.get('/api/v1/google/status',limited,async()=>({enabled:await google.ready()}));
      api.post('/api/v1/google/start',codeLimit,async(req,res)=>{
        requireThat(req.body?.consent===true&&req.headers.origin===origin,'Confirme a privacidade.');
        requireThat(await google.ready(),'Google indisponível. Entre pelo e-mail.',503);
        const {url,verifier}=google.start();
        res.header('Set-Cookie',transient(verifier));
        return {url};
      });
      api.get('/api/v1/google/callback',limited,async(req,res)=>{
        const verifier=req.headers.cookie?.split(/;\s*/).find(s=>s.startsWith(proof+'='))?.slice(proof.length+1);
        res.header('Set-Cookie',transient(''));
        try{
          const email=await google.complete(req.query.code,verifier);
          const token=await account.google(email);
          await account.logout(session(req));
          setSession(res,token);
          return res.redirect('/#conta');
        }catch{return res.redirect('/#conta/google-erro');}
      });
    }
    if(checkout){
      const payer=req=>account.email(session(req));
      const withQR=async order=>order.code?{...order,qr:await QRCode.toDataURL(order.code,{width:340,margin:4})}:order;
      api.get('/api/v1/account/payments',limited,async req=>checkout.purchases(await payer(req)));
      api.post('/api/v1/pix/quote',limited,async req=>checkout.quote(await payer(req),req.body||{}));
      api.post('/api/v1/pix/checkout',codeLimit,async req=>{requireLaunch();return withQR(await checkout.checkout(await payer(req),req.body||{}));});
      api.post('/api/v1/pix/:id/status',limited,async req=>withQR(await checkout.status(await payer(req),req.params.id)));
      api.post('/api/v1/pix/:id/refund-request',limited,async req=>checkout.refund(await payer(req),req.params.id));
      api.post('/api/v1/pix/webhook/:org',req=>checkout.webhook(req.params.org,req.query['data.id'],req.headers));
      api.get('/api/v1/admin/sales',privateRoute,req=>checkout.ledger(req.org));
      api.post('/api/v1/admin/sales/:id',privateRoute,req=>checkout.reconcile(req.org,req.params.id));
    }
    api.get('/api/v1/account',limited,req=>account.account(session(req)));
    api.post('/api/v1/account/preferences',{...limited,bodyLimit:150000},req=>{
      const data=req.body||{};
      const avatar=data.avatar===undefined?undefined:designInput({logo:data.avatar}).logo;
      return account.preferences(session(req),{...data,avatar});
    });
    api.post('/api/v1/account/apply',codeLimit,req=>account.apply(session(req),req.body||{}));
    api.post('/api/v1/account/follow',limited,req=>account.follow(session(req),req.body||{}));
    api.get('/api/v1/wallet',limited,async req=>{
      const wallet=await account.read(session(req));
      if(!wallet.connected)return wallet;
      const tickets=[];
      for(const row of wallet.tickets){
        const upcoming=new Date(row.starts_at).getTime()+row.duration*60000+7200000>Date.now();
        if(upcoming&&!row.checked_at)tickets.push(await pass(row));
        else {
          const {admission_id,...history}=row;
          tickets.push(history);
        }
      }
      return {...wallet,tickets};
    });
    api.post('/api/v1/wallet/request',codeLimit,async req=>{
      requireThat(await mail?.status(),'Envio temporariamente indisponível. Você ainda pode usar o código do ingresso.',503);
      return account.request(req.body||{});
    });
    api.post('/api/v1/wallet/confirm',limited,async(req,reply)=>{
      const token=await account.confirm(req.body||{});
      await account.logout(session(req));
      setSession(reply,token);
      return {ok:true};
    });
    api.post('/api/v1/wallet/logout',limited,async(req,reply)=>{
      setSession(reply,'');
      return account.logout(session(req));
    });
    api.post('/api/v1/wallet/profile',limited,req=>account.update(session(req),req.body||{}));
    api.post('/api/v1/wallet/seen',limited,req=>account.seen(session(req)));
  }
  if(mail && !preview){
    api.post('/api/v1/mail/claim',limited,req=>mail.claim(bearer(req),req.body?.limit));
    api.post('/api/v1/mail/finish',limited,req=>mail.finish(bearer(req),req.body?.results));
  }
  if(assistant) api.post('/api/v1/assistant',{config:{rateLimit:{max:8,timeWindow:'1 minute'}}},
    async req=>localOnly(req.body?.question)?{local:true}:assistant(req.body||{},exclusive?[]:await service.list()));
  api.get('/api/v1/organizations/:slug',limited,async req=>{
    const data=await service.publicPage(req.params.slug);
    requireThat(data,'Organização indisponível.',404);
    return exclusive||preview?{slug:data.slug,name:data.name,design_revision:0,tagline:'',color:'solar',has_logo:false}:data;
  });
  api.get('/api/v1/admin/session',venueRoute,req=>({...req.actor,phase,owner:req.owner,pix:!!checkout?.available(req.org)}));
  const ownerRoute={...privateRoute,preHandler:async req=>{
    await privateRoute.preHandler(req);
    requireThat(req.owner,'Operação privada indisponível.',403);
  }};
  const inside='/api/v1/admin/private';
  api.get(inside,ownerRoute,req=>service.privateList(req.actor.email));
  api.post(inside,ownerRoute,req=>service.startPrivate(req.actor.email,req.body||{}));
  api.post(inside+'/simulator',ownerRoute,async(req,reply)=>{
    const {row,kind}=simulationProof(req.body||{});
    if(kind==='issue')return {isDemo:true,code:row.ticket,name:row.name,qr:await QRCode.toDataURL('BC3:'+row.ticket,{width:440,margin:4,errorCorrectionLevel:'Q'})};
    const bytes=kind==='ticket'?await (await import('../pdf/ticket.js')).ticketPDF(row)
      :await (await import('../pdf/certificate.js')).certificatePDF(row);
    return reply.type('application/pdf').header('Content-Disposition','attachment; filename="BatataCore-Simulacao.pdf"').send(bytes);
  });
  const passRoot=inside+'/passports';
  api.get(passRoot,ownerRoute,req=>service.profiles(req.actor.email));
  api.post(passRoot,ownerRoute,req=>service.newProfile(req.actor.email,req.body||{}));
  api.get(passRoot+'/:profile',ownerRoute,req=>service.passport(req.actor.email,req.params.profile));
  api.get(passRoot+'/:profile/photos/:ref',ownerRoute,req=>service.memoryPhoto(req.actor.email,req.params.profile,req.params.ref));
  api.post(passRoot+'/:profile',{...ownerRoute,bodyLimit:810000},req=>{
    const v={...req.body};
    if(v.action==='memory'&&v.photo!=null)v.photo=eventInput({banner:v.photo}).banner;
    return service.updatePassport(req.actor.email,req.params.profile,v);
  });
  api.post(inside+'/wallet',ownerRoute,req=>service.privateWallet(req.actor.email,req.body||{}));
  api.get(inside+'/:id/board',ownerRoute,req=>service.privateBoard(req.actor.email,req.params.id));
  api.post(inside+'/:id/quote',ownerRoute,async(req,reply)=>{
    const info=await service.privateQuote(req.actor.email,req.params.id,req.body||{});
    const {proposalPDF}=await import('../pdf/operacao45.js');
    return reply.type('application/pdf').header('Content-Disposition','attachment; filename="BatataCore-Simulacao.pdf"').send(await proposalPDF(info));
  });
  api.post(inside+'/:id/badges',ownerRoute,async(req,reply)=>{
    const list=await service.privateBadges(req.actor.email,req.params.id,req.body||{});
    const {sheetPDF}=await import('../pdf/operacao45.js');
    return reply.type('application/pdf').header('Content-Disposition','attachment; filename="BatataCore-Folhas.pdf"').send(await sheetPDF(list));
  });
  api.post(inside+'/:id/staff',ownerRoute,req=>service.privateStaff(req.actor.email,req.params.id,req.body||{}));
  api.post(inside+'/:id/card',ownerRoute,async(req,reply)=>{
    const row=await service.privateCard(req.actor.email,req.params.id,req.body||{});
    const {cardPDF}=await import('../pdf/cards44.js');
    return reply.type('application/pdf').header('Content-Disposition','attachment; filename="BatataCore.pdf"').send(await cardPDF(row));
  });
  api.get(inside+'/:id',ownerRoute,req=>service.privateRoom(req.actor.email,req.params.id));
  api.post(inside+'/:id',ownerRoute,req=>service.privateAction(req.actor.email,req.params.id,req.body||{}));
  api.get(inside+'/:id/pulse',ownerRoute,req=>service.privatePulse(req.actor.email,req.params.id));
  api.post(inside+'/:id/gate',ownerRoute,req=>service.privateGate(req.actor.email,req.params.id,req.body||{}));
  api.post(inside+'/:id/summary',ownerRoute,async(req,reply)=>{
    const data=await service.privateReport(req.actor.email,req.params.id);
    const {summaryPDF}=await import('../pdf/summary.js');
    return reply.type('application/pdf').header('Content-Disposition','attachment; filename="BatataCore-Resumo.pdf"').send(await summaryPDF(data));
  });
  api.post(inside+'/:id/document',ownerRoute,async(req,reply)=>{
    const doc=await service.privateDocument(req.actor.email,req.params.id,req.body||{});
    const cert=req.body.kind==='certificate';
    const bytes=req.body.kind==='badge'?await (await import('../pdf/cards44.js')).cardPDF({
      kind:'badge',name:doc.name,role:doc.ticket_type,event:doc,note:doc.organizer,code:doc.ticket}):cert?await (await import('../pdf/certificate.js')).certificatePDF(doc):
      await (await import('../pdf/ticket.js')).ticketPDF(doc);
    return reply.type('application/pdf').header('Content-Disposition','attachment; filename="BatataCore-Privado.pdf"').send(bytes);
  });
  api.post(inside+'/:id/qr',ownerRoute,async req=>{
    const doc=await service.privateDocument(req.actor.email,req.params.id,{ticket:req.body?.ticket,kind:'ticket'});
    return {qr:await QRCode.toDataURL('BC3:'+doc.ticket,{width:312,margin:4,errorCorrectionLevel:'M'})};
  });
  api.get('/api/v1/admin/team',privateRoute,req=>service.team(req.actor));
  api.post('/api/v1/admin/team',privateRoute,req=>service.assign(req.actor,req.body||{}));
  api.get('/api/v1/admin/applications',privateRoute,req=>service.applications(req.actor));
  api.post('/api/v1/admin/applications/:id',privateRoute,req=>service.decide(req.actor,req.params.id,req.body||{}));
  api.get('/api/v1/admin/finance',privateRoute,req=>service.finance(req.actor));
  api.post('/api/v1/admin/finance/:id',privateRoute,req=>service.payment(req.actor,req.params.id,req.body||{}));
  api.get('/api/v1/admin/mail',productionRoute,async()=>({ready:await mail?.status()||false}));
  const eventRoute={...productionRoute,bodyLimit:840000};
  api.get('/api/v1/admin/drafts',productionRoute,req=>service.drafts(req.org));
  api.get('/api/v1/admin/drafts/:id',productionRoute,req=>service.draft(req.org,req.params.id));
  api.post('/api/v1/admin/drafts',eventRoute,req=>service.newDraft(req.org,eventInput(req.body)));
  api.post('/api/v1/admin/drafts/:id/edit',eventRoute,req=>service.editDraft(req.org,req.params.id,eventInput(req.body)));
  api.post('/api/v1/admin/drafts/:id/copy',productionRoute,req=>service.copyDraft(req.org,req.params.id,req.body?.source));
  api.post('/api/v1/admin/drafts/:id/prepare',productionRoute,req=>service.prepareDraft(req.org,req.params.id,req.body||{}));
  api.post('/api/v1/admin/drafts/:id/proof',productionRoute,async(req,res)=>{
    const ticket=await service.proof(req.org,req.params.id,req.body||{});
    if(req.body?.kind==='certificate'){
      const {certificatePDF}=await import('../pdf/certificate.js');
      return res.type('application/pdf').header('Content-Disposition','attachment; filename="Certificado-Ensaio.pdf"').send(await certificatePDF(ticket));
    }
    const {ticketPDF}=await import('../pdf/ticket.js');
    return res.type('application/pdf').header('Content-Disposition','attachment; filename="Ensaio-BatataCore.pdf"').send(await ticketPDF(ticket));
  });
  api.post('/api/v1/admin/drafts/:id/release',privateRoute,req=>{
    requireLaunch();
    return service.release(req.org,req.params.id,req.body||{});
  });
  api.get('/api/v1/admin/interviews',privateRoute,req=>service.interviews(req.actor));
  api.post('/api/v1/admin/interviews',privateRoute,req=>service.interview(req.actor,null,req.body||{}));
  api.post('/api/v1/admin/interviews/:id',privateRoute,req=>service.interview(req.actor,req.params.id,req.body||{}));
  api.post('/api/v1/admin/events/:id/edit',eventRoute,req=>service.edit(req.org,req.params.id,eventInput(req.body)));
  api.post('/api/v1/admin/events/:id/cancel',privateRoute,req=>service.withdraw(req.org,req.params.id,req.body||{}));
  api.post('/api/v1/admin/requests/:id/stage',privateRoute,req=>service.stage(req.org,req.params.id,req.body?.stage,req.body?.agreed_cents));
  api.get('/api/v1/admin/space',venueRoute,req=>service.organization(req.org));
  api.post('/api/v1/admin/space',{...privateRoute,bodyLimit:150000},req=>service.design(req.org,designInput(req.body)));
  api.post('/api/v1/admin/requests/:id/space',privateRoute,req=>service.provision(req.org,req.params.id,req.body||{}));
  api.get('/api/v1/logos/:org',async(req,res)=>{
    requireThat(!exclusive&&!preview,'Imagem indisponível.',404);
    const logo=await service.logo(req.params.org);
    return res.type('image/jpeg').send(Buffer.from(logo.split(',')[1],'base64'));
  });
  api.post('/api/v1/tickets/feedback',limited,req=>service.feedback(req.body||{}));
  api.post('/api/v1/tickets/reminder/stop',limited,req=>service.stopReminder(req.body?.ticket));
  if(auth) {
    const loginLimit={config:{rateLimit:{max:6,timeWindow:'1 minute'}}};
    api.post('/api/v1/recover',loginLimit,req=>auth.recover(req.body||{}));
    api.post('/api/v1/reset',loginLimit,req=>auth.reset(bearer(req),req.body||{}));
    api.post('/api/v1/login',loginLimit,req=>auth.session(req.body||{}));
    api.post('/api/v1/activate',loginLimit,req=>auth.session(req.body||{},true));
    api.post('/api/v1/logout',limited,req=>auth.logout(bearer(req)));
    api.get('/api/v1/admin/requests',privateRoute,async req=>{
      requireThat(req.org==='batatacore','Sem acesso a propostas.',403);
      return service.inbox(req.org);
    });
  }
  const renderCatalog=catalogHandler({service,origin,phase,preview});
  api.get('/api/v1/public',renderCatalog);
  api.get('/api/v1/public/:id',renderCatalog);
  api.get('/api/v1/events',async()=>{
    if(exclusive)return [];
    const events=(await service.list()).filter(row=>phase!=='live'||!row.sample);
    return checkout?checkout.catalog(events):events;
  });
  api.get('/api/v1/events/:id/banner',async(req,res)=>{
    requireThat(!exclusive,'Imagem indisponível.',404);
    const data=await service.banner(req.params.id);
    requireThat(data,'Imagem indisponível.',404);
    return res.type('image/jpeg').send(Buffer.from(data));
  });
  api.get('/api/v1/admin/events/:id/report',productionRoute,req=>service.report(req.org,req.params.id));
  api.post('/api/v1/events/:id/registrations',limited,async(req,res)=>{
    requireLaunch();
    const ticket=await service.register(req.params.id,req.body||{});
    return res.code(201).send(await present(ticket));
  });
  api.post('/api/v1/tickets/pdf',limited,async(req,reply)=>{
    const ticket=await service.ticket(req.body?.ticket);
    const {ticketPDF}=await import('../pdf/ticket.js');
    const view=withEntry(ticket);
    requireThat(view.entryCode,'Ingresso indisponível.',409);
    const bytes=await ticketPDF(view);
    return reply.type('application/pdf').header('Content-Disposition','attachment; filename="Ingresso-BatataCore.pdf"').send(bytes);
  });
  api.post('/api/v1/tickets/certificate',limited,async(req,reply)=>{
    const row=await service.ticket(req.body?.ticket);
    const {certificatePDF}=await import('../pdf/certificate.js');
    const bytes=await certificatePDF(row);
    return reply.type('application/pdf').header('Content-Disposition','attachment; filename="Certificado-BatataCore.pdf"').send(bytes);
  });
  api.post('/api/v1/tickets/read',limited,async req=>present(await service.ticket(req.body?.ticket)));
  api.post('/api/v1/tickets/cancel',limited,async req=>present(await service.cancel(req.body?.ticket)));
  api.get('/api/v1/certificates/:code',limited,async req=>service.validate(req.params.code));
  api.post('/api/v1/requests',limited,async(req,res)=>{requireLaunch();return res.code(201).send(await service.request(req.body||{}));});
  api.get('/api/v1/admin/events',venueRoute,async req=>{
    const list=await service.dashboard(req.org);
    if(req.actor.role!=='reception')return list;
    return list.map(({id,title,starts_at,city,category,theme,capacity,confirmed,waiting,present,cancelled_at})=>
      ({id,title,starts_at,city,category,theme,capacity,confirmed,waiting,present,cancelled_at}));
  });
  api.post('/api/v1/admin/events',eventRoute,async(req,res)=>{
    requireThat(phase==='local'&&!preview,'Prepare a edição em Rascunhos privados.',403);
    return res.code(201).send(await service.publish(req.org,eventInput(req.body)));
  });
  api.get('/api/v1/admin/events/:id/registrations',venueRoute,async req=>{
    const list=await service.participants(req.org,req.params.id);
    return req.actor.role==='reception'?list.map(({email,...row})=>row):list;
  });
  api.post('/api/v1/admin/events/:id/checkin',venueRoute,req=>{
    requireLaunch();
    return service.checkIn(req.org,req.params.id,admission.verify(req.params.id,req.body?.ticket));
  });
  if(!assets) return api;
  api.get('/eventos',renderCatalog);
  api.get('/evento/:id',renderCatalog);
  for(const path of sharedModules) api.get('/'+path,async(req,res)=>res.type('application/javascript').send(await readFile(file(path))));
  const {default:serve}=await import('@fastify/static');
  await api.register(serve,{root:file('web/'),index:'index.html',redirect:false,decorateReply:false});
  for (const [url,path,mime] of [
    ['/assets/fonte.woff2','@fontsource-variable/plus-jakarta-sans/files/plus-jakarta-sans-latin-wght-normal.woff2','font/woff2'],
    ['/assets/corpo.woff2','@fontsource-variable/manrope/files/manrope-latin-wght-normal.woff2','font/woff2'],
    ['/assets/leitor.js','jsqr/dist/jsQR.js','application/javascript']
  ]) api.get(url,async(req,res)=>res.type(mime).send(await readFile(file('node_modules/'+path))));
  return api;
}
