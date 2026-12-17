const el=id=>document.getElementById(id);const node=(tag,text)=>{const n=document.createElement(tag);n.textContent=text;return n;};
async function request(url){const r=await fetch(url);if(!r.ok)throw new Error('HTTP '+r.status);return r.json();}
async function load(){const goal=el('goal').value;if(!goal)return;const data=await request('/api/v1/evidence?'+new URLSearchParams({goal}));if(goal!==el('goal').value)return;el('skills').replaceChildren();
 for(const s of data.skills){const article=node('article','');article.className='learning-module';article.append(node('h3',s.subject+' · '+s.title));
 if(s.estimatedMastery===null)article.append(node('p','Não avaliado por evidência objetiva'));
 else{const label=node('p','Estimativa observacional: '+Math.round(s.estimatedMastery*100)+'%');const m=document.createElement('meter');m.min=0;m.max=1;m.value=s.estimatedMastery;m.setAttribute('aria-label','Estimativa BKT de '+s.title);article.append(label,m);}
 article.append(node('p',s.correct+'/'+s.objective+' acertos independentes · '+s.independentFamilies+(s.independentFamilies===1?' família':' famílias')),node('p',s.formative+' avaliações formativas · '+s.memory+(s.memory===1?' revisão de memória':' revisões de memória')));if(s.reasoning)article.append(node("p",s.reasoning+" avaliações discursivas independentes"));if(s.objectiveEvents?.length){
 const details=node('details',''),summary=node('summary','Observações objetivas e identificadores para revisão'),list=node('ul','');
 for(const event of s.objectiveEvents)list.append(node('li',new Date(event.at).toLocaleString('pt-BR')+' · '+(event.score===null?'Invalidada':event.score===1?'Correta':'Incorreta')+' · Evidência '+event.event+' · versão '+event.version));
 details.append(summary,list);article.append(details);
 }el('skills').append(article);
 }}
el('goal').onchange=()=>load().catch(e=>el('status').textContent=e.message);
try{await request('/api/v1/session');for(const g of (await request('/api/v1/goals')).goals){const o=node('option',g.objective+' · '+g.edition+' · '+g.phase);o.value=g.id;el('goal').append(o);}el('workspace').hidden=false;if(!el('goal').value)el('status').textContent='Crie um objetivo para consultar o perfil.';else await load();}catch(e){el('status').textContent='Entre no Atlas pelo calendário. '+e.message;}
