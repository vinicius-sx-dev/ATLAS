import assert from "node:assert/strict";
import {randomUUID} from "node:crypto";
import {test} from "node:test";
import {Pool} from "pg";
import {evidenceProfile} from "./evidence.ts";
import {recordReview} from "./flashcard-reviews.ts";
import {draftDiagnosticItem,publishDiagnosticItem,diagnosticOperation} from "./diagnostics.ts";

const connectionString=process.env.ATLAS_TEST_DATABASE_URL;
test("real evidence ledger matches source observations, isolates users and preserves unknowns", {skip:!connectionString},async()=>{
 const pool=new Pool({connectionString}),ids=Array.from({length:4},()=>randomUUID()),[editor,reviewer,user,other]=ids;
 const source=randomUUID(),matrix=randomUUID(),skills=[randomUUID(),randomUUID()],card=randomUUID();
 try{
  await pool.query("INSERT INTO atlas_user(id,email,password_hash,verified_at,role) SELECT id,id::text||'@example.test','fixture only',now(),role FROM unnest($1::uuid[],$2::text[]) t(id,role)",[ids,["editor","reviewer","student","student"]]);
  await pool.query("INSERT INTO curriculum_source(id,url,title,publisher,consulted_on,edition_label,rights_note) VALUES($1,'https://example.test','Fixture','Fixture',current_date,$1::uuid::text,'Fixture')",[source]);
  await pool.query("INSERT INTO curriculum_matrix(id,objective,edition,phase,version,source_id,published_at) VALUES($1,'Ledger fixture',$1::uuid::text,'test',1,$2,now())",[matrix,source]);
  await pool.query("INSERT INTO curriculum_skill(id,code,subject,title) SELECT id,id::text,'Matemática',title FROM unnest($1::uuid[],$2::text[]) t(id,title)",[skills,["Observed","Unknown"]]);
  await pool.query("INSERT INTO curriculum_matrix_skill(matrix_id,skill_id,source_locator) SELECT $1,id,'fixture' FROM unnest($2::uuid[]) id",[matrix,skills]);
  const goal=(await pool.query("INSERT INTO student_goal(user_id,matrix_id,target_date) VALUES($1,$2,'2031-01-01') RETURNING id",[user,matrix])).rows[0].id;
  await pool.query("INSERT INTO student_goal_skill(goal_id,matrix_id,skill_id) SELECT $1,$2,id FROM unnest($3::uuid[]) id",[goal,matrix,skills]);
  await pool.query("INSERT INTO flashcard(id,skill_id,source_id,prompt,answer,published_at) VALUES($1,$2,$3,'Fixture','Answer',now())",[card,skills[0],source]);
  const requestId=randomUUID();
  await recordReview(pool,user,{flashcardId:card,requestId,rating:"good"});
  await recordReview(pool,user,{flashcardId:card,requestId,rating:"good"});
  const item=await draftDiagnosticItem(pool,{id:editor,role:"editor"},{skill:skills[0],family:randomUUID(),prompt:"Fixture",options:["A","B","C","D"],correct:0,difficulty:2,seconds:60,source:"https://example.test",rights:"Fixture"});
  await publishDiagnosticItem(pool,{id:reviewer,role:"reviewer"},item.id);
  const now=new Date("2030-01-02T12:00:00Z");
  const session=await diagnosticOperation(pool,user,{goal,operation:"start"},now);
  await diagnosticOperation(pool,user,{goal,operation:"answer",revision:session.session!.revision,response:session.current.id,choice:1},now);
  const {rows}=await pool.query("SELECT source_kind,score::float8,memory_rating FROM learning_evidence_event WHERE user_id=$1 ORDER BY source_kind",[user]);
  assert.deepEqual(rows,[{source_kind:"diagnostic",score:0,memory_rating:null},{source_kind:"fsrs",score:null,memory_rating:"good"}]);
  const missing=await pool.query("SELECT * FROM source_learning_evidence WHERE user_id=$1 EXCEPT SELECT user_id,skill_id,source_kind,source_key,source_version,family,context,score,memory_rating,independent,human_reviewed,difficulty,occurred_at FROM learning_evidence_event WHERE user_id=$1",[user]);
  assert.equal(missing.rowCount,0);
  await assert.rejects(pool.query("UPDATE learning_evidence_event SET score=1 WHERE user_id=$1",[user]),/append-only/);
  const profile=await evidenceProfile(pool,user,goal);
  const observed=profile.skills.find(s=>s.id===skills[0])!,unknown=profile.skills.find(s=>s.id===skills[1])!;
  assert.equal(observed.objective,1);assert.equal(observed.correct,0);assert.equal(observed.memory,1);assert.ok(observed.estimatedMastery!==null&&observed.estimatedMastery<0.5);
  assert.equal(unknown.estimatedMastery,null);await assert.rejects(evidenceProfile(pool,other,goal));
  await pool.query("DELETE FROM atlas_user WHERE id=$1",[user]);
  assert.equal((await pool.query("SELECT * FROM learning_evidence_event WHERE user_id=$1",[user])).rowCount,0);
 }finally{
  await pool.query("DELETE FROM atlas_user WHERE id=$1",[user]);
  await pool.query("DELETE FROM diagnostic_item WHERE skill_id=ANY($1::uuid[])",[skills]);
  await pool.query("DELETE FROM flashcard WHERE id=$1",[card]);
  await pool.query("DELETE FROM curriculum_matrix_skill WHERE matrix_id=$1",[matrix]);
  await pool.query("DELETE FROM curriculum_matrix WHERE id=$1",[matrix]);
  await pool.query("DELETE FROM curriculum_skill WHERE id=ANY($1::uuid[])",[skills]);
  await pool.query("DELETE FROM curriculum_source WHERE id=$1",[source]);
  await pool.query("DELETE FROM atlas_user WHERE id=ANY($1::uuid[])",[ids]);
  await pool.end();
 }
});
