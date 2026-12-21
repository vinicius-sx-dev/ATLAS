import {avatarImage,featuresFor,mascotName} from "./avatar.js";

const el=id=>document.getElementById(id);
const format=new Intl.NumberFormat("pt-BR");
const photoUrl=nickname=>"/api/v1/profile-photo"+(nickname?"?"+new URLSearchParams({nickname}):"");

async function request(path,fields){
  const response=await fetch(path,fields?{method:"POST",body:new URLSearchParams(fields)}:{});
  const data=await response.json();
  if(!response.ok)throw Object.assign(new Error(data.error),{status:response.status});
  return data;
}

async function ranking(){
  try{
    const {students}=await request("/api/v1/leaderboard");
    for(const student of students){
      const row=document.createElement("li"),name=document.createElement("strong");
      name.textContent=student.nickname;
      row.append(avatarImage(student.avatar),name);
      if(student.hasPhoto){
        const photo=new Image(38,38);
        photo.src=photoUrl(student.nickname);
        photo.alt="Foto de "+student.nickname;
        photo.addEventListener("error",()=>photo.remove(),{once:true});
        row.append(photo);
      }
      el("ranking-list").append(row);
    }
    if(!students.length)el("ranking-status").textContent="Nenhum estudante com pontos optou por participar ainda.";
  }catch{
    el("ranking-status").textContent="Não foi possível carregar a classificação. Recarregue a página para tentar novamente.";
  }
}

async function photoPixels(file){
  const bitmap=await createImageBitmap(file);
  const canvas=document.createElement("canvas");
  canvas.width=canvas.height=96;
  const context=canvas.getContext("2d");
  try{
    const side=Math.min(bitmap.width,bitmap.height);
    context.fillStyle="#f6f3eb";
    context.fillRect(0,0,96,96);
    context.drawImage(bitmap,(bitmap.width-side)/2,(bitmap.height-side)/2,side,side,0,0,96,96);
    const {data}=context.getImageData(0,0,96,96),rgb=new Uint8Array(96*96*3);
    for(let i=0,j=0;i<data.length;i+=4){rgb[j++]=data[i];rgb[j++]=data[i+1];rgb[j++]=data[i+2];}
    return btoa(String.fromCharCode(...rgb));
  }finally{bitmap.close();}
}

const avatarStyles={
  body:["Corpo",["Gota","Brotinho","Quadradinho","Guizo","Nuvem","Cometa"]],
  eyes:["Olhos",["Redondos","Brilhantes","Sorridentes","Desconfiados","Piscadela","Estrelas","Sonolentos"]],
  mouth:["Boca",["Sem boca","Sorriso","Risada","Surpresa","Biquinho"]],
  hat:["Chapéu",["Sem chapéu","Boné","Broto","Chapéu de mago","Cogumelo","Gorro","Antenas"]],
  gradient:["Degradê",["Sem degradê","Vertical","Diagonal","Horizontal","Radial"]],
};

const avatarColors={color:"Cor do corpo",accent:"Cor do degradê e acessórios",eyeColor:"Cor dos olhos"};

