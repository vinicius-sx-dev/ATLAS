import assert from "node:assert/strict";
import { test } from "node:test";
import { SMTPServer } from "smtp-server";
import { createSmtp } from "./smtp.ts";

const local = {
  NODE_ENV: "test", MAIL_MODE: "mailpit", SMTP_HOST: "127.0.0.1",
  SMTP_SECURE: "false", SMTP_REQUIRE_TLS: "false",
  MAIL_FROM_NAME: "Atlas", MAIL_FROM_ADDRESS: "atlas@example.test",
};

test("delivers multipart email to a real loopback SMTP listener", async () => {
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
  await new Promise<void>((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", resolve);
  });
  try {
    const listener = server.server.address();
    assert.ok(listener && typeof listener !== "string");
    const smtp = createSmtp({ ...local, SMTP_PORT: String(listener.port) });
    assert.equal(await smtp.verify(), true);
    assert.equal(await smtp.deliver({
      id: "smtp-integration", to: "student@example.test", subject: "Confirm email",
      text: "Confirmation body", html: "<p>Confirmation body</p>",
    }), "<smtp-integration@example.test>");
    assert.equal(captured.length, 1);
    assert.match(captured[0], /multipart\/alternative/);
    assert.match(captured[0], /Confirmation body/);
    await assert.rejects(createSmtp({
      ...local, SMTP_PORT: String(listener.port), SMTP_REQUIRE_TLS: "true",
    }).verify(), /STARTTLS/i);
  } finally {
    await new Promise<void>((resolve) => server.close(resolve));
  }
});

test("fails closed for insecure production SMTP", () => {
  assert.throws(() => createSmtp({ ...local, NODE_ENV: "production", SMTP_PORT: "1025" }), /Production requires/);
});
