import {randomUUID} from 'node:crypto';
import {DomainError,requireThat} from '../domain/rules.js';
import {event47,participant47,schedule47,validSim} from '../../web/laboratorio47.js';

// Somente provas gráficas. O simulador não toca em inscrições nem certificados reais.
export function simulationProof(v){
  const kind=v.kind;
  requireThat(['issue','ticket','certificate'].includes(kind),'Escolha uma etapa do simulador.');
  let event,name;
  try{
    event=event47(v.event||{});
    schedule47(event,v.activities);
    name=participant47(v.name);
  }catch(err){throw new DomainError(400,err.message);}
  const code=kind==='issue'?'SIM-'+randomUUID().replaceAll('-','').slice(0,16).toUpperCase():v.code;
  requireThat(typeof code==='string'&&validSim(code),'Use o código de um ingresso simulado.');
  const present=v.entered===true;
  if(kind==='certificate')requireThat(event.certificate&&present,'A simulação exige certificado habilitado e presença.',409);
  return {kind,row:{...event,starts_at:event.starts_at+':00-03:00',name,checked_at:present?new Date().toISOString():null,
    sample:true,simulation:true,ticket:code,cert_code:'MODELO-'+code.slice(4),ticket_type:'Geral',state:'confirmed'}};
}
