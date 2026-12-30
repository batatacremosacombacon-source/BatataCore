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

export function newEvent(input, now) {
  const date = new Date(input.startsAt);
  requireThat(typeof input.startsAt === 'string' && Number.isFinite(date.getTime()) && date > now,
    'Informe uma data futura.');
  return {
    title:text(input.title,'Título',3,90), category:text(input.category,'Categoria',2,40),
    venue:text(input.venue,'Local'),city:text(input.city,'Cidade'),startsAt:date,
    duration:number(input.duration,1440),capacity:number(input.capacity),
    cover:['comunidade','encontro','producao','cafe','design','conexao'].includes(input.cover)?input.cover:'comunidade',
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
