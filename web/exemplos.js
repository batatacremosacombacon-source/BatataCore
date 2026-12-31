// Material ilustrativo. Nenhum registro no banco de produção.
export const examples = [
  {
    "media": "orbita",
    "title": "Noite de telescópios",
    "category": "Astronomia",
    "duration": 100,
    "capacity": 36,
    "city": "Itamonte, MG",
    "venue": "Mirante da Serra",
    "theme": "noite",
    "description": "Uma noite para aprender a regular o telescópio, reconhecer as crateras da Lua e desenhar o que se vê pela ocular. A equipe fornece os equipamentos e organiza pequenos grupos de observação.",
    "organizer": "Clube do Céu",
    "certificate": true,
    "id": "exemplo-orbita",
    "showcase": true,
    "sample": true
  },
  {
    "media": "mare",
    "title": "Cinema na maré",
    "category": "Cinema",
    "duration": 110,
    "capacity": 80,
    "city": "Recife, PE",
    "venue": "Pátio da Praia",
    "theme": "oceano",
    "description": "A areia vira sala de cinema. Depois de uma sessão de curtas sobre a vida nos recifes, uma bióloga convida o público a conversar sobre tartarugas e a preservação do litoral.",
    "organizer": "Mostra Mar Aberto",
    "certificate": false,
    "id": "exemplo-mare",
    "showcase": true,
    "sample": true
  },
  {
    "media": "luzes",
    "title": "Luzes na orla",
    "category": "Festival",
    "duration": 90,
    "capacity": 240,
    "city": "Belo Horizonte, MG",
    "venue": "Parque da Lagoa",
    "theme": "uva",
    "description": "Percorra instalações de luz à beira da água ao anoitecer. O passeio termina com uma apresentação de fogos coloridos. A programação inclui flashes e sons intensos.",
    "organizer": "Coletivo Vagalume",
    "certificate": false,
    "id": "exemplo-luzes",
    "showcase": true,
    "sample": true
  },
  {
    "title": "Conexão Criativa",
    "category": "Palestra",
    "venue": "Teatro Central",
    "city": "Ipatinga, MG",
    "duration": 120,
    "description": "Três profissionais mostram como uma ideia saiu do caderno e chegou ao palco. Na segunda parte, a plateia participa de uma conversa sobre decisões, erros e processos de criação.",
    "media": "conexao",
    "theme": "oceano",
    "capacity": 120,
    "certificate": true,
    "sample": true,
    "organizer": "Estúdio BatataCore",
    "id": "exemplo-conexao",
    "showcase": true
  },
  {
    "title": "Design na Prática",
    "category": "Oficina",
    "venue": "Ateliê Horizonte",
    "city": "Belo Horizonte, MG",
    "duration": 180,
    "description": "Crie seu primeiro cartaz com serigrafia. Você vai combinar cores, montar uma composição e levar para casa uma impressão. Os materiais da oficina estão incluídos.",
    "media": "design",
    "theme": "cereja",
    "capacity": 30,
    "certificate": true,
    "sample": true,
    "organizer": "Coletivo Local",
    "id": "exemplo-design",
    "showcase": true
  },
  {
    "title": "Café com Código",
    "category": "Encontro",
    "venue": "Café do Parque",
    "city": "Ipatinga, MG",
    "duration": 150,
    "description": "Uma manhã de programação em dupla para quem está começando. Traga seu notebook e participe da construção de um pequeno projeto para a comunidade.",
    "media": "cafe",
    "theme": "bosque",
    "capacity": 48,
    "certificate": true,
    "sample": true,
    "organizer": "Estúdio BatataCore",
    "id": "exemplo-cafe",
    "showcase": true
  }
];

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
