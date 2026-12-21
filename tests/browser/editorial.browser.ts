import assert from "node:assert/strict";
import { randomBytes, randomUUID } from "node:crypto";
import { test } from "node:test";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { Client,Pool } from "pg";
import { chromium } from "playwright-core";
import { createAuthServer } from "../../apps/api/http.ts";
import { hashPassword } from "../../apps/api/identity-secrets.ts";
import { seedCurriculum } from "../../packages/db/seed-curriculum.ts";
import { seedContent } from "../../packages/db/seed-content.ts";
import { seedObjectives } from "../../packages/db/seed-objectives.ts";

const connectionString = process.env.ATLAS_TEST_DATABASE_URL;
if (!connectionString) throw new Error("ATLAS_TEST_DATABASE_URL is required for browser tests");

test("editor drafts structured lesson, independent reviewer publishes and student reads", async () => {
  const database="atlas_editorial_"+randomUUID().replaceAll("-","");
  const admin=new Client({connectionString});
  const connection=new URL(connectionString!);connection.pathname="/"+database;
  const pool = new Pool({ connectionString:connection.href });
  await admin.connect();
  let created=false;
  const publicUrl = new URL("http://127.0.0.1");
  const server = createAuthServer(pool, randomBytes(32), publicUrl);
  const scope = randomUUID();
  const skill = randomUUID();
  const password = "editorial browser fixture";
  const roles = ["editor", "reviewer", "student"];
  const emails = roles.map((role) => `${role}-${scope}@example.test`);
  try {
    await admin.query("CREATE DATABASE "+database);created=true;
    await promisify(execFile)(process.execPath,[new URL("../../packages/db/migrate.ts",import.meta.url).pathname],{env:{...process.env,DATABASE_URL:connection.href}});
    await pool.query(`
      INSERT INTO atlas_user(email,password_hash,verified_at,role)
      SELECT email,$1,now(),role FROM unnest($2::text[],$3::text[]) AS value(email,role)
    `, [await hashPassword(password), emails, roles]);
    await pool.query("INSERT INTO curriculum_skill(id,code,subject,title) VALUES ($1,$1::uuid::text,'Cálculo','Derivadas')", [skill]);
    await new Promise<void>((resolve, reject) => {
      server.once("error", reject);
      server.listen(0, "127.0.0.1", resolve);
    });
    const address = server.address();
    assert.ok(address && typeof address !== "string");
    publicUrl.port = String(address.port);
    const browser = await chromium.launch({ executablePath: process.env.ATLAS_BROWSER_EXECUTABLE });
    try {
      const [editor, reviewer, student] = await Promise.all(emails.map(async (email) => {
        const context = await browser.newContext();
        const response = await context.request.post(new URL("/api/v1/login", publicUrl).href, {
          headers: { origin: publicUrl.origin }, form: { email, password },
        });
        assert.equal(response.status(), 204);
        const page = await context.newPage();
        page.setDefaultTimeout(7000);
        return page;
      }));
      await editor.goto(new URL("/editorial", publicUrl).href);
      await editor.getByRole("button", { name: "Novo material" }).click();
      await editor.getByLabel("Título", { exact: true }).fill("Derivada de uma potência");
      const scopeSelect = editor.getByLabel("Habilidade", { exact: true });
      await scopeSelect.selectOption(skill);
      const values = [
        ["Explicação", "A derivada descreve a taxa instantânea de variação da função."],
        ["Fórmula", "d(x²)/dx = 2x"],
        ["Exemplo resolvido", "Em x = 3, a inclinação é 6."],
        ["Figura", "Gráfico da função quadrática."],
        ["Referência", "Exercício de teste do fluxo editorial."],
      ];
      for (const optionalType of ["formula", "figure"]) {
        await editor.locator("#block-type").selectOption(optionalType);
        await editor.locator("#add-block").click();
      }
      for (const [name, value] of values) {
        const group = editor.getByRole("group", { name, exact: true });
        await group.getByLabel("Conteúdo", { exact: true }).fill(value);
        if (name === "Figura" || name === "Referência") {
          await group.getByLabel("URL da fonte").fill("https://example.test/editorial-fixture");
          await group.getByLabel("Crédito e licença").fill("Fixture automatizada, sem publicação de produção");
        }
      }
      await editor.getByRole("button", { name: "Salvar rascunho" }).click();
      await editor.getByRole("button", { name: "Enviar para revisão" }).click();
      await editor.getByRole("button", { name: /Em revisão/ }).waitFor();
      const privateView = await student.context().request.get(new URL("/api/v1/editorial?kind=lesson", publicUrl).href);
      assert.equal(privateView.status(), 403);
      const draftList = await student.context().request.get(new URL("/api/v1/materials?kind=lesson", publicUrl).href);
      assert.deepEqual(await draftList.json(), { entries: [], hasMore: false, offset: 0 });

      await reviewer.goto(new URL("/editorial?" + new URLSearchParams({kind:"lesson",skillCode:skill.toUpperCase(),state:"submitted"}), publicUrl).href);
      assert.equal(await reviewer.getByLabel("Código exato da habilidade").inputValue(), skill.toUpperCase());
      assert.equal(await reviewer.getByLabel("Estado editorial").inputValue(), "submitted");
      const filtered = await reviewer.context().request.get(new URL("/api/v1/editorial?" + new URLSearchParams({kind:"lesson",skillCode:skill,state:"draft"}), publicUrl).href);
      assert.deepEqual(await filtered.json(), {entries:[],hasMore:false,offset:0});
      const invalid = await reviewer.context().request.get(new URL("/api/v1/editorial?kind=lesson&state=invalid", publicUrl).href);
      assert.equal(invalid.status(), 400);
      await reviewer.getByRole("button", { name: /Derivada de uma potência.*Em revisão/ }).click();
      await reviewer.getByRole("button", { name: "Publicar", exact: true }).click();
      await reviewer.getByText("Nenhum material nesta seleção.").waitFor();
      await reviewer.getByLabel("Estado editorial").selectOption("all");
      await reviewer.getByRole("button", {name:"Buscar",exact:true}).click();
      await reviewer.getByRole("button", { name: /Derivada de uma potência.*Publicado/ }).waitFor();
      const audit=(await (await reviewer.context().request.get(new URL("/api/v1/editorial/coverage",publicUrl).href)).json()).audit;
      assert.equal(audit.releaseApproved,false);
      assert.equal(audit.metrics.find((m:{metric:string;actual:number|null})=>m.metric==="reviewed_lesson_candidates").actual,0);
      assert.equal((await student.context().request.get(new URL("/api/v1/editorial/coverage",publicUrl).href)).status(),403);
      await reviewer.locator("#coverage > summary").click();
      await reviewer.getByText(/Questões nível superior: 0 \/ 100/).waitFor();
      await reviewer.getByRole("heading",{name:"Planejamento editorial — candidatos"}).waitFor();
      assert.match(await reviewer.locator("#candidate-totals").innerText(),/não é publicação/);

      await student.goto(new URL("/materiais", publicUrl).href);
      await student.getByRole("button", { name: /Derivada de uma potência/ }).click();
      await student.getByText("d(x²)/dx = 2x", { exact: true }).waitFor();
      assert.ok(await student.getByRole("link", { name: "Abrir figura na fonte" }).isVisible());
      await student.getByLabel("Seleção").selectOption("resource");
      await student.getByText("Nenhum material nesta seleção.").waitFor();

      await editor.reload();
      await editor.getByRole("button", { name: /Derivada de uma potência.*Publicado/ }).click();
      await editor.getByRole("button", { name: "Criar nova versão" }).click();
      await editor.getByLabel("Título", { exact: true }).fill("Derivada de uma potência · revisão");
      for (const name of ["Fórmula", "Figura"]) {
        await editor.getByRole("group", {name,exact:true}).getByRole("button", {name:"Remover seção"}).click();
      }
      await editor.getByRole("button", { name: "Salvar rascunho" }).click();
      await editor.getByRole("button", { name: /Derivada.*revisão.*v2.*Rascunho/ }).waitFor();
      const publicView = await student.context().request.get(new URL("/api/v1/materials?kind=lesson", publicUrl).href);
      const { entries } = await publicView.json();
      assert.equal(entries[0].title, "Derivada de uma potência");
      assert.equal(entries[0].revision, 1);
      await editor.getByRole("button", { name: "Enviar para revisão" }).click();
      await editor.getByRole("button", { name: /revisão.*v2.*Em revisão/ }).waitFor();
      const forbidden = await editor.context().request.post(new URL("/api/v1/editorial", publicUrl).href, {
        headers: { origin: publicUrl.origin }, form: { id: entries[0].id, revision: "2", operation: "publish" },
      });
      assert.equal(forbidden.status(), 403);
      await reviewer.goto(new URL("/editorial", publicUrl).href);
      await reviewer.getByRole("button", { name: /revisão.*v2.*Em revisão/ }).click();
      const returnNote="Fundamente a alteração do exemplo e confira a unidade no enunciado.";
      await reviewer.getByLabel("Motivo para devolver").fill(returnNote);
      await reviewer.getByRole("button",{name:"Devolver",exact:true}).click();
      await reviewer.getByRole("button",{name:/revisão.*v2.*Devolvido/}).waitFor();
      const onlyReturns=new URL("/api/v1/editorial?kind=lesson&state=returned",publicUrl).href;
      assert.equal((await (await reviewer.context().request.get(onlyReturns)).json()).entries[0].return_reason,returnNote);
      const originalPublic=await (await student.context().request.get(new URL("/api/v1/materials?id="+entries[0].id,publicUrl).href)).json();
      assert.equal(originalPublic.entry.revision,1);
      assert.equal(Object.hasOwn(originalPublic.entry,"return_reason"),false);
      await editor.goto(new URL("/editorial?kind=lesson&state=returned",publicUrl).href);
      await editor.getByRole("button",{name:/revisão.*v2.*Devolvido/}).click();
      await editor.getByText("Ajustes solicitados: "+returnNote,{exact:true}).waitFor();
      await editor.getByRole("button",{name:"Editar rascunho"}).click();
      await editor.getByRole("dialog").getByText("Ajustes solicitados: "+returnNote,{exact:true}).waitFor();
      await editor.getByRole("button",{name:"Salvar rascunho"}).click();
      await editor.getByRole("button",{name:"Enviar para revisão"}).click();
      await editor.getByText("Nenhum material nesta seleção.").waitFor();
      assert.deepEqual((await (await reviewer.context().request.get(onlyReturns)).json()).entries,[]);
      await reviewer.reload();
      await reviewer.getByRole("button",{name:/revisão.*v2.*Em revisão/}).click();
      await reviewer.getByRole("button", { name: "Publicar", exact: true }).click();
      await reviewer.getByRole("button", { name: /revisão.*v2.*Publicado/ }).waitFor();
      const history = await pool.query("SELECT revision,state FROM editorial_revision WHERE entry_id = $1 ORDER BY revision", [entries[0].id]);
      assert.deepEqual(history.rows, [{ revision: 1, state: "superseded" }, { revision: 2, state: "published" }]);
      await editor.goto(new URL("/editorial",publicUrl).href);
      await editor.getByRole("button", { name: /revisão.*v2.*Publicado/ }).click();
      await editor.getByRole("button", { name: "Retirar publicação" }).click();
      await editor.getByRole("button", { name: /revisão.*v2.*Retirado/ }).waitFor();
      const retired = await student.context().request.get(new URL("/api/v1/materials?id=" + entries[0].id, publicUrl).href);
      assert.equal(retired.status(), 404);
      for (const item of [
        { kind: "open_question", title: "Questão de derivada", blocks: [
          ["Enunciado", "Mostre como derivar x²."], ["Critério da rubrica", "Aplicar a regra e justificar a potência."],
          ["Referência", "Documento isolado de teste."],
        ] },
        { kind: "resource", title: "Obra de cálculo", blocks: [
          ["Contexto e utilidade", "Consulta para tópicos de derivadas."], ["Obra externa", "Fonte externa contextual de teste."],
          ["Autoria","Autor fixture"],["Edição e editora","Edição teste"],["Idioma","Português"],["Nível","Graduação"],["Condições de acesso","Fixture por link"],["Data de verificação","2026-12-01"],
        ] },
        {kind:"diagram", title:"Diagrama de teste", blocks:[
          ["Contexto e utilidade","Identificação de inclinação em gráfico."],["Obra externa","Asset de teste local."],
          ["Autoria","Autor fixture"],["Edição e editora","Edição teste"],["Idioma","Português"],["Nível","Graduação"],
          ["Condições de acesso","Fixture por link"],["Data de verificação","2026-12-01"],
          ["Licença ou autorização","CC-BY-4.0"],["Localização exata (figura, páginas ou minutagem)","Figura 1"],["Referência","Prova da licença de teste"]
        ]},
      ]) {
        await editor.getByLabel("Seleção", { exact: true }).selectOption(item.kind);
        await editor.getByRole("button", { name: "Novo material" }).click();
        await editor.getByLabel("Título", { exact: true }).fill(item.title);
        await editor.getByLabel("Habilidade", { exact: true }).selectOption(skill);
        if (item.kind === "open_question") {
          await editor.getByLabel("Família da questão").fill("potencia-uma-variavel");
          await editor.locator("select[name=level]").selectOption("higher_education");
          await editor.locator("textarea[name=levelReason]").fill("Cálculo diferencial de função polinomial.");
          await editor.getByLabel("Pontos", { exact: true }).fill("100");
        }
        for (const [type, text] of item.blocks) {
          const group = editor.getByRole("group", { name: type, exact: true });
          if(type==="Licença ou autorização")await group.locator("select[name=body]").selectOption(text);else await group.getByLabel("Conteúdo", { exact: true }).fill(text);
          if (type === "Referência" || type === "Obra externa") {
            await group.getByLabel("URL da fonte").fill("https://example.test/material");
            await group.getByLabel("Crédito e licença").fill("Fixture isolada");
          }
        }
        await editor.getByRole("button", { name: "Salvar rascunho" }).click();
        await editor.getByRole("button", { name: "Enviar para revisão" }).click();
        await editor.getByRole("button", { name: new RegExp(item.title + ".*Em revisão") }).waitFor();
        await reviewer.reload();
        await reviewer.getByLabel("Seleção", { exact: true }).selectOption(item.kind);
        await reviewer.getByRole("button", { name: new RegExp(item.title + ".*Em revisão") }).click();
        await reviewer.getByRole("button", { name: "Publicar", exact: true }).click();
        await reviewer.getByRole("button", { name: new RegExp(item.title + ".*Publicado") }).waitFor();
        await student.getByLabel("Seleção", { exact: true }).selectOption(item.kind);
        await student.getByRole("button", { name: new RegExp(item.title) }).click();
        await student.getByRole("heading", { name: item.title, exact: true }).waitFor();
        assert.equal(await student.getByRole("heading", { name: "Critério da rubrica" }).count(), 0);
      }
      const mediaAudit=(await (await reviewer.context().request.get(new URL("/api/v1/editorial/coverage",publicUrl).href)).json()).audit;
      assert.equal(mediaAudit.metrics.find((m:{metric:string})=>m.metric==="licensed_diagrams_verified").actual,0);
      await student.getByLabel("Seleção").selectOption("resource");
      await student.getByLabel("Buscar materiais").fill("Obra de cálculo");
      await student.getByRole("button",{name:"Buscar",exact:true}).click();
      await student.getByRole("button",{name:/Obra de cálculo/}).waitFor();
      assert.equal(await student.locator("#entries li").count(),1);
      const found=await (await student.context().request.get(new URL("/api/v1/materials?kind=resource&query=Obra%20de%20cálculo&limit=1",publicUrl).href)).json();
      assert.equal(found.entries.length,1);assert.equal(found.hasMore,false);
      await editor.goto(new URL("/matrizes", publicUrl).href);
      await editor.getByRole("button", { name: "Nova versão de matriz" }).click();
      const matrix = editor.getByRole("dialog");
      await matrix.getByLabel("Objetivo", { exact: true }).fill("Matriz de teste");
      await matrix.getByLabel("Edição", { exact: true }).fill("2030");
      await matrix.getByLabel("Fase", { exact: true }).fill("Primeira");
      await matrix.getByLabel("Título", { exact: true }).fill("Fonte de teste");
      await matrix.getByLabel("Editora ou órgão").fill("Fixture editorial");
      await matrix.getByLabel("Edição da fonte").fill(scope);
      await matrix.getByLabel("URL", { exact: true }).fill("https://example.test/" + scope);
      await matrix.getByLabel("Direitos de uso").fill("Fixture isolada");
      await matrix.locator("[data-field=id]").selectOption(skill);
      await matrix.getByLabel("Página ou seção").fill("Seção 1");
      await matrix.getByLabel("Módulo curricular (opcional)").fill("Derivação");
      await matrix.getByLabel("Exigir avaliação discursiva independente").check();
      await matrix.getByRole("button", { name: "Salvar rascunho" }).click();
      await editor.getByRole("button", { name: "Enviar para revisão" }).click();
      await editor.getByText(/Matriz de teste.*Em revisão/).waitFor();
      const catalog = new URL("/api/v1/curriculum", publicUrl).href;
      assert.deepEqual(await (await student.context().request.get(catalog)).json(), { matrices: [] });
      await reviewer.goto(new URL("/editorial",publicUrl).href);
      await reviewer.locator("#coverage > summary").click();
      const candidate=reviewer.locator("#candidate-matrices details").filter({hasText:"Matriz de teste"});
      await candidate.locator("summary").click();
      assert.match(await candidate.locator("summary").innerText(),/0\/1 habilidades/);
      assert.match(await candidate.locator("p").innerText(),/0\/1 habilidades com mínimo candidato também em todos os pré-requisitos/);
      assert.match(await candidate.locator(":scope > ul > li").innerText(),/lição.*diagnóstico.*proficiência/);
      assert.match(await candidate.locator(":scope > ul > li").innerText(),/1 habilidade chegaria ao mínimo da cadeia; 0 dependentes/);
      assert.match(await candidate.locator(":scope > ul > li").innerText(),/não aprovação/);
      assert.equal(await candidate.getByRole("link",{name:"Questões objetivas de "+skill}).getAttribute("href"),"/editorial/diagnostico?skillCode="+skill);
      assert.equal(await candidate.getByRole("link",{name:"Lições de "+skill}).getAttribute("href"),"/editorial?skillCode="+skill+"&kind=lesson");
      assert.equal(await candidate.getByRole("link",{name:"Questões abertas de "+skill}).getAttribute("href"),"/editorial?skillCode="+skill+"&kind=open_question");
      for(const width of [390,320]){
        await reviewer.setViewportSize({width,height:844});
        assert.ok(await candidate.locator(":scope > ul > li").isVisible());
        assert.ok(await reviewer.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth));
      }
      await reviewer.setViewportSize({width:1280,height:720});
      await reviewer.goto(new URL("/matrizes", publicUrl).href);
      await reviewer.getByText("Conferir fonte e 1 habilidades", { exact: true }).click();
      assert.equal(await reviewer.getByRole("link", {name:/Fonte de teste/}).getAttribute("href"),"https://example.test/"+scope);
      assert.ok(await reviewer.getByText(/Derivadas.*Seção 1/).isVisible());
      const {rows:[original]}=await pool.query("SELECT id FROM curriculum_matrix WHERE objective='Matriz de teste' AND version=1");
      const sendMatrix=(page:typeof reviewer,fields:Record<string,string>)=>page.context().request.post(new URL("/api/v1/editorial/matrices",publicUrl).href,{headers:{origin:publicUrl.origin},form:fields});
      const note="Conferir o localizador curricular com a seção revisada da fonte.";
      assert.equal((await sendMatrix(editor,{operation:"return",id:original.id,reason:note})).status(),403);
      assert.equal((await sendMatrix(reviewer,{operation:"return",id:original.id,reason:"Curto"})).status(),400);
      await reviewer.getByRole("button",{name:"Devolver para ajustes"}).click();
      await reviewer.getByLabel("Justificativa da devolução").fill(note);
      await reviewer.getByRole("button",{name:"Registrar devolução"}).click();
      await reviewer.getByText("Devolução registrada.").waitFor();
      await reviewer.getByText(/Matriz de teste.*Ajustes solicitados/).waitFor();
      assert.equal((await sendMatrix(reviewer,{operation:"publish",id:original.id})).status(),409);
      assert.deepEqual(await (await student.context().request.get(catalog)).json(),{matrices:[]});
      await editor.reload();
      await editor.getByRole("button",{name:"Criar versão revisada"}).click();
      await matrix.getByText(note,{exact:true}).waitFor();
      assert.equal(await matrix.getByLabel("Página ou seção").inputValue(),"Seção 1");
      assert.equal(await matrix.getByLabel("Módulo curricular (opcional)").inputValue(),"Derivação");
      assert.equal(await matrix.getByLabel("Exigir avaliação discursiva independente").isChecked(),true);
      assert.equal(await matrix.getByLabel("Objetivo",{exact:true}).isEditable(),false);
      await matrix.getByLabel("Página ou seção").fill("Seção 2, publicação retificada");
      await matrix.getByRole("button",{name:"Salvar rascunho"}).click();
      await editor.getByRole("button",{name:"Enviar para revisão"}).click();
      await editor.getByText(/Matriz de teste.*v2.*Em revisão/).waitFor();
      const {rows:[v2]}=await pool.query("SELECT id,e.revision_of FROM curriculum_matrix m JOIN curriculum_matrix_editorial e ON m.id=e.matrix_id WHERE objective='Matriz de teste' AND version=2");
      assert.equal(v2.revision_of,original.id);
      assert.equal((await pool.query("SELECT source_locator FROM curriculum_matrix_skill WHERE matrix_id=$1",[original.id])).rows[0].source_locator,"Seção 1");
      assert.equal((await pool.query("SELECT reason FROM curriculum_matrix_review_return WHERE matrix_id=$1",[original.id])).rows[0].reason,note);
      await assert.rejects(pool.query("UPDATE curriculum_matrix_review_return SET reason=$2 WHERE matrix_id=$1",[original.id,note+"Alterada"]),/immutable/);
      assert.equal((await sendMatrix(editor,{operation:"publish",id:v2.id})).status(),403);
      await reviewer.reload();
      await reviewer.getByRole("button",{name:"Publicar",exact:true}).click();
      await reviewer.getByText(/Matriz de teste.*v2.*Publicada/).waitFor();
      const published = await (await student.context().request.get(catalog)).json();
      assert.equal(published.matrices[0].objective, "Matriz de teste");
      await editor.reload();
      await editor.getByRole("button", { name: "Retirar", exact: true }).click();
      await editor.getByText(/Matriz de teste.*Retirada/).waitFor();
      assert.deepEqual(await (await student.context().request.get(catalog)).json(), { matrices: [] });
      await seedCurriculum(pool,emails[0]);
      await seedContent(pool,emails[0]);
      await seedObjectives(pool,emails[0]);
      await reviewer.goto(new URL("/editorial",publicUrl).href);
      await reviewer.locator("#coverage > summary").click();
      const enemMatrix=reviewer.locator("#candidate-matrices > li > details").filter({has:reviewer.locator("summary",{hasText:"ENEM · 2026 ·"})});
      await enemMatrix.locator(":scope > summary").click();
      const readyQueue=enemMatrix.getByText(/^Curadoria de \d+ habilidades com mínimo candidato$/);
      const readyCount=Number((await readyQueue.innerText()).match(/\d+/)?.[0]);
      assert.ok(readyCount>=34);
      await readyQueue.click();
      const queueLink=enemMatrix.getByRole("link",{name:"Objetivas em revisão de ENEM-MT-14 (36)",exact:true});
      await queueLink.click();
      await reviewer.locator("#items h3").first().waitFor();
      assert.equal(await reviewer.locator("#filter-state").inputValue(),"pending");
      assert.equal(await reviewer.locator("#filter-skill-code").inputValue(),"ENEM-MT-14");
      const simulationItem=reviewer.locator("#items article").filter({hasText:"enem-day2-piso-embalagens"});
      await simulationItem.getByLabel(/Motivo da devolução/).fill("Ajustar a redação das alternativas no item de simulado.");
      await simulationItem.getByRole("button",{name:"Devolver para correção"}).click();
      await reviewer.getByText("Devolução registrada.",{exact:true}).waitFor();
      await reviewer.goto(new URL("/editorial",publicUrl).href);
      await reviewer.locator("#coverage > summary").click();
      await enemMatrix.locator(":scope > summary").click();
      await enemMatrix.getByText(`Curadoria de ${readyCount} habilidades com mínimo candidato`,{exact:true}).click();
      await enemMatrix.getByRole("link",{name:"Objetivas devolvidas de ENEM-MT-14 (1)",exact:true}).click();
      await reviewer.getByText(/Devolvida · Ajustar a redação/).waitFor();
      assert.equal(await reviewer.locator("#filter-state").inputValue(),"returned");
      await reviewer.goto(new URL("/editorial/diagnostico?skillCode=ENEM-CN-17&state=pending",publicUrl).href);
      const operational=reviewer.locator("#items article").filter({hasText:"enem-cn17-obj-group-base-change"});
      await operational.getByLabel(/Motivo da devolução/).fill("Conferir a descrição das bases de comparação nas alternativas.");
      await operational.getByRole("button",{name:"Devolver para correção"}).click();
      await reviewer.getByText("Devolução registrada.",{exact:true}).waitFor();
      await reviewer.goto(new URL("/editorial",publicUrl).href);
      await reviewer.locator("#coverage > summary").click();
      await enemMatrix.locator(":scope > summary").click();
      await enemMatrix.getByText(`Curadoria de ${readyCount-1} habilidades com mínimo candidato`,{exact:true}).waitFor();
      await enemMatrix.getByText(/^Curadoria de .* com lacunas$/).click();
      await enemMatrix.getByRole("link",{name:"Objetivas devolvidas de ENEM-CN-17 (1)",exact:true}).click();
      await reviewer.getByText(/Devolvida · Conferir a descrição das bases/).waitFor();
      assert.equal(await reviewer.locator("#filter-state").inputValue(),"returned");
    } finally {
      await browser.close();
    }
  } finally {
    if (server.listening) await new Promise<void>((resolve) => server.close(() => resolve()));
    await pool.end();
    try{if(created)await admin.query("DROP DATABASE "+database);}finally{await admin.end();}
  }
});
