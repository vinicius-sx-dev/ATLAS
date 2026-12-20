import { createHash } from "node:crypto";
import { readdir, readFile } from "node:fs/promises";
import { Client } from "pg";

const connectionString = process.env.DATABASE_URL;
if (!connectionString) throw new Error("DATABASE_URL is required");

const directory = new URL("./migrations/", import.meta.url);
const names = (await readdir(directory)).filter((name) => /^\d{4}_[a-z0-9_]+\.sql$/.test(name)).sort();
const client = new Client({ connectionString });
await client.connect();
try {
  await client.query("BEGIN");
  await client.query("SELECT pg_advisory_xact_lock(817126352)");
  await client.query(`CREATE TABLE IF NOT EXISTS atlas_schema_migration (
    name text PRIMARY KEY, sha256 text NOT NULL, applied_at timestamptz NOT NULL DEFAULT now()
  )`);
  const { rows } = await client.query<{name: string; sha256: string}>(
    "SELECT name, sha256 FROM atlas_schema_migration ORDER BY name",
  );
  if (rows.some((row, index) => row.name !== names[index])) {
    throw new Error("Applied migrations diverge from the ordered migration files");
  }
  for (const [index, name] of names.entries()) {
    const sql = await readFile(new URL(name, directory), "utf8");
    const digest = createHash("sha256").update(sql).digest("hex");
    if (index < rows.length) {
      if (rows[index].sha256 !== digest) throw new Error(`Checksum mismatch for ${name}`);
      continue;
    }
    await client.query(sql);
    await client.query("INSERT INTO atlas_schema_migration (name, sha256) VALUES ($1, $2)", [name, digest]);
  }
  await client.query("COMMIT");
  console.log(`Schema current. ${names.length - rows.length} migration(s) applied.`);
} catch (error) {
  await client.query("ROLLBACK");
  throw error;
} finally {
  await client.end();
}
