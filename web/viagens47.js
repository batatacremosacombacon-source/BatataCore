import {achievements} from '../src/core/ingressos/conquistas46.js';
import {borders} from './brasil47.js';
import {esc,date,icon} from './ui.js';
import {dressed} from './tato.js';
import {coverUrl} from './evento.js';

const levels=[[0,'Curioso'],[10,'Explorador'],[35,'Guia'],[75,'Embaixador'],[150,'Lenda']];
const key=s=>s.trim().replace(/\s+/g,' ').toLocaleLowerCase('pt-BR');
const year=new Intl.DateTimeFormat('pt-BR',{year:'numeric',timeZone:'America/Sao_Paulo'});
const byYear=t=>year.format(new Date(t.starts_at));
export function region47(city){
  const state=city.trim().toUpperCase().match(/(?:[,\/\s-]|^)([A-Z]{2})$/)?.[1];
  return Object.hasOwn(borders,state)?state:'';
}
export function journey47(trips){
  const a=achievements(trips),points=10*a.visits.length+5*(a.cities.length+a.memories.length+a.certificates.length);
  const index=levels.findLastIndex(([n])=>n<=points),next=levels[index+1]?.[0];
  const collections=new Map();
  for(const trip of a.visits){
    const title=trip.category?.trim()||'Outros';
    if(!collections.has(key(title)))collections.set(key(title),{title,items:[]});
    collections.get(key(title)).items.push(trip);
  }
  return {...a,points,level:index+1,rank:levels[index][1],next,
    themes:[...collections.values()].sort((x,y)=>y.items.length-x.items.length||x.title.localeCompare(y.title,'pt-BR')),
    years:[...new Set(a.visits.map(byYear))].sort().reverse()};
}
export function year47(trips,value){
  const data=journey47(trips.filter(t=>byYear(t)===value));
  return {...data,first:[...data.visits].sort((a,b)=>Date.parse(a.starts_at)-Date.parse(b.starts_at))[0]};
}
export function milestones47(trips){
  const j=journey47(trips);
  return `<details class="rank47"><summary>Tato · Nível ${j.level} · ${j.rank} <span>${j.points} pontos</span></summary>
    <progress max="${j.next||j.points}" value="${j.points}" aria-label="Progresso do Tato"></progress>
    <p>${j.next?'Faltam '+(j.next-j.points)+' pontos para o próximo nível.':'Você chegou ao nível máximo!'} Cada presença vale 10 pontos. Cada cidade diferente, memória ou certificado vale 5.</p>
    <p>${levels.map(([n,label],i)=>`${i+1}. ${label} (${n})`).join(' · ')}</p></details>`;
}
const empty='<p>Registre uma presença em um ingresso vinculado para começar.</p>';
const chip=(label,i,current)=>`<button data-choice="${i}" aria-pressed="${i===current}">${esc(label)}</button>`;
const link=t=>`<button class="trip47" data-ref47="${esc(t.ref)}"><span><b>${esc(t.title)}</b><small>${date(t.starts_at)} · ${esc(t.city)}</small></span> ${icon('arrow')}</button>`;

