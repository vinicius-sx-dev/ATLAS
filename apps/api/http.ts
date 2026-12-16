import { readFile } from "node:fs/promises";
import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import type { Pool } from "pg";
import { requestAccountMail, resetPassword } from "./account-recovery.ts";
import { allowAuth } from "./auth-rate-limit.ts";
import { confirmEmail, register } from "./registration.ts";
import { createNote, listNotes, noteColors, NoteConflict, removeNote, replaceNote, restoreNote } from "./calendar-notes.ts";
import { CurriculumError } from "../../packages/domain/curriculum.ts";
import { recordReview, ReviewConflict } from "./flashcard-reviews.ts";
import { createGoal } from "./goals.ts";
import { findSession, login, logout, sessionCookie } from "./sessions.ts";

class HttpError extends Error {
  readonly status: number;
  constructor(status: number) {
    super("Request rejected");
    this.status = status;
  }
}

async function readForm(request: IncomingMessage): Promise<URLSearchParams> {
  if (request.headers["content-type"]?.split(";")[0] !== "application/x-www-form-urlencoded") {
    throw new HttpError(415);
  }
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of request.iterator({ destroyOnReturn: false })) {
    size += chunk.length;
    if (size > 8192) {
      request.resume();
      throw new HttpError(413);
    }
    chunks.push(chunk);
  }
  return new URLSearchParams(Buffer.concat(chunks).toString("utf8"));
}

function json(response: ServerResponse, status: number, data: object): void {
  response.writeHead(status, { "Content-Type": "application/json; charset=utf-8" });
  response.end(JSON.stringify(data));
}

