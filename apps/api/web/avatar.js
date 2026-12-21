// Original Atlas figures. Each part is an ellipsoid lit in object space.
const skin=["#e9a680","#b9714b","#8b5137","#d59362","#f0c09b","#6e4233"];
const hair=["#38281f","#6c4129","#2f282b","#aa512e","#634e3d","#b17d43"];
const shirts=["#648870","#b4513e","#6689a1","#a384ae","#c09c52","#546c69","#826440","#ad6b76"];
const backgrounds=["#e4e7d5","#efdbb8","#d9e4e5","#e7daeb","#ece2c1","#dfe7df","#eee4d5","#ebdce3"];
const rgb=hex=>[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16));
const cached=new Map();

export function featuresFor(avatar){
  if(avatar?.custom)return {...avatar.custom};
  const i=avatar?.preset??0;
  return {shape:i%3,skin:(i*5+Math.floor(i/5))%6,hair:Math.floor(i/5),shirt:(i*3+Math.floor(i/5))%8,detail:i%4};
}

function figure(features){
  const {shape,skin:tone,hair:style,shirt,detail}=features;
  const parts=[];
  const part=(x,y,z,a,b,c,color,sheen=.12)=>parts.push({x,y,z,a,b,c,color:rgb(color),sheen});
  const headWidth=[.39,.42,.365][shape],headHeight=[.44,.40,.48][shape];
  const complexion=skin[tone],locks=hair[style];
  part(0,-.70,-.12,.58,.33,.38,shirts[shirt]);
  part(0,-.44,.02,.17,.27,.17,complexion);
  part(0,-.60,.21,.22,.095,.16,shirts[shirt]);
  for(const side of [-1,1])part(side*.38,-.02,-.000,.103,.125,.12,complexion);
  part(0,.05,0,headWidth,headHeight,.355,complexion,.16);
  part(0,.29,-.14,.424,.33,.37,locks);
  if(style===0){
    for(const [x,y,z,r] of [[-.23,.43,.12,.18],[-.10,.54,.04,.21],[.08,.51,.05,.20],[.24,.42,.05,.16]])
      part(x,y,z,r,r,.23,locks);
  }else if(style===1){
    part(-.13,.42,.20,.32,.165,.225,locks);
    part(.22,.39,.08,.205,.20,.25,locks);
    part(-.34,.15,.05,.095,.25,.18,locks);
  }else if(style===2){
    part(0,.425,.03,.397,.123,.285,locks);
    part(.22,.50,.01,.25,.13,.21,locks);
  }else if(style===3){
    part(.22,.58,-.18,.21,.21,.23,locks);
    part(-.14,.40,.12,.29,.16,.23,locks);
    part(.21,.34,.12,.18,.19,.19,locks);
  }else if(style===4){
    for(const side of [-1,1]){
      part(side*.34,.08,-.12,.145,.39,.20,locks);
      part(side*.34,-.23,-.19,.13,.23,.22,locks);
    }
    part(0,.38,.08,.405,.16,.27,locks);
    part(.06,.52,.00,.29,.11,.19,locks);
  }else{
    part(.07,.46,-.01,.42,.18,.26,locks);
    part(.24,.56,.05,.24,.15,.19,locks);
    part(.37,.26,.03,.105,.22,.175,locks);
  }
  for(const side of [-1,1]){
    part(side*.15,.075,.335,.037,.047,.032,"#30272a");
    part(side*.15-.009,.092,.363,.011,.013,.01,"#fdf7ed");
    if(detail===1)part(side*.387,-.112,.093,.040,.041,.029,"#dcc18c",.38);
    if(detail===2)for(const [dx,dy] of [[0,0],[.038,.02],[.07,-.007]])
      part(side*(.17+dx),-.072+dy,.32-dx*.33,.012,.011,.012,"#85503b");
    if(detail===3){
      for(let i=0;i<14;i++){
        const angle=i*Math.PI/7;
        part(side*.15+Math.cos(angle)*.095,.075+Math.sin(angle)*.075,.35,.021,.021,.022,"#635348");
      }
    }
  }
  if(detail===3)part(0,.096,.366,.067,.014,.018,"#635348");
  part(0,-.012,.343,.070,.075,.065,complexion,.14);
  part(0,-.16,.315,.081,.021,.035,"#843f39");
  part(0,-.148,.33,.054,.012,.025,complexion);
  return parts;
}

function renderAvatar(features){
  const size=80,canvas=document.createElement("canvas");
  canvas.width=canvas.height=size;
  const context=canvas.getContext("2d");
  const image=context.createImageData(size,size);
  const parts=figure(features),base=rgb(backgrounds[features.shirt]);
  for(let row=0;row<size;row++)for(let col=0;col<size;col++){
    const x=(col+.5)/size*2-1,y=1-(row+.5)/size*2;
    let front=null,depth=-Infinity;
    for(const part of parts){
      const nx=(x-part.x)/part.a, ny=(y-part.y)/part.b;
      if(nx*nx+ny*ny>=1)continue;
      const nz=Math.sqrt(1-nx*nx-ny*ny), z=part.z+part.c*nz;
      if(z>depth){depth=z;front={part,nx,ny,nz};}
    }
    const offset=(row*size+col)*4;
    if(front){
      const {part,nx,ny,nz}=front;
      const px=nx/part.a,py=ny/part.b,pz=nz/part.c,len=Math.hypot(px,py,pz);
      const lambert=Math.max(0,(-.38*px+.53*py+.75*pz)/len);
      const bounce=Math.max(0,(.65*px+.28*pz)/len)*.10;
      const spec=part.sheen*Math.max(0,(-.25*px+.31*py+.917*pz)/len)**20;
      const light=.56+.50*lambert+bounce;
      for(let i=0;i<3;i++)image.data[offset+i]=part.color[i]*light+255*spec;
    }else{
      const warmth=.94+.09*(1-Math.min(1,Math.hypot(x+.35,y-.4)));
      const softShade=17*Math.exp(-5*(x-.10)**2-23*(y+.72)**2);
      for(let i=0;i<3;i++)image.data[offset+i]=base[i]*warmth-softShade;
    }
    image.data[offset+3]=255;
  }
  context.putImageData(image,0,0);
  return canvas;
}

export function avatarImage(avatar,label=""){
  const features=featuresFor(avatar),key=JSON.stringify(features),canvas=document.createElement("canvas");
  if(!cached.has(key)){
    if(cached.size>=80)cached.delete(cached.keys().next().value);
    cached.set(key,renderAvatar(features));
  }
  canvas.width=canvas.height=80;
  canvas.className="avatar-figure";
  if(label){ canvas.setAttribute("role","img");canvas.setAttribute("aria-label",label); }
  else canvas.setAttribute("aria-hidden","true");
  canvas.getContext("2d").drawImage(cached.get(key),0,0);
  return canvas;
}
