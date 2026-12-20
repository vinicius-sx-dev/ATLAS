import { randomUUID } from "node:crypto";
import type { Pool } from "pg";
import { sealMailToken } from "../../packages/db/mail-payload.ts";
import { digestToken, hashPassword, issueToken } from "./identity-secrets.ts";

type Purpose = "verify_email" | "reset_password";

export async function requestAccountMail(pool: Pool, key: Buffer, email: string, purpose: Purpose): Promise<void> {
  const jobId = randomUUID();
  const { token, digest } = issueToken();
  const encrypted = sealMailToken(key, jobId, token);
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const { rows: [account] } = await client.query<{ id: string }>(`
      SELECT id FROM atlas_user WHERE email = $1 AND (verified_at IS NOT NULL) = ($2 = 'reset_password')
      FOR UPDATE
    `, [email.trim().toLowerCase(), purpose]);
    if (account) {
      const { rows: [recent] } = await client.query(`
        SELECT 1 FROM identity_token WHERE user_id = $1 AND purpose = $2
          AND issued_at > now() - interval '60 seconds'
        LIMIT 1
      `, [account.id, purpose]);
      if (!recent) {
        await client.query(`
          UPDATE identity_token SET revoked_at = now()
          WHERE user_id = $1 AND purpose = $2 AND consumed_at IS NULL AND revoked_at IS NULL
        `, [account.id, purpose]);
        await client.query(`
          UPDATE mail_outbox SET status = 'expired', lease_expires_at = NULL, encrypted_payload = NULL
          WHERE user_id = $1 AND kind = $2 AND status IN ('queued', 'retry', 'sending')
        `, [account.id, purpose]);
        await client.query(`
          WITH issued AS (
            INSERT INTO identity_token (digest, user_id, purpose, expires_at)
            VALUES ($1, $2, $3, now() + interval '30 minutes') RETURNING expires_at
          )
          INSERT INTO mail_outbox (id, user_id, dedupe_key, kind, encrypted_payload, expires_at)
          SELECT $4, $2, $4::uuid::text, $3, $5, expires_at FROM issued
        `, [digest, account.id, purpose, jobId, encrypted]);
      }
    }
    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

export async function resetPassword(pool: Pool, token: string, password: string): Promise<boolean> {
  if (!/^[A-Za-z0-9_-]{43}$/.test(token)) return false;
  const hash = await hashPassword(password);
  const digest = digestToken(token);
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const { rows: [account] } = await client.query<{ id: string }>(`
      SELECT atlas_user.id FROM atlas_user
      JOIN identity_token ON identity_token.user_id = atlas_user.id
      WHERE digest = $1 AND purpose = 'reset_password' FOR UPDATE OF atlas_user
    `, [digest]);
    if (!account) {
      await client.query("COMMIT");
      return false;
    }
    const { rowCount } = await client.query(`
      UPDATE identity_token SET consumed_at = now()
      WHERE digest = $1 AND purpose = 'reset_password' AND consumed_at IS NULL
        AND revoked_at IS NULL AND expires_at > now()
    `, [digest]);
    if (rowCount === 1) {
      await client.query("UPDATE atlas_user SET password_hash = $2 WHERE id = $1", [account.id, hash]);
      await client.query("UPDATE user_session SET revoked_at = now() WHERE user_id = $1 AND revoked_at IS NULL", [account.id]);
    }
    await client.query("COMMIT");
    return rowCount === 1;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}
