import assert from "node:assert/strict";
import { randomBytes, randomUUID } from "node:crypto";
import { test } from "node:test";
import { Pool } from "pg";
import { openMailToken } from "../../packages/db/mail-payload.ts";
import { createAuthServer } from "./http.ts";

const connectionString = process.env.ATLAS_TEST_DATABASE_URL;
test("verification GET preserves token, POST enables login and logout revokes session", { skip: !connectionString }, async () => {
  const pool = new Pool({ connectionString });
  const mailKey = randomBytes(32);
  const email = `web-${randomUUID()}@example.test`;
  const password = "valid test passphrase";
  const configured = new URL("http://127.0.0.1:3000");
  const server = createAuthServer(pool, mailKey, configured);
  try {
    await new Promise<void>((resolve, reject) => {
      server.once("error", reject);
      server.listen(0, "127.0.0.1", resolve);
    });
    const address = server.address();
    assert.ok(address && typeof address !== "string");
    const base = `http://127.0.0.1:${address.port}`;
    assert.deepEqual(await fetch(base + "/health").then(response => response.json()), {status:"ready"});
    const post = (path: string, body: Record<string, string>, origin = configured.origin, cookie = "") =>
      fetch(base + path, { method: "POST", body: new URLSearchParams(body), headers: { origin, cookie }, redirect: "manual" });

    assert.equal((await post("/api/v1/register", { email, password }, "https://cross-origin.example")).status, 403);
    assert.equal((await post("/api/v1/register", { email, password })).status, 202);
    assert.equal((await post("/api/v1/login", { email, password })).status, 401);

    const { rows: [job] } = await pool.query(`
      SELECT mail_outbox.id, encrypted_payload FROM mail_outbox
      JOIN atlas_user ON atlas_user.id = mail_outbox.user_id WHERE email = $1
    `, [email]);
    const token = openMailToken(mailKey, job.id, job.encrypted_payload);
    const confirmation = await fetch(base + "/verify?token=" + token);
    assert.equal(confirmation.status, 200);
    assert.equal(confirmation.headers.get("referrer-policy"), "no-referrer");
    assert.equal((await post("/api/v1/login", { email, password })).status, 401);
    const consumed = await post("/verify", { token });
    assert.equal(consumed.status, 303);
    assert.equal(consumed.headers.get("location"), "/verified");
    assert.equal((await post("/verify", { token })).status, 400);

    const login = await post("/api/v1/login", { email, password });
    assert.equal(login.status, 204);
    const cookie = login.headers.get("set-cookie") ?? "";
    assert.match(cookie, /HttpOnly; SameSite=Lax/);
    const headers = { cookie: cookie.split(";")[0] };
    assert.equal((await fetch(base + "/api/v1/session", { headers })).status, 200);
    const noteApi = "/api/v1/calendar/notes";
    const notesQuery = noteApi + "?start=2030-01-01&end=2030-01-07";
    const noteResponse = await post(noteApi, {
      operation: "create", day: "2030-01-01", body: "Read chapter one", color: "mint",
    }, configured.origin, headers.cookie);
    assert.equal(noteResponse.status, 201);
    const note = await noteResponse.json() as { id: string; revision: number };
    const move = {
      operation: "replace", id: note.id, revision: String(note.revision), day: "2030-01-02",
      body: "Read chapter one", color: "mint",
    };
    const races = await Promise.all([
      post(noteApi, move, configured.origin, headers.cookie),
      post(noteApi, move, configured.origin, headers.cookie),
    ]);
    assert.deepEqual(races.map((response) => response.status).sort(), [200, 409]);
    const listed = await fetch(base + notesQuery, { headers }).then((response) => response.json());
    assert.deepEqual(listed, { notes: [{ id: note.id, day: "2030-01-02", body: "Read chapter one", color: "mint", revision: 2 }] });
    const deletion = await post(noteApi, { operation: "remove", id: note.id, revision: "2" }, configured.origin, headers.cookie);
    assert.deepEqual(await deletion.json(), { revision: 3 });
    const empty = await fetch(base + notesQuery, { headers }).then((response) => response.json());
    assert.deepEqual(empty, { notes: [] });
    const undo = await post(noteApi, { operation: "restore", id: note.id, revision: "3" }, configured.origin, headers.cookie);
    assert.equal(undo.status, 200);
    assert.equal((await fetch(base + notesQuery)).status, 401);

    assert.equal((await post("/api/v1/request-password-reset", { email })).status, 202);
    assert.equal((await post("/api/v1/request-password-reset", { email })).status, 202);
    const resetJobs = await pool.query(`
      SELECT mail_outbox.id, encrypted_payload FROM mail_outbox
      JOIN atlas_user ON atlas_user.id = mail_outbox.user_id
      WHERE email = $1 AND kind = 'reset_password'
    `, [email]);
    assert.equal(resetJobs.rowCount, 1);
    const firstReset = openMailToken(mailKey, resetJobs.rows[0].id, resetJobs.rows[0].encrypted_payload);
    await pool.query(`
      UPDATE identity_token SET issued_at = now() - interval '2 minutes'
      WHERE purpose = 'reset_password' AND user_id = (SELECT id FROM atlas_user WHERE email = $1)
    `, [email]);
    assert.equal((await post("/api/v1/request-password-reset", { email })).status, 202);
    const { rows: [resetJob] } = await pool.query(`
      SELECT mail_outbox.id, encrypted_payload FROM mail_outbox
      JOIN atlas_user ON atlas_user.id = mail_outbox.user_id
      WHERE email = $1 AND kind = 'reset_password' AND status = 'queued'
    `, [email]);
    const replacement = openMailToken(mailKey, resetJob.id, resetJob.encrypted_payload);
    const newPassword = "another test passphrase";
    assert.equal((await post("/reset-password", { token: firstReset, password: newPassword })).status, 400);
    assert.equal((await post("/reset-password", { token: replacement, password: newPassword })).status, 303);
    assert.equal((await fetch(base + "/api/v1/session", { headers })).status, 401);
    assert.equal((await post("/api/v1/login", { email, password })).status, 401);
    const newLogin = await post("/api/v1/login", { email, password: newPassword });
    assert.equal(newLogin.status, 204);
    const newCookie = (newLogin.headers.get("set-cookie") ?? "").split(";")[0];
    assert.equal((await post("/api/v1/logout", {}, configured.origin, newCookie)).status, 204);
    assert.equal((await fetch(base + "/api/v1/session", { headers: { cookie: newCookie } })).status, 401);
  } finally {
    await new Promise<void>((resolve) => server.close(() => resolve()));
    await pool.query("DELETE FROM atlas_user WHERE email = $1", [email]);
    await pool.end();
  }
});
