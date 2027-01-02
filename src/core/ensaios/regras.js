import {requireThat,text} from '../validacao.js';
import {lineup,clashes} from '../eventos/programa45.js';
import {validPlan} from '../planos/negocio45.js';
import {dayCount} from '../eventos/acesso43.js';

export function proposalData(input){
  requireThat(validPlan(input),'Revise os valores. Encontro cobre uma edição, Série e Parceria permitem até 365.');
  const {plan,editions,sponsor,target}=input;
  return {plan,editions,sponsor,target,partner:text(input.partner,'Organização',0,70).replace(/\s+/g,' ')};
}
export function itineraryData(details,pass,picks){
  requireThat(dayCount(details)===3&&pass.state==='confirmed','Escolha um passe confirmado do festival.',409);
  requireThat(Array.isArray(picks)&&picks.length<=lineup.length,'Roteiro inválido.');
  const acts=lineup.filter(a=>picks.includes(a.id));
  requireThat(acts.length===picks.length,'Há atrações desconhecidas ou repetidas.');
  requireThat(!acts.some(a=>acts.some(b=>a!==b&&clashes(a,b))),'Duas atrações coincidem no mesmo horário.');
  return acts.sort((a,b)=>a.day-b.day||a.start-b.start).map(a=>a.id);
}
