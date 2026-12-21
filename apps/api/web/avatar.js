const presets = [
  ["Pingo",0,0,1,0,1,"#59ae9e","#9fe1c5"],
  ["Amora",1,1,2,1,2,"#a05a9a","#e5a9ba"],
  ["Pedrinha",2,2,0,0,0,"#8895c2","#d0d4ea"],
  ["Dengo",3,3,1,0,3,"#eaa24e","#f3d993"],
  ["Nuvita",4,4,1,2,4,"#8bbdde","#dcecf3"],
  ["Chispa",5,5,3,0,1,"#e96b58","#ffd091"],
  ["Capim",0,6,0,2,0,"#7ab85d","#cee297"],
  ["Figo",1,0,3,3,2,"#a67bc5","#e9b6d8"],
  ["Bolin",2,1,2,4,4,"#efd279","#f6e6a5"],
  ["Orvalho",3,2,4,0,1,"#61adae","#a6dfdd"],
  ["Mimo",4,3,0,5,2,"#d17d8d","#f5c6c5"],
  ["Lume",5,4,3,6,1,"#e6a52e","#f4d273"],
  ["Pitanga",0,5,0,1,3,"#d67062","#f7a984"],
  ["Mirtilo",1,6,1,2,4,"#617bb0","#a6c0e8"],
  ["Tico",2,0,4,3,2,"#76a0bb","#b8d7df"],
  ["Floco",3,1,3,4,0,"#b8c9da","#edf2f8"],
  ["Pétala",4,2,2,5,1,"#e2a6bd","#f4d1da"],
  ["Tatuí",5,3,4,6,3,"#a46f61","#e3ab88"],
  ["Trevo",0,4,1,2,2,"#58a885","#9cdba9"],
  ["Jujuba",1,5,2,4,4,"#c169a6","#f1afd1"],
  ["Granito",2,6,3,5,0,"#71838b","#b5c6cd"],
  ["Maré",3,0,2,1,4,"#5691bb","#b1ddec"],
  ["Névoa",4,1,0,0,3,"#9e9cc5","#e2ddef"],
  ["Estalo",5,2,1,6,2,"#db7954","#f8c895"],
  ["Manjerico",0,3,4,2,1,"#5c9d6f","#b7d79a"],
  ["Dália",1,4,3,3,3,"#b26aa1","#e8b3c9"],
  ["Cedrinho",2,5,1,2,4,"#b0a36a","#e7daa5"],
  ["Garoa",3,6,0,4,2,"#6daac7","#c4e5ea"],
  ["Pompom",4,0,4,5,1,"#d09b75","#efd0a0"],
  ["Faísca",5,1,2,1,4,"#c77764","#f2bf93"],
];

const legacyColors=["#c68878","#b17575","#8766a8","#d48b5a","#c3a1d0","#92546b"];
const legacyAccents=["#aad1b1","#efae94","#aad5e8","#d7b9e3","#f0d68f","#a5d0bc","#e0bb99","#e8aac7"];
const neutralEyes="#29283b";
const cache=new Map();

export function mascotName(index){return presets[index]?.[0]??presets[0][0];}

export function featuresFor(avatar){
  if(avatar?.custom){
    const current=avatar.custom;
    if(typeof current.color==="string")return {...current};
    // Existing accounts keep their chosen silhouette and the closest palette.
    return {body:current.shape,eyes:[0,1,3,6][current.detail],mouth:1,hat:[0,1,3,4,2,5][current.hair],
      gradient:2,color:legacyColors[current.skin],accent:legacyAccents[current.shirt],eyeColor:neutralEyes};
  }
  const [,body,eyes,mouth,hat,gradient,color,accent]=presets[avatar?.preset]??presets[0];
  return {body,eyes,mouth,hat,gradient,color,accent,eyeColor:neutralEyes};
}

const rgb=hex=>[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16));
const clamp=(n,min=0,max=1)=>Math.min(max,Math.max(min,n));
const mix=(a,b,n)=>a.map((v,i)=>v+(b[i]-v)*n);
const light=rgb("#fff2d7"),shadow=rgb("#3a2848");

