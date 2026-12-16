import assert from "node:assert/strict";
import { randomBytes, randomUUID } from "node:crypto";
import { test } from "node:test";
import { Pool } from "pg";
import { chromium } from "playwright-core";
import { createAuthServer } from "../../apps/api/http.ts";
import { hashPassword } from "../../apps/api/identity-secrets.ts";

const connectionString = process.env.ATLAS_TEST_DATABASE_URL;
if (!connectionString) throw new Error("ATLAS_TEST_DATABASE_URL is required for browser tests");

test("editor drafts structured lesson, independent reviewer publishes and student reads", async () => {
  const pool = new Pool({ connectionString });
  const publicUrl = new URL("http://127.0.0.1");
  const server = createAuthServer(pool, randomBytes(32), publicUrl);
  const scope = randomUUID();
  const skill = randomUUID();
  const password = "editorial browser fixture";
  const roles = ["editor", "reviewer", "student"];
  const emails = roles.map((role) => `${role}-${scope}@example.test`);
  try {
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
      assert.deepEqual(await draftList.json(), { entries: [] });

      await reviewer.goto(new URL("/editorial", publicUrl).href);
      await reviewer.getByRole("button", { name: /Derivada de uma potência.*Em revisão/ }).click();
      await reviewer.getByRole("button", { name: "Publicar", exact: true }).click();
      await reviewer.getByRole("button", { name: /Derivada de uma potência.*Publicado/ }).waitFor();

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
      await reviewer.reload();
      await reviewer.getByRole("button", { name: /revisão.*v2.*Em revisão/ }).click();
      await reviewer.getByRole("button", { name: "Publicar", exact: true }).click();
      await reviewer.getByRole("button", { name: /revisão.*v2.*Publicado/ }).waitFor();
      const history = await pool.query("SELECT revision,state FROM editorial_revision WHERE entry_id = $1 ORDER BY revision", [entries[0].id]);
      assert.deepEqual(history.rows, [{ revision: 1, state: "superseded" }, { revision: 2, state: "published" }]);
      await editor.reload();
      await editor.getByRole("button", { name: /revisão.*v2.*Publicado/ }).click();
      await editor.getByRole("button", { name: "Retirar publicação" }).click();
      await editor.getByRole("button", { name: /revisão.*v2.*Retirado/ }).waitFor();
      const retired = await student.context().request.get(new URL("/api/v1/materials?id=" + entries[0].id, publicUrl).href);
      assert.equal(retired.status(), 404);
    } finally {
      await browser.close();
    }
  } finally {
    if (server.listening) await new Promise<void>((resolve) => server.close(() => resolve()));
    const refs = [skill];
    await pool.query("DELETE FROM editorial_action WHERE entry_id IN (SELECT id FROM editorial_entry WHERE skill_id = $1)", refs);
    await pool.query("DELETE FROM editorial_block WHERE entry_id IN (SELECT id FROM editorial_entry WHERE skill_id = $1)", refs);
    await pool.query("DELETE FROM editorial_revision WHERE entry_id IN (SELECT id FROM editorial_entry WHERE skill_id = $1)", refs);
    await pool.query("DELETE FROM editorial_entry WHERE skill_id = $1", refs);
    await pool.query("DELETE FROM curriculum_skill WHERE id = $1", refs);
    await pool.query("DELETE FROM atlas_user WHERE email = ANY($1::text[])", [emails]);
    await pool.end();
  }
});
