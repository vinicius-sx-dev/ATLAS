import { randomUUID } from "node:crypto";
import type { Pool } from "pg";
import { sealMailToken } from "../../packages/db/mail-payload.ts";
import { digestToken, hashPassword, issueToken } from "./identity-secrets.ts";

export async function register(pool: Pool, mailKey: Buffer, email: string, password: string): Promise<void> {
  const normalized = email.trim().toLowerCase();
  if (normalized.length > 254 || !/^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-z0-9-]+(?:\.[a-z0-9-]+)+$/.test(normalized)) {
    throw new RangeError("Invalid email");
  }
  const passwordHash = await hashPassword(password);
  const jobId = randomUUID();
  const verification = issueToken();
  const encrypted = sealMailToken(mailKey, jobId, verification.token);
  await pool.query(`
    WITH account AS (
      INSERT INTO atlas_user (email, password_hash) VALUES ($1, $2)
      ON CONFLICT (email) DO NOTHING RETURNING id
    ), verification AS (
      INSERT INTO identity_token (digest, user_id, purpose, expires_at)
      SELECT $3, id, 'verify_email', now() + interval '30 minutes' FROM account
      RETURNING user_id, expires_at
    )
    INSERT INTO mail_outbox (id, user_id, dedupe_key, kind, encrypted_payload, expires_at)
    SELECT $4, user_id, $4::uuid::text, 'verify_email', $5, expires_at FROM verification
  `, [normalized, passwordHash, verification.digest, jobId, encrypted]);
}

export async function confirmEmail(pool: Pool, token: string): Promise<boolean> {
  if (!/^[A-Za-z0-9_-]{43}$/.test(token)) return false;
  const result = await pool.query(`
    WITH account AS MATERIALIZED (
      SELECT atlas_user.id FROM atlas_user
      JOIN identity_token ON identity_token.user_id = atlas_user.id
      WHERE digest = $1 AND purpose = 'verify_email'
      FOR UPDATE OF atlas_user
    ), consumed AS (
      UPDATE identity_token
      SET consumed_at = now()
      WHERE digest = $1 AND user_id IN (SELECT id FROM account)
        AND purpose = 'verify_email' AND consumed_at IS NULL
        AND revoked_at IS NULL AND expires_at > now()
      RETURNING user_id
    )
    UPDATE atlas_user
    SET verified_at = COALESCE(verified_at, now())
    FROM consumed WHERE atlas_user.id = consumed.user_id
  `, [digestToken(token)]);
  return result.rowCount === 1;
}
