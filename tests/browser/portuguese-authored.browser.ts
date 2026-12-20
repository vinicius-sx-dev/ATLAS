import assert from "node:assert/strict";
import {randomBytes,randomUUID} from "node:crypto";
import {test} from "node:test";
import {execFile} from "node:child_process";
import {promisify} from "node:util";
import {Client,Pool} from "pg";
import {chromium,devices,type Page} from "playwright-core";
import {createAuthServer} from "../../apps/api/http.ts";
import {hashPassword} from "../../apps/api/identity-secrets.ts";
import {seedCurriculum} from "../../packages/db/seed-curriculum.ts";
import {seedContent} from "../../packages/db/seed-content.ts";
import {seedObjectives} from "../../packages/db/seed-objectives.ts";
import {matrixAction} from "../../apps/api/matrix-editorial.ts";
import {editorialAction} from "../../apps/api/editorial.ts";
import {publishDiagnosticItem,retireDiagnosticItem} from "../../apps/api/diagnostics.ts";
const adminUrl=process.env.ATLAS_TEST_DATABASE_URL;
if(!adminUrl)throw new Error("ATLAS_TEST_DATABASE_URL required");
test("authored ITA Portuguese real skill: editorial gate, desktop practice, mobile unseen module/proficiency/retention, two reasoning families",async()=>{
 const database="atlas_por_"+randomUUID().replaceAll("-",""),admin=new Client({connectionString:adminUrl}),connection=new URL(adminUrl);
 connection.pathname="/"+database;
 const [editor,reviewer,user]=Array.from({length:3},()=>randomUUID()),password="Portuguese isolated test password";
 const url=new URL("http://127.0.0.1"),now=new Date("2030-01-02T12:00:00Z");
 let pool:Pool|undefined,server:ReturnType<typeof createAuthServer>|undefined;
 await admin.connect();
 try{
  await admin.query("CREATE DATABASE "+database);
  await promisify(execFile)(process.execPath,[new URL("../../packages/db/migrate.ts",import.meta.url).pathname],{env:{...process.env,DATABASE_URL:connection.href}});
  const db=pool=new Pool({connectionString:connection.href});
  await db.query("INSERT INTO atlas_user(id,email,password_hash,verified_at,role) SELECT id,id::text||'@example.test',$1,now(),role FROM unnest($2::uuid[],$3::text[]) t(id,role)",[await hashPassword(password),[editor,reviewer,user],["editor","reviewer","student"]]);
  const author={id:editor,role:"editor"},review={id:reviewer,role:"reviewer"};
  await seedCurriculum(db,editor+"@example.test");await seedContent(db,editor+"@example.test");await seedObjectives(db,editor+"@example.test");
  const {rows:[{id:matrix}]}=await db.query("SELECT id FROM curriculum_matrix WHERE objective='ITA' AND edition='2027' AND phase='Segunda fase'");
  const {rows:[{id:skill}]}=await db.query("SELECT id FROM curriculum_skill WHERE code='ITA-POR-02'");
  await matrixAction(db,author,matrix,"submit");await matrixAction(db,review,matrix,"publish");
  const {rows:materials}=await db.query("SELECT id,kind FROM editorial_entry WHERE skill_id=$1 AND assessment_purpose<>'institutional_written'",[skill]);
  assert.equal(materials.length,3);
  for(const material of materials){await editorialAction(db,author,material.id,1,"submit");await editorialAction(db,review,material.id,1,"publish");}
  const {rows:items}=await db.query("SELECT id FROM diagnostic_item WHERE skill_id=$1 AND family LIKE 'por-operational-%'",[skill]);assert.equal(items.length,38);
  for(const item of items)await publishDiagnosticItem(db,review,item.id);
  const goal=(await db.query("INSERT INTO student_goal(user_id,matrix_id,target_date) VALUES($1,$2,'2031-01-01') RETURNING id",[user,matrix])).rows[0].id;
  await db.query("INSERT INTO student_goal_skill(goal_id,matrix_id,skill_id) VALUES($1,$2,$3)",[goal,matrix,skill]);
  server=createAuthServer(db,randomBytes(32),url,null,()=>now);
  await new Promise<void>((resolve,reject)=>{server!.once("error",reject);server!.listen(0,"127.0.0.1",resolve);});
  const address=server.address();assert.ok(address&&typeof address!=="string");url.port=String(address.port);
  const browser=await chromium.launch({executablePath:process.env.ATLAS_BROWSER_EXECUTABLE});
  try{
   const contexts=await Promise.all([user,user,reviewer].map(async(id,i)=>{const ctx=await browser.newContext(i===1?devices["Pixel 7"]:{viewport:{width:1440,height:900}});assert.equal((await ctx.request.post(new URL("/api/v1/login",url).href,{headers:{origin:url.origin},form:{email:id+"@example.test",password}})).status(),204);return ctx;}));
   const [desktop,phone,reviewPage]=await Promise.all(contexts.map(c=>c.newPage()));
   const errors:string[]=[];for(const p of [desktop,phone,reviewPage]){p.setDefaultTimeout(8000);p.on("pageerror",error=>errors.push(error.message));}
   // Same published coverage in onboarding on both viewports, no prompts or keys leaked.
   const coverageEndpoint=new URL("/api/v1/curriculum/skills?matrix="+matrix,url).href;
   const initialCoverage=await(await contexts[0].request.get(coverageEndpoint)).json();
   assert.deepEqual(initialCoverage.coverage,{total:55,withMinimum:1,verifiedMatrix:true});
   assert.equal(initialCoverage.skills.find((s:{id:string})=>s.id===skill).coverage.minimumAvailable,true);
   assert.ok(initialCoverage.skills.every((s:{coverage:Record<string,unknown>})=>!Object.hasOwn(s.coverage,"prompt")&&!Object.hasOwn(s.coverage,"family")&&!Object.hasOwn(s.coverage,"correct_index")));
   for(const page of [desktop,phone]){
    await page.goto(new URL("/diagnostico",url).href);
    await page.getByText(/1 de 55 habilidades com acervo mínimo publicado/).waitFor();
    await page.locator("#skills").getByText("Acervo mínimo publicado",{exact:true}).waitFor();
    assert.equal(await page.locator("#skills").getByText(/Lacunas:/).count(),54);
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
   }
   const route=new URL("/trilha?goal="+goal,url).href,ep=new URL("/api/v1/learning?goal="+goal,url).href;
   const read=async()=>await(await contexts[0].request.get(ep)).json();
   const lesson=materials.find(m=>m.kind==="lesson")!;
   await desktop.goto(new URL("/materiais?id="+lesson.id,url).href);
   await desktop.getByText("Sintaxe, regência, concordância e pontuação",{exact:true}).waitFor();
   const families=new Set<string>(),reasoningFamilies=new Set<string>();
   async function answer(page:Page,kind:string){
    for(let i=0;i<8;i++){
     await page.getByText(i+" de 8 respondidas",{exact:true}).waitFor();
     const a=(await read()).assessment;assert.equal(a.kind,kind);assert.equal(a.current.correct_index,undefined);assert.equal(a.current.solution,undefined);
     // The harness reads the persisted answer key out-of-band; the student
     // route never receives the key while the assessment is active.
     const {rows:[item]}=await db.query("SELECT d.family,d.correct_index,d.purpose,d.options FROM learning_assessment_item i JOIN diagnostic_item d ON d.id=i.item_id WHERE i.assessment_id=$1 AND i.position=$2",[a.id,a.current.position]);
     assert.equal(item.purpose,kind);assert.ok(item.family.startsWith("por-operational-"));assert.ok(!families.has(item.family));families.add(item.family);
     await page.getByRole("radio",{name:item.options[item.correct_index],exact:true}).check();await page.getByRole("button",{name:"Confirmar resposta"}).click();
    }
    await page.locator("#assessment").waitFor({state:"hidden"});assert.equal((await read()).latest.status,"passed");
   }
   await desktop.goto(route);await desktop.getByRole("button",{name:"Iniciar prática"}).click();
   await answer(desktop,"practice");await desktop.getByText("Prática independente · Aprovado").waitFor();
   await phone.goto(route);await phone.getByRole("button",{name:"Iniciar avaliação"}).click();await answer(phone,"module_check");
   const responses:Record<string,string>={
    "por-raciocinio-acordo":"A lista de requisitos foi enviada a cada setor; houve duas dúvidas. O núcleo singular lista exige foi enviada; cada não admite o artigo feminino a, portanto sem crase; haver existencial fica no singular.",
    "por-raciocinio-relativas":"Os livros que estavam danificados foram separados. Os livros, que estavam danificados, foram separados. A primeira relativa restringe o conjunto aos danificados. Na segunda, a relativa explicativa acrescenta uma característica de todos os livros referidos."
   };
   async function completeWritten(final:boolean){
    const r=await read();assert.equal(r.proficient,false);assert.equal(r.maintenance.length,0);
    await phone.getByRole("button",{name:final?"Reservar questão discursiva final":"Reservar questão discursiva inédita"}).click();
    const link=phone.getByRole("link",{name:final?"Abrir questão discursiva final":"Abrir questão reservada"});await link.waitFor();
    const assignment=new URL((await link.getAttribute("href"))!,url).searchParams.get("assignment")!;
    const {rows:[row]}=await db.query("SELECT family FROM reasoning_assignment WHERE id=$1",[assignment]);assert.ok(!reasoningFamilies.has(row.family));reasoningFamilies.add(row.family);
    const response=responses[row.family];assert.ok(response);
    await link.click();await phone.locator("textarea[name=text]").fill(response);await phone.locator("#submission button[type=submit]").click();
    await phone.getByText("Aguardando avaliação humana independente.").waitFor();
    await reviewPage.goto(new URL("/editorial/raciocinio",url).href);
    await reviewPage.getByRole("button",{name:/Regência e concordância|Pontuação e restrição/}).click();
    for(const [i,score] of [30,35,35].entries()){
     await reviewPage.getByLabel("Pontos",{exact:true}).nth(i).fill(String(score));
     await reviewPage.getByLabel("Justificativa",{exact:true}).nth(i).fill("Fixture de integração: resposta de referência com explicação explícita da relação sintática.");
     await reviewPage.getByLabel("Início do trecho (UTF-16)").nth(i).fill("0");
     await reviewPage.getByLabel("Fim exclusivo do trecho (UTF-16)").nth(i).fill(String(response.length));
    }
    await reviewPage.getByRole("button",{name:"Registrar correção humana"}).click();await reviewPage.getByText("Correção humana registrada.").waitFor();
    await phone.goto(route);
   }
   await completeWritten(false);
   await phone.getByText("Avaliações objetiva e discursiva aprovadas").waitFor();
   await phone.getByRole("button",{name:"Iniciar prova final"}).click();await answer(phone,"proficiency");
   await completeWritten(true);
   await phone.getByText(/Proficiência interna aprovada/).waitFor();
   const state=await read();assert.equal(state.proficient,true);assert.equal(state.maintenance.length,4);
   const task=state.maintenance[0];await phone.locator("#review-"+task.id).getByRole("button",{name:"Aceitar"}).click();
   await phone.locator("#review-"+task.id).getByText("Aceita",{exact:true}).waitFor();
   now.setTime(+new Date(task.due_at)+1000);await phone.reload();
   await phone.locator("#review-"+task.id).getByRole("button",{name:"Iniciar revisão quando devida"}).click();await answer(phone,"retention");
   await phone.locator("#review-"+task.id).getByText("Concluída",{exact:true}).waitFor();
   assert.equal(families.size,32);assert.equal(reasoningFamilies.size,2);assert.deepEqual(errors,[]);
   assert.ok(await phone.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
   const {rows:[evidence]}=await db.query("SELECT count(*) FILTER(WHERE source_kind='objective')::int objectives,count(*) FILTER(WHERE independent AND human_reviewed AND context='independent_reasoning')::int written FROM learning_evidence_event WHERE user_id=$1",[user]);
   assert.deepEqual(evidence,{objectives:32,written:2});
   const {rows:[retired]}=await db.query("SELECT id FROM diagnostic_item WHERE skill_id=$1 AND purpose='retention' LIMIT 1",[skill]);
   await retireDiagnosticItem(db,review,retired.id,"Regressão isolada da cobertura após retirada editorial de item.");
   const updatedCoverage=await(await contexts[0].request.get(coverageEndpoint)).json();
   assert.equal(updatedCoverage.coverage.withMinimum,0);
   assert.ok(updatedCoverage.skills.find((s:{id:string})=>s.id===skill).coverage.deficits.includes("retention"));
   await phone.goto(new URL("/diagnostico",url).href);
   await phone.getByText(/0 de 55 habilidades com acervo mínimo publicado/).waitFor();
   assert.equal(await phone.locator("#skills").getByText("Acervo mínimo publicado",{exact:true}).count(),0);
   console.log(JSON.stringify({event:"onboarding_published_coverage",fixtureDatabase:true,totalSkills:55,before:1,afterRetirement:0,noKeysReturned:true,desktop:true,mobile:true}));
   console.log(JSON.stringify({event:"authored_portuguese_learning_journey",fixtureDatabase:true,skill:"ITA-POR-02",objectiveFamilies:32,reasoningFamilies:2,desktop:true,mobile:true,productionPublications:0,evidence}));
  }finally{await browser.close();}
 }finally{if(server)await new Promise<void>(resolve=>{server!.close(()=>resolve());server!.closeAllConnections();});await pool?.end();await admin.query("DROP DATABASE IF EXISTS "+database);await admin.end();}
});
