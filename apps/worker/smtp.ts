import nodemailer from "nodemailer";

function required(env: NodeJS.ProcessEnv, name: string): string {
  const value = env[name]?.trim();
  if (!value || /[\r\n]/.test(value)) throw new Error(`Invalid ${name}`);
  return value;
}

function flag(env: NodeJS.ProcessEnv, name: string): boolean {
  const value = required(env, name);
  if (value !== "true" && value !== "false") throw new Error(`Invalid ${name}`);
  return value === "true";
}

function address(value: string): string {
  if (!/^[^\s<>@,;\x00-\x1f]+@[^\s<>@,;\x00-\x1f]+\.[^\s<>@,;\x00-\x1f]+$/.test(value)) {
    throw new Error("Invalid email address");
  }
  return value;
}

export function createSmtp(env: NodeJS.ProcessEnv = process.env) {
  const mode = required(env, "MAIL_MODE");
  if (mode !== "smtp" && mode !== "mailpit") throw new Error("Invalid MAIL_MODE");
  const secure = flag(env, "SMTP_SECURE");
  const requireTLS = flag(env, "SMTP_REQUIRE_TLS");
  const port = Number(required(env, "SMTP_PORT"));
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error("Invalid SMTP_PORT");
  const user = env.SMTP_USER;
  const pass = env.SMTP_PASS;
  if (Boolean(user) !== Boolean(pass)) throw new Error("Incomplete SMTP authentication");
  if (env.NODE_ENV === "production" && (mode !== "smtp" || (!secure && !requireTLS) || !user)) {
    throw new Error("Production requires authenticated SMTP over TLS");
  }
  const from = { name: required(env, "MAIL_FROM_NAME"), address: address(required(env, "MAIL_FROM_ADDRESS")) };
  const transport = nodemailer.createTransport({
    host: required(env, "SMTP_HOST"), port, secure, requireTLS,
    auth: user && pass ? { user, pass } : undefined,
    tls: { minVersion: "TLSv1.2", rejectUnauthorized: true },
    connectionTimeout: 10_000, greetingTimeout: 10_000, socketTimeout: 30_000,
  });

  return {
    verify: () => transport.verify(),
    async deliver(message: { id: string; to: string; subject: string; text: string; html: string }) {
      if (!/^[A-Za-z0-9-]{1,128}$/.test(message.id) || /[\r\n]/.test(message.subject)) {
        throw new Error("Invalid message headers");
      }
      const result = await transport.sendMail({
        from, to: { name: "", address: address(message.to) }, subject: message.subject,
        text: message.text, html: message.html,
        messageId: `<${message.id}@${from.address.split("@")[1]}>`,
        disableFileAccess: true, disableUrlAccess: true,
      });
      if (result.accepted.length !== 1 || result.rejected.length !== 0) {
        throw new Error("SMTP recipient not accepted");
      }
      return result.messageId;
    },
  };
}
