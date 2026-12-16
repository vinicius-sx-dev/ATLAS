const el=id=>document.getElementById(id),endpoint='/api/v1/review-notices';
const node=(tag,text)=>{const n=document.createElement(tag);n.textContent=text;return n;};
async function request(body){const r=await fetch(endpoint,body?{method:'POST',body:new URLSearchParams(body)}:{});if(!r.ok)throw new Error('HTTP '+r.status);return r.json();}
function draw(s){
 el('email').checked=s.emailEnabled;el('notices').replaceChildren();
 if(!s.notices.length)el('notices').append(node('p','Nenhum aviso registrado.'));
 for(const n of s.notices){const article=node('article','');article.className='learning-module';
 article.append(node('h3','Revisão de '+new Date(n.due_at).toLocaleDateString('pt-BR')),node('p',n.status==='accepted'?'Disponível':n.status==='completed'?'Concluída':n.status==='skipped'?'Recusada':'Proposta'));
 const link=node('a','Abrir trilha');link.href='/trilha?'+new URLSearchParams({goal:n.goal_id});article.append(link);
 if(!n.read_at){const b=node('button','Marcar como lido');b.onclick=async()=>{try{draw(await request({operation:'read',id:n.id}));}catch(e){el('status').textContent=e.message;}};article.append(b);}
 el('notices').append(article);}
}
el('preference').onsubmit=async e=>{e.preventDefault();try{draw(await request({operation:'preference',email:String(el('email').checked)}));el('status').textContent='Preferência salva.';}catch(e){el('status').textContent=e.message;}};
try{draw(await request());el('workspace').hidden=false;}catch(e){el('status').textContent='Entre no Atlas pelo calendário. '+e.message;}
