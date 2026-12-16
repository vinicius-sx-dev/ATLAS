import type { Pool } from "pg";
import { digestToken } from "./identity-secrets.ts";

export async function allowAuth(pool: Pool, route: string, ip: string, email: string): Promise<boolean> {
  const keys = [
    { key: `${route}:ip:${digestToken(ip)}`, limit: 40 },
    { key: `${route}:email:${digestToken(email.trim().toLowerCase())}`, limit: 10 },
  ];
  const { rows } = await pool.query<{ bucket: string; attempts: number }>(`
    INSERT INTO auth_rate_limit AS quota (bucket, window_start, attempts)
    SELECT bucket, now(), 1 FROM unnest($1::text[]) AS input(bucket) ORDER BY bucket
    ON CONFLICT (bucket) DO UPDATE SET
      window_start = CASE WHEN quota.window_start <= now() - interval '10 minutes'
        THEN now() ELSE quota.window_start END,
      attempts = CASE WHEN quota.window_start <= now() - interval '10 minutes'
        THEN 1 ELSE LEAST(quota.attempts, 41) + 1 END
    RETURNING bucket, attempts
  `, [keys.map(({ key }) => key)]);
  const counts = new Map(rows.map(({ bucket, attempts }: { bucket: string; attempts: number }) => [bucket, attempts]));
  return keys.every(({ key, limit }) => (counts.get(key) ?? Infinity) <= limit);
}
