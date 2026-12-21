const $=id=>document.getElementById(id),node=(tag,t='')=>{const n=document.createElement(tag);n.textContent=t;return n;},btn=(t,fn)=>{const b=node('button',t);b.type='button';b.onclick=fn;return b;};
const endpoint='/api/v1/written-exams',status=t=>$('status').textContent=t;
let state=null,index=0,busy=false,pending=null,deadline=0,dirty=false,start=null;
async function request(path,body){const r=await fetch(path,body?{method:'POST',body:new URLSearchParams(body)}:{}),d=await r.json();if(!r.ok)throw new Error(d.error??'HTTP '+r.status);return d;}
const errors={STALE_EXAM:'Resposta alterada em outra aba. Recarregue após copiar seu texto.',WRITTEN_POOL_UNAVAILABLE:'O acervo inédito está indisponível.',ASSESSMENT_ALREADY_ACTIVE:'Já existe uma avaliação em andamento.',REQUEST_REUSED:'Identificador de envio reutilizado.'};
function issue(e){status(errors[e.message]??e.message);}
async function catalog(){if(busy||pending||dirty)return;state=null;$('catalog').hidden=false;$('workspace').hidden=true;history.replaceState(null,'','/simulados/discursivos');const goal=$('goal').value;if(!goal)return;try{const d=await request(endpoint+'?'+new URLSearchParams({goal}));if($('goal').value!==goal||state)return;$('blueprints').replaceChildren();$('history').replaceChildren();for(const b of d.blueprints){const a=node('article');a.className='learning-module';const startBtn=btn('Iniciar prova',()=>begin(goal,b.id));startBtn.disabled=!b.available;const formats=[b.objectiveQuestions&&b.objectiveQuestions+' objetivas',b.writtenQuestions&&b.writtenQuestions+' discursivas',b.essayQuestions&&'uma redação'].filter(Boolean);a.append(node('h3',b.title+' · '+b.subject+' · v'+b.version),node('p',Math.floor(b.durationSeconds/60)+' min · '+formats.join(' e ')),startBtn);if(!b.available)a.append(node('p','Questões inéditas ou habilidades insuficientes.'));$('blueprints').append(a);}if(!d.blueprints.length)$('blueprints').append(node('p','Nenhuma prova escrita ou mista publicada para este objetivo.'));for(const h of d.history){const a=node('article');a.className='learning-module';a.append(node('h3',h.title+' · '+h.subject),node('p',new Date(h.started_at).toLocaleString('pt-BR')),btn(h.status==='active'?'Retomar prova':'Ver correção',()=>open(h.id)));$('history').append(a);}const summary=$('phase-summary');summary.replaceChildren();summary.hidden=!d.phaseSummary;if(d.phaseSummary){const p=d.phaseSummary,fmt=n=>n===null?'Pendente':n.toLocaleString('pt-BR',{maximumFractionDigits:2})+'/10';summary.append(node('h2','Resultado orientativo das fases'),node('p','Última tentativa por disciplina deste objetivo; primeira fase: última tentativa ITA 2027 da conta.'));for(const [subject,score] of Object.entries(p.sections))summary.append(node('p',subject+': '+fmt(score)));summary.append(node('p','Primeira fase (sem Inglês): '+fmt(p.firstPhaseMean)),node('p','Média das fases: '+fmt(p.indicativeOverall)),node('p',p.note));}status('');}catch(e){issue(e);}}
async function begin(goal,blueprint){if(busy)return;busy=true;try{if(!start||start.goal!==goal||start.blueprint!==blueprint)start={operation:'start',goal,blueprint,request:crypto.randomUUID()};const d=await request(endpoint,start);start=null;index=0;paint(d);status('');}catch(e){issue(e);}finally{busy=false;controls();}}
async function open(id){if(busy||pending||dirty)return;busy=true;try{paint(await request(endpoint+'?'+new URLSearchParams({id})));status('');}catch(e){issue(e);}finally{busy=false;controls();}}
const printable=(score,scale)=>score.toLocaleString('pt-BR',{maximumFractionDigits:2})+'/'+scale;
function paint(d){
 state=d;index=Math.min(index,d.items.length-1);dirty=false;deadline=performance.now()+d.attempt.remainingSeconds*1000;
 history.replaceState(null,'','/simulados/discursivos?'+new URLSearchParams({id:d.attempt.id}));
 $('catalog').hidden=true;$('workspace').hidden=false;$('confirmation').hidden=true;
 $('title').textContent=d.attempt.title+' · '+d.attempt.subject+' · v'+d.attempt.version;
 $('result').replaceChildren();
 if(d.result){
  const r=d.result,out=$('result');
  out.append(node('h3',d.attempt.status==='expired'?'Prazo encerrado':'Prova entregue'));
  if(r.essayScale){
   out.append(node('p','Língua Portuguesa: '+r.objectiveCorrect+'/'+r.objectiveTotal));
   out.append(node('p','Redação: '+(r.essayScore===null?'aguardando correção humana':printable(r.essayScore,r.essayScale))));
   out.append(node('p',r.note));
  }else{
   out.append(node('p',r.complete?'Nota orientativa: '+printable(r.score,10):'Correção humana ainda em andamento. Nota indisponível.'));
   if(d.attempt.subject==='Português')out.append(
    node('p','Objetivas: '+r.objectiveCorrect+'/15 · Redação: '+(r.essayScore===null?'pendente':printable(r.essayScore,10))),
    node('p',r.portugueseThreshold===null?'Limiar orientativo pendente':r.portugueseThreshold?'Limiares de Português atingidos':'Limiares de Português não atingidos')
   );
  }
  out.append(node('p',r.blank+' questões em branco'));
 }
 question();tick();
}
const itemName=i=>i.kind==='essay'?'Redação':i.kind==='objective'?'Questão '+(i.position-1):'Questão '+i.position;
function question(){
 const i=state.items[index],objective=i.kind==='objective';
 $('prompt').textContent=itemName(i)+' — '+i.title+'\n'+i.prompt;$('answer').value=i.answer;
 $('answer-label').textContent=i.kind==='essay'?(state.attempt.subject==='Português'?'Redação com título':'Texto da redação'):'Resolução e cálculos';
 $('text-answer').hidden=objective;$('objective-options').hidden=!objective;$('choices').replaceChildren();
 if(objective){
  for(const [j,t] of i.options.entries()){const label=node('label'),r=node('input');r.type='radio';r.name='choice';r.value=String(j);r.checked=i.answer===String(j);
    r.onchange=()=>{$('answer').value=String(j);dirty=$('answer').value!==i.answer;controls();};label.append(r,document.createTextNode(' '+String.fromCharCode(65+j)+') '+t));$('choices').append(label);}
 }
 $('feedback').replaceChildren();$('progress').textContent=state.items.filter(i=>i.answer.trim()).length+' de '+state.items.length+' respostas salvas';
 $('positions').replaceChildren(...state.items.map((q,j)=>{const b=btn((q.kind==='essay'?'Redação':String(q.kind==='objective'?q.position-1:q.position))+(q.answer.trim()?' ✓':''),()=>{index=j;question();controls();});b.setAttribute('aria-label',itemName(q));if(j===index)b.setAttribute('aria-current','step');return b;}));
 if(state.result){
  if(objective){$('feedback').append(node('p','Gabarito: '+String.fromCharCode(65+i.correct_index)),node('p',i.explanation));const a=node('a','Fonte');a.href=i.source_url;a.rel='noopener noreferrer';$('feedback').append(a,node('p',i.rights));}
  else{
   const scale=state.result.essayScale??10;
   const fmt=score=>printable(score*scale/10,scale);
   $('feedback').append(node('p',i.correction_state==='panel_required'?'Aguardando resolução colegiada.':i.score===null?'Aguardando correção independente.':'Nota: '+fmt(i.score)));
   if(i.solution){const details=node('details');details.append(node('summary','Resolução de referência e critérios'));for(const b of i.solution){if(b.kind==='rubric')details.append(node('p',b.points+' pontos — '+b.body));else{const a=node('a',b.body);a.href=b.url;a.rel='noopener noreferrer';details.append(a,node('p',b.rights));}}$('feedback').append(details);}
   for(const [j,g] of [...(i.feedback??[]),...(i.panel?[i.panel]:[])].entries()){const a=node('article');a.append(node('h4',(g===i.panel?'Decisão colegiada':'Correção '+(j+1))+' · '+fmt(g.score)));if(g.rationale)a.append(node('p',g.rationale));for(const m of g.marks)a.append(node('p',m.rationale+' · '+m.score+' pontos'+(m.start===null?'':' · Trecho: '+i.answer.slice(m.start,m.end))));$('feedback').append(a);}
  }
 }controls();
}
function controls(){const done=state?.attempt.status!=='active',locked=busy||!!pending;$('save').hidden=done;$('save').disabled=locked||!dirty;$('answer').readOnly=done||locked;for(const r of $('choices').querySelectorAll('input'))r.disabled=done||locked;$('clear-choice').disabled=done||locked;$('submit').hidden=done;$('submit').disabled=locked||dirty;$('back').disabled=locked||dirty;$('refresh').hidden=!done;$('refresh').disabled=locked;$('retry').hidden=!pending;$('retry').disabled=busy;for(const b of $('positions').children)b.disabled=locked||dirty;$('confirm').disabled=locked||dirty;}
function send(operation){if(busy||pending||!state)return;pending={operation,id:state.attempt.id,request:crypto.randomUUID(),revision:state.attempt.revision,...(operation==='save'?{position:state.items[index].position,answer:$('answer').value}:{})};void deliver();}
async function deliver(){if(!pending||busy)return;busy=true;controls();try{const d=await request(endpoint,pending);pending=null;paint(d);status('Sincronizado.');}catch(e){if(e.message==='STALE_EXAM'||e.message==='REQUEST_REUSED')pending=null;issue(e);}finally{busy=false;controls();}}
function tick(){if(!state)return;const seconds=Math.max(0,Math.ceil((deadline-performance.now())/1000));$('time').textContent=state.attempt.status==='active'?'Tempo restante: '+Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0'):'Tentativa finalizada';if(seconds===0&&state.attempt.status==='active'&&!busy&&!pending&&!dirty)void open(state.attempt.id);if(seconds===0&&dirty)status('Prazo encerrado. O servidor não aceitará novas respostas.');}
$('clear-choice').onclick=()=>{for(const r of $('choices').querySelectorAll('input'))r.checked=false;$('answer').value='';dirty=state.items[index].answer!=='';controls();};$('answer').oninput=()=>{dirty=$('answer').value!==state.items[index].answer;controls();};$('goal').onchange=catalog;$('back').onclick=catalog;$('save').onclick=()=>send('save');$('retry').onclick=deliver;$('submit').onclick=()=>{$('confirmation').hidden=false;$('confirm-text').textContent=state.items.filter(i=>!i.answer.trim()).length+' questões em branco. Entrega definitiva.';};$('confirm').onclick=()=>send('submit');$('cancel').onclick=()=>$('confirmation').hidden=true;$('refresh').onclick=()=>open(state.attempt.id);window.addEventListener('beforeunload',e=>{if(dirty||pending){e.preventDefault();e.returnValue='';}});setInterval(tick,1000);
try{const d=await request('/api/v1/goals');for(const g of d.goals){const o=node('option',g.objective+' · '+g.edition+' · '+g.phase);o.value=g.id;$('goal').append(o);}const id=new URL(location.href).searchParams.get('id');if(id)await open(id);else await catalog();}catch(e){issue(e);}
