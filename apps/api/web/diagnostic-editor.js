const el=id=>document.getElementById(id);
const endpoint='/api/v1/editorial/diagnostic';
async function request(url,body){const r=await fetch(url,body?{method:'POST',body:new URLSearchParams(body)}:{});if(!r.ok)throw new Error('HTTP '+r.status);return r.json();}
const node=(tag,txt)=>{const n=document.createElement(tag);n.textContent=txt;return n;};
const status=text=>el('status').textContent=text;
let actor,offset=0,generation=0,editing=null; const pageSize=50;
let correctionRequest=null,correctionPayload=null,correcting=false;
el('correction').onsubmit=async e=>{
 e.preventDefault();if(correcting)return;
 const f=new FormData(e.target),payload=new URLSearchParams(f).toString();
 if(payload!==correctionPayload){correctionRequest=crypto.randomUUID();correctionPayload=payload;}
 f.set('request',correctionRequest);correcting=true;const b=e.target.querySelector('button');b.disabled=true;
 try{const result=await request('/api/v1/editorial/evidence-correction',f);el('correction-status').textContent='Retificação registrada · evidência '+result.event+' · versão '+result.version+'.';e.target.reset();correctionPayload=null;}catch(error){el('correction-status').textContent='Retificação recusada ou não confirmada. '+error.message;}finally{correcting=false;b.disabled=false;}
};

