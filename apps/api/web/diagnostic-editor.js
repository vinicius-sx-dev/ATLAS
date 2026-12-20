const el=id=>document.getElementById(id);
const endpoint='/api/v1/editorial/diagnostic';
async function request(url,body){const r=await fetch(url,body?{method:'POST',body:new URLSearchParams(body)}:{});if(!r.ok)throw new Error('HTTP '+r.status);return r.json();}
const node=(tag,txt)=>{const n=document.createElement(tag);n.textContent=txt;return n;};
const status=text=>el('status').textContent=text;
let actor,offset=0,generation=0; const pageSize=50;
let correctionRequest=null,correctionPayload=null,correcting=false;
el('correction').onsubmit=async e=>{
 e.preventDefault();if(correcting)return;
 const f=new FormData(e.target),payload=new URLSearchParams(f).toString();
 if(payload!==correctionPayload){correctionRequest=crypto.randomUUID();correctionPayload=payload;}
 f.set('request',correctionRequest);correcting=true;const b=e.target.querySelector('button');b.disabled=true;
 try{const result=await request('/api/v1/editorial/evidence-correction',f);el('correction-status').textContent='Retificação registrada · evidência '+result.event+' · versão '+result.version+'.';e.target.reset();correctionPayload=null;}catch(error){el('correction-status').textContent='Retificação recusada ou não confirmada. '+error.message;}finally{correcting=false;b.disabled=false;}
};

async function load(){
  const id=++generation;el('items').replaceChildren();const {items,hasMore}=await request(endpoint+'?'+new URLSearchParams({offset,limit:pageSize,query:el('search-query').value,skillCode:el('filter-skill-code').value,state:el('filter-state').value,purpose:el('filter-purpose').value}));if(id!==generation)return;if(!items.length&&offset>0){offset=Math.max(0,offset-pageSize);return load();}el('previous-page').disabled=offset===0;el('next-page').disabled=!hasMore;el('page-info').textContent=items.length?'Itens '+(offset+1)+'–'+(offset+items.length):'Nenhum item';for(const item of items){const article=node('article','');article.append(node('h3',item.skill_code+' — '+item.skill+' · '+item.family+' · '+item.purpose+' · '+item.dimension),node('p',item.prompt),node('p','Nível: '+item.academic_level+' · '+item.level_reason));item.options.forEach((o,i)=>article.append(node('p',(i===item.correct_index?'✓ ':'')+o)));article.append(node('p',item.solution??'Solução ainda não registrada'),node('p',item.source_url+' · '+item.rights),node('p',item.retired_at?'Retirado · '+item.retirement_reason:item.published_at?'Publicado':'Em revisão'));
  if(!item.published_at&&actor.id!==item.author_id&&['reviewer','admin'].includes(actor.role)){const b=node('button','Publicar após revisão');b.onclick=async()=>{if(b.disabled)return;b.disabled=true;try{await request(endpoint,{operation:'publish',id:item.id});offset=0;await load();status('Publicação registrada após revisão individual.');}catch(e){status(e.message);b.disabled=false;}};article.append(b);}
  if(item.published_at&&!item.retired_at&&(['reviewer','admin'].includes(actor.role)||actor.role==='editor'&&actor.id===item.author_id)){
   const f=document.createElement('form'),label=node('label','Motivo da retirada (mín. 20 caracteres)'),reason=document.createElement('textarea'),b=node('button','Retirar de novas avaliações');
   reason.required=true;reason.minLength=20;reason.maxLength=1000;label.append(reason);f.append(label,b);f.onsubmit=async e=>{e.preventDefault();if(b.disabled)return;b.disabled=true;try{await request(endpoint,{operation:'retire',id:item.id,reason:reason.value});offset=0;await load();status('Item retirado de novas avaliações; histórico preservado.');}catch(e){status(e.message);b.disabled=false;}};article.append(f);
  }
  el('items').append(article);}
}
el("catalog-search").onsubmit=e=>{e.preventDefault();offset=0;load().catch(e=>status(e.message));};
el("previous-page").onclick=()=>{offset=Math.max(0,offset-pageSize);load().catch(e=>status(e.message));};
el("next-page").onclick=()=>{offset+=pageSize;load().catch(e=>status(e.message));};
function formatOptions(){
 const f=el('draft'),show=['simulation','institutional_mixed'].includes(f.elements.purpose.value);
 el('fifth-label').hidden=!show;el('fifth-label').querySelector('input').disabled=!show;
 const fifth=f.elements.correct.querySelector('option[value="4"]'); fifth.hidden=!show;fifth.disabled=!show;
 if(!show&&f.elements.correct.value==='4')f.elements.correct.value='0';
}
el('draft').elements.purpose.onchange=formatOptions;
el('draft').onsubmit=async e=>{e.preventDefault();try{const data=new FormData(e.target),options=data.getAll("option");if(options.length===5&&!String(options[4]).trim()){data.delete("option");for(const option of options.slice(0,4))data.append("option",option);}await request(endpoint,data);await load();e.target.reset();formatOptions();status('Item enviado.');}catch(e){status(e.message);}};
const initialSkill=new URLSearchParams(location.search).get('skillCode');if(initialSkill&&initialSkill.length<=160){el('filter-skill-code').value=initialSkill;el('filter-state').value='pending';}
try{actor=await request('/api/v1/session');if(['reviewer','admin'].includes(actor.role))el('correction-panel').hidden=false;if(['editor','admin'].includes(actor.role)){el('draft').hidden=false;for(const s of (await request('/api/v1/editorial/skills')).skills){const o=node('option',s.title);o.value=s.id;el('draft').elements.skill.append(o);}}await load();}catch(e){status('Acesso editorial necessário. '+e.message);}
