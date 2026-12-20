import assert from "node:assert/strict";
import {randomBytes,randomUUID} from "node:crypto";
import {test} from "node:test";
import {Pool} from "pg";
import {createServer} from "node:http";
import {createAiProvider} from "../../apps/api/ai/provider.ts";
import {chromium} from "playwright-core";
import {createAuthServer} from "../../apps/api/http.ts";
import {hashPassword} from "../../apps/api/identity-secrets.ts";
import {saveEditorial,editorialAction} from "../../apps/api/editorial.ts";
import {recordReview} from "../../apps/api/flashcard-reviews.ts";
import {draftDiagnosticItem,publishDiagnosticItem,diagnosticOperation} from "../../apps/api/diagnostics.ts";
const connectionString=process.env.ATLAS_TEST_DATABASE_URL;if(!connectionString)throw new Error("ATLAS_TEST_DATABASE_URL required");
test("deterministic plan reserves due FSRS, prioritizes observed gap, respects calendar and preserves completed lesson",async()=>{
 const pool=new Pool({connectionString}),url=new URL("http://127.0.0.1"),now=new Date("2030-01-02T12:00:00Z");
 let server:ReturnType<typeof createAuthServer>|undefined,goalId="",lessonId="";let toolResult:any,lessonResult:any,evidenceResult:any,questionResult:any;
 const upstream=createServer(async(req,res)=>{const chunks:Buffer[]=[];for await(const chunk of req)chunks.push(chunk);const {input}=JSON.parse(Buffer.concat(chunks).toString("utf8"));const result=input.find((i:any)=>i.type==="function_call_output");let output;if(!result)output=[{type:"function_call",call_id:"plan",name:"propose_study_plan",arguments:JSON.stringify({goalId,from:"2030-01-03",through:"2030-01-03",timezone:"UTC",startLocal:"16:00",endLocal:"17:00",weekdays:"4",weeklyMinutes:"60"})},{type:"function_call",call_id:"lesson",name:"read_published_lesson",arguments:JSON.stringify({entryId:lessonId})},{type:"function_call",call_id:"evidence",name:"get_skill_evidence",arguments:JSON.stringify({skillId:skills[0]})},{type:"function_call",call_id:"question",name:"search_published_content",arguments:JSON.stringify({query:"Questão independente"})}];else{toolResult=JSON.parse(result.output);lessonResult=JSON.parse(input.find((i:any)=>i.call_id==="lesson"&&i.type==="function_call_output").output);evidenceResult=JSON.parse(input.find((i:any)=>i.call_id==="evidence"&&i.type==="function_call_output").output);questionResult=JSON.parse(input.find((i:any)=>i.call_id==="question"&&i.type==="function_call_output").output);output=[{type:"message",content:[{type:"output_text",text:"Confira a prévia antes de confirmar."}]}];}res.setHeader("content-type","application/json");res.end(JSON.stringify({status:"completed",output}));});
 const ids=Array.from({length:4},()=>randomUUID()),[editor,reviewer,user,other]=ids,skills=Array.from({length:3},()=>randomUUID()),source=randomUUID(),matrix=randomUUID(),card=randomUUID(),password="planner fixture password";
 try{
  await pool.query(`INSERT INTO atlas_user(id,email,password_hash,verified_at,role) SELECT id,id::text||'@example.test',$1,now(),role FROM unnest($2::uuid[],$3::text[]) t(id,role)`,[await hashPassword(password),ids,["editor","reviewer","student","student"]]);
  await pool.query(`INSERT INTO curriculum_source(id,url,title,publisher,consulted_on,edition_label,rights_note) VALUES($1,'https://example.test','Fixture','Fixture',current_date,$1::uuid::text,'Fixture')`,[source]);
  await pool.query(`INSERT INTO curriculum_matrix(id,objective,edition,phase,version,source_id,published_at) VALUES($1,'Plan fixture',$1::uuid::text,'test',1,$2,now())`,[matrix,source]);
  await pool.query(`INSERT INTO curriculum_skill(id,code,subject,title) SELECT id,id::text,'Matemática',title FROM unnest($1::uuid[],$2::text[]) t(id,title)`,[skills,["Lacuna observada","Introdução","Dependente"]]);
  await pool.query("INSERT INTO curriculum_matrix_skill(matrix_id,skill_id,source_locator) SELECT $1,id,'fixture' FROM unnest($2::uuid[]) id",[matrix,skills]);
  await pool.query("INSERT INTO curriculum_prerequisite(matrix_id,skill_id,prerequisite_id) VALUES($1,$2,$3)",[matrix,skills[2],skills[0]]);
  const goal=(await pool.query("INSERT INTO student_goal(user_id,matrix_id,target_date) VALUES($1,$2,'2031-01-01') RETURNING id",[user,matrix])).rows[0].id;
  goalId=goal;
  await pool.query("INSERT INTO student_goal_skill(goal_id,matrix_id,skill_id) SELECT $1,$2,id FROM unnest($3::uuid[]) id",[goal,matrix,skills]);
  for(const [i,skill] of skills.entries()){
   const lesson=await saveEditorial(pool,{id:editor,role:"editor"},{kind:"lesson",skill,title:["Lição lacuna","Lição introdução","Lição dependente"][i],blocks:[
    {kind:"theory",body:"Fixture para teste de planejamento."},{kind:"formula",body:"x+1"},{kind:"example",body:"x=1"},{kind:"figure",body:"Figura fixture",url:"https://example.test/figure",rights:"Fixture"},{kind:"reference",body:"Fonte de teste",url:"https://example.test",rights:"Fixture"}]});
   if(i===0)lessonId=lesson.id;
   await editorialAction(pool,{id:editor,role:"editor"},lesson.id,lesson.revision,"submit");await editorialAction(pool,{id:reviewer,role:"reviewer"},lesson.id,lesson.revision,"publish");
  }
  const question=await saveEditorial(pool,{id:editor,role:"editor"},{kind:"open_question",skill:skills[0],family:randomUUID(),title:"Questão independente de teste",blocks:[
   {kind:"prompt",body:"Explique o raciocínio."},{kind:"rubric",body:"Justifique a resposta.",points:100},{kind:"reference",body:"Fonte",url:"https://example.test",rights:"Fixture"}]});
  await editorialAction(pool,{id:editor,role:"editor"},question.id,question.revision,"submit");await editorialAction(pool,{id:reviewer,role:"reviewer"},question.id,question.revision,"publish");
  await pool.query("INSERT INTO flashcard(id,skill_id,source_id,prompt,answer,published_at) VALUES($1,$2,$3,'Revisão de teste','Resposta',now())",[card,skills[0],source]);
  await recordReview(pool,user,{flashcardId:card,requestId:randomUUID(),rating:"good"});
  const item=await draftDiagnosticItem(pool,{id:editor,role:"editor"},{skill:skills[0],family:randomUUID(),prompt:"Fixture diagnóstico",options:["A","B","C","D"],correct:0,difficulty:2,seconds:60,solution:"Fixture de teste: alternativa A é a esperada.",source:"https://example.test",rights:"Fixture"});
  await publishDiagnosticItem(pool,{id:reviewer,role:"reviewer"},item.id);
  const diagnosis=await diagnosticOperation(pool,user,{goal,operation:"start"},now);
  await diagnosticOperation(pool,user,{goal,operation:"answer",revision:diagnosis.session!.revision,response:diagnosis.current.id,choice:1},now);
  await new Promise<void>((resolve,reject)=>{upstream.once("error",reject);upstream.listen(0,"127.0.0.1",resolve);});
  const up=upstream.address();assert.ok(up&&typeof up!=="string");
  const provider=createAiProvider({NODE_ENV:"test",AI_ENABLED:"true",AI_PROVIDER:"openai-compatible",AI_BASE_URL:`http://127.0.0.1:${up.port}/v1`,AI_API_KEY:"test-harness",AI_CHAT_MODEL:"chat-fixture",AI_VISION_MODEL:"vision-fixture",AI_EMBEDDING_MODEL:"embed-fixture"});
  server=createAuthServer(pool,randomBytes(32),url,provider,()=>now);
  await new Promise<void>((resolve,reject)=>{server!.once("error",reject);server!.listen(0,"127.0.0.1",resolve);});
  const address=server.address();assert.ok(address&&typeof address!=="string");url.port=String(address.port);
  const browser=await chromium.launch({executablePath:process.env.ATLAS_BROWSER_EXECUTABLE});
  try{
   const context=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,timezoneId:"UTC"}),outsider=await browser.newContext();
   for(const [ctx,id] of [[context,user],[outsider,other]] as const)assert.equal((await ctx.request.post(new URL("/api/v1/login",url).href,{headers:{origin:url.origin},form:{email:id+"@example.test",password}})).status(),204);
   const page=await context.newPage();page.setDefaultTimeout(8000);await page.clock.setFixedTime(now);
   const endpoint=new URL("/api/v1/planner",url).href,form={operation:"preview",goal,start:"2030-01-02T16:00:00.000Z",end:"2030-01-02T16:30:00.000Z",weeklyMinutes:"30",timezone:"UTC"};
   const request=async(f:Record<string,string>)=>await context.request.post(endpoint,{headers:{origin:url.origin},form:f});
   assert.equal((await request({...form,weeklyMinutes:"15"})).status(),400);
   const p=await (await request(form)).json();assert.equal(p.slots.length,2);assert.deepEqual(p.slots.map((s:any)=>s.candidate.kind),["review","lesson"]);assert.equal(p.slots[1].candidate.skill,skills[0]);assert.equal(p.gaps[0].reason,"Pré-requisito não aprovado");
   assert.equal((await outsider.request.post(endpoint,{headers:{origin:url.origin},form:{operation:"apply",id:p.id}})).status(),409);
   // A new manual session makes the preview stale. It remains untouched.
   assert.equal((await context.request.post(new URL("/api/v1/calendar/sessions",url).href,{headers:{origin:url.origin},form:{operation:"create",goalId:goal,title:"Manual",start:"2030-01-02T16:25:00.000Z",end:"2030-01-02T16:30:00.000Z",flashcardId:card}})).status(),201);
   assert.equal((await request({operation:"apply",id:p.id})).status(),409);
   await page.goto(new URL("/planejamento",url).href);
   await page.getByLabel("Primeiro dia").fill("2030-01-02");await page.getByLabel("Dias de planejamento").fill("1");await page.getByLabel("Fim diário").fill("16:30");await page.getByLabel("Limite semanal em minutos").fill("30");
   await page.getByRole("button",{name:"Calcular prévia"}).click();
   await page.getByRole("heading",{name:"Lição lacuna"}).waitFor();
   await page.getByText(/1 novas sessões/).waitFor();
   await page.getByRole("button",{name:"Confirmar plano"}).click();await page.getByText("Plano aplicado ao calendário.").waitFor();
   const oldSession=(await pool.query("SELECT id FROM study_calendar_session WHERE user_id=$1 AND plan_proposal_id IS NOT NULL AND cancelled_at IS NULL",[user])).rows[0].id;
   const revised=await (await request(form)).json();assert.equal(revised.replace.length,1);assert.equal(revised.replace[0].id,oldSession);assert.equal(revised.retained.length,1);
   assert.equal((await request({operation:"apply",id:revised.id})).status(),200);
   assert.equal((await request({operation:"apply",id:revised.id})).status(),200);
   assert.ok((await pool.query("SELECT cancelled_at FROM study_calendar_session WHERE id=$1",[oldSession])).rows[0].cancelled_at);
   assert.equal((await pool.query("SELECT count(*)::int n FROM study_calendar_session WHERE user_id=$1 AND plan_proposal_id IS NOT NULL AND cancelled_at IS NULL",[user])).rows[0].n,1);
   await page.goto(url.href);
   await page.getByRole("button",{name:/Lição lacuna · Hoje/}).click();
   await page.getByRole("link",{name:"Abrir lição"}).waitFor();
   await page.getByRole("button",{name:"Registrar leitura realizada"}).click();
   await page.locator("#study-editor").getByRole("button",{name:"Fechar"}).click();
   await page.getByRole("button",{name:/Lição lacuna · Concluída 1\/1/}).waitFor();
   const second=await (await request(form)).json();
   assert.equal(second.replace.length,0);assert.equal(second.retained.length,2);
   assert.ok(!second.slots.some((s:any)=>s.candidate.skill===skills[0]));
   assert.equal((await pool.query("SELECT count(*)::int n FROM learning_assessment WHERE goal_id=$1",[goal])).rows[0].n,0);
   await page.goto(new URL("/perfil",url).href);
   await page.getByText("0/1 acertos independentes · 1 família",{exact:true}).waitFor();
   assert.equal(await page.getByText("Não avaliado por evidência objetiva",{exact:true}).count(),2);
   await page.getByText("0 avaliações formativas · 1 revisão de memória",{exact:true}).waitFor();
   const missing=await pool.query(`SELECT count(*)::int n FROM source_learning_evidence s WHERE s.user_id=$1 AND NOT EXISTS(SELECT 1 FROM learning_evidence_event e WHERE e.user_id=s.user_id AND e.source_kind=s.source_kind AND e.source_key=s.source_key AND e.source_version=s.source_version)`,[user]);
   assert.equal(missing.rows[0].n,0);
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
   await page.goto(new URL("/assistente",url).href);
   await page.getByLabel("Mensagem").fill("Planeje amanhã das 16 às 17 horas.");
   await page.getByRole("button",{name:"Enviar",exact:true}).click();
   const link=page.getByRole("link",{name:"Conferir prévia do plano"});
   await link.waitFor();assert.equal(toolResult.requires_confirmation,true);assert.equal(toolResult.sessions,1);assert.equal(lessonResult.id,lessonId);assert.ok(lessonResult.blocks.some((b:any)=>b.kind==="reference"&&b.url==="https://example.test"));assert.deepEqual(evidenceResult.diagnostic,{observations:1,correct:0});assert.equal(evidenceResult.mastery,null);assert.deepEqual(evidenceResult.ledger,{objective_events:1,formative_events:0,memory_events:1,independent_families:1});
   assert.deepEqual(questionResult.map((q:any)=>({id:q.id,path:q.path})),[{id:question.id,path:"/questao?id="+question.id}]);
   assert.ok(!JSON.stringify(questionResult).includes("Justifique a resposta"));
   await page.getByRole("link",{name:"Questão independente de teste"}).waitFor();
   await link.click();await page.getByRole("heading",{name:"Lição introdução"}).waitFor();
   assert.equal((await pool.query("SELECT count(*)::int n FROM study_calendar_session WHERE user_id=$1 AND cancelled_at IS NULL",[user])).rows[0].n,2);
   await page.getByRole("button",{name:"Confirmar plano"}).click();await page.getByText("Plano aplicado ao calendário.").waitFor();
   assert.equal((await pool.query("SELECT count(*)::int n FROM study_calendar_session WHERE user_id=$1 AND cancelled_at IS NULL",[user])).rows[0].n,3);
   // Slots outside this day's availability still consume the same global
   // civil-week capacity, including a completed lesson and manual session.
   const exhausted=await (await request({...form,start:"2030-01-04T16:00:00.000Z",end:"2030-01-04T16:30:00.000Z",weeklyMinutes:"30"})).json();
   assert.equal(exhausted.slots.length,0);
   assert.ok(Object.values(exhausted.weeklyCapacity.reservedMinutes).some(n=>Number(n)>=30));
   assert.deepEqual(Object.values(exhausted.weeklyCapacity.remainingMinutes),[0]);
   // A real correct diagnostic response in a second skill and a second FSRS
   // review update the next proposal, without rewriting completed history.
   const secondItem=await draftDiagnosticItem(pool,{id:editor,role:"editor"},{skill:skills[1],family:randomUUID(),prompt:"Fixture diagnóstico correto",options:["A","B","C","D"],correct:0,difficulty:2,seconds:60,solution:"Fixture de teste: alternativa A é a esperada.",source:"https://example.test",rights:"Fixture"});
   await publishDiagnosticItem(pool,{id:reviewer,role:"reviewer"},secondItem.id);
   const secondGoal=(await pool.query("INSERT INTO student_goal(user_id,matrix_id,target_date) VALUES($1,$2,'2031-01-01') RETURNING id",[user,matrix])).rows[0].id;
   await pool.query("INSERT INTO student_goal_skill(goal_id,matrix_id,skill_id) VALUES($1,$2,$3)",[secondGoal,matrix,skills[1]]);
   const correctSession=await diagnosticOperation(pool,user,{goal:secondGoal,operation:"start"},now);
   await diagnosticOperation(pool,user,{goal:secondGoal,operation:"answer",revision:correctSession.session!.revision,response:correctSession.current.id,choice:0},now);
   const manual=(await pool.query("SELECT id FROM study_calendar_session WHERE user_id=$1 AND title='Manual'",[user])).rows[0].id;
   const review=await context.request.post(new URL("/api/v1/flashcard-review",url).href,{headers:{origin:url.origin},form:{sessionId:manual,flashcardId:card,requestId:randomUUID(),rating:"good"}});
   assert.equal(review.status(),200);
   const newLesson=await saveEditorial(pool,{id:editor,role:"editor"},{kind:"lesson",skill:skills[1],title:"Nova lição de continuidade",blocks:[
     {kind:"theory",body:"Fixture de continuidade"},{kind:"formula",body:"x+2"},{kind:"example",body:"x=2"},{kind:"figure",body:"Figura fixture",url:"https://example.test/new-figure",rights:"Fixture"},{kind:"reference",body:"Fonte",url:"https://example.test",rights:"Fixture"}]});
   await editorialAction(pool,{id:editor,role:"editor"},newLesson.id,newLesson.revision,"submit");await editorialAction(pool,{id:reviewer,role:"reviewer"},newLesson.id,newLesson.revision,"publish");
   const next=await (await request({...form,start:"2030-01-08T16:00:00.000Z",end:"2030-01-08T16:45:00.000Z",weeklyMinutes:"45"})).json();
   const nextCard=next.slots.find((s:any)=>s.candidate.kind==="review");
   assert.equal(nextCard.candidate.revision,2);
   const nextLesson=next.slots.find((s:any)=>s.candidate.id===newLesson.id);
   assert.equal(nextLesson.candidate.priority,60);assert.equal(nextLesson.candidate.reason,"Continuidade após evidência objetiva");
   assert.equal((await pool.query("SELECT count(*)::int n FROM study_calendar_activity WHERE session_id=$1 AND review_request_id IS NOT NULL",[manual])).rows[0].n,1);
   assert.equal((await pool.query("SELECT count(*)::int n FROM study_lesson_activity WHERE user_id=$1 AND completed_at IS NOT NULL",[user])).rows[0].n,1);



  }finally{await browser.close();}
 }finally{
  if(server?.listening)await new Promise<void>(resolve=>server!.close(()=>resolve()));
  if(upstream.listening)await new Promise<void>(resolve=>upstream.close(()=>resolve()));
  await pool.query("DELETE FROM student_goal WHERE user_id=ANY($1::uuid[])",[ids]);
  await pool.query("DELETE FROM atlas_user WHERE id=ANY($1::uuid[]) AND role='student'",[ids]);
  await pool.query("DELETE FROM diagnostic_item WHERE skill_id=ANY($1::uuid[])",[skills]);
  await pool.query("DELETE FROM flashcard WHERE id=$1",[card]);
  for(const table of ["editorial_action","editorial_block","editorial_revision"])await pool.query(`DELETE FROM ${table} WHERE entry_id IN (SELECT id FROM editorial_entry WHERE skill_id=ANY($1::uuid[]))`,[skills]);
  await pool.query("DELETE FROM editorial_entry WHERE skill_id=ANY($1::uuid[])",[skills]);
  await pool.query("DELETE FROM curriculum_prerequisite WHERE matrix_id=$1",[matrix]);await pool.query("DELETE FROM curriculum_matrix_skill WHERE matrix_id=$1",[matrix]);await pool.query("DELETE FROM curriculum_matrix WHERE id=$1",[matrix]);await pool.query("DELETE FROM curriculum_skill WHERE id=ANY($1::uuid[])",[skills]);await pool.query("DELETE FROM curriculum_source WHERE id=$1",[source]);
  await pool.query("DELETE FROM atlas_user WHERE id=ANY($1::uuid[])",[ids]);await pool.end();
 }
});
