const el=id=>document.getElementById(id),node=(tag,text)=>{const n=document.createElement(tag);n.textContent=text;return n;};
const endpoint='/api/v1/editorial/reasoning';let selected=null,busy=false;
const status=t=>el('status').textContent=t;
async function request(url,fields){const r=await fetch(url,fields?{method:'POST',body:new URLSearchParams(fields)}:{});const data=await r.json();if(!r.ok)throw new Error(data.error??'HTTP '+r.status);return data;}
function input(label,name,max,required){const l=node('label',label),n=document.createElement(name.endsWith('rationale')?'textarea':'input');n.name=name;n.required=required;if(n.tagName==='TEXTAREA')n.maxLength=800;else{n.type='number';n.min=0;n.max=max;}l.append(n);return l;}
async function inspect(id){
 const data=await request(endpoint+'?'+new URLSearchParams({id}));selected=data;el('title').textContent=data.title;el('prompts').replaceChildren(...data.prompts.map(p=>node('p',p)));el('answer').textContent=data.transcript;
 el('artifact').hidden=!data.has_artifact;if(data.has_artifact)el('artifact').href=endpoint+'?'+new URLSearchParams({id,artifact:'1'});
 el('criteria').replaceChildren();
 data.marks.forEach((m,i)=>{const f=node('fieldset','');f.append(node('legend',m.body+' · máximo '+m.points),input('Pontos','mark.'+i+'.score',m.points,true),input('Justificativa','mark.'+i+'.rationale',800,true),input('Início do trecho (UTF-16)','mark.'+i+'.start',data.transcript.length,false),input('Fim exclusivo do trecho (UTF-16)','mark.'+i+'.end',data.transcript.length,false));el('criteria').append(f);});
 el('review').hidden=false;status('Revise o raciocínio e os trechos da resposta antes de registrar a nota.');
}
async function load(){el('queue').replaceChildren();el('review').hidden=true;selected=null;const entries=await request(endpoint);status(entries.length?'':'Nenhuma correção pendente.');for(const item of entries){const li=node('li',''),b=node('button',item.title);b.onclick=()=>inspect(item.id).catch(e=>status(e.message));li.append(b);el('queue').append(li);}}
el('marks').onsubmit=async e=>{e.preventDefault();if(!selected||busy)return;busy=true;const b=e.target.querySelector('button');b.disabled=true;try{const f=new FormData(e.target);f.set('id',selected.id);f.set('count',selected.marks.length);selected.marks.forEach((m,i)=>f.set('mark.'+i+'.criterion',m.criterion));await request(endpoint,f);await load();status('Correção humana registrada.');}catch(e){status(e.message);}finally{busy=false;b.disabled=false;}};
try{await load();}catch(e){status('Acesso de revisão necessário. '+e.message);}
