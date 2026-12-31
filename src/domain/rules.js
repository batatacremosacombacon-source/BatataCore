export class DomainError extends Error {
  constructor(statusCode, message) {
    super(message);
    this.statusCode = statusCode;
  }
}

export function requireThat(value, message, status = 400) {
  if (!value) throw new DomainError(status, message);
}

export function text(value, label, min = 2, max = 100) {
  requireThat(typeof value === 'string' && value.trim().length >= min && value.trim().length <= max,
    label + ' deve ter entre ' + min + ' e ' + max + ' caracteres.');
  return value.trim();
}

export function number(value, max = 100000) {
  requireThat(Number.isSafeInteger(value) && value > 0 && value <= max, 'Quantidade inválida.');
  return value;
}

export function identity(input) {
  const name = text(input.name,'Nome');
  const email = text(input.email,'E-mail',5,254).toLowerCase();
  requireThat(/^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/.test(email), 'Confira seu endereço de e-mail.');
  requireThat(input.consent === true, 'Confirme que leu o aviso de privacidade.');
  return {name,email};
}

export function uuid(input) {
  requireThat(typeof input === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(input),
    'Código inválido.');
  return input.toLowerCase();
}

export function options(event){
  return event.ticket_types?.length?event.ticket_types:[{name:'Geral',capacity:event.capacity,detail:''}];
}

function ticketTypes(items,capacity){
  if(items===undefined)return options({capacity});
  requireThat(Array.isArray(items) && items.length>=1 && items.length<=6,'Crie de uma a seis modalidades.');
  const names=new Set();
  const sectors=new Set();
  const types=items.map(item=>{
    const name=text(item?.name,'Modalidade',1,32).normalize('NFC').replace(/\s+/g,' ');
    const key=name.toLocaleLowerCase('pt-BR');
    requireThat(!names.has(key),'Dê um nome diferente a cada modalidade.');
    names.add(key);
    const detail=item.detail?text(item.detail,'Detalhes da modalidade',0,120):'';
    const design={};
    if(item.accent){
      requireThat(['solar','oceano','bosque','uva','cereja','noite'].includes(item.accent),'Cor da categoria inválida.');
      design.accent=item.accent;
    }
    if(item.gate)design.gate=text(item.gate,'Entrada',1,48);
    if(item.sector)design.sector=text(item.sector,'Setor',1,32);
    if(item.columns!==undefined&&item.columns!==0){
      design.columns=number(item.columns,12);
      requireThat(design.columns>=2,'Use de 2 a 12 lugares por fileira.');
      design.sector=design.sector||name;
      const sector=design.sector.normalize('NFC').replace(/\s+/g,' ').toLocaleLowerCase('pt-BR');
      requireThat(!sectors.has(sector),'Cada categoria numerada precisa de um setor exclusivo.');
      sectors.add(sector);
    }
    if(item.arrangement!==undefined&&item.arrangement!=='rows'){
      requireThat(design.columns&&['table','box','access'].includes(item.arrangement),'Escolha lugares numerados para esse formato.');
      design.arrangement=item.arrangement;
    }
    return {name,capacity:number(item.capacity),detail,...design,...lot(item)};
  });
  requireThat(types.reduce((sum,t)=>sum+t.capacity,0)===capacity,'A soma das modalidades deve ser igual ao total de vagas.');
  return types;
}

