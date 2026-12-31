// Demonstração descartável. Não usa a API, armazenamento ou contatos de visitantes.
export function example39(){
  const start=new Date(Date.now()+7*86400000);
  start.setUTCHours(17,0,0,0);
  return {title:'Oficina de colagem',category:'Arte e cultura',description:'Transforme papéis, revistas e fotografias em uma composição original. A equipe oferece todos os materiais e acompanha cada etapa.',
    city:'Belo Horizonte, MG',venue:'Ateliê Horizonte',cover:'design',theme:'uva',duration:90,capacity:12,
    certificate:true,startsAt:start.toISOString(),coupons:[{code:'ARTE10',percent:10}],
    ticketTypes:[{name:'Oficina',capacity:8,sector:'Plateia',columns:4,accent:'uva',gate:'Entrada A'},
      {name:'Oficina + kit',capacity:4,price:4500,sector:'Balcão',columns:4,accent:'bosque',gate:'Entrada B'}],
    page:{style:'poster',host:'Lia e o coletivo Papel Vivo',subtitle:'Recortes que contam histórias',
      program:'Início | Boas-vindas e escolha de materiais\nApós 15 min | Montagem do painel\nApós 75 min | Galeria da turma',
      access:'Entrada sem degraus pelo jardim. As mesas possuem espaço para circulação.',
      questions:'Preciso ter experiência? | A turma é aberta a iniciantes.\nPosso levar minhas fotos? | Sim, prefira cópias para recortar.'}};
}
export function demo39(){
  const e=example39();
  let seq=0;
  const data={details:{...e,starts_at:e.startsAt,ticket_types:e.ticketTypes},closed:false,passes:[],news:[]};
  const now=()=>new Date().toISOString();
  function post(category,body,audience='team'){
    data.news.unshift({id:++seq,category,body,audience,created_at:now(),seen:false});
  }
  for(const [i,name] of ['Flora','Mauro','Vera','Léo','Rafa','Dani','Iara','Hugo','João'].entries()){
    const paid=i>5;
    data.passes.push({ticket:'TESTE-'+(101+i),seat:paid?i-5:i+1,name,ticket_type:e.ticketTypes[+paid].name,cents:paid?4500:0,state:'confirmed',
      created_at:new Date(Date.now()-(8-i)*36000000).toISOString(),checked_at:i<5?now():null});
  }
  post('message','A entrada é pelo jardim. Traga seu ingresso no celular.','all');
  function act(input){
    const {action,name,ticket,type,body,audience,coupon}=input;
    const fail=msg=>{throw Error(msg);};
    if(data.closed&&!['rate','seen','message'].includes(action))fail('Esta edição acabou. Reinicie a demonstração para continuar.');
    if(action==='register'){
      if(data.passes.some(p=>p.name===name&&p.state!=='cancelled'))fail('Escolha outro nome fictício.');
      const lot=e.ticketTypes.find(t=>t.name===type);
      if(!lot||!name)fail('Escolha o ingresso e o nome fictício.');
      const full=data.passes.filter(p=>p.ticket_type===type&&['confirmed','pending'].includes(p.state)).length>=lot.capacity;
      if(full&&lot.price)fail('Este lote esgotou. Escolha a oficina gratuita.');
      const seat=full?null:input.seat;
      if(!full&&(!Number.isInteger(seat)||seat<1||seat>lot.capacity||
        data.passes.some(p=>p.ticket_type===type&&p.state!=='cancelled'&&p.seat===seat)))fail('Escolha um lugar livre no mapa.');
      if(coupon&&(!lot.price||coupon.trim().toUpperCase()!=='ARTE10'))fail('Use ARTE10 no lote com kit.');
      const state=full?'waiting':lot.price?'pending':'confirmed';
      const id='TESTE-'+(101+data.passes.length);
      data.passes.push({name,ticket:id,seat,state,ticket_type:type,created_at:now(),cents:lot.price?(coupon?4050:4500):0});
      post('booking',name+' entrou '+(full?'na fila.':'na lista de reservas.'));
      return {selected:id};
    }
    if(action==='message')post('message',body,audience);
    else if(action==='seen')data.news.forEach(n=>n.seen=true);
    else if(action==='close'){
      if(data.passes.some(p=>p.state==='pending'))fail('Resolva as reservas pendentes primeiro.');
      data.closed=true;post('system','Evento encerrado. Hora da avaliação.','present');
    }else{
      const p=data.passes.find(t=>t.ticket===ticket?.trim().toUpperCase());
      if(!p)fail('Código de exemplo não encontrado.');
      if(action==='check'){
        if(p.checked_at||p.state!=='confirmed')fail(p.checked_at?'Presença já registrada.':'Sem vaga confirmada.');
        p.checked_at=now();post('entry',p.name+' entrou na oficina.');
      }else if(action==='pay'&&p.state==='pending'){
        p.state='confirmed';post('booking','Pagamento simulado. Ingresso disponível.');
      }else if(action==='cancel'&&!p.checked_at){
        const next=data.passes.find(t=>t.state==='waiting'&&t.ticket_type===p.ticket_type);
        if(next&&p.state==='confirmed'){next.seat=p.seat;next.state='confirmed';post('booking',next.name+' saiu da fila.');}
        p.state='cancelled';post('booking',p.name+' cancelou a inscrição.');
      }else if(action==='rate'&&p.checked_at&&data.closed&&!p.score){
        p.score=input.score;post('system','Avaliação recebida.');
      }else fail('Esta ação já foi concluída ou não está disponível.');
      return {selected:p.ticket};
    }
    return {};
  }
  return {data,act};
}
