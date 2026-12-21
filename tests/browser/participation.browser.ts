import assert from "node:assert/strict";
import {execFile} from "node:child_process";
import {randomBytes,randomUUID} from "node:crypto";
import {mkdir} from "node:fs/promises";
import {join} from "node:path";
import {promisify} from "node:util";
import {test} from "node:test";
import axe from "axe-core";
import {Client,Pool} from "pg";
import {chromium} from "playwright-core";
import {createAuthServer} from "../../apps/api/http.ts";
import {hashPassword} from "../../apps/api/identity-secrets.ts";
import {createGoal} from "../../apps/api/goals.ts";
import {leaderboard,studentPoints} from "../../apps/api/student-points.ts";
import {materialProgress,recordMaterialStudy,saveStudentIdentity} from "../../apps/api/student-participation.ts";

const adminUrl=process.env.ATLAS_TEST_DATABASE_URL;
if(!adminUrl)throw new Error("ATLAS_TEST_DATABASE_URL required");

test("responsive workspace, real participation, two-week bonus, and private identities",async()=>{
  const connection=new URL(adminUrl),db="atlas_ui_"+randomUUID().replaceAll("-","");
  connection.pathname="/"+db;
  const admin=new Client({connectionString:adminUrl});
  const [learner,other,source,matrix,skill,lesson,video,draft]=Array.from({length:8},()=>randomUUID());
  const expectedDay=new Date("2030-01-21T15:00:00Z");
  let now=expectedDay;
  const origin=new URL("http://127.0.0.1");
  let pool:Pool|undefined,server:ReturnType<typeof createAuthServer>|undefined,browser:Awaited<ReturnType<typeof chromium.launch>>|undefined;
  await admin.connect();
  await admin.query("CREATE DATABASE "+db);
  try{
    await promisify(execFile)(process.execPath,[new URL("../../packages/db/migrate.ts",import.meta.url).pathname],{env:{...process.env,DATABASE_URL:connection.href}});
    pool=new Pool({connectionString:connection.href});
    const password="Participation fixture password";
    await pool.query(`INSERT INTO atlas_user(id,email,password_hash,verified_at)
      VALUES($1,'learner@example.test',$3,now()),($2,'other@example.test',$3,now())`,[learner,other,await hashPassword(password)]);
    await pool.query(`INSERT INTO curriculum_source(id,url,title,publisher,consulted_on,edition_label,rights_note)
      VALUES($1,'https://example.test/ratio','Fixture','Fixture',current_date,'fixture','Original fixture')`,[source]);
    await pool.query(`INSERT INTO curriculum_matrix(id,objective,edition,phase,version,source_id,published_at)
      VALUES($1,'Fundamentos de matemática','2030','Teste',1,$2,now())`,[matrix,source]);
    await pool.query("INSERT INTO curriculum_skill(id,code,subject,title) VALUES($1,'FIX-MT-01','Matemática','Razões')",[skill]);
    await pool.query("INSERT INTO curriculum_matrix_skill(matrix_id,skill_id,source_locator) VALUES($1,$2,'fixture')",[matrix,skill]);
    const goal=await createGoal(pool,learner,{matrixId:matrix,targetDate:"2030-06-01",skillIds:[skill]});
    await pool.query(`INSERT INTO editorial_entry(id,skill_id,kind) VALUES($1,$4,'lesson'),($2,$4,'video'),($3,$4,'lesson')`,[lesson,video,draft,skill]);
    await pool.query(`INSERT INTO editorial_revision(entry_id,revision,title,state,published_at) VALUES
      ($1,1,'Razões na cozinha','published',now()),($2,1,'Vídeo de proporções','published',now()),($3,1,'Rascunho reservado','draft',null)`,[lesson,video,draft]);
    await pool.query(`INSERT INTO editorial_block(entry_id,revision,position,kind,body) VALUES
      ($1,1,0,'theory','Compare as misturas com uma unidade comum.'),($2,1,0,'description','Compare as medidas exibidas no vídeo.')`,[lesson,video]);
    await pool.query(`INSERT INTO calendar_postit(user_id,day,body,color) VALUES($1,'2030-01-21','Abrir a lição de proporções','sand')`,[learner]);

    const tabs=[randomUUID(),randomUUID()];
    const at=(seconds:number)=>new Date(+expectedDay+1000*seconds);
    await recordMaterialStudy(pool,learner,lesson,tabs[0],"pulse",at(0));
    await Promise.all([
      recordMaterialStudy(pool,learner,lesson,tabs[0],"pulse",at(10)),
      recordMaterialStudy(pool,learner,lesson,tabs[0],"pulse",at(10)),
      recordMaterialStudy(pool,learner,video,tabs[1],"pulse",at(10)),
    ]);
    assert.equal((await materialProgress(pool,learner,lesson)).seconds,10);
    assert.equal((await materialProgress(pool,learner,video)).seconds,0);
    await recordMaterialStudy(pool,learner,lesson,tabs[0],"pulse",at(60));
    assert.equal((await materialProgress(pool,learner,lesson)).seconds,10,"idle time cannot score");
    assert.deepEqual(await recordMaterialStudy(pool,learner,lesson,tabs[0],"finish",at(70)),{seconds:20,minimum:20,completed:true});
    await recordMaterialStudy(pool,learner,lesson,tabs[0],"finish",at(70));
    for(const earlier of [2,9]){
      const plan=(await pool.query<{id:string}>(`INSERT INTO study_plan_proposal(user_id,goal_id,inputs,preview,applied_at)
        VALUES($1,$2,'{}','{}',make_timestamptz(2030,1,$3,12,0,0,'UTC')) RETURNING id`,[learner,goal.id,earlier])).rows[0].id;
      for(const offset of [5,7,9]){
        const day=earlier+offset;
        await pool.query(`WITH session AS (INSERT INTO study_calendar_session(user_id,goal_id,plan_proposal_id,title,start_at,end_at)
         VALUES($1,$2,$3,'Planejamento',make_timestamptz(2030,1,$4,14,0,0,'UTC'),make_timestamptz(2030,1,$4,15,0,0,'UTC')) RETURNING id)
         INSERT INTO study_lesson_activity(session_id,user_id,entry_id,revision,completed_at)
         SELECT id,$1,$5,1,make_timestamptz(2030,1,$4,14,10,0,'UTC') FROM session`,[learner,goal.id,plan,day,lesson]);
      }
    }
    assert.equal((await studentPoints(pool,learner,expectedDay)).consistency,60);
    assert.equal((await studentPoints(pool,learner,new Date("2030-01-20T15:00:00Z"))).consistency,0);
    await pool.query(`UPDATE study_lesson_activity SET completed_at=completed_at+interval '1 day'
      WHERE user_id=$1 AND completed_at::date='2030-01-18'`,[learner]);
    assert.equal((await studentPoints(pool,learner,expectedDay)).consistency,0);
    await pool.query(`UPDATE study_lesson_activity SET completed_at=completed_at-interval '1 day'
      WHERE user_id=$1 AND completed_at::date='2030-01-19'`,[learner]);

    await pool.query(`INSERT INTO learning_evidence_event(user_id,skill_id,source_kind,source_key,source_version,family,context,score,independent,difficulty,occurred_at)
      VALUES($1,$2,'objective','a',1,'a','practice',1,true,1,$3),($1,$2,'objective','b',1,'b','practice',1,true,3,$3),
      ($1,$2,'objective','c',1,'b','practice',1,true,3,$3)`,[learner,skill,expectedDay]);
    await pool.query(`INSERT INTO study_verified_interval(session_id,user_id,timer_revision,started_at,ended_at)
      SELECT s.id,$1,i,$2::timestamptz+(i-1)*interval '30 seconds',$2::timestamptz+i*interval '30 seconds'
      FROM (SELECT id FROM study_calendar_session WHERE user_id=$1 LIMIT 1) s CROSS JOIN generate_series(1,10) i`,[learner,expectedDay]);
    assert.deepEqual(await studentPoints(pool,learner,expectedDay),{activity:13,studyTime:1,consistency:60,total:74});

    await saveStudentIdentity(pool,other,{nickname:"OutroAtlas",avatar:{custom:{shape:2,skin:3,hair:5,shirt:1,detail:1}},leaderboardOptIn:false,showPhoto:true,removePhoto:false,
      photo:Buffer.alloc(96*96*3,174).toString("base64")});
    await pool.query("INSERT INTO material_study(user_id,entry_id,active_seconds,completed_at) VALUES($1,$2,20,$3)",[other,lesson,now]);
    const peers=Array.from({length:31},()=>randomUUID());
    await pool.query(`INSERT INTO atlas_user(id,email,password_hash,verified_at) SELECT id,id::text||'@example.test','fixture',now() FROM unnest($1::uuid[]) id`,[peers]);
    await pool.query(`INSERT INTO student_identity(user_id,nickname,avatar,leaderboard_opt_in)
      SELECT id,'Colega_'||n,'{"preset":4}',true FROM unnest($1::uuid[]) WITH ORDINALITY p(id,n)`,[peers]);
    await pool.query(`INSERT INTO material_study(user_id,entry_id,active_seconds,completed_at)
      SELECT id,$2,20,$3 FROM unnest($1::uuid[]) id`,[peers,lesson,now]);
    assert.equal((await leaderboard(pool,now)).length,30);
    assert.ok(!(await leaderboard(pool,now)).some(student=>student.nickname==="OutroAtlas"));

    now=at(115);
    server=createAuthServer(pool,randomBytes(32),origin,null,()=>now);
    await new Promise<void>((resolve,reject)=>{server!.once("error",reject);server!.listen(0,"127.0.0.1",resolve);});
    const address=server.address();assert.ok(address&&typeof address!=="string");origin.port=String(address.port);
    browser=await chromium.launch({executablePath:process.env.ATLAS_BROWSER_EXECUTABLE});
    const context=await browser.newContext({viewport:{width:320,height:800},hasTouch:true,timezoneId:"America/Sao_Paulo"});
    const page=await context.newPage(),errors:string[]=[];
    page.setDefaultTimeout(9000);
    page.on("pageerror",error=>errors.push(error.message));
    await page.clock.setFixedTime(now);
    const post=(path:string,form:Record<string,string>)=>context.request.post(new URL(path,origin).href,{headers:{origin:origin.origin},form});
    await page.goto(new URL("/perfil",origin).href);
    await page.getByRole("heading",{name:"Entre no Atlas"}).waitFor();
    await page.getByRole("button",{name:"Criar conta"}).click();
    await page.getByRole("heading",{name:"Criar conta"}).waitFor();
    await page.getByRole("button",{name:"Criar conta"}).click();
    await page.getByRole("button",{name:"Esqueci a senha"}).click();
    await page.getByRole("heading",{name:"Recuperar acesso"}).waitFor();
    await page.getByRole("button",{name:"Esqueci a senha"}).click();
    await page.locator("#login").getByLabel("E-mail",{exact:true}).fill("learner@example.test");
    await page.locator("#login").getByLabel("Senha",{exact:true}).fill(password);
    await page.getByRole("button",{name:"Entrar",exact:true}).click();
    await page.waitForURL("**/perfil");
    await page.getByRole("heading",{name:"Identidade"}).waitFor();
    await page.getByRole("button",{name:"Escolher avatar"}).click();
    assert.equal(await page.locator("#avatar-presets button").count(),30);
    assert.equal(await page.locator("#avatar-presets canvas").evaluateAll(canvases=>
      new Set(canvases.map(node=>(node as HTMLCanvasElement).toDataURL())).size),30);
    if(process.env.ATLAS_BROWSER_EVIDENCE){
      await mkdir(process.env.ATLAS_BROWSER_EVIDENCE,{recursive:true});
      await page.screenshot({path:join(process.env.ATLAS_BROWSER_EVIDENCE,"atlas-mascotes-galeria.png")});
    }
    await page.getByRole("button",{name:"Trevo",exact:true}).click();
    await page.getByRole("button",{name:"Criar avatar"}).click();
    const preview=page.locator("#avatar-preview canvas");
    const previous=await preview.evaluate(node=>(node as HTMLCanvasElement).toDataURL());
    await page.getByLabel("Corpo",{exact:true}).selectOption("4");
    await page.getByLabel("Olhos",{exact:true}).selectOption("5");
    await page.getByLabel("Boca",{exact:true}).selectOption("2");
    await page.getByLabel("Chapéu",{exact:true}).selectOption("4");
    await page.getByLabel("Degradê",{exact:true}).selectOption("4");
    await page.getByLabel("Cor do corpo",{exact:true}).fill("#7763bb");
    await page.getByLabel("Cor do degradê e acessórios",{exact:true}).fill("#f1bd9c");
    await page.getByLabel("Cor dos olhos",{exact:true}).fill("#302044");
    await page.waitForFunction(before=>document.querySelector<HTMLCanvasElement>("#avatar-preview canvas")?.toDataURL()!==before,previous);
    await page.waitForFunction(()=>{
      const canvas=document.querySelector<HTMLCanvasElement>("#avatar-preview canvas");
      const dialog=document.querySelector<HTMLDialogElement>("#avatar-dialog");
      if(!canvas||!dialog)return false;
      const rect=canvas.getBoundingClientRect(), bounds=dialog.getBoundingClientRect();
      return rect.top>=bounds.top&&rect.bottom<=bounds.bottom&&rect.bottom<=window.innerHeight;
    },null,{timeout:5000});
    if(process.env.ATLAS_BROWSER_EVIDENCE)await page.screenshot({path:join(process.env.ATLAS_BROWSER_EVIDENCE,"atlas-mascotes-criador.png")});
    await page.getByRole("button",{name:"Usar este avatar"}).click();
    await page.getByLabel("Apelido").fill("OutroAtlas");
    await page.getByRole("button",{name:"Salvar perfil"}).click();
    await page.getByText("Esse apelido já está em uso.").waitFor();
    await page.getByLabel("Apelido").fill("MeuAtlas");
    const pixels=await page.evaluate(()=>{
      const tile=document.createElement("canvas");tile.width=96;tile.height=96;
      const ctx=tile.getContext("2d")!;ctx.fillStyle="#8b5033";ctx.fillRect(0,0,96,96);
      return tile.toDataURL().split(",")[1];
    });
    await page.getByLabel("Foto de perfil",{exact:true}).setInputFiles({name:"fixture.png",mimeType:"image/png",buffer:Buffer.from(pixels,"base64")});
    await page.getByLabel("Participar do Top 30").check();
    await page.getByLabel("Mostrar minha foto no Top 30").check();
    await page.getByRole("button",{name:"Salvar perfil"}).click();
    await page.getByText("Perfil salvo.").waitFor();
    const profile=await (await context.request.get(new URL("/api/v1/student-profile",origin).href)).json();
    const custom={body:4,eyes:5,mouth:2,hat:4,gradient:4,color:"#7763bb",accent:"#f1bd9c",eyeColor:"#302044"};
    assert.deepEqual(profile.profile.avatar.custom,custom);
    assert.equal((await post("/api/v1/student-profile",{nickname:"MeuAtlas",avatar:JSON.stringify({custom:{...custom,color:"red"}})})).status(),400);
    assert.equal((await post("/api/v1/student-profile",{nickname:"MeuAtlas",avatar:JSON.stringify({custom:{...custom,eyes:7}})})).status(),400);
    await page.reload();
    await page.getByRole("button",{name:"Criar avatar"}).click();
    assert.equal(await page.getByLabel("Cor do corpo",{exact:true}).inputValue(),custom.color);
    assert.equal(await page.getByLabel("Chapéu",{exact:true}).inputValue(),String(custom.hat));
    await page.getByRole("button",{name:"Fechar",exact:true}).click();
    assert.equal(profile.profile.hasPhoto,true);
    assert.equal((await context.request.get(new URL("/api/v1/profile-photo?nickname=OutroAtlas",origin).href)).status(),404);
    await page.getByRole("link",{name:"Top 30",exact:true}).click();
    await page.locator(".ranking-list li").first().getByText("MeuAtlas").waitFor();
    assert.equal(await page.locator(".ranking-list li").count(),30);
    await page.getByRole("img",{name:"Foto de MeuAtlas"}).waitFor();
    const data=await (await context.request.get(new URL("/api/v1/leaderboard",origin).href)).json();
    assert.deepEqual(Object.keys(data.students[0]).sort(),["avatar","hasPhoto","nickname"]);
    await page.evaluate(axe.source);
    const a11y=await page.evaluate(async()=>await (window as any).axe.run(document,{runOnly:{type:"tag",values:["wcag2a","wcag2aa","wcag21a","wcag21aa"]}}));
    assert.deepEqual(a11y.violations.map((v:any)=>v.id),[]);
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),320);
    await page.getByRole("link",{name:"Calendário",exact:true}).click();
    await page.getByRole("button",{name:"Abrir a lição de proporções"}).waitFor();
    await page.goto(new URL("/materiais?id="+lesson,origin).href);
    await page.getByRole("heading",{name:"Comentários",exact:true}).waitFor();
    await page.getByLabel("Seu comentário").fill("<b>Minha solução</b>");
    await page.getByRole("button",{name:"Publicar comentário"}).click();
    await page.getByText("<b>Minha solução</b>",{exact:true}).waitFor();
    assert.equal(await page.locator(".material-comments b").count(),0);
    await page.getByText("MeuAtlas",{exact:true}).waitFor();
    // Rapid pagination clicks must produce one request and no duplicated comments.
    await pool.query(`INSERT INTO material_comment(user_id,entry_id,body,created_at)
      SELECT $1,$2,'Comentário de paginação '||n,$3::timestamptz-n*interval '1 second'
      FROM generate_series(1,35) n`,[other,lesson,now]);
    await page.reload();
    const moreComments=page.getByRole("button",{name:"Carregar anteriores",exact:true});
    await moreComments.waitFor();
    let olderRequests=0;
    await page.route("**/api/v1/material-comments?**",async route=>{
      if(new URL(route.request().url()).searchParams.get("offset")==="30"){
        olderRequests++;
        await new Promise(resolve=>setTimeout(resolve,150));
      }
      await route.continue();
    });
    await moreComments.evaluate(button=>{const control=button as HTMLButtonElement;control.click();control.click();control.click();});
    await page.waitForFunction(()=>document.querySelectorAll(".material-comments > li").length===36);
    assert.equal(olderRequests,1);
    const bodies=await page.locator(".material-comments > li > p").allTextContents();
    assert.equal(new Set(bodies).size,36);
    assert.equal(await moreComments.isVisible(),false);
    // Control the clock and the pulse order without depending on window focus in headless Chromium.
    await page.route("**/api/v1/material-study*",async route=>{
      const body=new URLSearchParams(route.request().postData()??"");
      if(["pulse","pause"].includes(body.get("operation")??""))await route.fulfill({status:204});
      else await route.continue();
    });
    await page.goto(new URL("/materiais?kind=video&id="+video,origin).href);
    await page.getByRole("heading",{name:"Vídeo de proporções"}).waitFor();
    const clientId=await page.evaluate(()=>sessionStorage.getItem("atlas-study-tab"));
    assert.ok(clientId);
    for(const elapsed of [115,125,135,145]){
      now=at(elapsed);
      const response=await post("/api/v1/material-study",{entry:video,clientId,operation:"pulse"});
      assert.equal(response.status(),200);
      assert.equal((await response.json()).seconds,elapsed-115);
    }
    await page.reload();
    await page.getByRole("button",{name:"Concluir estudo"}).click();
    await page.getByRole("button",{name:"Estudo concluído"}).waitFor();
    await page.getByLabel("Seu comentário").fill("Comparei as medidas.");
    await page.getByRole("button",{name:"Publicar comentário"}).click();
    await page.getByText("Comparei as medidas.").waitFor();
    assert.equal((await post("/api/v1/material-comments",{entry:draft,operation:"post",body:"falso"})).status(),404);
    const otherContext=await browser.newContext();
    assert.equal((await otherContext.request.post(new URL("/api/v1/login",origin).href,{headers:{origin:origin.origin},
      form:{email:"other@example.test",password}})).status(),204);
    const oldProfile=await (await otherContext.request.get(new URL("/api/v1/student-profile",origin).href)).json();
    assert.equal(oldProfile.profile.avatar.custom.hair,5);
    const legacy=await otherContext.newPage();
    await legacy.goto(new URL("/perfil",origin).href);
    await legacy.getByRole("button",{name:"Criar avatar"}).click();
    assert.equal(await legacy.getByLabel("Corpo",{exact:true}).inputValue(),"2");
    assert.equal(await legacy.getByLabel("Cor do corpo",{exact:true}).inputValue(),"#d48b5a");
    await legacy.close();
    const comments=await (await context.request.get(new URL("/api/v1/material-comments?entry="+video,origin).href)).json();
    const deleteForm={operation:"delete",id:comments.comments[0].id};
    assert.equal((await otherContext.request.post(new URL("/api/v1/material-comments",origin).href,{headers:{origin:origin.origin},form:deleteForm})).status(),404);
    page.once("dialog",dialog=>dialog.accept());
    await page.getByRole("button",{name:"Excluir comentário",exact:true}).click();
    await page.getByText("Ainda não há comentários.").waitFor();
    assert.deepEqual(errors,[]);

    if(process.env.ATLAS_BROWSER_EVIDENCE){
      const out=process.env.ATLAS_BROWSER_EVIDENCE;
      await mkdir(out,{recursive:true});
      await page.screenshot({path:join(out,"atlas-materiais-mobile.png"),fullPage:true});
      await page.goto(new URL("/perfil",origin).href);
      await page.getByRole("heading",{name:"Identidade"}).waitFor();
      await page.screenshot({path:join(out,"atlas-perfil-mobile.png"),fullPage:true});
      await page.setViewportSize({width:1440,height:1000});
      await page.goto(origin.href);
      await page.getByRole("button",{name:"Abrir a lição de proporções"}).waitFor();
      await page.screenshot({path:join(out,"atlas-calendario-desktop.png"),fullPage:true});
    }
    await otherContext.close();
    await context.close();
  }finally{
    await browser?.close();
    if(server)await new Promise<void>(resolve=>server!.close(()=>resolve()));
    await pool?.end();
    await admin.query("DROP DATABASE "+db);
    await admin.end();
  }
});