async function profile(){
  const form=el("identity-form"),dialog=el("avatar-dialog"),presets=el("avatar-presets"),builder=el("avatar-builder");
  let avatar={preset:0},custom=featuresFor(avatar),hasPhoto=false,removePhoto=false,previewUrl=null;
  let presetCount=0,previewFrame=0;
  const preview=()=>el("avatar-preview").replaceChildren(avatarImage({custom},"Prévia do avatar"));
  function queuePreview(){
    if(previewFrame)return;
    previewFrame=requestAnimationFrame(()=>{
      previewFrame=0;
      if(dialog.open&&!builder.hidden)preview();
    });
  }
  const status=message=>{el("identity-status").textContent=message;};
  const paint=()=>el("current-avatar").replaceChildren(avatarImage(avatar,"Meu avatar"));
  function paintPhoto(url){
    const img=el("self-photo");
    if(url)img.src=url;
    else img.removeAttribute("src");
    img.hidden=!url;
    el("remove-photo").hidden=!url;
    form.elements.showPhoto.disabled=!url;
    if(!url)form.elements.showPhoto.checked=false;
  }
  function loadState(data){
    const {profile:identity,points}=data;
    if(identity){
      avatar=identity.avatar;
      form.elements.nickname.value=identity.nickname;
      form.elements.leaderboardOptIn.checked=identity.leaderboardOptIn;
      form.elements.showPhoto.checked=identity.showPhoto;
    }
    hasPhoto=!!identity?.hasPhoto;
    paintPhoto(hasPhoto?photoUrl()+"?v="+Date.now():null);
    paint();
    el("points-total").textContent=format.format(points.total);
    const items=[["Atividades",points.activity],["Tempo verificado",points.studyTime],["Consistência",points.consistency]];
    el("points-breakdown").replaceChildren(...items.map(([label,amount])=>{
      const row=document.createElement("div"),dt=document.createElement("dt"),dd=document.createElement("dd");
      dt.textContent=label;dd.textContent=format.format(amount);
      row.append(dt,dd);return row;
    }));
  }

  try{
    const data=await request("/api/v1/student-profile");
    loadState(data);
    el("student-profile").hidden=false;
    presetCount=data.avatarPresetCount;
    for(const [key,count] of Object.entries(data.avatarOptions)){
      const [title,names]=avatarStyles[key];
      const field=document.createElement("div"),label=document.createElement("label"),select=document.createElement("select");
      label.textContent=title;
      select.name=key;
      select.id="avatar-"+key;
      label.htmlFor=select.id;
      for(let i=0;i<count;i++)select.append(new Option(names[i],i));
      select.addEventListener("change",()=>{
        custom[key]=Number(select.value);
        queuePreview();
      });
      field.append(label,select);
      el("avatar-options").append(field);
    }
    for(const [key,title] of Object.entries(avatarColors)){
      const field=document.createElement("div"),label=document.createElement("label"),input=document.createElement("input");
      input.type="color";
      input.id="avatar-"+key;
      input.name=key;
      label.textContent=title;
      label.htmlFor=input.id;
      input.addEventListener("input",()=>{
        custom[key]=input.value;
        queuePreview();
      });
      field.append(label,input);
      el("avatar-colors").append(field);
    }
  }catch(error){
    if(error.status!==403)el("participation-status").textContent="Não foi possível carregar o perfil.";
    return;
  }

  el("choose-avatar").addEventListener("click",()=>{
    el("avatar-dialog-title").textContent="Escolher avatar";
    presets.hidden=false;builder.hidden=true;
    if(!presets.childElementCount){
      for(let index=0;index<presetCount;index++){
        const button=document.createElement("button"),name=document.createElement("span");
        button.type="button";
        name.textContent=mascotName(index);
        button.append(avatarImage({preset:index}),name);
        button.addEventListener("click",()=>{avatar={preset:index};paint();dialog.close();});
        presets.append(button);
      }
    }
    [...presets.children].forEach((button,i)=>button.setAttribute("aria-pressed",String(avatar.preset===i)));
    dialog.showModal();
  });
  el("custom-avatar").addEventListener("click",()=>{
    el("avatar-dialog-title").textContent="Criar avatar";
    presets.hidden=true;builder.hidden=false;
    custom=featuresFor(avatar);
    for(const control of builder.querySelectorAll("select,input[type=color]"))control.value=String(custom[control.name]);
    preview();
    dialog.showModal();
  });
  el("use-custom").addEventListener("click",()=>{
    avatar={custom:{...custom}};paint();dialog.close();
  });
  el("choose-photo").addEventListener("click",()=>el("photo").click());
  el("photo").addEventListener("change",()=>{
    const file=el("photo").files[0];
    if(previewUrl)URL.revokeObjectURL(previewUrl);
    previewUrl=null;
    if(file&&(["image/jpeg","image/png","image/webp"].includes(file.type))&&file.size<=10_000_000){
      previewUrl=URL.createObjectURL(file);
      removePhoto=false;
      paintPhoto(previewUrl);
      el("photo-name").textContent=file.name;
      status("");
    }else{
      el("photo").value="";
      el("photo-name").textContent="";
      paintPhoto(hasPhoto&&!removePhoto?photoUrl():null);
      if(file)status("Escolha uma imagem JPG, PNG ou WebP de até 10 MB.");
    }
  });
  el("remove-photo").addEventListener("click",()=>{
    if(previewUrl)URL.revokeObjectURL(previewUrl);
    previewUrl=null;removePhoto=true;el("photo").value="";el("photo-name").textContent="";paintPhoto(null);
  });
  form.addEventListener("submit",async event=>{
    event.preventDefault();
    const save=form.querySelector('button[type="submit"]');
    save.disabled=true;
    const file=el("photo").files[0];
    try{
      const fields={nickname:form.elements.nickname.value,avatar:JSON.stringify(avatar),
        leaderboardOptIn:form.elements.leaderboardOptIn.checked,showPhoto:form.elements.showPhoto.checked,
        removePhoto,photo:file?await photoPixels(file):""};
      const data=await request("/api/v1/student-profile",fields);
      if(previewUrl)URL.revokeObjectURL(previewUrl);
      previewUrl=null;removePhoto=false;el("photo").value="";el("photo-name").textContent="";
      loadState(data);status("Perfil salvo.");
    }catch(error){
      status(error.message==="NICKNAME_TAKEN"?"Esse apelido já está em uso.":"Não foi possível salvar. Confira o apelido e a imagem.");
    }finally{save.disabled=false;}
  });
}

if(el("ranking-list"))void ranking();
if(el("student-profile"))void profile();
