const el=id=>document.getElementById(id),node=(tag,value)=>{const n=document.createElement(tag);n.textContent=value;return n;};
const path='/api/v1/editorial/exams',status=t=>el('status').textContent=t;let actor,skills=[],busy=false,matrixGeneration=0,matrixLoading=false,formats={};
async function request(url,body){const r=await fetch(url,body?{method:'POST',body:new URLSearchParams(body)}:{});const data=await r.json();if(!r.ok)throw new Error(data.error??'HTTP '+r.status);return data;}
function add(){
 if(matrixLoading||!skills.length)return;const field=node('fieldset',''),legend=node('legend','Quota');field.append(legend);
 const label=node('label','Habilidade'),select=document.createElement('select');select.name='skill';select.required=true;for(const s of skills){const o=node('option',s.subject+' · '+s.title);o.value=s.id;select.append(o);}label.append(select);
 const d=node('label','Dificuldade'),band=document.createElement('select');band.name='difficulty';for(const [i,t] of ['Fundamental','Intermediária','Avançada'].entries()){const o=node('option',t);o.value=i+1;band.append(o);}d.append(band);
 const q=node('label','Quantidade'),n=document.createElement('input');n.name='quantity';n.type='number';n.min=1;n.max=40;n.value=1;n.required=true;q.append(n);
 const remove=node('button','Remover quota');remove.type='button';remove.onclick=()=>field.remove();field.append(label,d,q,remove);el('quotas').append(field);
}
async function matrix(){
 const generation=++matrixGeneration,id=el('draft').elements.matrix.value;
 el('quotas').replaceChildren();skills=[];matrixLoading=true;el('add').disabled=true;el('save').disabled=true;
 try{
  if(!id)return;
  const data=await request('/api/v1/curriculum/skills?'+new URLSearchParams({matrix:id}));
  if(generation!==matrixGeneration||el('draft').elements.matrix.value!==id)return;
  skills=data.skills;
 }finally{
  if(generation===matrixGeneration){matrixLoading=false;el('add').disabled=!skills.length;el('save').disabled=!skills.length;if(skills.length)add();}
 }
}
function displayFormat(){
 const f=el('draft').elements,enabled=f.kind.value==='institutional_full_objective',policy=enabled?formats[f.formatPolicy.value]:null;
 el('format-field').hidden=!enabled;f.formatPolicy.disabled=!enabled;f.formatPolicy.required=enabled;
 if(policy){f.minutes.value=policy.seconds/60;f.optionCount.value=policy.optionCount;f.source.value=policy.source;el('format-details').textContent=Object.entries(policy.sections).map(([key,n])=>key+': '+n).join(' · ')+' — '+policy.scoring;}
 else el('format-details').textContent='';
}
el('draft').elements.kind.onchange=displayFormat;
el('draft').elements.formatPolicy.onchange=displayFormat;
async function load(){const data=await request(path);formats=data.formats;const f=el('draft').elements,selected=f.formatPolicy.value;f.formatPolicy.replaceChildren(node('option','Selecione'));f.formatPolicy.firstElementChild.value='';
 for(const [id,p] of Object.entries(formats)){const o=node('option',p.objective+' · '+p.edition+' · '+id);o.value=id;f.formatPolicy.append(o);}
 f.formatPolicy.value=selected;displayFormat();el('blueprints').replaceChildren();for(const b of data.blueprints){const a=node('article','');a.className='learning-module';a.append(node('h3',b.title+' · v'+b.version),node('p',b.objective+' · '+b.edition+' · '+b.phase),node('p',(b.retired_at?'Retirado':b.published_at?'Publicado':'Rascunho')+' · '+b.duration_seconds/60+' min · '+b.option_count+' alternativas'),node('p',b.scope_note),node('p',b.format_policy??'Formato parcial ou personalizado'),node('p',b.source_url+' · '+b.rights_note));for(const q of b.quotas??[])a.append(node('p',q.skill+' · dificuldade '+q.difficulty+' · '+q.quantity+' questões'));
 if(['reviewer','admin'].includes(actor.role)&&!b.retired_at&&(b.published_at||b.author_id!==actor.id)){const button=node('button',b.published_at?'Retirar versão':'Publicar após revisão independente');button.onclick=async()=>{if(busy)return;busy=true;button.disabled=true;try{await request(path,{operation:b.published_at?'retire':'publish',id:b.id});status('Alteração registrada.');await load();}catch(e){status(e.message);}finally{busy=false;button.disabled=false;}};a.append(button);}el('blueprints').append(a);}}
el('add').onclick=add;el('draft').elements.matrix.onchange=()=>matrix().catch(e=>status(e.message));
el('draft').onsubmit=async e=>{e.preventDefault();if(busy||matrixLoading||!skills.length)return;busy=true;try{const f=new FormData(e.target);f.set('operation','draft');await request(path,f);status('Nova versão registrada em rascunho.');await load();}catch(e){status(e.message);}finally{busy=false;}};
try{actor=await request('/api/v1/session');if(['editor','admin'].includes(actor.role)){for(const m of (await request('/api/v1/curriculum')).matrices){const o=node('option',m.objective+' · '+m.edition+' · '+m.phase);o.value=m.id;el('draft').elements.matrix.append(o);}el('draft').hidden=false;await matrix();}await load();}catch(e){status('Acesso editorial necessário. '+e.message);}
