import {examples} from '../src/core/eventos/exemplos.js';
export {examples};

// Uma cópia só existe depois da ação do proprietário no painel.
export function privateSample(media,now=Date.now()){
  const index=['orbita','mare','luzes'].indexOf(media);
  if(index<0)throw Error('Exemplo indisponível.');
  const {title,category,duration,capacity,city,venue,theme,description,organizer,certificate}=examples.find(e=>e.media===media);
  const date=new Date(now+(index+2)*7*86400000);
  date.setUTCHours(22,0,0,0);
  const [main,special,arrangement,columns]=[
    ['Observação','Mesa de desenho','table',4],
    ['Sessão','Camarote de praia','box',6],
    ['Festival','Camarote da lagoa','box',8]
  ][index];
  const access=[4,4,8][index],extra=[8,12,32][index];
  return {title,category,duration,capacity,city,venue,theme,description,certificate,cover:media,startsAt:date.toISOString(),
    ticketTypes:[
      {name:main,capacity:capacity-access-extra,sector:'Plateia',columns:8,gate:'Entrada central'},
      {name:'Área acessível',capacity:access,sector:'Área lateral',columns:4,arrangement:'access',accent:'bosque',gate:'Rampa lateral'},
      {name:special,capacity:extra,price:[2500,3500,7500][index],sector:'Varanda',columns,arrangement,accent:'cereja',gate:'Entrada B'}
    ],
    studio:{host:organizer,monogram:['LUA','MAR','LUZ'][index],ticket:index===1?'atlas':'festival',certificate:'atlas',
      positions:[3,5,9],features:['','','access','','aisle','','','aisle','','','aisle','access']},
    page:{style:'poster',host:organizer,access:'Rampa lateral e corredor central. Escolha a área acessível para reservar um lugar nesse setor.'}};
}
