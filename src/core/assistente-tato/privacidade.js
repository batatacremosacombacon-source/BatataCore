const normalize=value=>value.normalize('NFKC').replace(/\p{Cf}/gu,'').toLowerCase();
export function sensitive(value){
  if(typeof value!=='string')return true;
  const s=normalize(value);
  return /@|(?:bc3:|prv-|staff-|sim-)|[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}|(?:\p{Nd}[\p{Z}\s().\/-]*){8,}|\S{48,}|(?:senha|token|cpf|chave)\s*[:=]/u.test(s);
}

export function localOnly(question){
  if(sensitive(question))return true;
  const text=normalize(question).normalize('NFD').replace(/\p{M}/gu,'').trim();
  return !text||/\b(qr|qrcode|certificados?|agenda|ingressos?|carteira|senha|check.in|checkin|assentos?|mapa|tato|mascote|operacao privada|proxim[oa]s? eventos?)\b/.test(text);
}