async function load(){
  const id=++generation;el('items').replaceChildren();const {items,hasMore}=await request(endpoint+'?'+new URLSearchParams({offset,limit:pageSize,query:el('search-query').value,skillCode:el('filter-skill-code').value,state:el('filter-state').value,purpose:el('filter-purpose').value}));if(id!==generation)return;if(!items.length&&offset>0){offset=Math.max(0,offset-pageSize);return load();}el('previous-page').disabled=offset===0;el('next-page').disabled=!hasMore;el('page-info').textContent=items.length?'Itens '+(offset+1)+'–'+(offset+items.length):'Nenhum item';for(const item of items){const article=node('article','');article.append(node('h3',item.skill_code+' — '+item.skill+' · '+item.family+' · '+item.purpose+' · '+item.dimension),node('p',item.prompt),node('p','Nível: '+item.academic_level+' · '+item.level_reason));item.options.forEach((o,i)=>article.append(node('p',(i===item.correct_index?'✓ ':'')+o)));article.append(node('p',item.solution??'Solução ainda não registrada'),node('p',item.source_url+' · '+item.rights),node('p',item.retired_at?'Retirado · '+item.retirement_reason:item.published_at?'Publicado':item.return_reason?'Devolvida · '+item.return_reason:'Em revisão · v'+item.editorial_revision));
  if(!item.published_at&&actor.id===item.author_id&&['editor','admin'].includes(actor.role)){
   const edit=node('button','Editar questão');edit.type='button';edit.onclick=()=>editItem(item);article.append(edit);
  }
  if(!item.published_at&&!item.return_reason&&actor.id!==item.author_id&&['reviewer','admin'].includes(actor.role)){const b=node('button','Publicar após revisão');b.onclick=async()=>{if(b.disabled)return;b.disabled=true;try{await request(endpoint,{operation:'publish',id:item.id,revision:item.editorial_revision});offset=0;await load();status('Publicação registrada após revisão individual.');}catch(e){status(e.message);b.disabled=false;}};article.append(b);}
  if(!item.published_at&&!item.return_reason&&actor.id!==item.author_id&&["reviewer","admin"].includes(actor.role)){
   const feedback=document.createElement("form");
   const label=node("label","Motivo da devolução (mín. 20 caracteres)");
   const reason=document.createElement("textarea");
   reason.required=true;reason.minLength=20;reason.maxLength=2000;
   const submit=node("button","Devolver para correção");
   label.append(reason);feedback.append(label,submit);
   feedback.onsubmit=async event=>{
    event.preventDefault();
    if(submit.disabled)return;
    submit.disabled=true;
    try{
     await request(endpoint,{operation:"return",id:item.id,revision:item.editorial_revision,reason:reason.value});
     offset=0;await load();status("Devolução registrada.");
    }catch(error){status(error.message);submit.disabled=false;}
   };
   article.append(feedback);
  }
  if(item.published_at&&!item.retired_at&&(['reviewer','admin'].includes(actor.role)||actor.role==='editor'&&actor.id===item.author_id)){
   const f=document.createElement('form'),label=node('label','Motivo da retirada (mín. 20 caracteres)'),reason=document.createElement('textarea'),b=node('button','Retirar de novas avaliações');
   reason.required=true;reason.minLength=20;reason.maxLength=1000;label.append(reason);f.append(label,b);f.onsubmit=async e=>{e.preventDefault();if(b.disabled)return;b.disabled=true;try{await request(endpoint,{operation:'retire',id:item.id,reason:reason.value});offset=0;await load();status('Item retirado de novas avaliações; histórico preservado.');}catch(e){status(e.message);b.disabled=false;}};article.append(f);
  }
  el('items').append(article);}
}
el("catalog-search").onsubmit=e=>{e.preventDefault();offset=0;load().catch(e=>status(e.message));};
el("previous-page").onclick=()=>{offset=Math.max(0,offset-pageSize);load().catch(e=>status(e.message));};
el("next-page").onclick=()=>{offset+=pageSize;load().catch(e=>status(e.message));};
const form=el("draft");
const fixedFields=["skill","family","purpose","dimension","difficulty"];
function formatOptions(){
 const five=editing ? editing.options.length===5 : ["simulation","institutional_mixed"].includes(form.elements.purpose.value);
 const fifthInput=el("fifth-label").querySelector("input");
 el("fifth-label").hidden=!five;
 fifthInput.disabled=!five;
 const fifthKey=form.elements.correct.querySelector('option[value="4"]');
 fifthKey.hidden=!five;
 fifthKey.disabled=!five;
 if(!five&&form.elements.correct.value==="4")form.elements.correct.value="0";
}
function resetDraft(){
 editing=null;
 form.reset();
 for(const name of fixedFields)form.elements[name].disabled=false;
 el("draft-title").textContent="Nova questão objetiva";
 el("draft-submit").textContent="Enviar para revisão independente";
 el("draft-cancel").hidden=true;
 formatOptions();
}
function editItem(item){
 editing=item;
 const values={
  skill:item.skill_id,family:item.family,purpose:item.purpose,dimension:item.dimension,difficulty:item.difficulty,
  prompt:item.prompt,correct:item.correct_index,solution:item.solution,seconds:item.expected_seconds,
  source:item.source_url,rights:item.rights,level:item.academic_level,levelReason:item.level_reason,
 };
 // Some content predates the current editor's list of selectable skills.
 if(!Array.from(form.elements.skill.options).some(option=>option.value===item.skill_id)){
  const option=node("option",item.skill);option.value=item.skill_id;form.elements.skill.append(option);
 }
 for(const [name,value] of Object.entries(values))form.elements[name].value=value??"";
 for(const [index,input] of Array.from(form.querySelectorAll('[name="option"]')).entries())input.value=item.options[index]??"";
 for(const name of fixedFields)form.elements[name].disabled=true;
 el("draft-title").textContent="Editar questão objetiva · revisão "+item.editorial_revision;
 el("draft-submit").textContent="Salvar e enviar revisão";
 el("draft-cancel").hidden=false;
 formatOptions();
 form.elements.prompt.focus();
}
form.elements.purpose.onchange=formatOptions;
el("draft-cancel").onclick=resetDraft;
form.onsubmit=async event=>{
 event.preventDefault();
 const save=el("draft-submit");
 if(save.disabled)return;
 save.disabled=true;
 try{
  const data=new FormData(form);
  if(editing){
   data.set("operation","edit");data.set("id",editing.id);data.set("revision",editing.editorial_revision);
   for(const name of fixedFields)data.set(name,form.elements[name].value);
  }
  const options=data.getAll("option");
  if(options.length===5&&!String(options[4]).trim()){data.delete("option");for(const option of options.slice(0,4))data.append("option",option);}
  await request(endpoint,data);
  const edited=Boolean(editing);
  resetDraft();
  await load();
  status(edited?"Revisão enviada.":"Item enviado.");
 }catch(error){status(error.message==="HTTP 409"?"A questão mudou desde a abertura. Atualize a lista antes de tentar novamente.":error.message);}
 finally{save.disabled=false;}
};
const initialFilters=new URLSearchParams(location.search);
const initialSkill=initialFilters.get("skillCode");
if(initialSkill&&initialSkill.length<=160){
 el("filter-skill-code").value=initialSkill;
 el("filter-state").value="pending";
}
const initialState=initialFilters.get("state");
if([...el("filter-state").options].some(option=>option.value===initialState))el("filter-state").value=initialState;
try{actor=await request('/api/v1/session');if(['reviewer','admin'].includes(actor.role))el('correction-panel').hidden=false;if(['editor','admin'].includes(actor.role)){el('draft').hidden=false;for(const s of (await request('/api/v1/editorial/skills')).skills){const o=node('option',s.title);o.value=s.id;el('draft').elements.skill.append(o);}}await load();}catch(e){status('Acesso editorial necessário. '+e.message);}