function build(features){
  const {body,eyes,mouth,hat,gradient,color,accent,eyeColor}=features;
  const primary=rgb(color),secondary=rgb(accent),ink=rgb(eyeColor);
  const lower=mix(primary,shadow,.27),trim=mix(secondary,shadow,.27);
  const parts=[];
  const part=(x,y,z,a,b,c,fill,options={})=>{
    const {power=2,angle=0,taper=0,coat=false,gloss=.12}=options;
    parts.push({x,y,z,a,b,c,fill,power,sin:Math.sin(angle),cos:Math.cos(angle),taper,coat,gloss});
  };
  const center=.018;
  const [width,height,power,taper]=[
    [.55,.61,2,-.27],[.56,.57,2.75,.09],[.57,.54,3.6,0],
    [.59,.56,2.25,.28],[.65,.47,2,0],[.48,.64,2.45,-.06],
  ][body];
  const peak=center+height;
  for(const side of [-1,1]){
    part(side*.34,-.66,.08,.17,.127,.195,lower,{angle:side*.10});
    part(side*(width-.012),-.14,.06,.154,.215,.143,primary,{angle:side*.37,coat:true});
  }
  if(body===1){
    part(-.34,.51,-.08,.17,.25,.18,primary,{angle:.43,coat:true});
    part(.31,.53,-.12,.159,.235,.17,primary,{angle:-.40,coat:true});
  }
  if(body===4){
    for(const side of [-1,1])part(side*.38,.33,-.07,.22,.205,.21,primary,{coat:true});
  }
  if(body===5){
    part(.35,-.32,-.23,.35,.15,.18,lower,{angle:.5});
    part(.64,-.161,-.21,.12,.145,.14,secondary,{angle:-.52});
  }
  part(0,center,0,width,height,.45,primary,{power,taper,coat:true});
  if(body===0)part(.075,-.29,.335,.295,.20,.084,mix(primary,secondary,.29),{gloss:.08});
  if(body===3){
    part(-.28,-.39,.282,.25,.115,.112,secondary,{angle:.18});
    part(.18,-.44,.285,.232,.107,.112,secondary,{angle:-.20});
  }
  if(body===4)part(-.37,.12,.305,.205,.107,.07,mix(primary,secondary,.17),{angle:.42});
  if(body===5){
    for(const [x,y] of [[-.30,.30],[-.26,.39],[.24,.36]])
      part(x,y,.25,.046,.055,.085,mix(primary,secondary,.7));
  }

  const cream=rgb("#fff3d9"),blush=mix(primary,rgb("#ffa099"),.54);
  const eyeY=.119,spacing=body===4?.218:.202;
  const mark=(x,y,rh,rv,fill=ink,z=.441)=>part(x,y,z,rh,rv,.020,fill,{gloss:.14});
  const stroke=(x1,y1,x2,y2,thickness,fill=ink,z=.442)=>{
    const dx=x2-x1,dy=y2-y1;
    part((x1+x2)/2,(y1+y2)/2,z,Math.hypot(dx,dy)/2+thickness,thickness,.021,fill,{angle:Math.atan2(dy,dx)});
  };
  for(const side of [-1,1]){
    const x=side*spacing;
    part(side*(spacing+.112),-.081,.336,.075,.041,.041,blush,{angle:side*.2,gloss:.08});
    if(eyes===2||eyes===3){
      const slope=eyes===2?1:-1;
      stroke(x-.075,eyeY-.042*slope,x,eyeY+.039*slope,.023);
      stroke(x,eyeY+.039*slope,x+.075,eyeY-.042*slope,.023);
    }else if(eyes===5){
      for(let i=0;i<5;i++){
        const angle=Math.PI/2+i*2*Math.PI/5;
        const starY=eyeY+.009;
        stroke(x,starY,x+Math.cos(angle)*.069,starY+Math.sin(angle)*.069,.022);
      }
    }else{
      const blink=eyes===4&&side===1;
      const [a,b]=eyes===1?[.061,.089]:eyes===6?[.077,.041]:[.049,.065];
      if(blink){
        stroke(x-.054,eyeY-.009,x+.052,eyeY+.007,.021);
      }else{
        if(eyes===6)mark(x,eyeY,a,b+.018,cream,.428);
        mark(x,eyeY,eyes===6?.039:a,b);
        mark(x-.016,eyeY+.022,eyes===1?.019:.013,eyes===1?.020:.015,cream,.462);
        if(eyes===1)mark(x+.020,eyeY-.020,.010,.010,cream,.461);
      }
    }
  }
  if(mouth===1){
    stroke(-.057,-.092,-.019,-.120,.018);
    stroke(-.019,-.120,.022,-.120,.018);
    stroke(.022,-.120,.057,-.092,.018);
  }else if(mouth===2){
    mark(0,-.121,.076,.041);
    mark(.008,-.143,.042,.014,rgb("#eb9a9c"),.459);
  }else if(mouth===3){
    mark(0,-.121,.040,.045);
  }else if(mouth===4){
    stroke(-.081,-.108,-.041,-.135,.016);
    stroke(-.041,-.135,0,-.108,.016);
    stroke(0,-.108,.039,-.135,.016);
    stroke(.039,-.135,.081,-.108,.016);
  }
  if(hat===1){
    part(.14,peak-.03,.035,.39,.18,.31,secondary,{angle:-.20});
    part(-.09,peak-.14,.285,.34,.055,.21,trim,{angle:.11});
    part(.13,peak+.112,.075,.054,.036,.06,cream);
  }else if(hat===2){
    part(.05,peak+.045,-.015,.054,.17,.07,rgb("#5b8465"),{angle:-.27});
    part(-.067,peak+.135,.03,.145,.054,.092,rgb("#6da77a"),{angle:-.40});
    part(.161,peak+.17,.027,.157,.050,.091,rgb("#9dc686"),{angle:.42});
  }else if(hat===3){
    part(-.054,peak-.027,.005,.33,.222,.25,secondary,{angle:.21});
    part(-.256,peak+.113,.025,.155,.145,.158,secondary,{angle:.22});
    part(-.364,peak+.191,.035,.067,.063,.069,trim);
    part(0,peak-.14,.18,.35,.051,.19,trim,{angle:.04});
  }else if(hat===4){
    part(0,peak-.103,.075,.42,.072,.265,cream,{angle:.06});
    part(-.01,peak+.015,.042,.40,.16,.266,secondary,{angle:.07});
    for(const [x,y,z,a] of [[-.22,.020,.240,.058],[0,.082,.251,.069],[.22,-.010,.231,.052]])
      part(x,peak+y,z,a,a*.7,.037,cream);
  }else if(hat===5){
    part(-.02,peak-.027,.068,.33,.184,.263,secondary,{angle:.18});
    part(-.009,peak-.132,.217,.34,.062,.135,trim,{angle:.07,power:2.85});
    part(-.124,peak+.166,.085,.092,.095,.09,cream);
  }else if(hat===6){
    for(const side of [-1,1]){
      part(side*.28,peak+.03,.007,.041,.122,.04,lower,{angle:side*.24});
      part(side*.311,peak+.139,.017,.088,.081,.09,secondary);
    }
  }
  return {parts,primary,secondary,gradient};
}

