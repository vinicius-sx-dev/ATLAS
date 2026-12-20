import type { Pool } from "pg";
import { openMailToken } from "../../packages/db/mail-payload.ts";
import type { createSmtp } from "./smtp.ts";

export async function sendVerificationMail(
  pool: Pool,
  smtp: ReturnType<typeof createSmtp>,
  key: Buffer,
  publicUrl: URL,
): Promise<"idle" | "accepted" | "retry"> {
  if (!["http:", "https:"].includes(publicUrl.protocol) ||
      (process.env.NODE_ENV === "production" && publicUrl.protocol !== "https:")) {
    throw new Error("Invalid APP_PUBLIC_URL");
  }
  await pool.query(`
    UPDATE mail_outbox SET status = 'expired', encrypted_payload = NULL, lease_expires_at = NULL
    WHERE kind IN ('verify_email', 'reset_password') AND expires_at <= now()
      AND (status IN ('queued', 'retry') OR (status = 'sending' AND lease_expires_at <= now()))
  `);
  const { rows: [job] } = await pool.query<{
    id: string; email: string; encrypted_payload: Buffer; attempts: number; kind: "verify_email" | "reset_password";
  }>(`
    WITH picked AS (
      SELECT id FROM mail_outbox
      WHERE kind IN ('verify_email', 'reset_password') AND expires_at > now() AND (
        (status IN ('queued', 'retry') AND run_at <= now())
        OR (status = 'sending' AND lease_expires_at <= now())
      )
      ORDER BY run_at, id LIMIT 1 FOR UPDATE SKIP LOCKED
    )
    UPDATE mail_outbox AS job
    SET status = 'sending', lease_expires_at = now() + interval '2 minutes', attempts = job.attempts + 1
    FROM picked, atlas_user
    WHERE job.id = picked.id AND atlas_user.id = job.user_id
    RETURNING job.id, atlas_user.email, job.encrypted_payload, job.attempts, job.kind
  `);
  if (!job) return "idle";

  try {
    const reset = job.kind === "reset_password";
    const link = new URL(reset ? "/reset-password" : "/verify", publicUrl);
    link.searchParams.set("token", openMailToken(key, job.id, job.encrypted_payload));
    const safeLink = link.href.replaceAll("&", "&amp;").replaceAll('"', "&quot;").replaceAll("<", "&lt;");
    const action = reset ? "Redefina sua senha no Atlas" : "Confirme seu e-mail no Atlas";
    await smtp.deliver({
      id: job.id, to: job.email, subject: action,
      text: `${action}: ${link.href}`,
      html: `<p><a href="${safeLink}">${action}</a></p>`,
    });
  } catch {
    const delay = [60, 300, 900][job.attempts - 1] ?? 900;
    await pool.query(`
      UPDATE mail_outbox
      SET status = CASE WHEN attempts >= 4 THEN 'failed' ELSE 'retry' END,
          lease_expires_at = NULL,
          run_at = now() + make_interval(secs => $3),
          encrypted_payload = CASE WHEN attempts >= 4 THEN NULL ELSE encrypted_payload END
      WHERE id = $1 AND status = 'sending' AND attempts = $2
    `, [job.id, job.attempts, delay]);
    return "retry";
  }
  await pool.query(`
    UPDATE mail_outbox SET status = 'accepted', encrypted_payload = NULL, lease_expires_at = NULL
    WHERE id = $1 AND status = 'sending' AND attempts = $2
  `, [job.id, job.attempts]);
  return "accepted";
}
