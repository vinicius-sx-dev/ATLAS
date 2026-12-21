const el=id=>document.getElementById(id), endpoint='/api/v1/learning';
const labels={practice:'Prática independente',module_check:'Avaliação de habilidade',proficiency:'Etapa objetiva da proficiência',retention:'Prova de retenção',application:'Aplicação',transfer:'Transferência',passed:'Aprovado',failed:'Não aprovado',abandoned:'Encerrado sem concluir',offered:'Proposta',accepted:'Aceita',skipped:'Recusada',completed:'Concluída'};
let state=null,busy=false,loading=false,generation=0;
const status=t=>el('status').textContent=t;
const node=(tag,text)=>{const n=document.createElement(tag);n.textContent=text;return n;};
async function request(url,body){const r=await fetch(url,body?{method:'POST',body:new URLSearchParams(body)}:{});const result=await r.json();if(!r.ok)throw new Error(result.error??'HTTP '+r.status);return result;}
function button(text,action){const b=node('button',text);b.type='button';b.onclick=action;return b;}
const planned=new URL(location.href).searchParams;
function plannedAction(kind,extra={}){
  const session=planned.get('plannedSession');
  if(session&&planned.get('goal')===el('goal').value&&planned.get('kind')===kind&&
   (!extra.skill||planned.get('skill')===extra.skill)&&(!extra.task||planned.get('task')===extra.task))return action(kind==='reasoning'?'reasoning':'start',{kind,...extra,session});
  return action(kind==='reasoning'?'reasoning':'start',{kind,...extra});
}
function draw(s){
  state=s;
  const title=id=>s.modules.find(m=>m.id===id)?.title??id;
  const modules=el('modules');modules.replaceChildren();
  let previousGroup=null;
  for(const m of s.modules){
    const group=s.groups?.find(g=>g.skillIds.includes(m.id));
    if(group&&group.id!==previousGroup&&group.skillIds.length>1){const section=node('section','');section.className='curricular-group';section.append(node('h2',group.subject+' · '+group.title),node('p',group.approvedSkills+' de '+group.skillIds.length+' habilidades aprovadas'));modules.append(section);}previousGroup=group?.id;
    const article=node('article','');article.className='learning-module';article.dataset.moduleState=m.mastered?'passed':m.blocked.length?'blocked':'available';
    article.append(node('h3',m.subject+' · '+m.title),node('p',m.mastered?(m.reasoning_required?'Avaliações objetiva e discursiva aprovadas':'Avaliação objetiva aprovada'):m.blocked.length?'Bloqueada · pré-requisitos: '+m.blocked.map(title).join(', '):m.remediation?'Reforço necessário · nova prática e avaliação inéditas':m.practiceReady?'Prática aprovada · avaliação disponível quando elegível':'Prática independente necessária'));
    const recovery=s.reinforcement?.find(x=>x.skill===m.id);
    if(recovery&&!m.mastered){
      const details=node('section','');details.append(node('h4','Plano de reforço'));
      for(const d of recovery.dimensions)details.append(node('p',labels[d.dimension]+': '+d.correct+'/'+d.total+' acertos, '+d.answered+' respostas. '+(d.dimension==='transfer'?'Resolva um contexto diferente e justifique por que o método se aplica.':'Revise os conceitos e verifique cada etapa e unidade do raciocínio.')));
      if(!recovery.materials.length)details.append(node('p','Não há material de reforço publicado para esta habilidade. A prática independente continua sujeita à disponibilidade do banco.'));
      for(const item of recovery.materials){const link=node('a',(item.kind==='lesson'?'Reestudar: ':'Praticar raciocínio: ')+item.title);link.href=item.path;const p=node('p','');p.append(link);details.append(p);}
      article.append(details);
    }
    if(m.retryAt&&!m.mastered)article.append(node('p','Nova avaliação a partir de '+new Date(m.retryAt).toLocaleString('pt-BR')));
    if(m.needsReasoning||m.reasoning){
      if(m.needsReasoning)article.append(node('p','Avaliação discursiva independente obrigatória; a correção é humana e não há aprovação automática.'));
      if(m.canReasoning)article.append(button('Reservar questão discursiva inédita',()=>plannedAction('reasoning',{skill:m.id})));
      if(m.reasoning){const link=node('a',m.reasoning.submittedAt?'Consultar resposta e avaliação':'Abrir questão reservada');link.href='/questao?assignment='+m.reasoning.id;article.append(link);}
    }
    if(m.canPractice){const b=button('Iniciar prática',()=>plannedAction('practice',{skill:m.id}));b.className='primary-action';article.append(b);}
    if(m.canCheck){const b=button('Iniciar avaliação',()=>plannedAction('module_check',{skill:m.id}));b.className='primary-action';article.append(b);}
    modules.append(article);
  }
  el('proficiency').textContent=s.proficient?'Proficiência interna aprovada. Não é certificação geral de domínio.':s.finalObjectivePassed?'Etapa objetiva final aprovada; a proficiência depende da avaliação discursiva independente.':s.canProficiency?'Habilidades aprovadas; prova final inédita disponível.':'Bloqueada até aprovação nas habilidades selecionadas.';
  el('final').hidden=!s.canProficiency;
  el('final-reasoning').replaceChildren();
  for(const w of s.finalReasoning??[]){
    const section=node('article','');section.className='learning-module';
    section.append(node('h3','Proficiência discursiva · '+w.title),node('p',w.passed?'Aprovada':w.reasoning?.state==='graded'?'Reforço necessário: consulte a correção e pratique antes de nova questão.':'Avaliação inédita com correção humana obrigatória.'));
    if(w.retryAt) section.append(node('p','Nova tentativa a partir de '+new Date(w.retryAt).toLocaleString('pt-BR')));
    if(w.canReasoning)section.append(button('Reservar questão discursiva final',()=>plannedAction('reasoning',{skill:w.id})));
    if(w.reasoning){const link=node('a',w.reasoning.submittedAt?'Consultar correção discursiva final':'Abrir questão discursiva final');link.href='/questao?assignment='+w.reasoning.id;section.append(link);}
    el('final-reasoning').append(section);
  }
  const a=s.assessment;
  el('assessment').hidden=!a;
  if(a){
    el('assessment-title').textContent=labels[a.kind];el('progress').textContent=a.progress.answered+' de '+a.progress.total+' respondidas';
    el('deadline').textContent='Prazo: '+new Date(a.deadlineAt).toLocaleString('pt-BR');
    if(a.current){el('prompt').textContent=a.current.prompt;el('choices').replaceChildren();
      a.current.options.forEach((o,i)=>{const label=node('label',o),input=document.createElement('input');input.type='radio';input.name='choice';input.value=i;input.required=true;label.prepend(input);el('choices').append(label);});}
  }
  el('result').hidden=!s.latest;
  if(s.latest){el('outcome').textContent=labels[s.latest.kind]+' · '+labels[s.latest.status];el('marks').replaceChildren(...s.latest.results.map(r=>node('li',title(r.skill_id)+' · '+labels[r.dimension]+': '+r.correct+'/'+r.total+' acertos; '+r.answered+' respondidas')));}
  el('practice-review').replaceChildren();for(const item of s.practiceReview??[]){const detail=node('details','');detail.append(node('summary','Questão '+item.position+' · '+(item.choice===item.correct_index?'Correta':'Incorreta')),node('p',item.prompt),node('p','Sua resposta: '+item.options[item.choice]),node('p','Resposta verificada: '+item.options[item.correct_index]),node('p',item.solution??'Solução editorial indisponível.'));el('practice-review').append(detail);}
  el('maintenance').hidden=!s.maintenance.length;el('tasks').replaceChildren();
  for(const t of s.maintenance){
    const article=node('article','');article.className='learning-module';article.id='review-'+t.id;article.append(node('h3','Revisão de '+new Date(t.due_at).toLocaleDateString('pt-BR')),node('p',labels[t.status]));
    if(t.status!=='completed'){
      if(t.status!=='accepted')article.append(button('Aceitar',()=>action('accept',{task:t.id})));
      if(t.status!=='skipped')article.append(button('Recusar',()=>action('skip',{task:t.id})));
      article.append(button('Adiar 7 dias',()=>action('defer',{task:t.id})));
      if(t.status==='accepted'&&!a)article.append(button('Iniciar revisão quando devida',()=>plannedAction('retention',{task:t.id})));
    }
    el('tasks').append(article);
  }
}
function controls(){el('goal').disabled=busy;for(const button of el('workspace').querySelectorAll('button'))button.disabled=busy||loading;for(const input of el('choices').querySelectorAll('input'))input.disabled=busy||loading;}
async function load(){const goal=el('goal').value,token=++generation;loading=true;state=null;controls();for(const id of ['assessment','result','maintenance'])el(id).hidden=true;el('modules').replaceChildren();el('final-reasoning').replaceChildren();el('final').hidden=true;el('proficiency').textContent='';try{if(goal){const result=await request(endpoint+'?'+new URLSearchParams({goal}));if(token===generation&&el('goal').value===goal){draw(result);const target=document.getElementById(location.hash.slice(1));if(target)target.scrollIntoView({block:'center'});}}}finally{if(token===generation){loading=false;controls();}}}
async function action(operation,extra={}){if(busy||loading||!state)return;busy=true;controls();try{draw(await request(endpoint,{goal:el('goal').value,operation,...extra}));if(['start','reasoning'].includes(operation)&&extra.session){planned.delete('plannedSession');planned.delete('kind');planned.delete('skill');planned.delete('task');history.replaceState(null,'',location.pathname+'?'+planned+location.hash);}status('');if(['start','answer','abandon'].includes(operation)){if(state.assessment)el('prompt').focus();else if(state.latest)el('result-heading').focus();}}catch(e){const messages={ASSESSMENT_ALREADY_ACTIVE:'Há uma avaliação ou diagnóstico em andamento. Conclua ou pause antes de iniciar outra atividade.',INSUFFICIENT_UNSEEN_REASONING:'Não há questão discursiva inédita revisada para esta habilidade.',INSUFFICIENT_UNSEEN_ITEMS:'O banco ainda não possui questões inéditas suficientes em todas as dimensões.',EVIDENCE_OR_PREREQUISITE_GATE:'Pré-requisitos, prática ou prazo ainda não atendidos.',MAINTENANCE_NOT_DUE:'A revisão ainda não está devida.',ASSESSMENT_SESSION_UNAVAILABLE:'A sessão planejada já foi utilizada ou foi alterada. Volte ao calendário e recalcule o plano.'};status(messages[e.message]??e.message);await load().catch(()=>{});}finally{busy=false;controls();}}
el('goal').onchange=()=>load().catch(e=>status(e.message));
el('final').onclick=()=>plannedAction('proficiency');
el('answer').onsubmit=e=>{e.preventDefault();const a=state.assessment;action('answer',{id:a.id,revision:a.revision,position:a.current.position,choice:new FormData(e.target).get('choice')});};
el('abandon').onclick=()=>{if(confirm('Encerrar? As questões reservadas não serão reutilizadas.'))action('abandon',{id:state.assessment.id,revision:state.assessment.revision});};
try{await request('/api/v1/session');const data=await request('/api/v1/goals');for(const g of data.goals){const option=node('option',g.objective+' · '+g.edition+' · '+g.phase);option.value=g.id;el('goal').append(option);}el('workspace').hidden=false;const requested=new URL(location.href).searchParams.get('goal');if(data.goals.some(g=>g.id===requested))el('goal').value=requested;if(data.goals.length)await load();else status('Crie um objetivo antes de iniciar a trilha.');}catch(e){status('Entre no Atlas pelo calendário. '+e.message);}
