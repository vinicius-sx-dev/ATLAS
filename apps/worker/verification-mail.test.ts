import assert from "node:assert/strict";
import { randomBytes, randomUUID } from "node:crypto";
import { test } from "node:test";
import { Pool } from "pg";
import { SMTPServer } from "smtp-server";
import { confirmEmail, register } from "../api/registration.ts";
import { createSmtp } from "./smtp.ts";
import { sendVerificationMail } from "./verification-mail.ts";

const connectionString = process.env.ATLAS_TEST_DATABASE_URL;

test("registration to SMTP delivery and atomic verification", { skip: !connectionString }, async () => {
  const pool = new Pool({ connectionString });
  const key = randomBytes(32);
  const email = `test-${randomUUID()}@example.test`;
  const captured: string[] = [];
  const server = new SMTPServer({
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
      server.once("error", reject);
      server.listen(0, "127.0.0.1", resolve);
    });
    const listener = server.server.address();
    assert.ok(listener && typeof listener !== "string");
    const smtp = createSmtp({
      NODE_ENV: "test", MAIL_MODE: "mailpit", SMTP_HOST: "127.0.0.1",
      SMTP_PORT: String(listener.port), SMTP_SECURE: "false", SMTP_REQUIRE_TLS: "false",
      MAIL_FROM_NAME: "Atlas", MAIL_FROM_ADDRESS: "atlas@example.test",
    });
    await Promise.all([register(pool, key, email, "test password one"), register(pool, key, email, "test password two")]);
    const before = await pool.query("SELECT verified_at FROM atlas_user WHERE email = $1", [email]);
    assert.deepEqual(before.rows, [{ verified_at: null }]);

    const url = new URL("http://localhost:3000");
    const runs = await Promise.all([
      sendVerificationMail(pool, smtp, key, url),
      sendVerificationMail(pool, smtp, key, url),
    ]);
    assert.deepEqual(runs.sort(), ["accepted", "idle"]);
    assert.equal(captured.length, 1);
    const wireMessage = captured[0].replace(/=\r?\n/g, "").replaceAll("=3D", "=");
    const token = /\/verify\?token=([A-Za-z0-9_-]{43})/.exec(wireMessage)?.[1];
    assert.ok(token);
    const outcomes = await Promise.all([confirmEmail(pool, token), confirmEmail(pool, token)]);
    assert.deepEqual(outcomes.sort(), [false, true]);
    const after = await pool.query(`
      SELECT atlas_user.verified_at IS NOT NULL AS verified, mail_outbox.status,
             mail_outbox.encrypted_payload
      FROM atlas_user JOIN mail_outbox ON mail_outbox.user_id = atlas_user.id WHERE email = $1
    `, [email]);
    assert.deepEqual(after.rows, [{ verified: true, status: "accepted", encrypted_payload: null }]);
  } finally {
    await pool.query("DELETE FROM atlas_user WHERE email = $1", [email]);
    await pool.end();
    await new Promise<void>((resolve) => server.close(resolve));
  }
});
