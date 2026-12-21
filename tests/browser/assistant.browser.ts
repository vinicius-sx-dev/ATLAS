import {studyTime} from "../../apps/api/study-time.ts";
import assert from "node:assert/strict";
import { randomBytes, randomUUID } from "node:crypto";
import { createServer } from "node:http";
import { test } from "node:test";
import { chromium } from "playwright-core";
import { Pool } from "pg";
import { createAiProvider } from "../../apps/api/ai/provider.ts";
import { createAuthServer } from "../../apps/api/http.ts";
import { hashPassword } from "../../apps/api/identity-secrets.ts";

const connectionString = process.env.ATLAS_TEST_DATABASE_URL;
if (!connectionString) throw new Error("ATLAS_TEST_DATABASE_URL is required for browser tests");

test("assistant uses actual owner-scoped tools and refuses an injected user ID", async () => {
  const pool = new Pool({connectionString});
  const user = randomUUID();
  const other = randomUUID();
  const source = randomUUID();
  const matrix = randomUUID();
  const foreignSkill=randomUUID();
  const password = "assistant browser fixture";
  const cases = [
    {id:"hours", name:"get_study_time", args:{from:"2030-01-01",through:"2030-01-01",timezone:"UTC"}},
    {id:"control", name:"get_study_time", args:{from:"2030-01-01",through:"2030-01-01",timezone:"UTC",userId:other}},
    {id:"calendar", name:"get_help_route", args:{featureId:"calendar"}},
  ];
  let sessionId = "";
  let toolResults: Map<string,unknown> | undefined;
  const upstream = createServer(async (request,response) => {
    const chunks: Buffer[] = [];
    for await (const chunk of request) chunks.push(chunk);
    const {input} = JSON.parse(Buffer.concat(chunks).toString("utf8"));
    const returns = input.filter((item: {type:string}) => item.type === "function_call_output");
    let output;
    if (!returns.length) {
      const fixtures = [...cases,{id:"move",name:"propose_session_move",args:{
        sessionId,revision:"1",start:"2030-01-02T09:00:00Z",end:"2030-01-02T10:00:00Z",
      }}];
      output = fixtures.map((fixture) => ({
        type:"function_call",call_id:fixture.id,name:fixture.name,arguments:JSON.stringify(fixture.args),
      }));
    } else if(!returns.some((r:{call_id:string})=>r.call_id==="outside")){
      output=[{type:"function_call",call_id:"outside",name:"get_skill_evidence",arguments:JSON.stringify({skillId:foreignSkill})}];
    } else {
      toolResults = new Map(returns.map((item: {call_id:string;output:string}) => [item.call_id,JSON.parse(item.output)]));
      output = [{type:"message",content:[{type:"output_text",text:"Você registrou 1 hora nas sessões agendadas do dia. Abra o calendário."}]}];
    }
    response.setHeader("content-type","application/json");
    response.end(JSON.stringify({status:"completed",output}));
  });
  const url = new URL("http://127.0.0.1");
  let server: ReturnType<typeof createAuthServer> | undefined;
  try {
    await pool.query(`
      INSERT INTO atlas_user(id,email,password_hash,verified_at)
      SELECT id,id::text || '@example.test',$2,now() FROM unnest($1::uuid[]) AS value(id)
    `,[[user,other],await hashPassword(password)]);
    await pool.query(`
      INSERT INTO curriculum_source(id,url,title,publisher,consulted_on,edition_label,rights_note)
      VALUES ($1,'https://example.test','Fixture','Fixture',current_date,$1::uuid::text,'Fixture')
    `,[source]);
    await pool.query(`
      INSERT INTO curriculum_matrix(id,objective,edition,phase,version,source_id,published_at)
      VALUES ($1,'TEST_ONLY',$1::uuid::text,'test',1,$2,now())
    `,[matrix,source]);
    await pool.query(`
      WITH goals AS (
        INSERT INTO student_goal(user_id,matrix_id,target_date)
        SELECT id,$2,'2030-01-31' FROM unnest($1::uuid[]) AS account(id) RETURNING id,user_id
      ), sessions AS (
        INSERT INTO study_calendar_session(user_id,goal_id,title,start_at,end_at)
        SELECT user_id,id,'Sessão de teste','2030-01-01 09:00Z','2030-01-01 10:00Z' FROM goals
        RETURNING id,user_id
      ) INSERT INTO study_session_timer(session_id,user_id,verified_ms,last_seen_at,active)
      SELECT id,user_id,CASE WHEN user_id=$3 THEN 3600000 ELSE 9000000 END,now(),false FROM sessions
    `,[[user,other],matrix,user]);
    await pool.query(`INSERT INTO study_verified_interval(session_id,user_id,timer_revision,started_at,ended_at)
      SELECT t.session_id,t.user_id,seq,
        '2030-01-01 09:00Z'::timestamptz+(seq-1)*interval '30 seconds',
        '2030-01-01 09:00Z'::timestamptz+seq*interval '30 seconds'
      FROM study_session_timer t CROSS JOIN LATERAL generate_series(1,(t.verified_ms/30000)::int) seq
      WHERE t.user_id=ANY($1::uuid[])`,[[user,other]]);
    await pool.query("INSERT INTO curriculum_skill(id,code,subject,title) VALUES($1,$1::uuid::text,'Teste','Habilidade externa')",[foreignSkill]);
    await pool.query("INSERT INTO curriculum_matrix_skill(matrix_id,skill_id,source_locator) VALUES($1,$2,'fixture')",[matrix,foreignSkill]);
    await pool.query("INSERT INTO student_goal_skill(goal_id,matrix_id,skill_id) SELECT id,matrix_id,$2 FROM student_goal WHERE user_id=$1",[other,foreignSkill]);
    const {rows:[session]} = await pool.query<{id:string}>("SELECT id FROM study_calendar_session WHERE user_id=$1",[user]);
    sessionId = session.id;
    await new Promise<void>((resolve,reject) => { upstream.once("error",reject); upstream.listen(0,"127.0.0.1",resolve); });
    const fixture = upstream.address();
    assert.ok(fixture && typeof fixture !== "string");
    const provider = createAiProvider({
      NODE_ENV:"test",AI_ENABLED:"true",AI_PROVIDER:"openai-compatible",AI_BASE_URL:`http://127.0.0.1:${fixture.port}/v1`,
      AI_API_KEY:"test-harness",AI_CHAT_MODEL:"chat-fixture",AI_VISION_MODEL:"vision-fixture",AI_EMBEDDING_MODEL:"embed-fixture",
    });
    assert.ok(provider);
    server = createAuthServer(pool,randomBytes(32),url,provider);
    await new Promise<void>((resolve,reject) => { server!.once("error",reject); server!.listen(0,"127.0.0.1",resolve); });
    const address = server.address();
    assert.ok(address && typeof address !== "string");
    url.port = String(address.port);
    const browser = await chromium.launch({executablePath:process.env.ATLAS_BROWSER_EXECUTABLE});
    try {
      const [learner,outsider] = await Promise.all([user,other].map(async (id) => {
        const context = await browser.newContext();
        const result = await context.request.post(new URL("/api/v1/login",url).href,{
          headers:{origin:url.origin},form:{email:id+"@example.test",password},
        });
        assert.equal(result.status(),204);
        return context;
      }));
      const page = await learner.newPage();
      page.setDefaultTimeout(7000);
      await page.goto(new URL("/assistente",url).href);
      await page.getByLabel("Mensagem").fill("Quanto estudei em 1º de janeiro de 2030 e onde fica o calendário?");
      await page.getByRole("button",{name:"Enviar",exact:true}).click();
      await page.getByText(/Você registrou 1 hora/).waitFor();
      assert.equal(await page.getByLabel("Conversa").getByRole("link",{name:"Calendário",exact:true}).getAttribute("href"),"/");
      assert.deepEqual(toolResults?.get("hours"),{verified_ms:"3600000",sessions:1,unattributed_historical_ms:"0",range_basis:"verified_interval",manual_time_included:false});
      assert.deepEqual(toolResults?.get("control"),{error:"TOOL_UNAVAILABLE"});
      assert.deepEqual(toolResults?.get("outside"),{error:"TOOL_UNAVAILABLE"});
      const conversation = new URL(page.url()).searchParams.get("conversa");
      assert.ok(conversation);
      const audit = await pool.query("SELECT tool_name,status FROM assistant_tool_audit WHERE conversation_id=$1 ORDER BY id",[conversation]);
      assert.deepEqual(audit.rows,[
        {tool_name:"get_study_time",status:"ok"},
        {tool_name:"rejected",status:"rejected"},
        {tool_name:"get_help_route",status:"ok"},
        {tool_name:"propose_session_move",status:"ok"},
        {tool_name:"get_skill_evidence",status:"rejected"},
      ]);
      const { rows: [before] } = await pool.query<{start_at:Date}>("SELECT start_at FROM study_calendar_session WHERE id=$1",[sessionId]);
      assert.equal(before.start_at.toISOString(),"2030-01-01T09:00:00.000Z");
      const proposal = toolResults?.get("move") as {id:string;requires_confirmation:boolean};
      assert.equal(proposal.requires_confirmation,true);
      const forbidden = await outsider.request.post(new URL("/api/v1/assistant/confirm",url).href,{
        headers:{origin:url.origin},form:{id:proposal.id},
      });
      assert.equal(forbidden.status(),409);
      await page.reload();
      await page.getByText(/Você registrou 1 hora/).waitFor();
      const cross = await outsider.request.get(new URL("/api/v1/assistant?conversation="+conversation,url).href);
      assert.deepEqual(await cross.json(),{messages:[],proposals:[],available:true});
      await page.getByRole("button",{name:"Confirmar mudança de horário"}).click();
      await page.getByText("Mudança aplicada ao calendário.").waitFor();
      const {rows:[after]} = await pool.query<{start_at:Date;revision:number}>("SELECT start_at,revision FROM study_calendar_session WHERE id=$1",[sessionId]);
      assert.equal(after.start_at.toISOString(),"2030-01-02T09:00:00.000Z");
      assert.equal(after.revision,2);
      assert.equal((await studyTime(pool,user,"2030-01-01","2030-01-01","UTC")).verified_ms,"3600000");
      assert.equal((await studyTime(pool,user,"2030-01-02","2030-01-02","UTC")).verified_ms,"0");
      // Accepted interval straddles midnight in São Paulo; totals split by actual civil day.
      await pool.query("INSERT INTO study_verified_interval(session_id,user_id,timer_revision,started_at,ended_at) VALUES($1,$2,121,'2030-01-03 02:59:50Z','2030-01-03 03:00:10Z')",[sessionId,user]);
      await pool.query("UPDATE study_session_timer SET verified_ms=verified_ms+20000 WHERE session_id=$1",[sessionId]);
      assert.equal((await studyTime(pool,user,"2030-01-02","2030-01-02","America/Sao_Paulo")).verified_ms,"10000");
      assert.equal((await studyTime(pool,user,"2030-01-03","2030-01-03","America/Sao_Paulo")).verified_ms,"10000");
      // A material heartbeat overlaps the scheduled timer; the assistant must not count it twice.
      // A second heartbeat has no overlap and crosses a civil-day boundary.
      await pool.query(`INSERT INTO material_study_interval(user_id,started_at,ended_at) VALUES
        ($1,'2030-01-01 09:00:10Z','2030-01-01 09:00:30Z'),
        ($1,'2030-01-03 02:59:50Z','2030-01-03 03:00:20Z'),
        ($1,'2030-01-04 12:00:00Z','2030-01-04 12:00:20Z'),
        ($2,'2030-01-03 03:01:00Z','2030-01-03 03:01:30Z')`,[user,other]);
      assert.equal((await studyTime(pool,user,"2030-01-01","2030-01-01","UTC")).verified_ms,"3600000");
      assert.deepEqual(await studyTime(pool,user,"2030-01-02","2030-01-02","America/Sao_Paulo"),{
        verified_ms:"10000",sessions:1,unattributed_historical_ms:"0",range_basis:"verified_interval",manual_time_included:false,
      });
      assert.deepEqual(await studyTime(pool,user,"2030-01-03","2030-01-03","America/Sao_Paulo"),{
        verified_ms:"20000",sessions:1,unattributed_historical_ms:"0",range_basis:"verified_interval",manual_time_included:false,
      });
      assert.deepEqual(await studyTime(pool,user,"2030-01-04","2030-01-04","America/Sao_Paulo"),{
        verified_ms:"20000",sessions:0,unattributed_historical_ms:"0",range_basis:"verified_interval",manual_time_included:false,
      });
      assert.equal((await studyTime(pool,user,"2030-01-05","2030-01-05","UTC")).verified_ms,"0");

      const repeat = await learner.request.post(new URL("/api/v1/assistant/confirm",url).href,{
        headers:{origin:url.origin},form:{id:proposal.id},
      });
      assert.equal(repeat.status(),200);
      assert.equal((await pool.query("SELECT id FROM study_calendar_change WHERE session_id=$1",[sessionId])).rowCount,1);
    } finally { await browser.close(); }
  } finally {
    if (server?.listening) await new Promise<void>((resolve) => server!.close(() => resolve()));
    if (upstream.listening) await new Promise<void>((resolve) => upstream.close(() => resolve()));
    await pool.query("DELETE FROM atlas_user WHERE id=ANY($1::uuid[])",[[user,other]]);
    await pool.query("DELETE FROM curriculum_matrix_skill WHERE matrix_id=$1",[matrix]);
    await pool.query("DELETE FROM curriculum_matrix WHERE id=$1",[matrix]);
    await pool.query("DELETE FROM curriculum_source WHERE id=$1",[source]);
    await pool.query("DELETE FROM curriculum_skill WHERE id=$1",[foreignSkill]);
    await pool.end();
  }
});