function eventPage(raw={}){
  requireThat(raw&&typeof raw==='object'&&!Array.isArray(raw),'Confira os dados da página.');
  const style=raw.style??'classic';
  requireThat(['classic','poster','studio'].includes(style),'Estilo inválido.');
  const field=(key,max)=>text(raw[key]??'','Conteúdo do evento',0,max);
  const blocks=['host','program','access','questions','highlights'];
  const order=raw.order??blocks;
  requireThat(Array.isArray(order)&&order.length===blocks.length&&new Set(order).size===blocks.length&&
    order.every(k=>blocks.includes(k)),'Revise a ordem dos blocos.');
  requireThat(raw.festival===undefined||raw.festival==='sol43','Festival inválido.');
  return {style,order,...(raw.festival?{festival:raw.festival}:{}),highlights:field('highlights',400),subtitle:field('subtitle',90),host:field('host',120),access:field('access',300),
    program:field('program',700),questions:field('questions',600)};
}
export function newEvent(input, now) {
  const date = new Date(input.startsAt);
  requireThat(typeof input.startsAt === 'string' && Number.isFinite(date.getTime()) && date > now,
    'Informe uma data futura.');
  const theme=input.theme??'solar';
  requireThat(['solar','oceano','bosque','uva','cereja','noite'].includes(theme),'Paleta inválida.');
  return {
    theme,page:eventPage(input.page),banner:input.banner,coupons:promo(input.coupons),ticket_types:ticketTypes(input.ticketTypes,input.capacity),
    title:text(input.title,'Título',3,90), category:text(input.category,'Categoria',2,40),
    venue:text(input.venue,'Local'),city:text(input.city,'Cidade'),startsAt:date,
    duration:number(input.duration,1440),capacity:number(input.capacity),
    cover:['comunidade','encontro','producao','cafe','design','conexao','orbita','mare','luzes'].includes(input.cover)?input.cover:'comunidade',
    certificate:input.certificate === true, description:text(input.description,'Descrição',15,1500)
  };
}

export function reservation(event, taken, now) {
  requireThat(event?.published && new Date(event.starts_at)>now, 'Inscrições encerradas ou evento indisponível.',409);
  return taken < event.capacity ? 'confirmed' : 'waiting';
}

export function allowCheckIn(row, now, rehearsal) {
  requireThat(row,'Ingresso não encontrado neste evento.',404);
  requireThat(row.state === 'confirmed','Este ingresso não tem vaga confirmada.',409);
  requireThat(!row.checked_at,'Esta presença já foi registrada.',409);
  const start = new Date(row.starts_at).getTime();
  requireThat(rehearsal || (now.getTime() >= start-7200000 && now.getTime() <= start+row.duration*60000+7200000),
    'Check-in fora do período permitido.',409);
}

function lot(item){
  const price=item.price??0;
  requireThat(Number.isSafeInteger(price)&&price>=0&&price<=10000000&&(!price||price>=100),'Use um valor de R$ 1 a R$ 100.000 ou zero para ingresso gratuito.');
  const data=price?{price}:{};
  for(const key of ['opens','closes'])if(item[key]){
    requireThat(typeof item[key]==='string'&&Number.isFinite(Date.parse(item[key])),'Data de lote inválida.');
    data[key]=new Date(item[key]).toISOString();
  }
  requireThat(!data.opens||!data.closes||data.opens<data.closes,'O fim do lote deve ser posterior à abertura.');
  if(item.batches!==undefined){
    requireThat(Array.isArray(item.batches)&&item.batches.length<=2,'Use até três lotes.');
    let prevCount=0,prevTime=Date.parse(data.opens)||0;
    data.batches=item.batches.map(b=>{
      requireThat(b&&price&&Number.isSafeInteger(b.price)&&b.price>=100&&b.price<=10000000,
        'Defina preços de R$ 1 a R$ 100.000 em todos os lotes.');
      const {after,at}=b;
      requireThat(after!=null||at,'Escolha a quantidade ou a data da virada.');
      const step={price:b.price};
      if(after!=null){
        requireThat(Number.isInteger(after)&&after>prevCount&&after<item.capacity,'Use limites crescentes menores que a capacidade.');
        step.after=prevCount=after;
      }
      if(at){
        const time=Date.parse(at);
        requireThat(typeof at==='string'&&Number.isFinite(time)&&time>prevTime&&(!data.closes||time<Date.parse(data.closes)),
          'As viradas devem seguir a ordem dos horários dentro da venda.');
        step.at=new Date(time).toISOString();prevTime=time;
      }
      return step;
    });
  }
  return data;
}
function promo(items=[]){
  requireThat(Array.isArray(items)&&items.length<=8,'Configure até oito cupons.');
  const seen=new Set();
  return items.map(item=>{
    const code=text(item?.code,'Cupom',3,24).toUpperCase();
    requireThat(/^[A-Z0-9_-]+$/.test(code)&&!seen.has(code),'Confira os códigos dos cupons.');
    seen.add(code);
    return {code,percent:number(item.percent,99)};
  });
}
