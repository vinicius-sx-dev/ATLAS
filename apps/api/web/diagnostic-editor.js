const el=id=>document.getElementById(id);
const endpoint='/api/v1/editorial/diagnostic';
async function request(url,body){const r=await fetch(url,body?{method:'POST',body:new URLSearchParams(body)}:{});if(!r.ok)throw new Error('HTTP '+r.status);return r.json();}
const node=(tag,txt)=>{const n=document.createElement(tag);n.textContent=txt;return n;};
const status=text=>el('status').textContent=text;
let actor;
let correctionRequest=null,correctionPayload=null,correcting=false;
el('correction').onsubmit=async e=>{
 e.preventDefault();if(correcting)return;
 const f=new FormData(e.target),payload=new URLSearchParams(f).toString();
 if(payload!==correctionPayload){correctionRequest=crypto.randomUUID();correctionPayload=payload;}
 f.set('request',correctionRequest);correcting=true;const b=e.target.querySelector('button');b.disabled=true;
 try{const result=await request('/api/v1/editorial/evidence-correction',f);el('correction-status').textContent='Retificação registrada · evidência '+result.event+' · versão '+result.version+'.';e.target.reset();correctionPayload=null;}catch(error){el('correction-status').textContent='Retificação recusada ou não confirmada. '+error.message;}finally{correcting=false;b.disabled=false;}
};

async function load(){
  el('items').replaceChildren();for(const item of (await request(endpoint)).items){const article=node('article','');article.append(node('h3',item.skill+' · '+item.family+' · '+item.purpose+' · '+item.dimension),node('p',item.prompt));item.options.forEach((o,i)=>article.append(node('p',(i===item.correct_index?'✓ ':'')+o)));article.append(node('p',item.solution??'Solução ainda não registrada'),node('p',item.source_url+' · '+item.rights),node('p',item.published_at?'Publicado':'Em revisão'));
  if(!item.published_at&&actor.id!==item.author_id&&['reviewer','admin'].includes(actor.role)){const b=node('button','Publicar após revisão');b.onclick=async()=>{try{await request(endpoint,{operation:'publish',id:item.id});await load();}catch(e){status(e.message);}};article.append(b);}
  el('items').append(article);}
}
el('draft').onsubmit=async e=>{e.preventDefault();try{await request(endpoint,new FormData(e.target));await load();e.target.reset();status('Item enviado.');}catch(e){status(e.message);}};
try{actor=await request('/api/v1/session');if(['reviewer','admin'].includes(actor.role))el('correction-panel').hidden=false;if(['editor','admin'].includes(actor.role)){el('draft').hidden=false;for(const s of (await request('/api/v1/editorial/skills')).skills){const o=node('option',s.title);o.value=s.id;el('draft').elements.skill.append(o);}}await load();}catch(e){status('Acesso editorial necessário. '+e.message);}
