const el=id=>document.getElementById(id);
const endpoint='/api/v1/diagnostic';
const status=text=>el('status').textContent=text;
async function request(url,body){const r=await fetch(url,body?{method:'POST',body:new URLSearchParams(body)}:{});if(!r.ok){const data=await r.json();throw new Error(data.error??'HTTP '+r.status);}return r.json();}
const node=(tag,txt)=>{const n=document.createElement(tag);n.textContent=txt;return n;};
let state=null,busy=false,loadedAt=0,skillsGeneration=0,skillsLoading=false,skillsReady=false,creatingGoal=false,goalLoading=false,goalGeneration=0;
function draw(result){
  state=result;loadedAt=Date.now();
  const s=result.session;
  el('start-panel').hidden=!!s;el('active').hidden=!s||s.status==='finished';el('report').hidden=!result.report;
  if(s){el('pause').hidden=s.status!=='active';el('resume').hidden=s.status!=='paused';el('answer').hidden=s.status!=='active'||!result.current;}
  if(result.current){el('prompt').textContent=result.current.prompt;el('choices').replaceChildren();
    result.current.options.forEach((value,index)=>{const label=node('label',value),input=document.createElement('input');input.type='radio';input.name='choice';input.value=index;input.required=true;label.prepend(input);el('choices').append(label);});}
  if(result.report){el('results').replaceChildren();for(const skill of result.report){el('results').append(node('p',skill.subject+' · '+skill.title+': '+(skill.estimatedMastery===null?'Não avaliado':Math.round(skill.estimatedMastery*100)+'% · '+skill.observations+' observação(ões)')));}}
}
function controls(){
  el('goal').disabled=busy||creatingGoal;
  el('goal-form').querySelector('button').disabled=busy||creatingGoal||goalLoading||skillsLoading||!skillsReady;
  for(const control of el('diagnostic').querySelectorAll('button,input,select'))control.disabled=busy||creatingGoal||goalLoading;
}
function focusResult(){
  const target=!el('report').hidden?el('report-heading'):!el('answer').hidden?el('prompt'):null;
  if(target&&(target===el('report-heading')||!el('active').hidden))target.focus();
}
async function load(){
  const goal=el('goal').value,generation=++goalGeneration;
  el('plan-goal').href='/planejamento?'+new URLSearchParams({goal});
  state=null;goalLoading=true;el('diagnostic').hidden=true;controls();
  try{if(goal){const result=await request(endpoint+'?'+new URLSearchParams({goal}));
    if(generation===goalGeneration&&el('goal').value===goal){draw(result);el('diagnostic').hidden=false;}
  }}finally{if(generation===goalGeneration){goalLoading=false;controls();}}
}
async function action(operation,extra={}){
  if(busy||creatingGoal||goalLoading||!state)return;
  busy=true;const goal=el('goal').value;controls();
  try{const result=await request(endpoint,{goal,operation,revision:state?.session?.revision??0,...extra});
    if(el('goal').value===goal){draw(result);status('');if(['start','answer','skip','finish','resume'].includes(operation))focusResult();}
  }catch(e){status(e.message==='ASSESSMENT_ALREADY_ACTIVE'?'Há uma avaliação em andamento. Conclua-a antes de iniciar ou retomar o diagnóstico.':'Não foi possível realizar a ação. Atualize o diagnóstico. '+e.message);await load().catch(()=>{});}
  finally{busy=false;controls();}
}
async function goals(selected){const {goals}=await request('/api/v1/goals');el('goal').replaceChildren();for(const g of goals){const o=node('option',g.objective+' · '+g.edition+' · '+g.phase+' · '+g.target_date.slice(0,10));o.value=g.id;el('goal').append(o);}if(selected)el('goal').value=selected;el('current-goal').hidden=!goals.length;await load();}
async function skills(){
  const generation=++skillsGeneration,matrix=el('matrix').value,container=el('skills');
  skillsLoading=true;skillsReady=false;controls();container.replaceChildren();el('curriculum-coverage').textContent='Consultando acervo publicado…';container.setAttribute('aria-busy','true');
  try{
    if(!matrix){el('curriculum-coverage').textContent='Nenhuma matriz selecionada.';return;}
    const result=await request('/api/v1/curriculum/skills?'+new URLSearchParams({matrix}));
    if(generation!==skillsGeneration||el('matrix').value!==matrix)return;
    const fragment=document.createDocumentFragment();
    const labels={lesson:'lição',diagnostic:'diagnóstico',practice:'prática',module_check:'avaliação de módulo',proficiency:'proficiência',retention:'retenção',independent_reasoning:'raciocínio discursivo',unverified_matrix:'verificação editorial da matriz'};
    const c=result.coverage;
    el('curriculum-coverage').textContent=c.verifiedMatrix?c.withMinimum+' de '+c.total+' habilidades com acervo mínimo publicado. Cobertura mínima não garante retentativas ilimitadas nem proficiência. É possível registrar um objetivo com lacunas, mas o Atlas não inventará conteúdos ou resultados.':'Cobertura não verificável para a matriz selecionada. Nenhuma habilidade é declarada coberta.';
    for(const s of result.skills){
      const label=node('label',''),input=document.createElement('input');
      input.type='checkbox';input.name='skillId';input.value=s.id;label.prepend(input);
      const coverage=node('small',s.coverage.minimumAvailable?'Acervo mínimo publicado':'Lacunas: '+s.coverage.deficits.map(d=>labels[d]??d).join(', '));
      const row=node('div','');row.className='skill-coverage-label';coverage.id='skill-coverage-'+s.id;input.setAttribute('aria-describedby',coverage.id);label.append(node('span',s.subject+' · '+s.title));row.append(label,coverage);fragment.append(row);
    }
    container.replaceChildren(fragment);skillsReady=true;
  }catch(error){if(generation===skillsGeneration){el('curriculum-coverage').textContent='Não foi possível verificar a cobertura.';throw error;}}
  finally{if(generation===skillsGeneration){skillsLoading=false;container.removeAttribute('aria-busy');controls();}}
}
el('matrix').onchange=()=>skills().catch(e=>status(e.message));
el('goal').onchange=()=>load().catch(e=>status(e.message));
el('goal-form').onsubmit=async e=>{e.preventDefault();if(el('goal-form').querySelector('button').disabled||creatingGoal)return;const data=new FormData(e.target);creatingGoal=true;controls();try{const result=await request('/api/v1/goals',data);await goals(result.id);status('Objetivo criado.');}catch(e){status('Selecione habilidades compatíveis e data válida. '+e.message);}finally{creatingGoal=false;controls();if(el('status').textContent==='Objetivo criado.')el('goal').focus();}};
el('start').onclick=()=>action('start',{budget:el('budget').value});
for(const op of ['pause','resume','finish'])el(op).onclick=()=>action(op);
el('skip').onclick=()=>action('skip',{response:state?.current?.id});
el('answer').onsubmit=e=>{e.preventDefault();action('answer',{response:state?.current?.id,choice:new FormData(e.target).get('choice')});};
setInterval(()=>{const s=state?.session;if(!s||s.status==='finished')return;const left=Math.max(0,s.remainingSeconds-(s.status==='active'?Math.floor((Date.now()-loadedAt)/1000):0));el('timer').textContent='Tempo restante: '+Math.floor(left/60)+':'+String(left%60).padStart(2,'0');if(left===0&&!busy){busy=true;load().catch(e=>status(e.message)).finally(()=>{busy=false;controls();});}},1000);
controls();
try{await request('/api/v1/session');el('workspace').hidden=false;for(const m of (await request('/api/v1/curriculum')).matrices){const o=node('option',m.objective+' · '+m.edition+' · '+m.phase+' · v'+m.version);o.value=m.id;el('matrix').append(o);}await goals();await skills();if(!el('matrix').value)status('Nenhuma matriz publicada disponível.');}catch(e){status('Entre no Atlas pelo calendário. '+e.message);}
