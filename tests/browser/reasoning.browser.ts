import assert from "node:assert/strict";
import {randomBytes,randomUUID} from "node:crypto";
import {test} from "node:test";
import {execFile} from "node:child_process";
import {promisify} from "node:util";
import {Client,Pool} from "pg";
import {chromium,devices} from "playwright-core";
import {createAuthServer} from "../../apps/api/http.ts";
import {hashPassword} from "../../apps/api/identity-secrets.ts";
import {draftDiagnosticItem,publishDiagnosticItem} from "../../apps/api/diagnostics.ts";
import {learningOperation} from "../../apps/api/learning.ts";
import {saveEditorial,editorialAction} from "../../apps/api/editorial.ts";
import {evidenceProfile} from "../../apps/api/evidence.ts";
const adminUrl=process.env.ATLAS_TEST_DATABASE_URL;if(!adminUrl)throw new Error("ATLAS_TEST_DATABASE_URL required");
test("mandatory independent reasoning gate, hidden pool, human-only grade, new family after failure and verified evidence",async()=>{
 const db="atlas_reasoning_"+randomUUID().replaceAll("-",""),admin=new Client({connectionString:adminUrl}),connection=new URL(adminUrl);connection.pathname="/"+db;
 const url=new URL("http://127.0.0.1"),[editor,reviewer,user,outsider]=Array.from({length:4},()=>randomUUID()),skill=randomUUID(),dependent=randomUUID(),source=randomUUID(),matrix=randomUUID(),password="reasoning fixture password",now=new Date("2030-01-02T12:00:00Z");
 let pool:Pool|undefined,server:ReturnType<typeof createAuthServer>|undefined;
 await admin.connect();
 try{
  await admin.query("CREATE DATABASE "+db);
  await promisify(execFile)(process.execPath,[new URL("../../packages/db/migrate.ts",import.meta.url).pathname],{env:{...process.env,DATABASE_URL:connection.href}});
  pool=new Pool({connectionString:connection.href});
  await pool.query("INSERT INTO atlas_user(id,email,password_hash,verified_at,role) SELECT id,id::text||'@example.test',$1,now(),role FROM unnest($2::uuid[],$3::text[]) t(id,role)",[await hashPassword(password),[editor,reviewer,user,outsider],["admin","reviewer","student","student"]]);
  await pool.query("INSERT INTO curriculum_source(id,url,title,publisher,consulted_on,edition_label,rights_note) VALUES($1,'https://example.test','Fixture','Fixture',current_date,'fixture','Fixture')",[source]);
  await pool.query("INSERT INTO curriculum_matrix(id,objective,edition,phase,version,source_id) VALUES($1,'Reasoning fixture','2030','Teste',1,$2)",[matrix,source]);
  await pool.query("INSERT INTO curriculum_skill(id,code,subject,title) VALUES($1,'FIXTURE','Matemática','Fundamento'),($2,'Dependent','Matemática','Aplicação')",[skill,dependent]);
  await pool.query("INSERT INTO curriculum_matrix_skill(matrix_id,skill_id,source_locator,reasoning_required) VALUES($1,$2,'fixture',true),($1,$3,'fixture',false)",[matrix,skill,dependent]);
  await pool.query("INSERT INTO curriculum_prerequisite(matrix_id,skill_id,prerequisite_id) VALUES($1,$2,$3)",[matrix,dependent,skill]);
  await pool.query("UPDATE curriculum_matrix SET published_at=now() WHERE id=$1",[matrix]);
  await assert.rejects(pool.query("UPDATE curriculum_matrix_skill SET reasoning_required=false WHERE matrix_id=$1 AND skill_id=$2",[matrix,skill]),/immutable/);
  const goal=(await pool.query("INSERT INTO student_goal(user_id,matrix_id,target_date) VALUES($1,$2,'2031-01-01') RETURNING id",[user,matrix])).rows[0].id;
  await pool.query("INSERT INTO student_goal_skill(goal_id,matrix_id,skill_id) VALUES($1,$2,$3),($1,$2,$4)",[goal,matrix,skill,dependent]);
  for(const selectedSkill of [skill,dependent])for(const purpose of ["practice","module_check","proficiency"])for(let i=0;i<8;i++){
   const item=await draftDiagnosticItem(pool,{id:editor,role:"admin"},{skill:selectedSkill,purpose,family:selectedSkill+"-"+purpose.replace("_","-")+"-"+i,dimension:i<6?"application":"transfer",difficulty:i<6?i%3+1:3,prompt:"Fixture "+i,options:["A","B","C","D"],correct:0,seconds:60,solution:"Fixture de teste: alternativa A é a esperada.",source:"https://example.test",rights:"Fixture"});
   await publishDiagnosticItem(pool,{id:reviewer,role:"reviewer"},item.id);
  }
  const questions:string[]=[];
  for(let i=0;i<4;i++){
   const entry=await saveEditorial(pool,{id:editor,role:"admin"},{kind:"open_question",purpose:"independent_reasoning",skill,family:"reasoning-fixture-"+i,title:"Raciocínio fixture "+i,blocks:[{kind:"prompt",body:"Justifique o resultado "+i},{kind:"rubric",body:"Critério fixture A",points:60},{kind:"rubric",body:"Critério fixture B",points:40},{kind:"reference",body:"Fonte",url:"https://example.test",rights:"Fixture"}]});
   await editorialAction(pool,{id:editor,role:"admin"},entry.id,entry.revision,"submit");await editorialAction(pool,{id:reviewer,role:"reviewer"},entry.id,entry.revision,"publish");questions.push(entry.id);
  }
  await assert.rejects(learningOperation(pool,user,{goal,operation:"reasoning",skill},now),/GATE/);
  for(const kind of ["practice","module_check"] as const){
   let state=await learningOperation(pool,user,{goal,operation:"start",skill,kind},now);
   for(let i=1;i<=8;i++){const a=state.assessment!;state=await learningOperation(pool,user,{goal,operation:"answer",id:a.id,revision:a.revision,position:i,choice:0},now);}
   assert.equal(state.latest?.status,"passed");
  }
  server=createAuthServer(pool,randomBytes(32),url,null,()=>now);
  await new Promise<void>((resolve,reject)=>{server!.once("error",reject);server!.listen(0,"127.0.0.1",resolve);});const address=server.address();assert.ok(address&&typeof address!=="string");url.port=String(address.port);
  const browser=await chromium.launch({executablePath:process.env.ATLAS_BROWSER_EXECUTABLE});
  try{
   const [ec,rc,uc,oc]=await Promise.all([editor,reviewer,user,outsider].map(async(id,i)=>{const ctx=await browser.newContext(i===2?devices["Pixel 7"]:{viewport:{width:1440,height:900}});assert.equal((await ctx.request.post(new URL("/api/v1/login",url).href,{headers:{origin:url.origin},form:{email:id+"@example.test",password}})).status(),204);return ctx;}));
   const api=(ctx:typeof uc,path:string,form:Record<string,string>)=>ctx.request.post(new URL(path,url).href,{headers:{origin:url.origin},form});
   assert.equal((await uc.request.get(new URL("/api/v1/materials?id="+questions[0],url).href)).status(),404);
   assert.equal((await api(uc,"/api/v1/open-attempts",{operation:"create",question:questions[0],text:"Tentativa direta"})).status(),409);
   const p=await uc.newPage();p.setDefaultTimeout(8000);await p.goto(new URL("/trilha",url).href);
   await p.getByText("Bloqueada · pré-requisitos: Fundamento").waitFor();
   const r=await rc.newPage();r.setDefaultTimeout(8000);await r.goto(new URL("/editorial/raciocinio",url).href);
   const families=new Set<string>();
   for(let i=0;i<2;i++){
    let plannedSession:string|undefined;
    if(i===0){
     const preview=await api(uc,"/api/v1/planner",{operation:"preview",goal,start:"2030-01-02T16:00:00.000Z",end:"2030-01-02T16:30:00.000Z",weeklyMinutes:"30",timezone:"UTC"});
     assert.equal(preview.status(),200);
     const plan=await preview.json();assert.equal(plan.slots.length,1);assert.equal(plan.slots[0].candidate.assessmentKind,"reasoning");
     assert.equal((await api(uc,"/api/v1/planner",{operation:"apply",id:plan.id})).status(),200);
     plannedSession=(await pool.query("SELECT session_id FROM study_assessment_activity WHERE user_id=$1 AND kind='reasoning'",[user])).rows[0].session_id;
     assert.equal((await pool.query("SELECT count(*)::int n FROM reasoning_assignment WHERE user_id=$1",[user])).rows[0].n,0);
     const activities=await (await uc.request.get(new URL("/api/v1/calendar/activities?sessionId="+plannedSession,url).href)).json();
     assert.equal(activities.activities[0].assessment_kind,"reasoning");assert.equal(activities.activities[0].complete,false);
     await p.goto(new URL("/trilha?"+new URLSearchParams({goal,kind:"reasoning",skill,plannedSession:plannedSession!}),url).href);
    }
    await p.getByRole("button",{name:"Reservar questão discursiva inédita"}).click();
    const link=p.getByRole("link",{name:"Abrir questão reservada"});await link.waitFor().catch(async e=>{console.error(await p.locator("main").innerText());throw e;});
    const route=await link.getAttribute("href"),assignment=new URL(route!,url).searchParams.get("assignment")!;
    assert.equal((await oc.request.get(new URL("/api/v1/reasoning?id="+assignment,url).href)).status(),403);
    const info=await (await uc.request.get(new URL("/api/v1/reasoning?id="+assignment,url).href)).json();assert.ok(info.prompts.length);assert.ok(!JSON.stringify(info).includes("Critério fixture"));
    families.add((await pool.query("SELECT family FROM reasoning_assignment WHERE id=$1",[assignment])).rows[0].family);
    await link.click();await p.locator("textarea[name=text]").fill("Minha resposta de raciocínio");
    await p.locator("#submission button[type=submit]").click();
    await p.getByText("Aguardando avaliação humana independente.").waitFor();
    if(plannedSession){
     const result:{completed_at:Date;reasoning_assignment_id:string}=(await pool.query("SELECT completed_at,reasoning_assignment_id FROM study_assessment_activity WHERE session_id=$1",[plannedSession])).rows[0];
     assert.equal(result.reasoning_assignment_id,assignment);assert.ok(result.completed_at);
    }
    const attempt:string=(await pool.query("SELECT attempt_id FROM reasoning_assignment WHERE id=$1",[assignment])).rows[0].attempt_id;
    assert.equal((await api(uc,"/api/v1/reasoning",{id:assignment,text:"Alteração após entrega"})).status(),409);
    assert.equal((await api(ec,"/api/v1/editorial/reasoning",{id:assignment,count:"1"})).status(),409);
    assert.equal((await uc.request.get(new URL("/api/v1/editorial/reasoning",url).href)).status(),403);
    await r.reload();await r.getByRole("button",{name:/Raciocínio fixture/}).click();
    const scores=r.getByLabel("Pontos",{exact:true});await scores.nth(0).fill(i?"60":"0");await scores.nth(1).fill(i?"40":"0");
    for(const t of await r.getByLabel("Justificativa",{exact:true}).all())await t.fill(i?"Demonstração adequada.":"Faltou justificar.");
    if(i){for(const t of await r.getByLabel("Início do trecho (UTF-16)").all())await t.fill("0");for(const t of await r.getByLabel("Fim exclusivo do trecho (UTF-16)").all())await t.fill("12");}
    await r.getByRole("button",{name:"Registrar correção humana"}).click();await r.getByText("Correção humana registrada.").waitFor();
    await p.reload();await p.getByText("Avaliação discursiva revisada: "+(i?100:0)+"/100").waitFor();
    assert.equal((await pool.query("SELECT count(*)::int n FROM learning_evidence_event WHERE source_key=$1 AND independent AND human_reviewed AND context='independent_reasoning'",[attempt])).rows[0].n,1);
    await p.goto(new URL("/trilha",url).href);
    if(!i)await p.getByText("Bloqueada · pré-requisitos: Fundamento").waitFor();else await p.getByText("Avaliações objetiva e discursiva aprovadas").waitFor();
   }
   assert.equal(families.size,2);assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
   const profile=await evidenceProfile(pool,user,goal);const row=profile.skills.find(s=>s.id===skill)!;assert.equal(row.objective,16);assert.equal(row.reasoning,2);assert.equal(row.correct,16);
   for(const kind of ["practice","module_check"] as const){
    let state=await learningOperation(pool,user,{goal,operation:"start",skill:dependent,kind},now);
    for(let i=1;i<=8;i++){const a=state.assessment!;state=await learningOperation(pool,user,{goal,operation:"answer",id:a.id,revision:a.revision,position:i,choice:0},now);}
    assert.equal(state.latest?.status,"passed");
   }
   let final=await learningOperation(pool,user,{goal,operation:"start",kind:"proficiency"},now);
   for(let i=1;i<=16;i++){const a=final.assessment!;final=await learningOperation(pool,user,{goal,operation:"answer",id:a.id,revision:a.revision,position:i,choice:0},now);}
   assert.equal(final.finalObjectivePassed,true);assert.equal(final.proficient,false);assert.equal(final.maintenance.length,0);
   await p.reload();await p.getByText(/Etapa objetiva final aprovada/).waitFor();
   for(let i=0;i<2;i++){
    if(!i){
     const preview=await api(uc,"/api/v1/planner",{operation:"preview",goal,start:"2030-01-02T17:00:00.000Z",end:"2030-01-02T17:30:00.000Z",weeklyMinutes:"60",timezone:"UTC"});
     assert.equal(preview.status(),200);const plan=await preview.json();assert.equal(plan.slots.length,1);assert.match(plan.slots[0].candidate.title,/Proficiência discursiva/);
     assert.equal((await api(uc,"/api/v1/planner",{operation:"apply",id:plan.id})).status(),200);
     const session=(await pool.query("SELECT session_id FROM study_assessment_activity WHERE user_id=$1 AND kind='reasoning' AND reasoning_assignment_id IS NULL",[user])).rows[0].session_id;
     await p.goto(new URL("/trilha?"+new URLSearchParams({goal,kind:"reasoning",skill,plannedSession:session}),url).href);
    }
    await p.getByRole("button",{name:"Reservar questão discursiva final"}).click();
    const link=p.getByRole("link",{name:"Abrir questão discursiva final"});await link.waitFor();
    const assignment=new URL((await link.getAttribute("href"))!,url).searchParams.get("assignment")!;
    families.add((await pool.query("SELECT family FROM reasoning_assignment WHERE id=$1",[assignment])).rows[0].family);
    await link.click();await p.locator("textarea[name=text]").fill("Minha resposta final de raciocínio");await p.locator("#submission button[type=submit]").click();
    await p.getByText("Aguardando avaliação humana independente.").waitFor();
    await r.reload();await r.getByRole("button",{name:/Raciocínio fixture/}).click();
    const scores=r.getByLabel("Pontos",{exact:true});await scores.nth(0).fill(i?"60":"0");await scores.nth(1).fill(i?"40":"0");
    for(const t of await r.getByLabel("Justificativa",{exact:true}).all())await t.fill(i?"Demonstração adequada.":"Justificativa insuficiente.");
    if(i){for(const t of await r.getByLabel("Início do trecho (UTF-16)").all())await t.fill("0");for(const t of await r.getByLabel("Fim exclusivo do trecho (UTF-16)").all())await t.fill("12");}
    await r.getByRole("button",{name:"Registrar correção humana"}).click();await r.getByText("Correção humana registrada.").waitFor();
    await p.goto(new URL("/trilha",url).href);
    final=await learningOperation(pool,user,{goal,operation:"read"},now);
    assert.equal(final.proficient,!!i);assert.equal(final.maintenance.length,i?4:0);
    if(!i){
     await p.getByText(/Reforço necessário: consulte a correção/).waitFor();
     assert.equal(await p.getByRole("button",{name:"Reservar questão discursiva final"}).count(),0);
     await assert.rejects(learningOperation(pool,user,{goal,operation:"reasoning",skill},now),/GATE/);
     now.setUTCDate(now.getUTCDate()+1);
     await p.reload();
    }else await p.getByText(/Proficiência interna aprovada/).waitFor();
   }
   assert.equal(families.size,4);
   console.log(JSON.stringify({event:"combined_proficiency",objective:true,unseenWrittenFamilies:4,failedWrittenBlocked:true,maintenanceAfterReview:4}));

  }finally{await browser.close();}
 }finally{if(server)await new Promise<void>(r=>server!.close(()=>r()));await pool?.end();await admin.query("DROP DATABASE IF EXISTS "+db);await admin.end();}
});
