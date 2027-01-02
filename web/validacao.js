import {api,icon,label,submit,onSubmit,date} from './ui.js';
import {options38,model,interviewStats} from '../src/core/eventos/piloto.js';
import {money} from '../src/core/planos/precos.js';

const names={segment:'Segmento',channel:'Origem',pain:'Principal dificuldade',phase:'Etapa',
  plan:'Plano avaliado',interest:'Resposta ao preço do plano',blocker:'Obstáculo'};
const brief=`<details class="box"><summary>Roteiro de conversa · 15 minutos</summary>
  <p>Peça permissão para anotar respostas anônimas. Comece pela experiência anterior e só depois mostre o ensaio.</p>
  <ol><li>Como você montou a última lista e quantas pessoas apareceram?</li>
  <li>Em que momento perdeu mais tempo? O que fez para resolver?</li>
  <li>Qual ferramenta usou e quanto custou a operação?</li>
  <li>Depois de experimentar a portaria, o que ainda impediria o uso?</li>
  <li>Em qual próxima edição usaria o serviço pelo preço apresentado? Quem decidiria?</li></ol>
  <p>Até a decisão de lançamento, use apenas demonstrações privadas. Interesse declarado não é contrato.</p></details>`;

function report(cases){
  const s=interviewStats(cases);
  const priced=cases.filter(c=>c.plan!=='encontro'&&c.interest!=='unknown');
  const yes=priced.filter(c=>c.interest==='yes').length;
  return `<section class="brief38"><p class="eyebrow">BatataCore · Metas de estudo para 90 dias</p>
    <h2>Do primeiro contato ao retorno</h2>
    <div class="targets38">${[['Conversas',s.total,15],['Pilotos realizados',s.pilots,6],['Querem repetir',s.returning,3]].map(([title,n,goal])=>`
      <div><p>${title}</p><strong>${n} / ${goal}</strong><progress max="${goal}" value="${Math.min(n,goal)}" aria-label="${title}"></progress></div>`).join('')}</div>
    <p>Interesse em repetir · ${s.rate===null?'sem pilotos':s.rate+'%'} &nbsp; · &nbsp; Tempo mediano de suporte · ${s.median===null?'sem pilotos':s.median+' min por edição'}</p>
    <p>${priced.length?yes+' de '+priced.length+' aceitariam o preço do plano pago consultado.':'Sem respostas sobre o preço de planos pagos.'} Resultados declarados, sem vendas registradas neste relatório.</p>
    <div class="cols38">
      <article class="box"><h2>Origem dos pilotos</h2>${s.channels.map(c=>`<p>${c.title} · ${c.tests} de ${c.total} conversas</p>`).join('')}</article>
      <article class="box"><h2>Dificuldades citadas</h2>${s.pains.filter(p=>p.total).map(p=>`<p>${p.title} · ${p.total}</p>`).join('')||'<p>Aguardando as primeiras entrevistas.</p>'}</article>
    </div></section>`;
}

