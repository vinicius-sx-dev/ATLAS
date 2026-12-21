const el=id=>document.getElementById(id),endpoint='/api/v1/planner';
const form=el('plan'),status=text=>el('status').textContent=text;
const node=(tag,text)=>{const n=document.createElement(tag);n.textContent=text;return n;};
let proposal=null;
const days=['Domingo','Segunda','Terça','Quarta','Quinta','Sexta','Sábado'];
for(let i=0;i<days.length;i++){const label=node('label',days[i]);label.className='study-card-option';const input=document.createElement('input');input.type='checkbox';input.name='weekday';input.value=i;input.checked=i>0&&i<6;label.prepend(input);el('weekdays').append(label);}
async function request(url,body){const r=await fetch(url,body?{method:'POST',body}:{});const data=await r.json();if(!r.ok)throw new Error(data.error??'HTTP '+r.status);return data;}
function draw(p){proposal=p;el('preview').hidden=false;el('summary').textContent=p.slots.length+' novas sessões · '+p.replace.length+' sessões futuras substituídas · '+p.retained.length+' preservadas';el('slots').replaceChildren();
 const cap=p.weeklyCapacity;if(cap)el('summary').textContent+=' · Limite semanal: '+cap.limit+' min. '+Object.entries(cap.reservedMinutes).map(([week,n])=>'Semana de '+week+': '+n+' min já reservados').join(' · ');
 for(const s of p.slots){const a=node('article','');a.className='learning-module';a.append(node('h3',s.candidate.title),node('p',new Date(s.start).toLocaleString('pt-BR')+' · '+s.candidate.minutes+' min · '+s.candidate.reason));el('slots').append(a);}
 el('gaps').replaceChildren(...[...p.gaps.map(g=>g.skill+': '+g.reason),...p.unplaced.map(g=>g.title+': '+g.reason)].map(t=>node('li',t)));el('apply').disabled=!p.slots.length&&!p.replace.length;}
form.onsubmit=async e=>{e.preventDefault();proposal=null;el('preview').hidden=true;try{
 const f=new FormData(form),body=new URLSearchParams({operation:'preview',goal:f.get('goal'),weeklyMinutes:f.get('weeklyMinutes'),timezone:Intl.DateTimeFormat().resolvedOptions().timeZone});
 const [y,m,d]=String(f.get('first')).split('-').map(Number);
 for(let i=0;i<Number(f.get('days'));i++){const date=new Date(y,m-1,d+i);if(!f.getAll('weekday').includes(String(date.getDay())))continue;
 const [h1,m1]=String(f.get('start')).split(':').map(Number),[h2,m2]=String(f.get('end')).split(':').map(Number);
 const a=new Date(date),b=new Date(date);a.setHours(h1,m1,0,0);b.setHours(h2,m2,0,0);body.append('start',a.toISOString());body.append('end',b.toISOString());}
 draw(await request(endpoint,body));status('');
 }catch(e){status('Não foi possível planejar. '+e.message);}};
el('apply').onclick=async()=>{if(!proposal)return;el('apply').disabled=true;try{await request(endpoint,new URLSearchParams({operation:'apply',id:proposal.id}));status('Plano aplicado ao calendário.');proposal=null;}catch(e){status('Calcule uma nova prévia. '+e.message);}};
try{await request('/api/v1/session');const data=await request('/api/v1/goals');for(const g of data.goals){const o=node('option',g.objective+' · '+g.edition);o.value=g.id;form.elements.goal.append(o);}const tomorrow=new Date();tomorrow.setDate(tomorrow.getDate()+1);form.elements.first.value=tomorrow.toLocaleDateString('sv-SE');el('workspace').hidden=false;const params=new URL(location.href).searchParams,requestedGoal=params.get('goal');if(data.goals.some(g=>g.id===requestedGoal))form.elements.goal.value=requestedGoal;const proposalId=params.get('proposal');if(proposalId)draw(await request(endpoint+'?'+new URLSearchParams({id:proposalId})));if(!data.goals.length)status('Crie um objetivo antes de planejar.');}catch(e){status('Entre no Atlas pelo calendário. '+e.message);}
