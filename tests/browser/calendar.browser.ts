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
  try {
    await pool.query("INSERT INTO atlas_user(email, password_hash, verified_at) VALUES ($1, $2, now())", [email, await hashPassword(password)]);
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
          const errors: string[] = [];
          page.on("pageerror", (error) => errors.push(error.message));
          await page.goto(publicUrl.href);
          await page.getByLabel("E-mail").fill(email);
          await page.getByLabel("Senha").fill(password);
          await page.getByRole("button", { name: "Entrar" }).click();
          const days = page.locator("[data-day]");
          await days.nth(6).waitFor();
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
          } else if (width === 768) {
            const item = second.getByRole("button", { name: note });
            await item.focus();
            await page.keyboard.press("Enter");
            const day = await third.getAttribute("data-day");
            assert.ok(day);
            await page.getByLabel("Data").fill(day);
            await page.getByRole("button", { name: "Salvar" }).click();
            await third.getByRole("button", { name: note }).waitFor();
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
    await pool.end();
  }
});
