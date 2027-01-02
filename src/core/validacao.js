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
