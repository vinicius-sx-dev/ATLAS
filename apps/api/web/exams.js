const el=id=>document.getElementById(id),node=(tag,value)=>{const n=document.createElement(tag);n.textContent=value;return n;};
const endpoint='/api/v1/exams';
let state=null,index=0,busy=false,pending=null,deadline=0,startRequest=null;
async function request(path,body){
 const r=await fetch(path,body?{method:'POST',body:new URLSearchParams(body)}:{}),data=await r.json();
 if(!r.ok)throw new Error(data.error??'HTTP '+r.status);return data;
}
const status=t=>el('status').textContent=t;
const button=(label,action)=>{let b=node('button',label);b.type='button';b.onclick=action;return b;};
const labelKind=k=>k==='institutional_full_objective'?'Formato institucional completo (questões autorais, sem equivalência psicométrica)':k==='institutional_partial_objective'?'Treino parcial por instituição, não réplica oficial':'Simulado objetivo personalizado';
function message(e){return ({ASSESSMENT_ALREADY_ACTIVE:'Há uma avaliação ou diagnóstico em andamento. Conclua ou pause antes de iniciar o simulado.',EXAM_QUOTA_UNAVAILABLE:'O acervo não possui famílias inéditas suficientes para este simulado.',EXAM_ALREADY_ACTIVE:'Há uma prova ativa. Retome pelo histórico.',STALE_EXAM:'A prova foi alterada em outra aba; recarregue para conferir.',BLUEPRINT_OUTSIDE_GOAL_OR_UNAVAILABLE:'Simulado indisponível para este objetivo.',EXAM_DURATION_INSUFFICIENT:'Não há uma composição viável no tempo previsto.'})[e.message]??e.message;}
async function catalog(){
 if(busy||pending)return;state=null;el('workspace').hidden=true;el('catalog').hidden=false;
 const g=el('goal').value;if(!g)return;
 history.replaceState(null,'','/simulados');
 try{
  const data=await request(endpoint+'?'+new URLSearchParams({goal:g}));if(el('goal').value!==g||state)return;
  el('blueprints').replaceChildren();el('history').replaceChildren();
  for(const b of data.blueprints){const a=node('article','');a.className='learning-module';a.append(node('h3',b.title+' · v'+b.version),node('p',labelKind(b.kind)+' · '+b.questions+' questões · '+b.option_count+' alternativas · '+Math.round(b.duration_seconds/60)+' min'),node('p',b.scope_note));const start=button('Iniciar simulado',()=>startExam(b.id,g));start.disabled=!b.in_scope;a.append(start);if(!b.in_scope)a.append(node('p','Faltam habilidades deste blueprint no seu objetivo.'));el('blueprints').append(a);}
  if(!data.blueprints.length)el('blueprints').append(node('p','Nenhum blueprint publicado para este objetivo.'));
  for(const h of data.history){const a=node('article','');a.className='learning-module';a.append(node('h3',h.title+' · v'+h.version),node('p',new Date(h.started_at).toLocaleString('pt-BR')+' · '+({active:'Em andamento',submitted:'Entregue',expired:'Prazo encerrado'})[h.status]+(h.correct===null?"":" · "+h.correct+"/"+h.total+" acertos")),button(h.status==='active'?'Retomar prova':'Ver resultado',()=>openExam(h.id)));el('history').append(a);}
 }catch(e){status(message(e));}
}
async function startExam(blueprint,goal){
 if(busy||pending)return;
 if(!startRequest||startRequest.blueprint!==blueprint||startRequest.goal!==goal)startRequest={operation:'start',goal,blueprint,request:crypto.randomUUID()};
 busy=true;try{const data=await request(endpoint,startRequest);startRequest=null;index=0;paint(data);status('');}catch(e){status(message(e));}finally{busy=false;controls();}
}
async function openExam(id){if(busy||pending)return;busy=true;try{index=0;paint(await request(endpoint+'?'+new URLSearchParams({id})));status('');}catch(e){status(message(e));}finally{busy=false;controls();}}
function paint(data){
 state=data;deadline=performance.now()+data.attempt.remainingSeconds*1000;history.replaceState(null,'','/simulados?'+new URLSearchParams({id:data.attempt.id}));
 el('catalog').hidden=true;el('workspace').hidden=false;el('title').textContent=data.attempt.title+' · v'+data.attempt.version;el('confirmation').hidden=true;
 const done=data.attempt.status!=='active';el('result').hidden=!done;
 if(done){const r=data.result;el('result').replaceChildren(node('h3',data.attempt.status==='expired'?'Prazo encerrado':'Prova entregue'),node('p',r.correct+' acertos de '+r.total+' · '+r.wrong+' erros · '+r.blank+' em branco'),node('p','Pontuação bruta: não equivale à nota oficial ou TRI.'),node('h3','Desempenho por habilidade'));if(r.institutional){el('result').append(node('h3','Resultado por área'),node('p',r.institutional.scoring));for(const s of r.institutional.sections)el('result').append(node('p',s.subject+': '+s.correct+'/'+s.total+' acertos · '+s.blank+' em branco'));if(r.institutional.itaIndicativeMean!==null)el('result').append(node('p','Média orientativa ITA: '+r.institutional.itaIndicativeMean.toLocaleString('pt-BR',{maximumFractionDigits:2})));}for(const s of r.skills){const p=node('p',s.title+': '+s.correct+'/'+s.total+' acertos, '+s.blank+' em branco');const meter=document.createElement('meter');meter.min=0;meter.max=s.total;meter.value=s.correct;meter.setAttribute('aria-label','Acertos em '+s.title);el('result').append(p,meter);}}
 question();controls();tick();
}
function question(){
 if(!state)return;const done=state.attempt.status!=='active',item=state.items[index];if(!item)return;
 el('progress').textContent=state.items.filter(i=>i.choice!==null).length+' de '+state.items.length+' respondidas';el('prompt').textContent='Questão '+item.position+' · '+item.skill+' — '+item.prompt;
 el('positions').replaceChildren(...state.items.map((i,k)=>{const b=button(String(i.position)+(i.flagged?' ⚑':i.choice!==null?' ✓':''),()=>{index=k;question();controls();});b.setAttribute('aria-label','Questão '+i.position+(i.flagged?', marcada':i.choice!==null?', respondida':', em branco'));if(k===index)b.setAttribute('aria-current','step');return b;}));
 el('choices').replaceChildren(...item.options.map((option,k)=>{const label=node('label','');const r=document.createElement('input');r.type='radio';r.name='choice';r.value=k;r.checked=item.choice===k;r.disabled=done;r.onchange=()=>save(k,item.flagged);label.append(r,document.createTextNode(String.fromCharCode(65+k)+'. '+option));return label;}));
 el('flag').checked=item.flagged;el('flag-label').hidden=done;el('feedback').hidden=!done;
 if(done)el('feedback').textContent='Gabarito: '+String.fromCharCode(65+item.correct_index)+'. '+(item.choice===null?'Em branco.':item.choice===item.correct_index?'Correta.':'Incorreta.')+(item.solution?' Solução: '+item.solution:'')+' Fonte: '+item.source_url+' · '+item.rights;
}
function controls(){
 const disabled=busy||!!pending,done=state?.attempt.status!=='active';
 el('back').disabled=disabled;el('prev').disabled=disabled||index===0;el('next').disabled=disabled||index===state?.items.length-1;
 for(const b of el('positions').querySelectorAll('button'))b.disabled=disabled;
 for(const r of el('choices').querySelectorAll('input'))r.disabled=disabled||done;
 el('flag').disabled=disabled||done;el('clear').hidden=done;el('clear').disabled=disabled;el('submit').hidden=done;el('submit').disabled=disabled;el('confirm').disabled=disabled;
 el('retry').hidden=!pending;el('retry').disabled=busy;
}
function save(choice,flagged){if(busy||pending||state?.attempt.status!=='active')return;pending={operation:'save',id:state.attempt.id,revision:state.attempt.revision,request:crypto.randomUUID(),position:state.items[index].position,choice:choice===null?'blank':choice,flagged:String(flagged)};void send();}
async function send(){
 if(busy||!pending)return;busy=true;controls();el('connection').textContent='Salvando…';
 try{const data=await request(endpoint,pending);pending=null;paint(data);el('connection').textContent='Sincronizado.';}
 catch(e){if(e.message==='STALE_EXAM'||e.message==='REQUEST_REUSED'){pending=null;el('connection').textContent=message(e);try{paint(await request(endpoint+'?'+new URLSearchParams({id:state.attempt.id})));}catch{}}
 else el('connection').textContent='Não foi possível confirmar o envio. Tente novamente. '+message(e);}
 finally{busy=false;controls();}
}
function tick(){if(!state)return;const active=state.attempt.status==='active',seconds=Math.max(0,Math.ceil((deadline-performance.now())/1000));el('time').textContent=active?'Tempo restante: '+Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0'):'Tentativa finalizada';if(active&&seconds===0&&!busy&&!pending){void openExam(state.attempt.id);}}
setInterval(tick,1000);
el('goal').onchange=catalog;el('back').onclick=catalog;el('prev').onclick=()=>{index--;question();controls();};el('next').onclick=()=>{index++;question();controls();};
el('flag').onchange=()=>save(state.items[index].choice,el('flag').checked);el('clear').onclick=()=>save(null,state.items[index].flagged);el('retry').onclick=send;
el('submit').onclick=()=>{el('confirmation').hidden=false;el('confirmation-text').textContent='Há '+state.items.filter(i=>i.choice===null).length+' questões em branco. Após enviar, não poderá alterar respostas.';};
el('cancel').onclick=()=>el('confirmation').hidden=true;el('confirm').onclick=()=>{if(busy||pending)return;pending={operation:'submit',id:state.attempt.id,revision:state.attempt.revision,request:crypto.randomUUID()};void send();};
try{await request('/api/v1/session');for(const g of (await request('/api/v1/goals')).goals){const o=node('option',g.objective+' · '+g.edition+' · '+g.phase);o.value=g.id;el('goal').append(o);}const id=new URL(location.href).searchParams.get('id');if(id)await openExam(id);else await catalog();}catch(e){status('Entre no Atlas para consultar simulados. '+message(e));}
