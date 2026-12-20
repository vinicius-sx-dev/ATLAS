import { Pool } from "pg";
import { readMailKey } from "../../packages/db/mail-payload.ts";
import { createAiProvider } from "./ai/provider.ts";
import { createAuthServer } from "./http.ts";

const { DATABASE_URL, APP_PUBLIC_URL, API_PORT = "3000", API_HOST = "127.0.0.1" } = process.env;
if (!DATABASE_URL || !APP_PUBLIC_URL) throw new Error("DATABASE_URL and APP_PUBLIC_URL are required");
const port = Number(API_PORT);
if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error("Invalid API_PORT");
const key = readMailKey();
const grading = createAiProvider();
const pool = new Pool({ connectionString: DATABASE_URL });
const server = createAuthServer(pool, key, new URL(APP_PUBLIC_URL), grading);
await pool.query("SELECT 1");
server.listen(port, API_HOST);
for (const signal of ["SIGTERM", "SIGINT"] as const) {
  process.once(signal, () => server.close(() => { void pool.end(); }));
}
