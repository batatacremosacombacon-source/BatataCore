import {requireThat,uuid} from '../validacao.js';

export function requireCertificate(row){
  requireThat(row?.state==='confirmed'&&row.checked_at&&row.cert_code&&
    row.certificate!==false&&!row.cancelled_at,'Certificado indisponível.',409);
}

export function certificates(store,demo){
  return {
    async validate(code) {
      const result = await store.certificate(uuid(code));
      requireThat(result&&(!result.sample||demo),'Certificado não encontrado.',404);
      return result;
    }
  };
}
