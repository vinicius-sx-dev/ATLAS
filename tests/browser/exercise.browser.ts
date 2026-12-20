import assert from "node:assert/strict";
import { randomBytes, randomUUID } from "node:crypto";
import { createServer } from "node:http";
import { test } from "node:test";
import {mkdir,readFile} from "node:fs/promises";
import {join} from "node:path";
import { chromium } from "playwright-core";
import { Pool } from "pg";
import { createAiProvider } from "../../apps/api/ai/provider.ts";
import { editorialAction, saveEditorial } from "../../apps/api/editorial.ts";
import { createAuthServer } from "../../apps/api/http.ts";
import { hashPassword } from "../../apps/api/identity-secrets.ts";

import { pdfFixture } from "../fixtures/answer-pdf.ts";
import { notebookFixture } from "../fixtures/notebook-image.ts";

const connectionString = process.env.ATLAS_TEST_DATABASE_URL;
if (!connectionString) throw new Error("ATLAS_TEST_DATABASE_URL is required for browser tests");

test("photo transcription confirmation and formative partial credit use the real provider protocol", async () => {
  const pool = new Pool({connectionString});
  const skill = randomUUID();
  const ids = Array.from({length:4}, () => randomUUID());
  const emails = ids.map((id) => id + "@example.test");
  const password = "open-answer browser fixture";
  let visionCalls = 0;
  let gradeCalls = 0;
  let pdfPages = 0;
  const answer = "1² + 2² + 3² = 1 + 4 + 9. Resultado: 13.";
  const alternative="n(n+1)(2n+1)÷6 = 3×4×7÷6 = 14.";
  const harness = createServer(async (request,response) => {
    const chunks: Buffer[] = [];
    for await (const chunk of request) chunks.push(chunk);
    const body = JSON.parse(Buffer.concat(chunks).toString("utf8"));
    const vision = body.model === "vision-fixture";
    if (vision) {
      visionCalls++;
      const images = body.input[0].content.filter((part: {type:string}) => part.type === "input_image");
      if (visionCalls <= 2) assert.match(images[0].image_url, /^data:image\/png;base64,/);
      else {
        assert.ok(images.every((image: {image_url:string}) => image.image_url.startsWith("data:image/jpeg;base64,")));
        pdfPages = images.length;
      }
    } else gradeCalls++;
    const essay = JSON.stringify(body.input).includes("cinco competências ENEM") || JSON.stringify(body.input).includes("cinco dimensões descritas no Anexo D") || JSON.stringify(body.input).includes("orientações oficiais ITA 2027");
    const essayMarks = Array.from({length:5}, (_,index) => ({
      criterion:index+1,score:index === 0 ? 12 : 16,rationale:"Justificativa formativa de teste.",start:0,end:10,
    }));
    const alternate = !essay && !vision && JSON.stringify(body.input).includes(alternative);
    const result = alternate ? {marks:[{criterion:1,score:70,rationale:"Fórmula de soma de quadrados aplicada corretamente.",start:0,end:alternative.length},{criterion:2,score:30,rationale:"Aritmética e resultado corretos.",start:0,end:alternative.length}]} : essay ? {marks:essayMarks} : vision ? {text:answer,uncertainPages:visionCalls === 1 ? [1] : [],regions:visionCalls === 1 ? [{page:1,x:10,y:20,width:400,height:100}] : []} : {marks:[
      {criterion:1,score:70,rationale:"Método correto.",start:0,end:16},
      {criterion:2,score:0,rationale:"Resultado incorreto.",start:null,end:null},
    ]};
    response.setHeader("content-type","application/json");
    response.end(JSON.stringify({status:"completed",output:[{type:"message",content:[{type:"output_text",text:JSON.stringify(result)}]}]}));
  });
  const publicUrl = new URL("http://127.0.0.1");
  let server: ReturnType<typeof createAuthServer> | undefined;
  try {
    await new Promise<void>((resolve,reject) => { harness.once("error",reject); harness.listen(0,"127.0.0.1",resolve); });
    const upstream = harness.address();
    assert.ok(upstream && typeof upstream !== "string");
    const provider = createAiProvider({
      NODE_ENV:"test",AI_ENABLED:"true",AI_PROVIDER:"openai-compatible",AI_BASE_URL:`http://127.0.0.1:${upstream.port}/v1`,
      AI_API_KEY:"test-harness",AI_CHAT_MODEL:"chat-fixture",AI_VISION_MODEL:"vision-fixture",AI_EMBEDDING_MODEL:"embed-fixture",
    });
    assert.ok(provider);
    await pool.query(`
      INSERT INTO atlas_user(id,email,password_hash,verified_at,role)
      SELECT id,email,$1,now(),role FROM unnest($2::uuid[],$3::text[],$4::text[]) value(id,email,role)
    `, [await hashPassword(password),ids,emails,["editor","reviewer","student","student"]]);
    await pool.query("INSERT INTO curriculum_skill(id,code,subject,title) VALUES ($1,$1::uuid::text,'Matemática','Teste')",[skill]);
    const author = {id:ids[0],role:"editor"};
    const question = await saveEditorial(pool,author,{
      kind:"open_question",skill,family:"exercise-fixture",title:"Questão de método",
      blocks:[
        {kind:"prompt",body:"Calcule 1² + 2² + 3² e demonstre o método."},
        {kind:"rubric",body:"Método",points:70},{kind:"rubric",body:"Resultado",points:30},
        {kind:"reference",body:"Fixture",url:"https://example.test/fixture",rights:"Fixture de teste local"},
      ],
    });
    await editorialAction(pool,author,question.id,1,"submit");
    await editorialAction(pool,{id:ids[1],role:"reviewer"},question.id,1,"publish");
    const theme = await saveEditorial(pool,author,{
      kind:"open_question",skill,family:"essay-fixture",title:"Tema formativo de redação",
      blocks:[
        {kind:"prompt",body:"Discuta o acesso à leitura em comunidades brasileiras."},
        ...["Registro formal","Tema","Argumentação","Coesão","Intervenção"].map((body) => ({kind:"rubric",body,points:20})),
        {kind:"reference",body:"Cartilha do Participante",url:"https://www.gov.br/inep/pt-br/areas-de-atuacao/avaliacao-e-exames-educacionais/enem",rights:"Referência pública bibliográfica"},
      ],
    });
    await editorialAction(pool,author,theme.id,1,"submit");
    await editorialAction(pool,{id:ids[1],role:"reviewer"},theme.id,1,"publish");
    const itaTheme=await saveEditorial(pool,author,{
      kind:"open_question",skill,family:"ita-essay-fixture",title:"Tema ITA de teste",
      blocks:[{kind:"prompt",body:"Discuta como a curiosidade científica influencia decisões coletivas."},
      ...["Tema","Tipo textual","Coerência","Coesão","Modalidade"].map(body=>({kind:"rubric",body,points:20})),
      {kind:"reference",body:"Orientações oficiais",url:"https://www.vestibular.ita.br/orientacoes_redacao_2027.pdf",rights:"Referência pública bibliográfica"}]
    });
    await editorialAction(pool,author,itaTheme.id,1,"submit");
    await editorialAction(pool,{id:ids[1],role:"reviewer"},itaTheme.id,1,"publish");
    const transferTheme=await saveEditorial(pool,author,{
      kind:"open_question",skill,family:"enem-transfer-fixture",title:"Tema ENEM independente",
      blocks:[{kind:"prompt",body:"Discuta a participação comunitária em projetos culturais."},
      ...["Registro formal","Tema","Argumentação","Coesão","Intervenção"].map(body=>({kind:"rubric",body,points:20})),
      {kind:"reference",body:"Referência INEP 2026",url:"https://www.gov.br/inep/pt-br/centrais-de-conteudo/acervo-linha-editorial/publicacoes-institucionais/avaliacoes-e-exames-da-educacao-basica/a-redacao-do-enem-2026-cartilha-do-a-participante",rights:"Referência bibliográfica"}]
    });
    await editorialAction(pool,author,transferTheme.id,1,"submit");
    await editorialAction(pool,{id:ids[1],role:"reviewer"},transferTheme.id,1,"publish");
    server = createAuthServer(pool,randomBytes(32),publicUrl,provider);
    await new Promise<void>((resolve,reject) => { server!.once("error",reject); server!.listen(0,"127.0.0.1",resolve); });
    const address = server.address();
    assert.ok(address && typeof address !== "string");
    publicUrl.port = String(address.port);
    const browser = await chromium.launch({executablePath:process.env.ATLAS_BROWSER_EXECUTABLE});
    try {
      const [learner,other] = await Promise.all(emails.slice(2).map(async (email) => {
        const context = await browser.newContext({viewport:{width:390,height:844},hasTouch:true});
        assert.equal((await context.request.post(new URL("/api/v1/login",publicUrl).href,{
          headers:{origin:publicUrl.origin},form:{email,password},
        })).status(),204);
        return context;
      }));
      const page = await learner.newPage();
      page.setDefaultTimeout(7000);
      await page.goto(new URL("/questao?id="+question.id,publicUrl).href);
      const png = notebookFixture(false);
      await page.getByLabel("Foto ou PDF").setInputFiles({name:"resposta.png",mimeType:"image/png",buffer:png});
      await page.getByRole("button",{name:"Registrar resposta"}).tap();
      await page.getByRole("button",{name:"Transcrever anexo"}).tap();
      await page.getByText(/Confira os trechos ilegíveis/).waitFor();
      assert.equal(gradeCalls,0);
      assert.equal(await page.getByRole("button",{name:"Solicitar feedback por critério"}).count(),0);
      await page.getByLabel("Transcrição conferida").fill(answer);
      await page.getByRole("button",{name:"Confirmar transcrição"}).tap();
      await page.getByRole("button",{name:"Solicitar feedback por critério"}).tap();
      await page.getByText("Avaliação formativa: 70/100").waitFor();
      const { rows: [row] } = await pool.query("SELECT id,artifact_id,state,score FROM open_attempt WHERE owner_id=$1",[ids[2]]);
      assert.equal(row.state,"graded");
      assert.equal(row.score,70);
      const crossRead = await other.request.get(new URL("/api/v1/open-attempts?id="+row.id,publicUrl).href);
      assert.equal(crossRead.status(),404);
      const crossUse = await other.request.post(new URL("/api/v1/open-attempts",publicUrl).href,{
        headers:{origin:publicUrl.origin},form:{question:question.id,operation:"create",artifact:row.artifact_id},
      });
      assert.equal(crossUse.status(),409);
      const upload = await learner.request.post(new URL("/api/v1/answer-artifacts",publicUrl).href,{
        headers:{origin:publicUrl.origin,"content-type":"image/png"},data:Buffer.from("<script>reject</script>"),
      });
      assert.equal(upload.status(),400);
      await page.getByLabel("Motivo da contestação").fill("Verifique a pontuação do método.");
      await page.getByRole("button",{name:"Contestar avaliação"}).tap();
      await page.getByText("Contestação em análise.").waitFor();
      assert.equal((await learner.request.get(new URL("/api/v1/editorial/appeals",publicUrl).href)).status(),403);
      const reviewer = await browser.newContext();
      assert.equal((await reviewer.request.post(new URL("/api/v1/login",publicUrl).href,{
        headers:{origin:publicUrl.origin},form:{email:emails[1],password},
      })).status(),204);
      const review = await reviewer.newPage();
      review.setDefaultTimeout(7000);
      await review.goto(new URL("/correcoes",publicUrl).href);
      await review.getByRole("button",{name:"Questão de método"}).click();
      await review.getByRole("group",{name:"Método · até 70"}).getByLabel("Pontos").fill("65");
      await review.getByLabel("Parecer").fill("A etapa de método recebeu 65 pontos na revisão humana.");
      await review.getByRole("button",{name:"Registrar revisão"}).click();
      await review.getByText("Revisão registrada.").waitFor();
      const updated = await learner.request.get(new URL("/api/v1/open-attempts?id="+row.id,publicUrl).href);
      const {attempt:rescored} = await updated.json();
      assert.equal(rescored.score,65);
      assert.equal(rescored.assessment_version,2);
      const assessments = await pool.query("SELECT version,score FROM open_attempt_assessment WHERE attempt_id=$1 ORDER BY version",[row.id]);
      assert.deepEqual(assessments.rows,[{version:1,score:70},{version:2,score:65}]);
      const evidence = await pool.query("SELECT assessment_version FROM open_attempt_evidence WHERE attempt_id=$1",[row.id]);
      assert.deepEqual(evidence.rows,[{assessment_version:2}]);
      const ledger=await pool.query("SELECT source_version,score::float8,human_reviewed FROM learning_evidence_event WHERE source_kind='open' AND source_key=$1 ORDER BY source_version",[row.id]);
      assert.deepEqual(ledger.rows,[{source_version:1,score:0.7,human_reviewed:false},{source_version:2,score:0.65,human_reviewed:true}]);
      const current=await pool.query("SELECT source_version FROM current_learning_evidence WHERE source_kind='open' AND source_key=$1",[row.id]);
      assert.deepEqual(current.rows,[{source_version:2}]);
      assert.equal(visionCalls,1);
      assert.equal(gradeCalls,1);
      const otherPage = await other.newPage();
      otherPage.setDefaultTimeout(7000);
      await otherPage.goto(new URL("/questao?id="+question.id,publicUrl).href);
      await otherPage.getByLabel("Foto ou PDF").setInputFiles({name:"caderno-legivel.png",mimeType:"image/png",buffer:notebookFixture(true)});
      await otherPage.getByRole("button",{name:"Registrar resposta"}).tap();
      await otherPage.getByRole("button",{name:"Transcrever anexo"}).tap();
      await otherPage.getByLabel("Transcrição conferida").waitFor();
      assert.equal(await otherPage.getByText(/Confira os trechos ilegíveis/).count(),0);
      await otherPage.getByRole("button",{name:"Confirmar transcrição"}).tap();
      await otherPage.getByRole("button",{name:"Solicitar feedback por critério"}).tap();
      await otherPage.getByText("Avaliação formativa: 70/100").waitFor();
      await page.getByLabel("Foto ou PDF").setInputFiles({name:"resposta.pdf",mimeType:"application/pdf",buffer:pdfFixture()});
      await page.getByRole("button",{name:"Registrar resposta"}).tap();
      const [pdfResponse] = await Promise.all([
        page.waitForResponse((response) => response.request().postData()?.includes("operation=transcribe") === true),
        page.getByRole("button",{name:"Transcrever anexo"}).tap(),
      ]);
      assert.equal(pdfResponse.status(),200);
      await page.waitForFunction(() => document.querySelector<HTMLTextAreaElement>("#attempt-details textarea")?.value.includes("Resultado: 13."));
      assert.equal(pdfPages,2);
      assert.equal(await page.getByText(/Confira os trechos ilegíveis/).count(),0);
      await page.getByRole("button",{name:"Confirmar transcrição"}).tap();
      await page.getByRole("button",{name:"Solicitar feedback por critério"}).tap();
      await page.getByText("Avaliação formativa: 70/100").waitFor();
      await page.getByLabel("Resposta e raciocínio").fill(answer);
      await page.getByRole("button",{name:"Registrar resposta"}).tap();
      await page.getByRole("button",{name:"Solicitar feedback por critério"}).tap();
      await page.getByText("Avaliação formativa: 70/100").waitFor();
      assert.equal(gradeCalls,4);
      await otherPage.getByLabel("Resposta e raciocínio").fill("n(n+1)(2n+1)");
      await otherPage.getByRole("button",{name:"÷",exact:true}).tap();
      await otherPage.getByLabel("Resposta e raciocínio").press("End");
      await otherPage.getByLabel("Resposta e raciocínio").pressSequentially("6 = 3×4×7÷6 = 14.");
      assert.equal(await otherPage.getByLabel("Resposta e raciocínio").inputValue(),alternative);
      await otherPage.getByRole("button",{name:"Registrar resposta"}).tap();
      await otherPage.getByRole("button",{name:"Solicitar feedback por critério"}).tap();
      await otherPage.getByText("Avaliação formativa: 100/100").waitFor();
      assert.equal(gradeCalls,5);
      const registration = await reviewer.request.post(new URL("/api/v1/editorial/essay-themes",publicUrl).href,{
        headers:{origin:publicUrl.origin},form:{entry:theme.id,revision:"1"},
      });
      assert.equal(registration.status(),204);
      assert.equal((await reviewer.request.post(new URL("/api/v1/editorial/essay-themes",publicUrl).href,{headers:{origin:publicUrl.origin},form:{entry:itaTheme.id,revision:"1",policy:"ita-2027-atlas1"}})).status(),409);
      for(const [entry,policy] of [[itaTheme.id,"ita-2027-atlas2"],[transferTheme.id,"enem-2026-v1"]]){
        assert.equal((await reviewer.request.post(new URL("/api/v1/editorial/essay-themes",publicUrl).href,{headers:{origin:publicUrl.origin},form:{entry,revision:"1",policy}})).status(),204);
      }
      await assert.rejects(pool.query("UPDATE essay_theme SET rubric_version='ita-2027-atlas1' WHERE entry_id=$1",[itaTheme.id]),/immutable/);
      await page.goto(new URL("/redacao",publicUrl).href);
      await page.getByRole("button",{name:"Tema formativo de redação",exact:true}).tap();
      await page.getByLabel("Texto da redação").fill("A leitura forma repertório e amplia a participação social. Incentivar bibliotecas comunitárias é uma medida de inclusão.");
      await page.getByRole("button",{name:"Registrar versão"}).tap();
      await page.getByRole("button",{name:"Solicitar feedback da redação"}).tap();
      await page.getByText("Estimativa formativa: 760/1000").waitFor();
      assert.equal(await page.locator("#essay-feedback mark").count(),1);
      await page.locator("#essay-feedback form").first().getByRole("textbox").fill("Exercício: revisão de concordância.");
      await page.locator("#essay-feedback form").first().getByRole("button",{name:"Salvar exercício"}).tap();
      await page.getByText("Exercício salvo separadamente da nota.").waitFor();
      await page.getByText("Exercício realizado: Exercício: revisão de concordância.").waitFor();
      const practiceOverview=await (await learner.request.get(new URL("/api/v1/essays",publicUrl).href)).json();
      assert.equal(practiceOverview.practices.length,1);
      const deniedPractice=await other.request.post(new URL("/api/v1/essay-practice",publicUrl).href,{headers:{origin:publicUrl.origin},form:{attempt:practiceOverview.practices[0].attempt_id,version:"1",criterion:"1",response:"attempted cross-user access"}});
      assert.equal(deniedPractice.status(),409);
      await page.getByRole("button",{name:"Reescrever esta versão"}).tap();
      await page.getByLabel("Texto da redação").fill("A leitura amplia a participação social. O município pode financiar bibliotecas locais para ampliar o acesso a livros.");
      await page.getByRole("button",{name:"Registrar versão"}).tap();
      await page.getByRole("button",{name:"Solicitar feedback da redação"}).tap();
      await page.getByText("Estimativa formativa: 760/1000").waitFor();
      await page.getByRole("button",{name:/Reescrita assistida/}).waitFor();
      const actual = await (await learner.request.get(new URL("/api/v1/essays",publicUrl).href)).json();
      assert.equal(actual.history.length,2);
      assert.equal(actual.history[0].rewrite_of,actual.history[1].id);
      assert.deepEqual(actual.history[0].competencies,[12,16,16,16,16]);
      await page.getByRole("button",{name:"Tema ITA de teste",exact:true}).tap();
      await page.getByText(/25 a 35 linhas na folha oficial/).waitFor();
      await page.getByLabel("Texto da redação").fill("A curiosidade científica exige evidência e reflexão sobre consequências coletivas.");
      await page.getByRole("button",{name:"Registrar versão"}).tap();
      await page.getByRole("button",{name:"Solicitar feedback da redação"}).tap();
      await page.getByText("Estimativa formativa: 76/100",{exact:true}).waitFor();
      await page.getByText("Escala interna Atlas; não é nota oficial ITA.").waitFor();
      await page.getByRole("heading",{name:/Aderência ao tema · 12/}).waitFor();
      await page.getByRole("button",{name:"Tema ENEM independente",exact:true}).tap();
      await page.getByText(/até 30 linhas na folha oficial/).waitFor();
      await page.getByLabel("Texto da redação").fill("Projetos culturais comunitários ampliam o acesso ao patrimônio e incentivam participação.");
      await page.getByRole("button",{name:"Registrar versão"}).tap();
      await page.getByRole("button",{name:"Solicitar feedback da redação"}).tap();
      await page.getByText("Estimativa formativa: 760/1000",{exact:true}).waitFor();
      const longitudinal=await (await learner.request.get(new URL("/api/v1/essays",publicUrl).href)).json();
      assert.equal(longitudinal.history.length,4);
      assert.equal(longitudinal.history.filter((item:{rubric_version:string})=>item.rubric_version==="ita-2027-atlas2").length,1);
      assert.equal(longitudinal.practices.length,1);
      assert.ok(longitudinal.history.some((item:{entry_id:string;repeated_theme:boolean})=>item.entry_id===transferTheme.id&&!item.repeated_theme));
      assert.equal(await page.locator("#essay-versions meter").count(),4);
      await page.getByRole("heading",{name:/ITA · evolução/}).waitFor();
      await page.getByRole("heading",{name:/ENEM · evolução.*enem-2025-v1/}).waitFor();await page.getByRole("heading",{name:/ENEM · evolução.*enem-2026-v1/}).waitFor();
      if(process.env.ATLAS_BROWSER_EVIDENCE){
        await mkdir(process.env.ATLAS_BROWSER_EVIDENCE,{recursive:true});
        await page.screenshot({path:join(process.env.ATLAS_BROWSER_EVIDENCE,"redacao-mobile.png"),fullPage:true});
      }
      await page.goto(new URL("/privacidade",publicUrl).href);
      await page.getByText("Conta de aluno autenticada.").waitFor();
      const preference=page.getByLabel("Permitir participação opcional");
      await preference.waitFor();
      assert.equal(await preference.isChecked(),false);
      await preference.check();
      await page.getByRole("button",{name:"Salvar preferência"}).tap();
      await page.getByText(/Preferência registrada/).waitFor();
      await page.reload();
      await page.getByLabel("Permitir participação opcional").waitFor();
      assert.equal(await preference.isChecked(),true);
      await preference.uncheck();
      await page.getByRole("button",{name:"Salvar preferência"}).tap();
      await page.getByText("Participação desativada.").waitFor();
      assert.equal((await reviewer.request.get(new URL("/api/v1/privacy/research",publicUrl).href)).status(),403);
      assert.equal((await learner.request.post(new URL("/api/v1/privacy/research",publicUrl).href,{headers:{origin:"https://unrelated.example.test"},form:{optedIn:"true"}})).status(),403);
      const downloadEvent=page.waitForEvent("download");
      await page.getByRole("link",{name:"Exportar meus dados"}).tap();
      const download=await downloadEvent;
      const exported=(await readFile(await download.path(),"utf8")).trim().split("\n").map(line=>JSON.parse(line));
      assert.equal(exported.at(-1).complete,true);
      assert.equal(exported.find(item=>item.section==="account").row.id,ids[2]);
      assert.ok(exported.some(item=>item.section==="artifacts"&&item.row.base64));
      assert.equal(exported.filter(item=>item.section==="essays").length,4);
      assert.equal(exported.filter(item=>item.section==="open_attempts").length,7);
      assert.equal(exported.filter(item=>item.section==="essay_practice").length,1);
      assert.ok(!JSON.stringify(exported).includes(ids[3]));
      assert.ok(!JSON.stringify(exported).includes("password_hash"));
      assert.equal((await reviewer.request.get(new URL("/api/v1/privacy/export",publicUrl).href)).status(),403);
      const deletion=new URL("/api/v1/privacy/delete",publicUrl).href;
      assert.equal((await learner.request.post(deletion,{headers:{origin:"https://unrelated.example.test"},form:{confirmation:"EXCLUIR",password}})).status(),403);
      await page.getByLabel("Senha atual").fill("wrong password");
      await page.getByLabel("Digite EXCLUIR").fill("EXCLUIR");
      await page.getByRole("button",{name:"Excluir definitivamente"}).tap();
      await page.getByText(/Não foi possível excluir a conta/).waitFor();
      await page.getByLabel("Senha atual").fill(password);
      await page.getByRole("button",{name:"Excluir definitivamente"}).tap();
      await page.getByText("Conta excluída do banco ativo.").waitFor();
      assert.equal((await learner.request.get(new URL("/api/v1/session",publicUrl).href)).status(),401);
      assert.equal((await learner.request.get(new URL("/api/v1/privacy/export",publicUrl).href)).status(),401);
      for(const [table,column] of [["atlas_user","id"],["private_answer_artifact","owner_id"],["open_attempt","owner_id"],["user_session","user_id"]]){
        assert.equal((await pool.query(`SELECT 1 FROM ${table} WHERE ${column}=$1`,[ids[2]])).rowCount,0);
      }
      assert.equal((await pool.query("SELECT 1 FROM open_attempt WHERE owner_id=$1",[ids[3]])).rowCount,2);
      assert.equal((await other.request.get(new URL("/api/v1/session",publicUrl).href)).status(),200);
    } finally { await browser.close(); }
  } finally {
    if (server?.listening) await new Promise<void>((resolve) => server!.close(() => resolve()));
    if (harness.listening) await new Promise<void>((resolve) => harness.close(() => resolve()));
    await pool.query("DELETE FROM atlas_user WHERE id=ANY($1::uuid[])",[ids]);
    await pool.query("DELETE FROM essay_theme WHERE entry_id IN (SELECT id FROM editorial_entry WHERE skill_id=$1)",[skill]);
    for (const table of ["editorial_action","editorial_block","editorial_revision"]) {
      await pool.query(`DELETE FROM ${table} WHERE entry_id IN (SELECT id FROM editorial_entry WHERE skill_id=$1)`,[skill]);
    }
    await pool.query("DELETE FROM editorial_entry WHERE skill_id=$1",[skill]);
    await pool.query("DELETE FROM curriculum_skill WHERE id=$1",[skill]);
    await pool.end();
  }
});
