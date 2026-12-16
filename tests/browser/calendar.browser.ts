import assert from "node:assert/strict";
import { randomBytes, randomUUID } from "node:crypto";
import { test } from "node:test";
import { Pool } from "pg";
import { chromium } from "playwright-core";
import { createAuthServer } from "../../apps/api/http.ts";
import { hashPassword } from "../../apps/api/identity-secrets.ts";

const connectionString = process.env.ATLAS_TEST_DATABASE_URL;
if (!connectionString) throw new Error("ATLAS_TEST_DATABASE_URL is required for browser tests");

test("calendar notes persist across sessions and support drag, keyboard and touch", async () => {
  const pool = new Pool({ connectionString });
  const publicUrl = new URL("http://127.0.0.1");
  const server = createAuthServer(pool, randomBytes(32), publicUrl);
  const email = `calendar-${randomUUID()}@example.test`;
  const password = "calendar browser fixture";
  const source = randomUUID();
  const matrix = randomUUID();
  const skill = randomUUID();
  const card = randomUUID();
  try {
    await pool.query("INSERT INTO atlas_user(email, password_hash, verified_at) VALUES ($1, $2, now())", [email, await hashPassword(password)]);
    await pool.query(`INSERT INTO curriculum_source(id,url,title,publisher,consulted_on,edition_label,rights_note)
      VALUES ($1,'https://example.test','Fixture','Fixture',current_date,$1::uuid::text,'Fixture')`, [source]);
    await pool.query(`INSERT INTO curriculum_matrix(id,objective,edition,phase,version,source_id,published_at)
      VALUES ($1,'Objetivo de teste',$1::uuid::text,'test',1,$2,now())`, [matrix,source]);
    await pool.query(`INSERT INTO curriculum_skill(id,code,subject,title) VALUES ($1,$1::uuid::text,'Fixture','Fixture')`, [skill]);
    await pool.query(`INSERT INTO curriculum_matrix_skill(matrix_id,skill_id,source_locator) VALUES ($1,$2,'Fixture')`, [matrix,skill]);
    await pool.query(`WITH goal AS (
      INSERT INTO student_goal(user_id,matrix_id,target_date)
      SELECT id,$2,current_date + 30 FROM atlas_user WHERE email = $1 RETURNING id
    ) INSERT INTO student_goal_skill(goal_id,matrix_id,skill_id) SELECT id,$2,$3 FROM goal`, [email,matrix,skill]);
    await pool.query(`INSERT INTO flashcard(id,skill_id,source_id,prompt,answer,published_at)
      VALUES ($1,$2,$3,'Cartão do teste','Resposta do teste',now())`, [card,skill,source]);
    await new Promise<void>((resolve, reject) => {
      server.once("error", reject);
      server.listen(0, "127.0.0.1", resolve);
    });
    const address = server.address();
    assert.ok(address && typeof address !== "string");
    publicUrl.port = String(address.port);
    const browser = await chromium.launch({ executablePath: process.env.ATLAS_BROWSER_EXECUTABLE });
    try {
      for (const width of [1440, 768, 390, 320]) {
        const context = await browser.newContext({ viewport: { width, height: 850 }, hasTouch: width <= 390, timezoneId: "UTC" });
        try {
          const page = await context.newPage();
          page.setDefaultTimeout(7000);
          const errors: string[] = [];
          page.on("pageerror", (error) => errors.push(error.message));
          await page.goto(publicUrl.href);
          await page.getByLabel("E-mail").fill(email);
          await page.getByLabel("Senha").fill(password);
          await page.getByRole("button", { name: "Entrar" }).click();
          const days = page.locator("[data-day]");
          await days.nth(6).waitFor();
          assert.ok(await days.nth(6).getByText("Descanso", { exact: true }).isVisible());
          const first = days.nth(0);
          const second = days.nth(1);
          const third = days.nth(2);
          const note = "Revisão de funções";
          if (width === 1440) {
            await first.getByRole("button", { name: /Adicionar/ }).click();
            await page.getByLabel("Anotação", { exact: true }).fill(note);
            await page.getByRole("button", { name: "Salvar" }).click();
            await first.getByRole("button", { name: note }).waitFor();
            await first.getByRole("button", { name: note }).dragTo(second);
            await second.getByRole("button", { name: note }).waitFor();
            await page.getByRole("button", { name: "Planejar revisão" }).click();
            const dialog = page.locator("#study-editor");
            await dialog.getByLabel("Título").fill("Sessão de revisão");
            await dialog.getByRole("checkbox", { name: "Cartão do teste" }).check();
            const firstDay = await first.getAttribute("data-day");
            assert.ok(firstDay);
            await dialog.getByLabel("Início").fill(firstDay + "T10:00");
            await dialog.getByLabel("Fim").fill(firstDay + "T11:00");
            await dialog.getByRole("button", { name: "Salvar" }).click();
            await first.getByRole("button", { name: /Sessão de revisão/ }).waitFor();
            await first.getByRole("button", { name: /Sessão de revisão/ }).dragTo(second);
            await dialog.getByRole("button", { name: "Confirmar alteração" }).click();
            await second.getByRole("button", { name: /Sessão de revisão/ }).waitFor();
            await page.getByRole("button", { name: "Planejar revisão" }).click();
            await dialog.getByLabel("Título").fill("Revisão cancelável");
            await dialog.getByRole("checkbox", { name: "Cartão do teste" }).check();
            const thirdDay = await third.getAttribute("data-day");
            assert.ok(thirdDay);
            await dialog.getByLabel("Início").fill(thirdDay + "T11:00");
            await dialog.getByLabel("Fim").fill(thirdDay + "T12:00");
            await dialog.getByRole("button", { name: "Salvar" }).click();
            await third.getByRole("button", { name: "Cancelar dia" }).click();
            await page.getByRole("button", { name: "Confirmar cancelamento" }).click();
            await third.getByRole("button", { name: /Revisão cancelável · Cancelada/ }).waitFor();
            await page.getByRole("button", { name: "Desfazer alteração de sessão" }).click();
            await third.getByRole("button", { name: "Cancelar dia" }).waitFor();
          } else if (width === 768) {
            const item = second.getByRole("button", { name: note });
            await item.focus();
            await page.keyboard.press("Enter");
            const day = await third.getAttribute("data-day");
            assert.ok(day);
            await page.getByLabel("Data").fill(day);
            await page.getByRole("button", { name: "Salvar" }).click();
            await third.getByRole("button", { name: note }).waitFor();
            await second.getByRole("button", { name: /Sessão de revisão/ }).click();
            await page.getByRole("button", { name: "Iniciar cronômetro" }).click();
            await page.getByRole("button", { name: "Pausar cronômetro" }).waitFor();
            await page.getByRole("button", { name: "Pausar cronômetro" }).click();
            await page.getByRole("button", { name: "Iniciar cronômetro" }).waitFor();
            await page.getByText("Cartão do teste", { exact: true }).click();
            await page.getByRole("button", { name: "Bom", exact: true }).click();
            await page.locator("#study-editor").getByRole("button", { name: "Fechar" }).click();
            await second.getByRole("button", { name: /Sessão de revisão · Concluída 1\/1/ }).waitFor();
          } else if (width === 390) {
            await third.getByRole("button", { name: note }).tap();
            await page.getByRole("button", { name: "Excluir", exact: true }).tap();
            await third.getByRole("button", { name: note }).waitFor({ state: "hidden" });
            await page.getByRole("button", { name: "Desfazer exclusão" }).tap();
            await third.getByRole("button", { name: note }).waitFor();
          } else {
            await third.getByRole("button", { name: note }).waitFor();
          }
          assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), true);
          assert.deepEqual(errors, []);
          if (process.env.ATLAS_BROWSER_EVIDENCE) {
            await page.screenshot({ path: `${process.env.ATLAS_BROWSER_EVIDENCE}/calendario-${width}.png`, fullPage: true });
          }
        } finally {
          await context.close();
        }
      }
    } finally {
      await browser.close();
    }
  } finally {
    if (server.listening) await new Promise<void>((resolve) => server.close(() => resolve()));
    await pool.query("DELETE FROM atlas_user WHERE email = $1", [email]);
    await pool.query("DELETE FROM flashcard WHERE id = $1", [card]);
    await pool.query("DELETE FROM curriculum_matrix_skill WHERE matrix_id = $1", [matrix]);
    await pool.query("DELETE FROM curriculum_matrix WHERE id = $1", [matrix]);
    await pool.query("DELETE FROM curriculum_skill WHERE id = $1", [skill]);
    await pool.query("DELETE FROM curriculum_source WHERE id = $1", [source]);
    await pool.end();
  }
});