export async function research(main,access,reload){
  const node=main.firstElementChild;
  const find=s=>main.querySelector(s);
  const endpoint='admin/interviews';
  let rows;
  try{rows=await api(endpoint,null,access);}
  catch(e){if(node.isConnected)find('#error').textContent=e.message;return;}
  if(!node.isConnected)return;
  const list=()=>research(main,access,reload);
  function render(title,body,back){
    main.innerHTML=`<section class="wrap page study38">
      <button class="back">${icon('left')} ${back===reload?'Voltar ao painel':'Voltar à pesquisa'}</button>
      <p class="eyebrow">Administração central</p><h1>${title}</h1>${body}
      <p role="alert" id="error" class="feedback"></p></section>`;
    find('.back').onclick=back;main.focus();window.scrollTo(0,0);
  }
  render('Validação comercial',`<p>Uma ficha por organização entrevistada. Atualize a etapa na mesma ficha. Use apenas resultados reais e sem dados de contato.</p>
    <div class="actions"><button class="btn navy" id="add38">Nova entrevista ${icon('arrow')}</button>
      <button class="textBtn" id="print38">Imprimir resumo</button></div>
    ${brief}
    <label class="filter38">Segmento do relatório<select id="segment38"><option value="">Todos os segmentos</option>
      ${Object.entries(options38.segment).map(([k,v])=>`<option value="${k}">${v}</option>`).join('')}</select></label>
    <div id="report38"></div>
    <h2>Histórico de entrevistas</h2><div id="cases38"></div>`,reload);
  find('#print38').onclick=()=>window.print();
  find('#add38').onclick=()=>edit();
  function filter(){
    const key=find('#segment38').value;
    const selected=rows.filter(r=>!key||r.details.segment===key);
    find('#report38').innerHTML=report(selected.map(r=>r.details));
    if(key)find('#report38 .eyebrow').textContent+=' · '+options38.segment[key];
    find('#cases38').innerHTML=selected.map(({details:d,id,updated_at})=>`
      <button class="case38" data-case="${id}"><span>${id.slice(0,8)} · ${date(updated_at)}</span><span>${options38.segment[d.segment]} · ${d.size} vagas</span>
      <span>${options38.phase[d.phase]} ${icon('arrow')}</span></button>`).join('')||'<p>Ainda não há entrevistas neste recorte.</p>';
    for(const b of main.querySelectorAll('[data-case]'))b.onclick=()=>edit(rows.find(r=>r.id===b.dataset.case));
  }
  find('#segment38').onchange=filter;filter();

  function edit(row){
    const d=row?.details||{size:30,frequency:1,minutes:30,hourly:4000,extra:0,plan:'serie',pain:'none'};
    const select=key=>`<label>${names[key]}<select name="${key}">${Object.entries(options38[key]).map(([k,v])=>`
      <option value="${k}" ${d[key]===k?'selected':''}>${v}</option>`).join('')}</select></label>`;
    const numeric=(name,key,max,cents=false)=>label(name,key,`type="number" min="${['size','frequency'].includes(key)?1:0}" max="${max}" step="${cents ? 0.01 : 1}" value="${d[key]/(cents?100:1)}"`);
    render(row?'Ficha '+row.id.slice(0,8):'Nova entrevista',`<p>Os números iniciais são exemplos. Ajuste os valores antes de registrar a conversa. A simulação não altera os planos do site.</p>
      <div class="cols38"><form class="box" id="interview38">
        <h2>Organização e experiência</h2>
        <div class="fieldPair">${select('segment')}${select('channel')}</div>
        ${select('pain')}${select('phase')}
        <label class="consent" id="lost38"><input type="checkbox" name="piloted" ${d.piloted||['pilot','repeat'].includes(d.phase)?'checked':''}> Chegou a realizar o piloto</label>
        ${select('blocker')}
        <div class="fieldPair">${numeric('Vagas por edição','size',100000)}${numeric('Edições no ano','frequency',365)}</div>
        ${select('plan')}${select('interest')}
        <h2>Custo por edição</h2>
        ${numeric('Suporte em minutos','minutes',1440)}
        <div class="fieldPair">${numeric('Custo da hora (R$)','hourly',10000,true)}${numeric('Outros custos (R$)','extra',100000,true)}</div>
        ${submit('Salvar entrevista')}
      </form>
      <div><section class="box"><p class="eyebrow">Projeção · 12 meses</p><h2>Quanto sobra?</h2>
        <div id="math38" role="status"></div><p>Inclua tarifas, impostos e demais custos variáveis em outros custos. A margem considera apenas os valores informados.</p>
        <p>A alternativa para a Série cobra R$ 59 pelas duas primeiras datas, R$ 45 da terceira à quinta e R$ 39 da sexta em diante, por edição.</p>
      </section>${brief}</div></div>`,list);
    const form=find('#interview38');
    const read=()=>{const v=Object.fromEntries(new FormData(form));return {...v,piloted:!!v.piloted,revision:row?.revision,
      size:+v.size,frequency:+v.frequency,minutes:+v.minutes,hourly:Math.round(v.hourly*100),extra:Math.round(v.extra*100)};};
    function update(){
      const input=read(),summary=find('#math38');
      find('#lost38').hidden=input.phase!=='lost';
      const invalid=input.plan==='encontro'&&input.frequency!==1;
      form.elements.frequency.setCustomValidity(invalid?'Escolha uma edição para o Encontro.':'');
      if([...form.elements].some(f=>!f.validity.valid)){
        summary.textContent=invalid?'Encontro cobre uma edição. Para várias, selecione Série.':'Confira os valores informados.';return;
      }
      const m=model(input);
      summary.innerHTML=`<p>Preço de referência · ${money(m.price)}</p><p>Custo por edição · ${money(m.cost)}</p>
        <p>Margem por edição · ${money(m.perEdition)}</p><p><strong>Margem anual · ${money(m.margin)}</strong></p>
        ${input.plan==='serie'?`<p>Com desconto progressivo · ${money(m.alternative)} no ano, margem de ${money(m.alternative-m.cost*input.frequency)}.</p>`:''}
        ${m.margin<0?'<p>O custo estimado supera o preço. Revise o esforço previsto antes de oferecer.</p>':''}`;
    }
    form.oninput=update;update();
    onSubmit(form,async()=>{
      await api(endpoint+(row?'/'+row.id:''),read(),access);
      if(form.isConnected)await list();
    });
  }
}