export function adventures(part,section,trips,profile,visit){
  const j=journey47(trips),q=s=>part.querySelector(s);
  const bind=()=>{for(const b of part.querySelectorAll('[data-ref47]'))b.onclick=()=>visit(j.visits.find(t=>t.ref===b.dataset.ref47),b);};
  if(section==='map'){
    const states=[...new Set(j.cities.map(region47).filter(Boolean))].sort();
    const missing=j.cities.some(c=>!region47(c));
    const groups=['Todas',...states,...(missing?['Sem UF']:[])];
    part.innerHTML=`<h3>Mapa das experiências</h3><p>Selecione um estado destacado ou filtre a lista. Cidades sem UF ficam em um grupo separado.</p>
      <div class="work47"><div class="map47">
      <svg viewBox="0 0 421 407" role="img" aria-label="Brasil · UFs visitadas · ${states.length}">
        ${Object.entries(borders).map(([id,d])=>`<path d="${d}" ${states.includes(id)?`data-state="${id}"`:''}><title>${id}</title></path>`).join('')}</svg>
      <small>Malha simplificada · <a href="https://servicodados.ibge.gov.br/api/docs/malhas?versao=3" target="_blank" rel="noopener noreferrer">IBGE</a></small></div>
      <div><div class="cities46" id="states47"></div><div id="places47"></div><div id="route47"></div></div></div>`;
    const choose=(i,focus=false)=>{
      for(const node of part.querySelectorAll('[data-state]'))node.classList.toggle('current47',node.dataset.state===groups[i]);
      q('#states47').innerHTML=groups.map((v,n)=>chip(v,n,i)).join('');
      const cities=j.cities.filter(c=>!i||region47(c)===(groups[i]==='Sem UF'?'':groups[i]));
      const pick=idx=>{
        q('#places47').innerHTML=cities.map((city,n)=>chip(city,n,idx)).join('');
        q('#route47').innerHTML=j.visits.filter(t=>idx<0?cities.some(c=>key(c)===key(t.city)):key(t.city)===key(cities[idx])).map(link).join('')||empty;
        bind();
      };
      pick(-1);
      q('#places47').onclick=e=>{
        const btn=e.target.closest('[data-choice]');if(!btn)return;
        pick(btn.getAttribute('aria-pressed')==='true'?-1:+btn.dataset.choice);
        q('#places47').children[+btn.dataset.choice].focus({preventScroll:true});
      };
      if(focus)q('#states47').children[i].focus({preventScroll:true});
    };
    q('#states47').onclick=e=>{const b=e.target.closest('button');if(b)choose(+b.dataset.choice,true);};
    q('.map47 svg').onclick=e=>{const b=e.target.closest('[data-state]');if(b)choose(groups.indexOf(b.dataset.state),true);};
    choose(0);return;
  }
  if(section==='themes'){
    part.innerHTML=`<h3>Coleções temáticas</h3><p>As categorias dos eventos visitados viram coleções. Três presenças na mesma categoria completam uma série.</p>
      <div class="grid44">${j.themes.map(({title,items})=>`<details class="theme47">
        <summary><img src="${esc(coverUrl({media:'padrao',cover:items[0].cover}))}" alt=""><b>${esc(title)}</b>
          <span>${items.length>=3?'Série completa · '+items.length+' eventos':items.length+' de 3'}</span>
          <progress value="${Math.min(items.length,3)}" max="3" aria-label="Progresso da coleção"></progress></summary>
        ${items.map(link).join('')}</details>`).join('')||empty}</div>`;bind();return;
  }
  if(!j.years.length){part.innerHTML='<h3>Retrospectiva anual</h3>'+empty;return;}
  part.innerHTML=`<h3>Retrospectiva anual</h3><label>Ano do evento<select>${j.years.map(v=>`<option>${v}</option>`).join('')}</select></label>
    <div id="story47"></div><div class="actions"><button class="textBtn" data-back>Anterior</button>
    <button class="btn navy" data-next>Próxima cena</button><button class="textBtn" data-run>Reproduzir</button></div>`;
  let n=0,timer;
  const stage=q('#story47'),run=q('[data-run]');
  function pause(){clearTimeout(timer);timer=null;run.textContent='Reproduzir';}
  function frame(){
    const y=q('select').value,a=year47(j.visits,y),b=a.first;
    const scenes=[
      ['Seu ano, '+profile.nickname,a.visits.length+' '+(a.visits.length===1?'presença':'presenças'),'Tudo começou com '+b.title+' em '+date(b.starts_at)+'.'],
      ['Lugares',a.cities.length+' '+(a.cities.length===1?'cidade':'cidades'),a.cities.join(' · ')],
      ['Sua maior coleção',a.themes[0].title,a.themes.map(t=>t.title+' ('+t.items.length+')').join(' · ')],
      ['Lembranças',a.memories.length+' '+(a.memories.length===1?'memória':'memórias'),a.memories.find(t=>t.keepsake)?.keepsake||'Abra Memórias para guardar momentos.'],
      ['Conquistas',a.earned+' de 6 medalhas',a.certificates.length+(a.certificates.length===1?' certificado':' certificados')+' · '+a.points+' pontos no ano']
    ];
    const [label,headline,body]=scenes[n];
    stage.innerHTML=`<article class="rewind47 s47-${n}" data-feel="joy"><div><small>${y} · ${n+1} / 5</small><p>${esc(label)}</p>
      <h3>${esc(headline)}</h3><p>${esc(body)}</p></div>${dressed({studio:{outfit:profile.outfit}})}</article>`;
    q('[data-back]').disabled=!n;q('[data-next]').textContent=n===4?'Rever início':'Próxima cena';
  }
  function play(){
    if(!stage.isConnected||document.hidden||!document.documentElement.classList.contains('playing')){pause();return;}
    run.textContent='Pausar retrospectiva';
    timer=setTimeout(()=>{
      if(!stage.isConnected||document.hidden||!document.documentElement.classList.contains('playing'))return pause();
      if(n===4)return pause();
      n++;frame();if(n===4)pause();else play();
    },4300);
  }
  q('select').onchange=()=>{pause();n=0;frame();};
  q('[data-back]').onclick=()=>{pause();n=Math.max(0,n-1);frame();};
  q('[data-next]').onclick=()=>{pause();n=(n+1)%5;frame();};
  run.onclick=()=>{if(timer)return pause();if(n===4){n=0;frame();}play();};
  frame();
}
