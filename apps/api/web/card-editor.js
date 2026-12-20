const el=id=>document.getElementById(id),node=(tag,t)=>{const n=document.createElement(tag);n.textContent=t;return n;};
const path='/api/v1/editorial/cards',status=t=>el('status').textContent=t,form=el('draft');let actor,busy=false,cards=[];
async function request(url,body){const r=await fetch(url,body?{method:'POST',body:new URLSearchParams(body)}:{});const data=await r.json();if(!r.ok)throw new Error(data.error??'HTTP '+r.status);return data;}
async function load(){
 cards=(await request(path)).cards;el('cards').replaceChildren();form.elements.previous.replaceChildren(new Option('Novo cartão',''));
 for(const c of cards){
  form.elements.previous.append(new Option(c.code+' · '+c.prompt.slice(0,60)+' · v'+c.version,c.id));
  const a=node('article','');a.className='learning-module';a.append(node('h3',c.prompt),node('p',c.answer),node('p',c.code+' · '+c.skill+' · v'+c.version+' · '+(c.retired_at?'Retirado':c.published_at?'Publicado':'Rascunho')),node('p',c.source_title+' · '+c.publisher+' · '+c.edition_label+' · '+c.rights_note));
  const link=node('a','Consultar fonte');link.href=c.url;link.rel='noopener noreferrer';link.target='_blank';a.append(link);
  if(['reviewer','admin'].includes(actor.role)&&!c.retired_at&&(c.published_at||c.author_id!==actor.id)){
   const b=node('button',c.published_at?'Retirar cartão':'Publicar após revisão independente');b.onclick=async()=>{if(busy)return;busy=true;b.disabled=true;try{await request(path,{operation:c.published_at?'retire':'publish',id:c.id});status('Alteração registrada.');await load();}catch(e){status(e.message);}finally{busy=false;b.disabled=false;}};a.append(b);
  }el('cards').append(a);
 }
}
form.elements.previous.onchange=()=>{const c=cards.find(x=>x.id===form.elements.previous.value);if(!c)return;for(const [k,v] of Object.entries({skill:c.skill_id,prompt:c.prompt,answer:c.answer,source:c.url,title:c.source_title,publisher:c.publisher,edition:c.edition_label,rights:c.rights_note}))form.elements[k].value=v;};
form.onsubmit=async e=>{e.preventDefault();if(busy)return;busy=true;try{const f=new FormData(form);f.set('operation','draft');await request(path,f);form.reset();status('Rascunho registrado.');await load();}catch(e){status(e.message);}finally{busy=false;}};
try{actor=await request('/api/v1/session');if(['editor','admin'].includes(actor.role)){for(const s of (await request('/api/v1/editorial/skills')).skills)form.elements.skill.append(new Option(s.code+' · '+s.title,s.id));form.hidden=false;}await load();}catch(e){status('Acesso editorial necessário. '+e.message);}
