const el=id=>document.getElementById(id),node=(tag,text)=>{const n=document.createElement(tag);n.textContent=text;return n;};
const editorial=location.pathname.startsWith("/editorial/"),endpoint=editorial?"/api/v1/editorial/historical-exams":"/api/v1/historical-exams";
let actor,busy=false;
const status=t=>el("status").textContent=t;
async function request(path,form){const r=await fetch(path,form?{method:"POST",body:new URLSearchParams(form)}:{});const data=await r.json();if(!r.ok)throw new Error(data.error??"HTTP "+r.status);return data;}
function link(title,url){const a=node("a",title);a.href=url;a.target="_blank";a.rel="noopener noreferrer";return a;}
async function load(){const {exams}=await request(endpoint);el("list").replaceChildren();
 for(const e of exams){const a=node("article","");a.className="learning-module";a.append(node("h3",e.institution+" · "+e.edition+" · "+e.phase),node("p",e.question_count+" questões · "+e.pages+" páginas · "+e.duration_seconds/60+" minutos"),node("p",e.description),
 node("p",e.rights_mode==="link_only"?"Somente link — não há autorização registrada para reprodução.":"Direitos documentados no catálogo; veja os limites."),node("p",e.rights_note));
 const nav=node("p","");nav.append(link("Caderno completo",e.paper_url),document.createTextNode(" · "),link("Gabarito oficial",e.answer_key_url),document.createTextNode(" · "),link("Catálogo oficial",e.catalog_url));a.append(nav);
 if(editorial){a.append(node("p","v"+e.version+" · "+(e.retired_at?"Retirado":e.published_at?"Publicado":"Rascunho")),link("Evidência de direitos",e.rights_evidence_url));
 if(["reviewer","admin"].includes(actor.role)&&!e.retired_at&&(e.published_at||e.author_id!==actor.id)){const b=node("button",e.published_at?"Retirar versão":"Publicar após revisão independente");b.onclick=async()=>{if(busy)return;busy=true;b.disabled=true;try{await request(endpoint,{operation:e.published_at?"retire":"publish",id:e.id});status("Alteração registrada.");await load();}catch(e){status(e.message);}finally{busy=false;b.disabled=false;}};a.append(b);}}
 el("list").append(a);}
 if(!exams.length)el("list").append(node("p","Nenhuma prova histórica disponível."));
}
el("draft").onsubmit=async event=>{event.preventDefault();if(busy)return;busy=true;try{const data=new FormData(event.target);data.set("operation","draft");await request(endpoint,data);status("Rascunho registrado.");event.target.reset();await load();}catch(e){status(e.message);}finally{busy=false;}};
try{actor=await request("/api/v1/session");el("staff").hidden=!editorial;el("draft").hidden=!editorial||!["editor","admin"].includes(actor.role);await load();}catch(e){status("Não foi possível carregar o catálogo. "+e.message);}