function surface(part,x,y){
  const dx=x-part.x,dy=y-part.y;
  const localY=part.sin*-dx+part.cos*dy;
  const v=localY/part.b;
  if(Math.abs(v)>=1)return null;
  const a=part.a*(1+v*part.taper);
  const u=(part.cos*dx+part.sin*dy)/a;
  if(Math.abs(u)>=1)return null;
  const p=part.power;
  const inside=p===2?1-u*u-v*v:1-Math.abs(u)**p-Math.abs(v)**p;
  if(inside<=0)return null;
  const w=p===2?Math.sqrt(inside):inside**(1/p);
  return {u,v,w,a,z:part.z+part.c*w};
}

function colorAt(model,part,x,y){
  if(!part.coat||!model.gradient)return part.fill;
  const t= model.gradient===1?(y+.61)/1.23:
    model.gradient===2?(x+y+1.07)/2.14:
    model.gradient===3?(x+.59)/1.18:1-Math.hypot(x+.23,y-.28)/1.07;
  return mix(model.primary,model.secondary,clamp(t));
}

function renderAvatar(features){
  const size=112;
  const canvas=document.createElement("canvas");
  canvas.width=canvas.height=size;
  const context=canvas.getContext("2d");
  const result=context.createImageData(size,size);
  const model=build(features);
  const paper=mix(rgb("#fff8ef"),model.secondary,.18);
  for(let row=0;row<size;row++)for(let col=0;col<size;col++){
    const x=(col+.5)/size*2-1;
    const screenY=1-(row+.5)/size*2;
    const y=screenY*1.10+.015;
    let front=null,maximum=-Infinity;
    for(const part of model.parts){
      const hit=surface(part,x,y);
      if(hit&&hit.z>maximum){maximum=hit.z;front={part,hit};}
    }
    let fill;
    if(front){
      const {part,hit}=front;
      const exponent=part.power-1;
      const du=Math.sign(hit.u)*Math.abs(hit.u)**exponent/hit.a;
      const dv=Math.sign(hit.v)*Math.abs(hit.v)**exponent/part.b-du*hit.u*part.a*part.taper/part.b;
      const dx=part.cos*du-part.sin*dv;
      const dy=part.sin*du+part.cos*dv;
      const dz=hit.w**exponent/part.c;
      const length=Math.hypot(dx,dy,dz);
      const diffuse=clamp((-.46*dx+.61*dy+.66*dz)/length);
      const reflected=clamp((.72*dx-.33*dy+.46*dz)/length);
      const shine=part.gloss*clamp((-.29*dx+.40*dy+.87*dz)/length)**17;
      const contact=clamp((y+.76)/.32);
      fill=mix(colorAt(model,part,x,y),shadow,.30*(1-diffuse)+.11*(1-contact));
      fill=mix(fill,light,.14*diffuse+.085*reflected+shine);
    }else{
      const vignette=clamp(Math.hypot(x+.16,screenY-.26));
      const ground=Math.exp(-4.2*(x-.05)**2-95*(y+.748)**2);
      fill=mix(paper,shadow,.06*vignette+.18*ground);
    }
    const offset=(row*size+col)*4;
    for(let i=0;i<3;i++)result.data[offset+i]=fill[i];
    result.data[offset+3]=255;
  }
  context.putImageData(result,0,0);
  return canvas;
}

export function avatarImage(avatar,label=""){
  const features=featuresFor(avatar),key=JSON.stringify(features);
  if(!cache.has(key)){
    if(cache.size>=80)cache.delete(cache.keys().next().value);
    cache.set(key,renderAvatar(features));
  }
  const picture=cache.get(key),canvas=document.createElement("canvas");
  canvas.width=picture.width;
  canvas.height=picture.height;
  canvas.className="avatar-figure";
  if(label){canvas.setAttribute("role","img");canvas.setAttribute("aria-label",label);}
  else canvas.setAttribute("aria-hidden","true");
  canvas.getContext("2d").drawImage(picture,0,0);
  return canvas;
}
