import assert from "node:assert/strict";
import { randomBytes, randomUUID } from "node:crypto";
import { test } from "node:test";
import { chromium, devices } from "playwright-core";
import { Pool } from "pg";
import { SMTPServer } from "smtp-server";
import { createAuthServer } from "../../apps/api/http.ts";
import { createSmtp } from "../../apps/worker/smtp.ts";
import { sendVerificationMail } from "../../apps/worker/verification-mail.ts";

const connectionString = process.env.ATLAS_TEST_DATABASE_URL;
if (!connectionString) throw new Error("ATLAS_TEST_DATABASE_URL is required for browser tests");

test("verification link works through browser and local SMTP on desktop and mobile", async () => {
  const pool = new Pool({ connectionString });
  const mailKey = randomBytes(32);
  const publicUrl = new URL("http://127.0.0.1");
  const httpServer = createAuthServer(pool, mailKey, publicUrl);
  const captured: string[] = [];
  const users: string[] = [];
  const smtpServer = new SMTPServer({
    disabledCommands: ["AUTH", "STARTTLS"],
    onData(stream, _session, callback) {
      let message = "";
      stream.setEncoding("utf8");
      stream.on("data", (chunk: string) => { message += chunk; });
      stream.once("end", () => { captured.push(message); callback(); });
      stream.once("error", callback);
    },
  });
  try {
    await new Promise<void>((resolve, reject) => {
      httpServer.once("error", reject);
      httpServer.listen(0, "127.0.0.1", resolve);
    });
    const httpAddress = httpServer.address();
    assert.ok(httpAddress && typeof httpAddress !== "string");
    publicUrl.port = String(httpAddress.port);
    await new Promise<void>((resolve, reject) => {
      smtpServer.once("error", reject);
      smtpServer.listen(0, "127.0.0.1", resolve);
    });
    const smtpAddress = smtpServer.server.address();
    assert.ok(smtpAddress && typeof smtpAddress !== "string");
    const smtp = createSmtp({
      NODE_ENV: "test", MAIL_MODE: "mailpit", SMTP_HOST: "127.0.0.1",
      SMTP_PORT: String(smtpAddress.port), SMTP_SECURE: "false", SMTP_REQUIRE_TLS: "false",
      MAIL_FROM_NAME: "Atlas", MAIL_FROM_ADDRESS: "atlas@example.test",
    });
    const browser = await chromium.launch({ executablePath: process.env.ATLAS_BROWSER_EXECUTABLE });
    try {
      for (const device of [devices["Desktop Chrome"], devices["Pixel 7"]]) {
        const context = await browser.newContext(device);
        try {
          const errors: string[] = [];
          const page = await context.newPage();
          page.on("pageerror", (error) => errors.push(error.message));
          const email = `browser-${randomUUID()}@example.test`;
          users.push(email);
          const password = "browser acceptance fixture";
          const request = (route: string, form: Record<string, string>) =>
            context.request.post(new URL(route, publicUrl).href, { form, headers: { origin: publicUrl.origin } });

          assert.equal((await request("/api/v1/register", { email, password })).status(), 202);
          assert.equal((await request("/api/v1/login", { email, password })).status(), 401);
          assert.equal(await sendVerificationMail(pool, smtp, mailKey, publicUrl), "accepted");
          const mostRecent = captured.at(-1)?.replace(/=\r?\n/g, "").replaceAll("=3D", "=");
          const verificationPath = /\/verify\?token=[A-Za-z0-9_-]{43}/.exec(mostRecent ?? "")?.[0];
          assert.ok(verificationPath);
          await page.goto(new URL(verificationPath, publicUrl).href);
          assert.ok(await page.getByRole("heading", { name: "Confirme seu e-mail" }).isVisible());
          assert.equal(await request("/api/v1/login", { email, password }).then((response) => response.status()), 401);
          const [submission] = await Promise.all([
            page.waitForResponse((response) => response.request().method() === "POST" &&
              new URL(response.url()).pathname === "/verify"),
            page.getByRole("button", { name: "Confirmar e-mail" }).click(),
          ]);
          assert.equal(submission.status(), 303);
          await page.waitForURL(new URL("/verified", publicUrl).href);
          assert.ok(await page.getByRole("heading", { name: "E-mail confirmado" }).isVisible());
          assert.equal((await request("/api/v1/login", { email, password })).status(), 204);
          assert.equal((await context.request.get(new URL("/api/v1/session", publicUrl).href)).status(), 200);
          assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), true);
          assert.deepEqual(errors, []);
        } finally {
          await context.close();
        }
      }
    } finally {
      await browser.close();
    }
    assert.equal(captured.length, 2);
  } finally {
    await new Promise<void>((resolve) => httpServer.close(() => resolve()));
    await new Promise<void>((resolve) => smtpServer.close(resolve));
    await pool.query("DELETE FROM atlas_user WHERE email = ANY($1::text[])", [users]);
    await pool.end();
  }
});
