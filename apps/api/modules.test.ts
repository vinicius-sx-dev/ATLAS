import {test} from "node:test";
import assert from "node:assert/strict";
import {randomUUID} from "node:crypto";
import {Pool} from "pg";
import {draftDiagnosticItem,publishDiagnosticItem} from "./diagnostics.ts";
import {learningOperation} from "./learning.ts";
import {draftMatrix,matrixAction} from "./matrix-editorial.ts";
import {createGoal} from "./goals.ts";

const connectionString=process.env.ATLAS_TEST_DATABASE_URL;
test("cross-module gate requires all selected skills of prerequisite module", {skip:!connectionString},async()=>{
 const pool=new Pool({connectionString});
 const [editor,reviewer,user]=Array.from({length:3},()=>randomUUID()),ids=Array.from({length:3},()=>randomUUID()),edition=randomUUID();
 let matrix:string|undefined,source:string|undefined;
 const now=new Date("2030-01-01T00:00:00Z");
 try{
  await pool.query("INSERT INTO atlas_user(id,email,password_hash,verified_at,role) SELECT id,id::text||'@example.test','fixture',now(),role FROM unnest($1::uuid[],$2::text[]) t(id,role)",[[editor,reviewer,user],["editor","reviewer","student"]]);
  await pool.query("INSERT INTO curriculum_skill(id,code,subject,title) SELECT id,id::text,'Matemática',title FROM unnest($1::uuid[],$2::text[]) t(id,title)",[ids,["Fundamento","Base complementar","Aplicação"]]);
  const definition={objective:"Módulos fixture",edition,phase:"Teste",source:{url:"https://example.test",title:"Fixture",publisher:"Fixture",edition,rights:"Fixture"},skills:[
   {id:ids[0],locator:"fixture",moduleLabel:"Base",prerequisites:[]},
   {id:ids[1],locator:"fixture",moduleLabel:"Base",prerequisites:[]},
   {id:ids[2],locator:"fixture",moduleLabel:"Aplicação",prerequisites:[ids[0]]}]};
  // A skill DAG can be acyclic but grouping its nodes can introduce a module cycle.
  await assert.rejects(draftMatrix(pool,{id:editor,role:"editor"},{...definition,skills:[...definition.skills.slice(0,1),{...definition.skills[1],prerequisites:[ids[2]]},definition.skills[2]]}),/MODULE_CYCLE/);
  matrix=(await draftMatrix(pool,{id:editor,role:"editor"},definition)).id;
  source=(await pool.query("SELECT source_id FROM curriculum_matrix WHERE id=$1",[matrix])).rows[0].source_id;
  await matrixAction(pool,{id:editor,role:"editor"},matrix,"submit");await matrixAction(pool,{id:reviewer,role:"reviewer"},matrix,"publish");
  await assert.rejects(pool.query("UPDATE curriculum_matrix_skill SET module_label='Alterado' WHERE matrix_id=$1",[matrix]),/immutable/);
  const goal=(await createGoal(pool,user,{matrixId:matrix!,targetDate:"2031-01-01",skillIds:ids})).id;
  for(const skill of ids.slice(0,2))for(const purpose of ["practice","module_check"])for(let i=0;i<8;i++){
   const item=await draftDiagnosticItem(pool,{id:editor,role:"editor"},{skill,purpose,family:skill+"-"+purpose.replace("_","-")+"-"+i,dimension:i<6?"application":"transfer",difficulty:i<6?i%3+1:3,prompt:"Fixture "+i,options:["A","B","C","D"],correct:0,seconds:60,solution:"Fixture de teste: alternativa A é a esperada.",source:"https://example.test",rights:"Fixture"});
   await publishDiagnosticItem(pool,{id:reviewer,role:"reviewer"},item.id);
  }
  const read=()=>learningOperation(pool,user,{goal,operation:"read"},now);
  const target=async()=>(await read()).modules.find(s=>s.id===ids[2])!;
  assert.deepEqual(new Set((await target()).blocked),new Set(ids.slice(0,2)));
  async function pass(skill:string){
   for(const kind of ["practice","module_check"] as const){
    let state=await learningOperation(pool,user,{goal,operation:"start",skill,kind},now);
    for(let i=1;i<=8;i++){const a=state.assessment!;state=await learningOperation(pool,user,{goal,operation:"answer",id:a.id,revision:a.revision,position:i,choice:0},now);}
    assert.equal(state.latest?.status,"passed");
   }
  }
  await pass(ids[0]);assert.deepEqual((await target()).blocked,[ids[1]]);
  await assert.rejects(learningOperation(pool,user,{goal,operation:"start",skill:ids[2],kind:"practice"},now),/EVIDENCE_OR_PREREQUISITE_GATE/);
  await pass(ids[1]);assert.equal((await target()).canPractice,true);
  const groups=(await read()).groups;assert.deepEqual(groups.map(g=>[g.title,g.approvedSkills,g.mastered]),[["Base",2,true],["Aplicação",0,false]]);
 }finally{
  await pool.query("DELETE FROM student_goal WHERE user_id=$1",[user]);
  await pool.query("DELETE FROM atlas_user WHERE id=$1",[user]);
  await pool.query("DELETE FROM diagnostic_item WHERE skill_id=ANY($1::uuid[])",[ids]);
  if(matrix){await pool.query("DELETE FROM curriculum_prerequisite WHERE matrix_id=$1",[matrix]);await pool.query("DELETE FROM curriculum_matrix_skill WHERE matrix_id=$1",[matrix]);await pool.query("DELETE FROM curriculum_matrix_editorial WHERE matrix_id=$1",[matrix]);await pool.query("DELETE FROM curriculum_matrix WHERE id=$1",[matrix]);}
  if(source)await pool.query("DELETE FROM curriculum_source WHERE id=$1",[source]);
  await pool.query("DELETE FROM curriculum_skill WHERE id=ANY($1::uuid[])",[ids]);
  await pool.query("DELETE FROM atlas_user WHERE id=ANY($1::uuid[])",[[editor,reviewer]]);
  await pool.end();
 }
});
