import {avatarImage} from "./avatar.js";

const element=(tag,text)=>Object.assign(document.createElement(tag),text===undefined?{}:{textContent:text});
const dateFormat=new Intl.DateTimeFormat("pt-BR",{dateStyle:"medium"});
let cleanup=()=>{};

async function request(path,fields,keepalive=false){
  const response=await fetch(path,fields?{method:"POST",body:new URLSearchParams(fields),keepalive}:{});
  const data=[201,204].includes(response.status)?null:await response.json();
  if(!response.ok)throw new Error(data?.error??"REQUEST_FAILED");
  return data;
}

export function clearMaterialParticipation(){
  cleanup();
  cleanup=()=>{};
}

export function materialParticipation(card,entry){
  clearMaterialParticipation();
  card.replaceChildren();
  if(!["lesson","video","reading"].includes(entry.kind))return;
  const footer=element("div");
  footer.className="material-progress";
  const finish=element("button","Concluir estudo"),progress=element("p");
  finish.type="button";finish.disabled=true;progress.setAttribute("role","status");
  footer.append(finish,progress);
  card.append(footer);
  const path="/api/v1/material-study",query="?"+new URLSearchParams({entry:entry.id});
  let clientId=sessionStorage.getItem("atlas-study-tab");
  if(!clientId){clientId=crypto.randomUUID();sessionStorage.setItem("atlas-study-tab",clientId);}
  let closed=false,timer,busy=false,queued=null,lastActivity=performance.now();
  const video=document.querySelector("#blocks video");
  const playing=()=>video&&!video.paused&&!video.ended;
  const focused=()=>!document.hidden&&document.hasFocus();
  const active=()=>focused()&&(playing()||performance.now()-lastActivity<120000);
  function display(data){
    if(closed||!data)return;
    finish.disabled=data.completed||data.seconds<data.minimum;
    finish.textContent=data.completed?"Estudo concluído":"Concluir estudo";
    progress.textContent=data.completed?"":data.seconds<data.minimum
      ?"Disponível após "+data.minimum+" s de estudo ativo.":"";
  }
  async function send(operation){
    if(closed||operation==="pulse"&&!active())return;
    if(busy){
      if(operation!=="pulse")queued=operation;
      return;
    }
    busy=true;
    try{
      const current=await request(path,{entry:entry.id,clientId,operation},operation==="pause");
      display(current);
    }catch{
      if(!closed&&operation==="finish")progress.textContent="Não foi possível salvar. Tente novamente.";
    }finally{
      busy=false;
      if(queued){const next=queued;queued=null;void send(next);}
    }
  }
  const activity=()=>{lastActivity=performance.now();};
  const visibility=()=>{if(active())void send("pulse");else void send("pause");};
  const leave=()=>{void request(path,{entry:entry.id,clientId,operation:"pause"},true).catch(()=>{});};
  for(const name of ["pointerdown","keydown","scroll"])window.addEventListener(name,activity,{passive:true});
  window.addEventListener("focus",visibility);
  window.addEventListener("blur",visibility);
  window.addEventListener("pagehide",leave);
  document.addEventListener("visibilitychange",visibility);
  finish.addEventListener("click",()=>void send("finish"));
  timer=setInterval(()=>{if(active())void send("pulse");else void send("pause");},10000);
  cleanup=()=>{
    closed=true;
    leave();
    clearInterval(timer);
    for(const name of ["pointerdown","keydown","scroll"])window.removeEventListener(name,activity);
    window.removeEventListener("focus",visibility);
    window.removeEventListener("blur",visibility);
    window.removeEventListener("pagehide",leave);
    document.removeEventListener("visibilitychange",visibility);
  };
  void request(path+query).then(display).catch(()=>{if(!closed)footer.hidden=true;});
  void send("pulse");
  if(entry.kind!=="reading")comments(card,entry,()=>closed);
}

function comments(card,entry,closed){
  const endpoint="/api/v1/material-comments",section=element("section"),heading=element("h2","Comentários");
  section.className="material-discussion";
  const form=element("form"),label=element("label","Seu comentário"),input=element("textarea"),send=element("button","Publicar comentário");
  input.required=true;input.maxLength=1200;input.rows=3;
  send.type="submit";label.append(input);form.append(label,send);
  const status=element("p"),list=element("ul"),more=element("button","Carregar anteriores");
  status.setAttribute("role","status");
  more.type="button";more.hidden=true;
  list.className="material-comments";
  section.append(heading,form,status,list,more);card.append(section);
  let offset=0,generation=0,loading=false;
  async function load(reset){
    if(!reset&&loading)return;
    if(reset){generation++;offset=0;list.replaceChildren();}
    const version=generation;
    loading=true;more.disabled=true;
    try{
    const data=await request(endpoint+"?"+new URLSearchParams({entry:entry.id,offset}));
    if(closed()||version!==generation)return;
    if(reset&&!data.comments.length)status.textContent="Ainda não há comentários.";
    for(const comment of data.comments){
      const row=element("li"),header=element("div"),date=element("time",dateFormat.format(new Date(comment.createdAt)));
      date.dateTime=comment.createdAt;
      header.append(avatarImage(comment.avatar),element("strong",comment.nickname),date);
      row.append(header,element("p",comment.body));
      if(comment.own){
        const remove=element("button","Excluir comentário");
        remove.type="button";
        remove.addEventListener("click",async()=>{
          if(!window.confirm("Excluir seu comentário?"))return;
          try{await request(endpoint,{operation:"delete",id:comment.id});await load(true);}
          catch{status.textContent="Não foi possível excluir o comentário.";}
        });
        row.append(remove);
      }
      list.append(row);
    }
    offset+=data.comments.length;more.hidden=!data.hasMore;
    }finally{
      if(version===generation){loading=false;more.disabled=false;}
    }
  }
  more.addEventListener("click",()=>void load(false).catch(()=>{status.textContent="Não foi possível carregar mais comentários.";}));
  form.addEventListener("submit",async event=>{
    event.preventDefault();send.disabled=true;
    try{
      await request(endpoint,{entry:entry.id,operation:"post",body:input.value});
      input.value="";status.textContent="Comentário publicado.";await load(true);
    }catch(error){
      const link=element("a","Definir meu apelido");link.href="/perfil";
      if(error.message==="NICKNAME_REQUIRED")status.replaceChildren("Defina um apelido para comentar. ",link);
      else status.textContent=error.message==="COMMENT_LIMIT"?"Aguarde um minuto para comentar novamente.":"Não foi possível publicar. Tente novamente.";
    }finally{send.disabled=false;}
  });
  void load(true).catch(()=>{if(!closed())section.hidden=true;});
}
