import type { Pool } from "pg";
import { digestToken, issueToken, verifyPassword } from "./identity-secrets.ts";

const sessionDuration = 12 * 60 * 60;
// Fixed dummy record equalizes password derivation for unknown accounts.
const dummyHash = `scrypt-32768-8-3$${"00".repeat(16)}$${"00".repeat(64)}`;

export async function login(pool: Pool, email: string, password: string): Promise<string | null> {
  const { rows: [account] } = await pool.query<{ id: string; password_hash: string; verified_at: Date | null }>(
    "SELECT id, password_hash, verified_at FROM atlas_user WHERE email = $1",
    [email.trim().toLowerCase()],
  );
  const valid = await verifyPassword(password, account?.password_hash ?? dummyHash);
  if (!valid || !account?.verified_at) return null;
  const session = issueToken();
  const result = await pool.query(`
    INSERT INTO user_session (digest, user_id, expires_at)
    SELECT $1, id, now() + make_interval(secs => $3)
    FROM atlas_user WHERE id = $2 AND verified_at IS NOT NULL AND password_hash = $4
    FOR SHARE
  `, [session.digest, account.id, sessionDuration, account.password_hash]);
  return result.rowCount === 1 ? session.token : null;
}

export async function findSession(pool: Pool, token: string): Promise<{ id: string; role: string } | null> {
  if (!/^[A-Za-z0-9_-]{43}$/.test(token)) return null;
  const { rows } = await pool.query<{ id: string; role: string }>(`
    SELECT atlas_user.id, atlas_user.role FROM user_session
    JOIN atlas_user ON atlas_user.id = user_session.user_id
    WHERE digest = $1 AND revoked_at IS NULL AND expires_at > now() AND verified_at IS NOT NULL
  `, [digestToken(token)]);
  return rows[0] ?? null;
}

export async function logout(pool: Pool, token: string): Promise<void> {
  if (!/^[A-Za-z0-9_-]{43}$/.test(token)) return;
  await pool.query("UPDATE user_session SET revoked_at = now() WHERE digest = $1 AND revoked_at IS NULL", [digestToken(token)]);
}

export function sessionCookie(token: string, secure: boolean): string {
  const ttl = token ? sessionDuration : 0;
  return `atlas_session=${token}; Path=/; Max-Age=${ttl}; HttpOnly; SameSite=Lax${secure ? "; Secure" : ""}`;
}
