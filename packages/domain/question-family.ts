type QuestionIdentity={id:string;family:string;prompt:string};

export function normalizePrompt(text:string){
 return text.normalize("NFKC").toLocaleLowerCase("pt-BR").replace(/\s+/g," ").trim();
}
export function distinctGroups<T extends QuestionIdentity>(items:T[]){
 const parent=items.map((_,i)=>i);
 const root=(i:number):number=>{while(parent[i]!==i){parent[i]=parent[parent[i]];i=parent[i];}return i;};
 const merge=(a:number,b:number)=>{parent[root(a)]=root(b);};
 const seenFamily=new Map<string,number>(),seenPrompt=new Map<string,number>(),variants=new Map<string,string[]>();
 const duplicates:string[][]=[];
 items.forEach((item,i)=>{
  const prompt=normalizePrompt(item.prompt),previous=seenPrompt.get(prompt),family=seenFamily.get(item.family);
  if(previous!==undefined){merge(previous,i);duplicates.push([items[previous].id,item.id]);}else seenPrompt.set(prompt,i);
  if(family!==undefined)merge(family,i);else seenFamily.set(item.family,i);
  const structure=prompt.replace(/\d+(?:[.,]\d+)*/g,"#");
  const bucket=variants.get(structure)??[];bucket.push(item.id);variants.set(structure,bucket);
 });
 const groups=new Map<number,T[]>();items.forEach((item,i)=>{const key=root(i),g=groups.get(key)??[];g.push(item);groups.set(key,g);});
 return {groups:[...groups.values()],duplicates,possibleNumericVariants:[...variants.values()].filter(ids=>ids.length>1)};
}