export function createAuthServer(pool: Pool, mailKey: Buffer, publicUrl: URL) {
  const secure = publicUrl.protocol === "https:";
  if (!secure && (process.env.NODE_ENV === "production" || publicUrl.protocol !== "http:")) {
    throw new Error("Invalid APP_PUBLIC_URL");
  }
  return createServer(async (request, response) => {
    response.setHeader("Cache-Control", "no-store");
    response.setHeader("Referrer-Policy", "no-referrer");
    response.setHeader("X-Content-Type-Options", "nosniff");
    response.setHeader("Content-Security-Policy", "default-src 'none'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'");
    try {
      const url = new URL(request.url ?? "/", publicUrl);
      const token = /(?:^|;\s*)atlas_session=([A-Za-z0-9_-]{43})(?:;|$)/.exec(request.headers.cookie ?? "")?.[1] ?? "";
      const calendarAssets = {
        "/": ["calendar.html", "text/html; charset=utf-8"],
        "/assets/calendar.css": ["calendar.css", "text/css; charset=utf-8"],
        "/assets/calendar.js": ["calendar.js", "text/javascript; charset=utf-8"],
      } as const;
      if (request.method === "GET" && Object.hasOwn(calendarAssets, url.pathname)) {
        const [file, mediaType] = calendarAssets[url.pathname as keyof typeof calendarAssets];
        const asset = await readFile(new URL("./web/" + file, import.meta.url));
        response.setHeader("Referrer-Policy", "same-origin");
        response.setHeader("Content-Security-Policy", "default-src 'none'; script-src 'self'; style-src 'self'; connect-src 'self'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'");
        response.writeHead(200, { "Content-Type": mediaType });
        response.end(asset);
        return;
      }
      if (request.method === "GET" && url.pathname === "/verify") {
        const candidate = url.searchParams.get("token") ?? "";
        if (!/^[A-Za-z0-9_-]{43}$/.test(candidate)) throw new HttpError(400);
        response.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
        response.end(`<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Confirme seu e-mail · Atlas</title><main><h1>Confirme seu e-mail</h1><form method="post" action="/verify"><input type="hidden" name="token" value="${candidate}"><button>Confirmar e-mail</button></form></main></html>`);
        return;
      }
      if (request.method === "GET" && url.pathname === "/reset-password") {
        const candidate = url.searchParams.get("token") ?? "";
        if (!/^[A-Za-z0-9_-]{43}$/.test(candidate)) throw new HttpError(400);
        response.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
        response.end(`<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Redefina sua senha · Atlas</title><main><h1>Redefina sua senha</h1><form method="post" action="/reset-password"><input type="hidden" name="token" value="${candidate}"><label>Nova senha <input type="password" name="password" autocomplete="new-password" minlength="12" required></label><button>Redefinir senha</button></form></main></html>`);
        return;
      }
      if (request.method === "GET" && url.pathname === "/password-reset") {
        response.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
        response.end('<!doctype html><html lang="pt-BR"><meta charset="utf-8"><title>Senha atualizada · Atlas</title><main><h1>Senha atualizada</h1></main></html>');
        return;
      }
      if (request.method === "GET" && url.pathname === "/verified") {
        response.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
        response.end('<!doctype html><html lang="pt-BR"><meta charset="utf-8"><title>E-mail confirmado · Atlas</title><main><h1>E-mail confirmado</h1></main></html>');
        return;
      }
      if (request.method === "GET" && url.pathname === "/api/v1/session") {
        const account = await findSession(pool, token);
        json(response, account ? 200 : 401, account ?? { error: "UNAUTHENTICATED" });
        return;
      }
      if (request.method === "GET" && url.pathname === "/api/v1/calendar/notes") {
        const account = await findSession(pool, token);
        if (!account) throw new HttpError(401);
        const notes = await listNotes(pool, account.id, url.searchParams.get("start") ?? "", url.searchParams.get("end") ?? "");
        json(response, 200, { notes });
        return;
      }
      if (request.method === "GET" && url.pathname === "/api/v1/curriculum") {
        const { rows } = await pool.query(`
          SELECT id, objective, edition, phase, version FROM curriculum_matrix
          WHERE published_at IS NOT NULL AND retired_at IS NULL ORDER BY objective, edition, phase, version DESC
        `);
        json(response, 200, { matrices: rows });
        return;
      }
      if (request.method !== "POST") throw new HttpError(404);
      const tokenForm = url.pathname === "/verify" || url.pathname === "/reset-password";
      // Chromium serializes the Origin as null for forms served with no-referrer.
      const privateForm = tokenForm && request.headers.origin === "null" &&
        request.headers["sec-fetch-site"] === "same-origin";
      if (request.headers.origin !== publicUrl.origin && !privateForm) throw new HttpError(403);
      if (url.pathname === "/api/v1/calendar/notes") {
        const account = await findSession(pool, token);
        if (!account) throw new HttpError(401);
        const form = await readForm(request);
        const id = form.get("id") ?? "";
        const revision = Number(form.get("revision"));
        const operation = form.get("operation");
        if (id && (!/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(id) ||
                   !Number.isInteger(revision) || revision < 1 || revision >= 2147483647)) throw new HttpError(400);
        if (id && operation === "remove") {
          json(response, 200, { revision: await removeNote(pool, account.id, id, revision) });
          return;
        }
        if (id && operation === "restore") {
          json(response, 200, await restoreNote(pool, account.id, id, revision));
          return;
        }
        const color = noteColors.find((candidate) => candidate === form.get("color"));
        if (!color || (operation !== "create" && operation !== "replace") ||
            (operation === "create" && id) || (operation === "replace" && !id)) throw new HttpError(400);
        const note = { day: form.get("day") ?? "", body: form.get("body") ?? "", color };
        if (operation === "create") json(response, 201, await createNote(pool, account.id, note));
        else json(response, 200, await replaceNote(pool, account.id, id, revision, note));
        return;
      }
      if (url.pathname === "/api/v1/flashcard-review") {
        const account = await findSession(pool, token);
        if (!account) throw new HttpError(401);
        const form = await readForm(request);
        const flashcardId = form.get("flashcardId") ?? "";
        const requestId = form.get("requestId") ?? "";
        const rating = form.get("rating");
        const uuid = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/;
        if (!uuid.test(flashcardId) || !uuid.test(requestId) ||
            (rating !== "again" && rating !== "hard" && rating !== "good" && rating !== "easy")) {
          throw new HttpError(400);
        }
        json(response, 200, await recordReview(pool, account.id, { flashcardId, requestId, rating }));
        return;
      }
      if (url.pathname === "/api/v1/goals") {
        const account = await findSession(pool, token);
        if (!account) throw new HttpError(401);
        const form = await readForm(request);
        const matrixId = form.get("matrixId") ?? "";
        const skillIds = form.getAll("skillId");
        const uuid = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/;
        const targetDate = form.get("targetDate") ?? "";
        const date = new Date(targetDate);
        if (!uuid.test(matrixId) || !skillIds.length || skillIds.length > 150 ||
            skillIds.some((id) => !uuid.test(id)) || !/^\d{4}-\d{2}-\d{2}$/.test(targetDate) ||
            !Number.isFinite(date.getTime()) || date.toISOString().slice(0, 10) !== targetDate) {
          throw new HttpError(400);
        }
        json(response, 201, await createGoal(pool, account.id, { matrixId, targetDate, skillIds }));
        return;
      }
      if (url.pathname === "/reset-password") {
        const form = await readForm(request);
        if (!await allowAuth(pool, url.pathname, request.socket.remoteAddress ?? "unknown", "")) throw new HttpError(429);
        if (!await resetPassword(pool, form.get("token") ?? "", form.get("password") ?? "")) throw new HttpError(400);
        response.setHeader("Set-Cookie", sessionCookie("", secure));
        response.writeHead(303, { Location: "/password-reset" }).end();
        return;
      }
      if (url.pathname === "/api/v1/resend-verification" || url.pathname === "/api/v1/request-password-reset") {
        const form = await readForm(request);
        const email = form.get("email") ?? "";
        if (!email || email.length > 254) throw new HttpError(400);
        if (!await allowAuth(pool, url.pathname, request.socket.remoteAddress ?? "unknown", email)) throw new HttpError(429);
        const purpose = url.pathname === "/api/v1/resend-verification" ? "verify_email" : "reset_password";
        await requestAccountMail(pool, mailKey, email, purpose);
        json(response, 202, { status: "ACCEPTED" });
        return;
      }
      if (url.pathname === "/verify") {
        const form = await readForm(request);
        if (!await confirmEmail(pool, form.get("token") ?? "")) throw new HttpError(400);
        response.writeHead(303, { Location: "/verified" }).end();
        return;
      }
      if (url.pathname === "/api/v1/logout") {
        await logout(pool, token);
        response.setHeader("Set-Cookie", sessionCookie("", secure));
        response.writeHead(204).end();
        return;
      }
      if (url.pathname !== "/api/v1/register" && url.pathname !== "/api/v1/login") throw new HttpError(404);
      const form = await readForm(request);
      const email = form.get("email") ?? "";
      const password = form.get("password") ?? "";
      if (!email || email.length > 254 || !password || Buffer.byteLength(password) > 512) throw new HttpError(400);
      const originIp = request.socket.remoteAddress ?? "unknown";
      if (!await allowAuth(pool, url.pathname, originIp, email)) throw new HttpError(429);
      if (url.pathname === "/api/v1/register") {
        await register(pool, mailKey, email, password);
        json(response, 202, { status: "ACCEPTED" });
        return;
      }
      const session = await login(pool, email, password);
      if (!session) throw new HttpError(401);
      response.setHeader("Set-Cookie", sessionCookie(session, secure));
      response.writeHead(204).end();
    } catch (error) {
      if (error instanceof ReviewConflict || error instanceof NoteConflict) {
        json(response, 409, { error: error.message });
        return;
      }
      if (error instanceof CurriculumError) {
        json(response, 422, { error: error.code });
        return;
      }
      const status = error instanceof HttpError ? error.status : error instanceof RangeError ? 400 : 500;
      json(response, status, { error: status === 500 ? "INTERNAL_ERROR" : "REQUEST_REJECTED" });
    }
  }).setTimeout(15_000);
}
