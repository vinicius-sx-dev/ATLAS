import { renderAtlasPage } from "./web-shell.ts";
import { leaderboard } from "./student-points.ts";
import { addMaterialComment, materialComments, materialProgress, ParticipationError, profilePhoto, readStudentIdentity, recordMaterialStudy, removeMaterialComment, saveStudentIdentity } from "./student-participation.ts";
import {writtenEditorialCatalog,draftWrittenBlueprint,writtenBlueprintAction,writtenCatalog,readWrittenExam,startWrittenExam,updateWrittenExam,writtenReviewQueue,gradeWrittenExam,writtenPanelAction} from "./written-exams.ts";
import {historicalDraft,historicalList,historicalAction} from "./historical-exams.ts";
import {institutionalObjectiveFormats} from "../../packages/domain/institutional-exam.ts";
import {ExamConflict,examCatalog,readExam,startExam,updateExam,draftBlueprint,listBlueprints,blueprintAction} from "./exams.ts";
import {pushConfig,savePushSubscription,removePushSubscription,removeAllPushSubscriptions} from "./review-push.ts";
import {researchPreference} from "./research-preference.ts";
import {evidenceProfile,correctObjectiveEvidence} from "./evidence.ts";
import {previewPlan,applyPlan,readPlan} from "./planner.ts";
import {completeStudyLesson} from "./study-calendar.ts";
import {reviewNotices,reviewPreference,readReviewNotice,calendarReviews} from "./review-notices.ts";
import {LearningConflict,learningOperation} from "./learning.ts";
import { deleteStudent, exportStudent } from "./privacy.ts";
import {essayPolicies,isEssayPolicy} from "./essay-policy.ts";
import { DiagnosticConflict, diagnosticItems, draftDiagnosticItem, editDiagnosticItem, publishDiagnosticItem, returnDiagnosticItem, retireDiagnosticItem, diagnosticOperation } from "./diagnostics.ts";
import { AssistantConflict, assistantHistory, assistantProposals, assistantTurn, confirmAssistantProposal } from "./assistant.ts";
import { createEssayAttempt, enemCompetencies, essayHistory, essayThemes, registerEssayTheme, essayPractices, saveEssayPractice } from "./essays.ts";
import { saveArtifact } from "./answer-artifacts.ts";
import { ProviderError, type ChatProvider } from "./ai/provider.ts";
import { appealAttempt, AttemptConflict, confirmTranscript, createOpenAttempt, getAttemptAppeal, getOpenAttempt, listAttemptAppeals, listOpenAttempts, operateAttempt, resolveAttemptAppeal, type GradingProvider } from "./open-attempts.ts";
import { readFile } from "node:fs/promises";
import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import type { Pool } from "pg";
import { requestAccountMail, resetPassword } from "./account-recovery.ts";
import { allowAuth } from "./auth-rate-limit.ts";
import { confirmEmail, register } from "./registration.ts";
import { createNote, listNotes, noteColors, NoteConflict, removeNote, replaceNote, restoreNote } from "./calendar-notes.ts";
import { CurriculumError } from "../../packages/domain/curriculum.ts";
import {readReasoning,submitReasoning,reviewReasoning,gradeReasoning,reasoningArtifact} from "./reasoning.ts";
import {listCards,draftCard,cardAction} from "./flashcard-editorial.ts";
import { recordReview, ReviewConflict } from "./flashcard-reviews.ts";
import { EditorialConflict, EditorialDenied, editorialAction, editorialCoverage, reviewContentRelease, isEditorialKind, listEditorial, readEditorial, saveEditorial } from "./editorial.ts";
import { draftMatrix, listMatrixEditorial, matrixAction } from "./matrix-editorial.ts";
import { createGoal } from "./goals.ts";
import {matrixStudentCoverage} from "../../packages/db/content-audit.ts";
import { cancelStudyDay, changeStudySession, createStudySession, listStudySessions, studySessionActivities, studySessionOptions, undoStudyChange, updateStudyTimer, StudyCalendarConflict, type SessionChange } from "./study-calendar.ts";
import { findSession, login, logout, sessionCookie } from "./sessions.ts";

const uuid = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/;

function sessionChange(form: URLSearchParams): SessionChange {
  const id = form.get("id") ?? "";
  const revision = Number(form.get("revision"));
  const validRevision = (value: number) => Number.isInteger(value) && value > 0 && value < 2147483647;
  const kind = form.get("kind");
  if (!uuid.test(id) || !validRevision(revision)) throw new HttpError(400);
  if (kind === "cancel") return { kind, id, revision };
  if (kind === "move") return { kind, id, revision, start: readInstant(form, "start"), end: readInstant(form, "end") };
  const otherId = form.get("otherId") ?? "";
  const otherRevision = Number(form.get("otherRevision"));
  if (kind !== "swap" || !uuid.test(otherId) || !validRevision(otherRevision)) throw new HttpError(400);
  return { kind, id, revision, otherId, otherRevision };
}

function readInstant(form: URLSearchParams, field: string): Date {
  const value = form.get(field) ?? "";
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{3})?Z$/.test(value)) throw new HttpError(400);
  const date = new Date(value);
  if (!Number.isFinite(date.getTime()) || date.toISOString().slice(0, 19) !== value.slice(0, 19)) throw new HttpError(400);
  return date;
}

class HttpError extends Error {
  readonly status: number;
  constructor(status: number) {
    super("Request rejected");
    this.status = status;
  }
}

async function readBody(request: IncomingMessage, limit: number): Promise<Buffer> {
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of request.iterator({ destroyOnReturn: false })) {
    size += chunk.length;
    if (size > limit) {
      request.resume();
      throw new HttpError(413);
    }
    chunks.push(chunk);
  }
  return Buffer.concat(chunks);
}

async function readForm(request: IncomingMessage, limit = 8192): Promise<URLSearchParams> {
  if (request.headers["content-type"]?.split(";")[0] !== "application/x-www-form-urlencoded") {
    throw new HttpError(415);
  }
  return new URLSearchParams((await readBody(request, limit)).toString("utf8"));
}

function accountPage(response:ServerResponse,title:string,body:string){
  response.setHeader("Content-Security-Policy","default-src 'none'; style-src 'self'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'");
  response.writeHead(200,{"Content-Type":"text/html; charset=utf-8"});
  response.end(`<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
   <title>${title} · Atlas</title><link rel="stylesheet" href="/assets/calendar.css"><link rel="stylesheet" href="/assets/atlas.css"></head>
   <body><header class="atlas-header"><div class="atlas-mast"><a class="atlas-brand" href="/">Atlas</a></div></header>
   <main class="account-confirmation"><section class="auth-sheet"><h1>${title}</h1>${body}</section></main></body></html>`);
}

function json(response: ServerResponse, status: number, data: object): void {
  response.writeHead(status, { "Content-Type": "application/json; charset=utf-8" });
  response.end(JSON.stringify(data));
}

function catalogPage(url:URL){
  const offset=Number(url.searchParams.get("offset")??0),limit=Number(url.searchParams.get("limit")??100),query=url.searchParams.get("query")?.trim()??"";
  if(!Number.isSafeInteger(offset)||offset<0||offset>1000000||!Number.isSafeInteger(limit)||limit<1||limit>200||query.length>200)throw new HttpError(400);
  return {offset,limit,query};
}
export function createAuthServer(pool: Pool, mailKey: Buffer, publicUrl: URL, grading: (GradingProvider & ChatProvider) | null = null, calendarClock: () => Date = () => new Date()) {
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
      if (request.method === "GET" && url.pathname === "/health") {
        try {
          await pool.query("SELECT 1");
          json(response, 200, {status:"ready"});
        } catch {
          json(response, 503, {status:"unavailable"});
        }
        return;
      }
      const token = /(?:^|;\s*)atlas_session=([A-Za-z0-9_-]{43})(?:;|$)/.exec(request.headers.cookie ?? "")?.[1] ?? "";
      const calendarAssets = {
        "/": ["calendar.html", "text/html; charset=utf-8"],
        "/classificacao": ["leaderboard.html", "text/html; charset=utf-8"],
        "/assets/student.js": ["student.js", "text/javascript; charset=utf-8"],
        "/assets/material-participation.js": ["material-participation.js", "text/javascript; charset=utf-8"],
        "/assets/avatar.js": ["avatar.js", "text/javascript; charset=utf-8"],
        "/assets/shell.js": ["shell.js", "text/javascript; charset=utf-8"],
        "/assets/atlas.css": ["atlas.css", "text/css; charset=utf-8"],
        "/privacidade": ["privacy.html", "text/html; charset=utf-8"],
        "/assets/privacy.js": ["privacy.js", "text/javascript; charset=utf-8"],
        "/diagnostico": ["diagnostic.html", "text/html; charset=utf-8"],
        "/editorial/raciocinio": ["reasoning-review.html", "text/html; charset=utf-8"],
        "/assets/reasoning-review.js": ["reasoning-review.js", "text/javascript; charset=utf-8"],
        "/editorial/cartoes": ["card-editor.html", "text/html; charset=utf-8"],
        "/assets/card-editor.js": ["card-editor.js", "text/javascript; charset=utf-8"],
        "/simulados/discursivos": ["written-exams.html", "text/html; charset=utf-8"],
        "/editorial/simulados-discursivos": ["written-editor.html", "text/html; charset=utf-8"],
        "/editorial/correcao-discursiva": ["written-review.html", "text/html; charset=utf-8"],
        "/assets/written-exams.js": ["written-exams.js", "text/javascript; charset=utf-8"],
        "/assets/written-editor.js": ["written-editor.js", "text/javascript; charset=utf-8"],
        "/assets/written-review.js": ["written-review.js", "text/javascript; charset=utf-8"],
        "/simulados": ["exams.html", "text/html; charset=utf-8"],
        "/provas-anteriores": ["historical-exams.html","text/html; charset=utf-8"],
        "/editorial/provas-anteriores": ["historical-exams.html","text/html; charset=utf-8"],
        "/assets/historical-exams.js": ["historical-exams.js","text/javascript; charset=utf-8"],
        "/editorial/simulados": ["exam-editor.html", "text/html; charset=utf-8"],
        "/assets/exams.js": ["exams.js", "text/javascript; charset=utf-8"],
        "/assets/exam-editor.js": ["exam-editor.js", "text/javascript; charset=utf-8"],
        "/trilha": ["learning.html", "text/html; charset=utf-8"],
        "/perfil": ["profile.html", "text/html; charset=utf-8"],
        "/assets/profile.js": ["profile.js", "text/javascript; charset=utf-8"],
        "/planejamento": ["planner.html", "text/html; charset=utf-8"],
        "/assets/planner.js": ["planner.js", "text/javascript; charset=utf-8"],
        "/avisos": ["review-notices.html", "text/html; charset=utf-8"],
        "/review-push-sw.js": ["review-push-sw.js", "text/javascript; charset=utf-8"],
        "/assets/review-notices.js": ["review-notices.js", "text/javascript; charset=utf-8"],
        "/assets/learning.js": ["learning.js", "text/javascript; charset=utf-8"],
        "/editorial/diagnostico": ["diagnostic-editor.html", "text/html; charset=utf-8"],
        "/assets/diagnostic.js": ["diagnostic.js", "text/javascript; charset=utf-8"],
        "/assets/diagnostic-editor.js": ["diagnostic-editor.js", "text/javascript; charset=utf-8"],
        "/materiais": ["editorial.html", "text/html; charset=utf-8"],
        "/editorial": ["editorial.html", "text/html; charset=utf-8"],
        "/matrizes": ["matrices.html", "text/html; charset=utf-8"],
        "/assets/matrices.js": ["matrices.js", "text/javascript; charset=utf-8"],
        "/questao": ["exercise.html", "text/html; charset=utf-8"],
        "/assets/exercise.js": ["exercise.js", "text/javascript; charset=utf-8"],
        "/correcoes": ["appeals.html", "text/html; charset=utf-8"],
        "/assets/appeals.js": ["appeals.js", "text/javascript; charset=utf-8"],
        "/redacao": ["essays.html", "text/html; charset=utf-8"],
        "/assets/essays.js": ["essays.js", "text/javascript; charset=utf-8"],
        "/assistente": ["assistant.html", "text/html; charset=utf-8"],
        "/assets/assistant.js": ["assistant.js", "text/javascript; charset=utf-8"],
        "/assets/editorial.js": ["editorial.js", "text/javascript; charset=utf-8"],
        "/assets/calendar.css": ["calendar.css", "text/css; charset=utf-8"],
        "/assets/calendar.js": ["calendar.js", "text/javascript; charset=utf-8"],
      } as const;
      if (request.method === "GET" && Object.hasOwn(calendarAssets, url.pathname)) {
        const [file, mediaType] = calendarAssets[url.pathname as keyof typeof calendarAssets];
        const isPage=mediaType.startsWith("text/html");
        const account=isPage&&token?await findSession(pool,token):null;
        if(isPage&&url.pathname!=="/"&&!account){
          response.writeHead(303,{Location:"/?"+new URLSearchParams({next:url.pathname+url.search})}).end();return;
        }
        const asset = await readFile(new URL("./web/" + file, import.meta.url));
        response.setHeader("Referrer-Policy", "same-origin");
        response.setHeader("Content-Security-Policy", "default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' blob:; media-src 'self' https:; connect-src 'self'; worker-src 'self'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'");
        response.writeHead(200, { "Content-Type": mediaType });
        response.end(isPage?renderAtlasPage(asset.toString(),url.pathname,account?.role):asset);
        return;
      }
      if (request.method === "GET" && url.pathname === "/verify") {
        const candidate = url.searchParams.get("token") ?? "";
        if (!/^[A-Za-z0-9_-]{43}$/.test(candidate)) throw new HttpError(400);
        accountPage(response,"Confirme seu e-mail",`<form method="post" action="/verify">
          <input type="hidden" name="token" value="${candidate}"><button type="submit">Confirmar e-mail</button></form>`);
        return;
      }
      if (request.method === "GET" && url.pathname === "/reset-password") {
        const candidate = url.searchParams.get("token") ?? "";
        if (!/^[A-Za-z0-9_-]{43}$/.test(candidate)) throw new HttpError(400);
        accountPage(response,"Redefina sua senha",`<form method="post" action="/reset-password">
          <input type="hidden" name="token" value="${candidate}">
          <label>Nova senha <input type="password" name="password" autocomplete="new-password" minlength="12" required></label>
          <button type="submit">Redefinir senha</button></form>`);
        return;
      }
      if (request.method === "GET" && url.pathname === "/password-reset") {
        accountPage(response,"Senha atualizada",'<a class="action-link" href="/">Entrar</a>');
        return;
      }
      if (request.method === "GET" && url.pathname === "/verified") {
        accountPage(response,"E-mail confirmado",'<a class="action-link" href="/">Entrar</a>');
        return;
      }
      if(request.method==="GET" && url.pathname==="/api/v1/privacy/research"){
        const account=await findSession(pool,token);if(!account)throw new HttpError(401);
        if(account.role!=="student")throw new HttpError(403);
        json(response,200,await researchPreference(pool,account.id));return;
      }
      if (request.method === "GET" && url.pathname === "/api/v1/privacy/export") {
        const account=await findSession(pool,token);
        if(!account) throw new HttpError(401);
        if(account.role!=="student") throw new HttpError(403);
        if(!await allowAuth(pool,url.pathname,request.socket.remoteAddress ?? "unknown",account.id)) throw new HttpError(429);
        await exportStudent(pool,account.id,response);return;
      }
      if (request.method === "GET" && ["/api/v1/student-profile","/api/v1/leaderboard","/api/v1/profile-photo","/api/v1/material-comments","/api/v1/material-study"].includes(url.pathname)) {
        const account=await findSession(pool,token);
        if(!account)throw new HttpError(401);
        if(url.pathname==="/api/v1/leaderboard"){
          json(response,200,{students:await leaderboard(pool,calendarClock())});return;
        }
        if(url.pathname==="/api/v1/profile-photo"){
          const photo=await profilePhoto(pool,account.id,url.searchParams.get("nickname"));
          if(!photo)throw new HttpError(404);
          response.writeHead(200,{"Content-Type":"image/png"}).end(photo);return;
        }
        if(account.role!=="student")throw new HttpError(403);
        if(url.pathname==="/api/v1/student-profile"){
          json(response,200,await readStudentIdentity(pool,account.id,calendarClock()));return;
        }
        const entry=url.searchParams.get("entry")??"";
        if(!uuid.test(entry))throw new HttpError(400);
        if(url.pathname==="/api/v1/material-study"){
          json(response,200,await materialProgress(pool,account.id,entry));return;
        }
        const offset=Number(url.searchParams.get("offset")??0);
        if(!Number.isInteger(offset)||offset<0||offset>10000)throw new HttpError(400);
        json(response,200,await materialComments(pool,account.id,entry,offset));return;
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
      if (request.method === "GET" && url.pathname === "/api/v1/calendar/sessions") {
        const account = await findSession(pool, token);
        if (!account) throw new HttpError(401);
        const sessions = await listStudySessions(pool, account.id, url.searchParams.get("start") ?? "",
          url.searchParams.get("end") ?? "", url.searchParams.get("timezone") ?? "UTC", calendarClock());
        const maintenance=await calendarReviews(pool,account.id,url.searchParams.get("start")??"",url.searchParams.get("end")??"",url.searchParams.get("timezone")??"UTC",calendarClock());
        json(response, 200, { sessions,maintenance });
        return;
      }
      if (request.method === "GET" && url.pathname === "/api/v1/calendar/session-options") {
        const account = await findSession(pool, token);
        if (!account) throw new HttpError(401);
        json(response, 200, { options: await studySessionOptions(pool, account.id) });
        return;
      }
      if (request.method === "GET" && url.pathname === "/api/v1/calendar/activities") {
        const account = await findSession(pool, token);
        if (!account) throw new HttpError(401);
        const session = url.searchParams.get("sessionId") ?? "";
        if (!uuid.test(session)) throw new HttpError(400);
        json(response, 200, { activities: await studySessionActivities(pool, account.id, session) });
        return;
      }
      if (request.method === "GET" && url.pathname === "/api/v1/assistant") {
        const account = await findSession(pool,token);
        if (!account) throw new HttpError(401);
        const conversation = url.searchParams.get("conversation");
        if (conversation && !uuid.test(conversation)) throw new HttpError(400);
        const [messages,proposals] = conversation ? await Promise.all([
          assistantHistory(pool,account.id,conversation), assistantProposals(pool,account.id,conversation),
        ]) : [[],[]];
        json(response,200,{messages,proposals,available:Boolean(grading)});
        return;
      }
      if (request.method === "GET" && url.pathname === "/api/v1/essays") {
        const account = await findSession(pool,token);
        if (!account) throw new HttpError(401);
        const [themes,history,practices] = await Promise.all([essayThemes(pool),essayHistory(pool,account.id),essayPractices(pool,account.id)]);
        json(response,200,{themes,history,practices,policies:essayPolicies,competencies:enemCompetencies,autoGrading:Boolean(grading)});
        return;
      }
      if(request.method==="GET"&&url.pathname==="/api/v1/reasoning"){
        const actor=await findSession(pool,token);if(!actor)throw new HttpError(401);
        const id=url.searchParams.get("id")??"";if(!uuid.test(id))throw new HttpError(400);
        json(response,200,await readReasoning(pool,actor.id,id,calendarClock()));return;
      }
      if(request.method==="GET"&&url.pathname==="/api/v1/editorial/reasoning"){
        const actor=await findSession(pool,token);if(!actor)throw new HttpError(401);
        const id=url.searchParams.get("id")??undefined;if(id&&!uuid.test(id))throw new HttpError(400);
        if(id&&url.searchParams.get("artifact")==="1"){const file=await reasoningArtifact(pool,actor,id);
          response.writeHead(200,{"Content-Type":file.mime,"Content-Disposition":"attachment; filename=original."+({"image/jpeg":"jpg","image/png":"png","image/webp":"webp","application/pdf":"pdf"}[file.mime]??"bin"),"Cache-Control":"no-store","X-Content-Type-Options":"nosniff"});response.end(file.payload);return;}
        json(response,200,await reviewReasoning(pool,actor,id));return;
      }
      if (request.method === "GET" && url.pathname === "/api/v1/editorial/appeals") {
        const actor = await findSession(pool,token);
        if (!actor) throw new HttpError(401);
        if (actor.role !== "reviewer" && actor.role !== "admin") throw new EditorialDenied();
        const id = url.searchParams.get("id");
        if (id) {
          if (!uuid.test(id)) throw new HttpError(400);
          const appeal = await getAttemptAppeal(pool,id);
          if (!appeal) throw new HttpError(404);
          json(response,200,{appeal});
        } else json(response,200,{appeals:await listAttemptAppeals(pool)});
        return;
      }
      if (request.method === "GET" && url.pathname === "/api/v1/open-attempts") {
        const account = await findSession(pool, token);
        if (!account) throw new HttpError(401);
        const id = url.searchParams.get("id");
        if (id) {
          if (!uuid.test(id)) throw new HttpError(400);
          const attempt = await getOpenAttempt(pool,account.id,id);
          if (!attempt) throw new HttpError(404);
          json(response,200,{attempt,autoGrading:Boolean(grading)});
        } else {
          const question = url.searchParams.get("question") ?? "";
          if (!uuid.test(question)) throw new HttpError(400);
          json(response,200,{attempts:await listOpenAttempts(pool,account.id,question),autoGrading:Boolean(grading)});
        }
        return;
      }
      if (request.method === "GET" && ["/api/v1/materials", "/api/v1/editorial", "/api/v1/editorial/skills", "/api/v1/editorial/coverage"].includes(url.pathname)) {
        const account = await findSession(pool, token);
        if (!account) throw new HttpError(401);
        const actor = url.pathname === "/api/v1/materials" ? undefined : account;
        if (url.pathname === "/api/v1/editorial/coverage") {
          json(response, 200, await editorialCoverage(pool, account));
          return;
        }
        if (url.pathname === "/api/v1/editorial/skills") {
          if (!actor || actor.role === "student") throw new EditorialDenied();
          const { rows } = await pool.query("SELECT id, code, title FROM curriculum_skill ORDER BY subject,title,code LIMIT 500");
          json(response, 200, { skills: rows });
          return;
        }
        const id = url.searchParams.get("id");
        if (id) {
          if (!uuid.test(id)) throw new HttpError(400);
          const pinned=url.searchParams.get("revision"),rev=pinned===null?undefined:Number(pinned);
          if(rev!==undefined&&(!actor||!Number.isInteger(rev)||rev<1||rev>=2147483647))throw new HttpError(400);
          const entry = await readEditorial(pool, id, actor,rev);
          if (!entry) throw new HttpError(404);
          json(response, 200, { entry });
          return;
        }
        const kind = url.searchParams.get("kind");
        if (!isEditorialKind(kind)) throw new HttpError(400);
        json(response, 200, await listEditorial(pool, kind, actor, {
          ...catalogPage(url),
          skillCode: url.searchParams.get("skillCode") ?? undefined,
          state: url.pathname === "/api/v1/editorial" ? url.searchParams.get("state") ?? undefined : undefined,
        }));
        return;
      }
      if (request.method === "GET" && url.pathname === "/api/v1/editorial/matrices") {
        const actor = await findSession(pool, token);
        if (!actor) throw new HttpError(401);
        json(response, 200, { matrices: await listMatrixEditorial(pool, actor) });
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
      if (request.method === "GET" && url.pathname === "/api/v1/goals") {
        const account=await findSession(pool,token);
        if(!account) throw new HttpError(401);
        const {rows}=await pool.query(`SELECT g.id,g.target_date,m.objective,m.edition,m.phase FROM student_goal g JOIN curriculum_matrix m ON m.id=g.matrix_id WHERE g.user_id=$1 ORDER BY g.created_at DESC`,[account.id]);
        json(response,200,{goals:rows});return;
      }
      if (request.method === "GET" && url.pathname === "/api/v1/curriculum/skills") {
        const account=await findSession(pool,token);
        if(!account) throw new HttpError(401);
        const matrix=url.searchParams.get("matrix")??"";
        if(!uuid.test(matrix)) throw new HttpError(400);
        json(response,200,await matrixStudentCoverage(pool,matrix));return;
      }
      if(request.method==="GET"&&url.pathname==="/api/v1/editorial/cards"){
        const actor=await findSession(pool,token);if(!actor)throw new HttpError(401);
        json(response,200,{cards:await listCards(pool,actor)});return;
      }
      if(request.method==="GET"&&["/api/v1/editorial/historical-exams","/api/v1/historical-exams"].includes(url.pathname)){
        const actor=await findSession(pool,token);if(!actor)throw new HttpError(401);
        json(response,200,{exams:await historicalList(pool,actor,url.pathname.includes("/editorial/"))});return;
      }
      if(request.method==="GET"&&["/api/v1/editorial/written-exams","/api/v1/editorial/written-grades","/api/v1/written-exams"].includes(url.pathname)){
        const actor=await findSession(pool,token);if(!actor)throw new HttpError(401);
        if(url.pathname.endsWith("/editorial/written-exams")){json(response,200,await writtenEditorialCatalog(pool,actor));return;}
        if(url.pathname.endsWith("/written-grades")){json(response,200,await writtenReviewQueue(pool,actor));return;}
        const id=url.searchParams.get("id"),goal=url.searchParams.get("goal");
        if(id&&uuid.test(id)&&!goal){json(response,200,await readWrittenExam(pool,actor.id,id,calendarClock));return;}
        if(goal&&uuid.test(goal)&&!id){json(response,200,await writtenCatalog(pool,actor.id,goal,calendarClock));return;}
        throw new HttpError(400);
      }
      if(request.method==="GET"&&url.pathname==="/api/v1/editorial/exams"){
        const actor=await findSession(pool,token);if(!actor)throw new HttpError(401);
        json(response,200,{blueprints:await listBlueprints(pool,actor),formats:institutionalObjectiveFormats});return;
      }
      if(request.method==="GET"&&url.pathname==="/api/v1/exams"){
        const actor=await findSession(pool,token);if(!actor)throw new HttpError(401);
        const id=url.searchParams.get("id"),goal=url.searchParams.get("goal");
        if(id&&uuid.test(id)&&!goal){json(response,200,await readExam(pool,actor.id,id,calendarClock));return;}
        if(goal&&uuid.test(goal)&&!id){json(response,200,await examCatalog(pool,actor.id,goal,calendarClock));return;}
        throw new HttpError(400);
      }
      if(request.method==="GET" && url.pathname==="/api/v1/editorial/diagnostic") {
        const actor=await findSession(pool,token);if(!actor)throw new HttpError(401);
        json(response,200,await diagnosticItems(pool,actor,{...catalogPage(url),skillCode:url.searchParams.get("skillCode")?.trim(),state:url.searchParams.get("state")??undefined,purpose:url.searchParams.get("purpose")??undefined}));return;
      }
      if(request.method==="GET"&&url.pathname==="/api/v1/planner"){
        const actor=await findSession(pool,token);if(!actor)throw new HttpError(401);
        const id=url.searchParams.get("id")??"";if(!uuid.test(id))throw new HttpError(400);
        json(response,200,await readPlan(pool,actor.id,id));return;
      }
      if(request.method==="GET" && url.pathname==="/api/v1/review-push"){
        const actor=await findSession(pool,token);if(!actor)throw new HttpError(401);
        if(actor.role!=="student")throw new HttpError(403);
        json(response,200,await pushConfig(pool,actor.id));return;
      }
      if(request.method==="GET" && url.pathname==="/api/v1/review-notices"){
        const actor=await findSession(pool,token);if(!actor)throw new HttpError(401);
        json(response,200,await reviewNotices(pool,actor.id));return;
      }
      if(request.method==="GET" && url.pathname==="/api/v1/evidence"){
        const actor=await findSession(pool,token);if(!actor)throw new HttpError(401);
        const goal=url.searchParams.get("goal")??"";if(!uuid.test(goal))throw new HttpError(400);
        json(response,200,await evidenceProfile(pool,actor.id,goal));return;
      }
      if(request.method==="GET" && url.pathname==="/api/v1/learning"){
        const actor=await findSession(pool,token);if(!actor)throw new HttpError(401);
        const goal=url.searchParams.get("goal")??"";if(!uuid.test(goal))throw new HttpError(400);
        json(response,200,await learningOperation(pool,actor.id,{goal,operation:"read"},calendarClock()));return;
      }
      if(request.method==="GET" && url.pathname==="/api/v1/diagnostic") {
        const actor=await findSession(pool,token);if(!actor)throw new HttpError(401);
        const goal=url.searchParams.get("goal")??"";if(!uuid.test(goal))throw new HttpError(400);
        json(response,200,await diagnosticOperation(pool,actor.id,{goal,operation:"read"}));return;
      }
      if (request.method !== "POST") throw new HttpError(404);
      const tokenForm = url.pathname === "/verify" || url.pathname === "/reset-password";
      // Chromium serializes the Origin as null for forms served with no-referrer.
      const privateForm = tokenForm && request.headers.origin === "null" &&
        request.headers["sec-fetch-site"] === "same-origin";
      if (request.headers.origin !== publicUrl.origin && !privateForm) throw new HttpError(403);
      if(["/api/v1/student-profile","/api/v1/material-study","/api/v1/material-comments"].includes(url.pathname)){
        const account=await findSession(pool,token);
        if(!account)throw new HttpError(401);
        if(account.role!=="student")throw new HttpError(403);
        const form=await readForm(request,url.pathname.endsWith("student-profile")?65000:8192);
        const operation=form.get("operation"),now=calendarClock();
        if(url.pathname.endsWith("student-profile")){
          let avatar:unknown;
          try{avatar=JSON.parse(form.get("avatar")??"");}catch{throw new HttpError(400);}
          await saveStudentIdentity(pool,account.id,{
            nickname:form.get("nickname")??"",avatar,photo:form.get("photo")??"",
            removePhoto:form.get("removePhoto")==="true",showPhoto:form.get("showPhoto")==="true",
            leaderboardOptIn:form.get("leaderboardOptIn")==="true",
          });
          json(response,200,await readStudentIdentity(pool,account.id,now));return;
        }
        if(url.pathname.endsWith("material-comments")&&operation==="delete"){
          const id=form.get("id")??"";
          if(!uuid.test(id))throw new HttpError(400);
          await removeMaterialComment(pool,account.id,id);
          response.writeHead(204).end();return;
        }
        const entry=form.get("entry")??"";
        if(!uuid.test(entry))throw new HttpError(400);
        if(url.pathname.endsWith("material-comments")){
          if(operation!=="post")throw new HttpError(400);
          await addMaterialComment(pool,account.id,entry,form.get("body")??"",now);
          response.writeHead(201).end();return;
        }
        const clientId=form.get("clientId")??"";
        if(!uuid.test(clientId)||(operation!=="pulse"&&operation!=="pause"&&operation!=="finish"))throw new HttpError(400);
        json(response,200,await recordMaterialStudy(pool,account.id,entry,clientId,operation,now));return;
      }
      if(url.pathname==="/api/v1/privacy/research"){
        const account=await findSession(pool,token);if(!account)throw new HttpError(401);
        if(account.role!=="student")throw new HttpError(403);
        const form=await readForm(request);
        if(!["true","false"].includes(form.get("optedIn")??""))throw new HttpError(400);
        json(response,200,await researchPreference(pool,account.id,form.get("optedIn")==="true"));return;
      }
      if(url.pathname==="/api/v1/privacy/delete"){
        const account=await findSession(pool,token);
        if(!account) throw new HttpError(401);
        if(account.role!=="student") throw new HttpError(403);
        if(!await allowAuth(pool,url.pathname,request.socket.remoteAddress ?? "unknown",account.id)) throw new HttpError(429);
        const form=await readForm(request);
        if(form.get("confirmation")!=="EXCLUIR") throw new HttpError(400);
        if(!await deleteStudent(pool,account.id,form.get("password")??"")) throw new HttpError(403);
        response.writeHead(204,{"Set-Cookie":sessionCookie("",secure)});response.end();return;
      }
      if(url.pathname==="/api/v1/editorial/content-release"){
        const actor=await findSession(pool,token);if(!actor)throw new HttpError(401);
        const f=await readForm(request,16384);
        json(response,200,await reviewContentRelease(pool,actor,{snapshot:f.get("snapshot")??"",decision:f.get("decision")??"",rationale:f.get("rationale")??"",confirmed:f.get("confirmed")==="true"}));return;
      }
      if(url.pathname==="/api/v1/editorial/cards"){
        const actor=await findSession(pool,token);if(!actor)throw new HttpError(401);
        const f=await readForm(request),operation=f.get("operation");
        if(operation==="draft"){json(response,201,await draftCard(pool,actor,{skill:f.get("skill")??"",prompt:f.get("prompt")??"",answer:f.get("answer")??"",source:f.get("source")??"",title:f.get("title")??"",publisher:f.get("publisher")??"",edition:f.get("edition")??"",rights:f.get("rights")??"",previous:f.get("previous")||undefined}));return;}
        const id=f.get("id")??"";if(!uuid.test(id)||!["publish","retire"].includes(operation??""))throw new HttpError(400);
        json(response,200,await cardAction(pool,actor,id,operation!));return;
      }
      if(url.pathname==="/api/v1/editorial/historical-exams"){
        const actor=await findSession(pool,token);if(!actor)throw new HttpError(401);
        const f=await readForm(request,16384),operation=f.get("operation");
        if(operation==="draft"){
          json(response,201,await historicalDraft(pool,actor,{institution:f.get("institution")??"",edition:f.get("edition")??"",phase:f.get("phase")??"",paper:f.get("paper")??"",answer:f.get("answer")??"",catalog:f.get("catalog")??"",pages:Number(f.get("pages")),questions:Number(f.get("questions")),minutes:Number(f.get("minutes")),consulted:f.get("consulted")??"",rightsMode:f.get("rightsMode")??"",proof:f.get("proof")??"",rights:f.get("rights")??"",description:f.get("description")??""}));return;
        }
        const id=f.get("id")??"";
        if(!uuid.test(id)||!["publish","retire"].includes(operation??""))throw new HttpError(400);
        json(response,200,await historicalAction(pool,actor,id,operation!));return;
      }
      if(url.pathname==="/api/v1/editorial/written-exams"){
        const actor=await findSession(pool,token);if(!actor)throw new HttpError(401);
        const f=await readForm(request,65536),op=f.get("operation");
        if(op==="draft"){
          const items=f.getAll("item").map(value=>{const [id,rev]=value.split(":");return {id,revision:Number(rev)};});
          json(response,201,await draftWrittenBlueprint(pool,actor,{matrix:f.get("matrix")??"",subject:f.get("subject")??"",title:f.get("title")??"",items,objectives:f.getAll("objective")}));return;
        }
        const id=f.get("id")??"";if(!uuid.test(id)||!(op==="publish"||op==="retire"))throw new HttpError(400);
        json(response,200,await writtenBlueprintAction(pool,actor,id,op));return;
      }
      if(url.pathname==="/api/v1/editorial/written-grades"){
        const actor=await findSession(pool,token);if(!actor)throw new HttpError(401);
        const f=await readForm(request,65536),id=f.get("id")??"",position=Number(f.get("position"));
        if(!uuid.test(id)||!Number.isInteger(position)||position<1||position>10)throw new HttpError(400);
        let marks:unknown;try{marks=JSON.parse(f.get("marks")??"null");}catch{throw new HttpError(400);}
        const zeroReason=f.get("zeroReason")||undefined,operation=f.get("operation");
        if(operation){json(response,200,await writtenPanelAction(pool,actor,{id,position,operation,version:Number(f.get("version")),rationale:f.get("rationale")??"",marks,zeroReason}));return;}
        json(response,200,await gradeWrittenExam(pool,actor,{id,position,marks,zeroReason}));return;
      }
      if(url.pathname==="/api/v1/written-exams"){
        const actor=await findSession(pool,token);if(!actor)throw new HttpError(401);
        const f=await readForm(request,200000),operation=f.get("operation"),requestId=f.get("request")??"";
        if(!uuid.test(requestId))throw new HttpError(400);
        if(operation==="start"){
          const goal=f.get("goal")??"",blueprint=f.get("blueprint")??"";
          if(!uuid.test(goal)||!uuid.test(blueprint))throw new HttpError(400);
          json(response,200,await startWrittenExam(pool,actor.id,{goal,blueprint,request:requestId},calendarClock));return;
        }
        const id=f.get("id")??"",revision=Number(f.get("revision")),position=Number(f.get("position")),answer=f.get("answer");
        if(!uuid.test(id)||!Number.isInteger(revision)||revision<1||revision>=2147483647||!(operation==="save"||operation==="submit")||operation==="save"&&(!Number.isInteger(position)||position<1||position>16||answer===null||answer.length>12000))throw new HttpError(400);
        json(response,200,await updateWrittenExam(pool,actor.id,{id,operation,request:requestId,revision,...(operation==="save"?{position,answer:answer!}:{})},calendarClock));return;
      }
      if(url.pathname==="/api/v1/editorial/exams"){
        const actor=await findSession(pool,token);if(!actor)throw new HttpError(401);
        const f=await readForm(request,65536),operation=f.get("operation");
        if(operation==="publish"||operation==="retire"){
          const id=f.get("id")??"";if(!uuid.test(id))throw new HttpError(400);
          json(response,200,await blueprintAction(pool,actor,id,operation));return;
        }
        if(operation!=="draft")throw new HttpError(400);
        const skills=f.getAll("skill"),difficulty=f.getAll("difficulty"),quantity=f.getAll("quantity");
        if(skills.length!==difficulty.length||skills.length!==quantity.length)throw new HttpError(400);
        json(response,201,await draftBlueprint(pool,actor,{matrix:f.get("matrix")??"",title:f.get("title")??"",kind:f.get("kind")??"",duration:Number(f.get("minutes"))*60,optionCount:f.has("optionCount")?Number(f.get("optionCount")):4,formatPolicy:f.get("formatPolicy")||undefined,source:f.get("source")??"",rights:f.get("rights")??"",scope:f.get("scope")??"",quotas:skills.map((skill_id,i)=>({skill_id,difficulty:Number(difficulty[i]),quantity:Number(quantity[i])}))}));return;
      }
      if(url.pathname==="/api/v1/exams"){
        const actor=await findSession(pool,token);if(!actor)throw new HttpError(401);
        const f=await readForm(request),operation=f.get("operation"),requestId=f.get("request")??"";
        if(!uuid.test(requestId))throw new HttpError(400);
        if(operation==="start"){
          const goal=f.get("goal")??"",blueprint=f.get("blueprint")??"";
          if(!uuid.test(goal)||!uuid.test(blueprint))throw new HttpError(400);
          json(response,200,await startExam(pool,actor.id,{goal,blueprint,request:requestId},calendarClock));return;
        }
        const id=f.get("id")??"",revision=Number(f.get("revision"));
        if(!uuid.test(id)||!Number.isInteger(revision)||revision<1||revision>=2147483647||(operation!=="save"&&operation!=="submit"))throw new HttpError(400);
        const position=Number(f.get("position")),choice=f.get("choice"),flagged=f.get("flagged");
        if(operation==="save"&&(!Number.isInteger(position)||position<1||!["blank","0","1","2","3","4"].includes(choice??"")||!["true","false"].includes(flagged??"")))throw new HttpError(400);
        json(response,200,await updateExam(pool,actor.id,{id,operation,request:requestId,revision,...(operation==="save"?{position,choice:choice==="blank"?null:Number(choice),flagged:flagged==="true"}:{})},calendarClock));return;
      }
      if(url.pathname==="/api/v1/editorial/evidence-correction"){
        const actor=await findSession(pool,token);if(!actor)throw new HttpError(401);
        const f=await readForm(request),requestId=f.get("request")??"",score=f.get("score");
        if(!uuid.test(requestId)||!["0","1","void"].includes(score??""))throw new HttpError(400);
        json(response,200,await correctObjectiveEvidence(pool,actor,{event:f.get("event")??"",request:requestId,score:score==="void"?null:score==="1"?1:0,reason:f.get("reason")??""}));return;
      }
      if(url.pathname==="/api/v1/editorial/diagnostic") {
        const actor=await findSession(pool,token);if(!actor)throw new HttpError(401);
        const f=await readForm(request,32768);
        if(f.get("operation")==="publish") {
          const id=f.get("id")??"";if(!uuid.test(id))throw new HttpError(400);
          const revision=Number(f.get("revision")??1);
          if(!Number.isInteger(revision)||revision<1||revision>=2147483647)throw new HttpError(400);
          await publishDiagnosticItem(pool,actor,id,revision);json(response,200,{published:true});return;
        }
        if(f.get("operation")==="return"){
          const id=f.get("id")??"";
          if(!uuid.test(id))throw new HttpError(400);
          json(response,200,await returnDiagnosticItem(pool,actor,id,Number(f.get("revision")),f.get("reason")??""));return;
        }
        if(f.get("operation")==="retire"){const id=f.get("id")??"";if(!uuid.test(id))throw new HttpError(400);json(response,200,await retireDiagnosticItem(pool,actor,id,f.get("reason")??""));return;}
        const skill=f.get("skill")??"";if(!uuid.test(skill))throw new HttpError(400);
        const input={skill,family:f.get("family")??"",prompt:f.get("prompt")??"",options:f.getAll("option"),correct:Number(f.get("correct")),difficulty:Number(f.get("difficulty")),seconds:Number(f.get("seconds")),source:f.get("source")??"",rights:f.get("rights")??"",solution:f.get("solution")??"",purpose:f.get("purpose")??undefined,dimension:f.get("dimension")??undefined,level:f.get("level")??undefined,levelReason:f.get("levelReason")??undefined};
        if(f.get("operation")==="edit"){
          const id=f.get("id")??"";
          if(!uuid.test(id))throw new HttpError(400);
          json(response,200,await editDiagnosticItem(pool,actor,id,Number(f.get("revision")),input));return;
        }
        if(f.has("operation"))throw new HttpError(400);
        json(response,201,await draftDiagnosticItem(pool,actor,input));return;
      }
      if(url.pathname==="/api/v1/review-push"){
        const actor=await findSession(pool,token);if(!actor)throw new HttpError(401);
        if(actor.role!=="student")throw new HttpError(403);
        const f=await readForm(request);
        const endpoint=f.get("endpoint")??"";
        if(f.get("operation")==="subscribe"){
          json(response,200,await savePushSubscription(pool,actor.id,{endpoint,p256dh:f.get("p256dh")??"",auth:f.get("auth")??""}));return;
        }
        if(f.get("operation")==="unsubscribe"){
          json(response,200,await removePushSubscription(pool,actor.id,endpoint));return;
        }
        if(f.get("operation")==="revoke-all"){
          json(response,200,await removeAllPushSubscriptions(pool,actor.id));return;
        }
        throw new HttpError(400);
      }
      if(url.pathname==="/api/v1/review-notices"){
        const actor=await findSession(pool,token);if(!actor)throw new HttpError(401);
        const f=await readForm(request);
        if(f.get("operation")==="preference"&&["true","false"].includes(f.get("email")??"")){
          json(response,200,await reviewPreference(pool,actor.id,f.get("email")==="true"));return;
        }
        const id=f.get("id")??"";
        if(f.get("operation")!=="read"||!uuid.test(id))throw new HttpError(400);
        if(!await readReviewNotice(pool,actor.id,id))throw new HttpError(404);
        json(response,200,await reviewNotices(pool,actor.id));return;
      }
      if(url.pathname==="/api/v1/learning"){
        const actor=await findSession(pool,token);if(!actor)throw new HttpError(401);
        const f=await readForm(request),goal=f.get("goal")??"",operation=f.get("operation")??"";
        const kind=f.get("kind")??undefined,skill=f.get("skill")??undefined,id=f.get("id")??undefined,task=f.get("task")??undefined,session=f.get("session")??undefined;
        if(!uuid.test(goal)||![skill,id,task,session].every(v=>v===undefined||uuid.test(v))||!["start","answer","abandon","accept","skip","defer","reasoning"].includes(operation)
          ||(operation==="start"&&!["practice","module_check","proficiency","retention"].includes(kind??""))
          ||(operation==="answer"&&(!/^[0-3]$/.test(f.get("choice")??"")||!/^\d+$/.test(f.get("position")??""))))throw new HttpError(400);
        json(response,200,await learningOperation(pool,actor.id,{goal,operation,kind:kind as "practice"|"module_check"|"proficiency"|"retention"|undefined,skill,id,task,session,revision:Number(f.get("revision")),position:Number(f.get("position")),choice:Number(f.get("choice"))},calendarClock()));return;
      }
      if(url.pathname==="/api/v1/diagnostic") {
        const actor=await findSession(pool,token);if(!actor)throw new HttpError(401);
        const f=await readForm(request);const goal=f.get("goal")??"", operation=f.get("operation")??"";const item=f.get("response")??undefined;
        if(!uuid.test(goal)||!["start","pause","resume","finish","answer","skip"].includes(operation)||(["answer","skip"].includes(operation)&&(!item||!uuid.test(item)))||(operation==="answer"&&!/^[0-3]$/.test(f.get("choice")??"")))throw new HttpError(400);
        json(response,200,await diagnosticOperation(pool,actor.id,{goal,operation,revision:Number(f.get("revision")),response:item,choice:Number(f.get("choice")),budget:f.has("budget")?Number(f.get("budget")):undefined}));return;
      }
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
      if (url.pathname === "/api/v1/answer-artifacts") {
        const account = await findSession(pool, token);
        if (!account) throw new HttpError(401);
        if (!await allowAuth(pool, url.pathname, request.socket.remoteAddress ?? "unknown", account.id)) throw new HttpError(429);
        const mime = request.headers["content-type"]?.split(";")[0] ?? "";
        if (!["image/jpeg","image/png","image/webp","application/pdf"].includes(mime)) throw new HttpError(415);
        json(response,201,await saveArtifact(pool,account.id,await readBody(request,8_388_608),mime));
        return;
      }
      if (url.pathname === "/api/v1/assistant/confirm") {
        const account = await findSession(pool,token);
        if (!account) throw new HttpError(401);
        const fields = await readForm(request);
        const proposal = fields.get("id") ?? "";
        if (!uuid.test(proposal)) throw new HttpError(400);
        await confirmAssistantProposal(pool,account.id,proposal);
        json(response,200,{accepted:true});
        return;
      }
      if (url.pathname === "/api/v1/assistant") {
        const account = await findSession(pool,token);
        if (!account) throw new HttpError(401);
        if (!grading) throw new HttpError(503);
        const fields = await readForm(request,32_000);
        const conversation = fields.get("conversation") || undefined;
        if (conversation && !uuid.test(conversation)) throw new HttpError(400);
        if (!await allowAuth(pool, url.pathname, request.socket.remoteAddress ?? "unknown", account.id)) throw new HttpError(429);
        json(response,200,await assistantTurn(pool,grading,account.id,fields.get("message") ?? "",conversation));
        return;
      }
      if(url.pathname==="/api/v1/essay-practice"){
        const actor=await findSession(pool,token);if(!actor)throw new HttpError(401);
        const fields=await readForm(request,20000),id=fields.get("attempt")??"";
        if(!uuid.test(id))throw new HttpError(400);
        json(response,201,await saveEssayPractice(pool,actor.id,id,Number(fields.get("version")),Number(fields.get("criterion")),fields.get("response")??""));return;
      }
      if (url.pathname === "/api/v1/essays" || url.pathname === "/api/v1/editorial/essay-themes") {
        const actor = await findSession(pool,token);
        if (!actor) throw new HttpError(401);
        const fields = await readForm(request,150_000);
        const entry = fields.get("entry") ?? "";
        const revision = Number(fields.get("revision"));
        if (!uuid.test(entry) || !Number.isInteger(revision) || revision < 1 || revision >= 2147483647) throw new HttpError(400);
        if (url.pathname === "/api/v1/editorial/essay-themes") {
          if (actor.role !== "reviewer" && actor.role !== "admin") throw new EditorialDenied();
          const policy=fields.get("policy")??"enem-2025-v1";
          if(!isEssayPolicy(policy))throw new HttpError(400);
          await registerEssayTheme(pool,actor.id,entry,revision,policy);
          response.writeHead(204).end();
        } else {
          const parent = fields.get("rewriteOf") || undefined;
          if (parent && !uuid.test(parent)) throw new HttpError(400);
          json(response,201,await createEssayAttempt(pool,actor.id,entry,revision,fields.get("text") ?? "",parent));
        }
        return;
      }
      if(url.pathname==="/api/v1/reasoning"){
        const actor=await findSession(pool,token);if(!actor)throw new HttpError(401);
        const f=await readForm(request,150000),id=f.get("id")??"",artifact=f.get("artifact")||undefined;
        if(!uuid.test(id)||(artifact&&!uuid.test(artifact)))throw new HttpError(400);
        json(response,201,await submitReasoning(pool,actor.id,id,{text:f.get("text")||undefined,artifact},calendarClock()));return;
      }
      if(url.pathname==="/api/v1/editorial/reasoning"){
        const actor=await findSession(pool,token);if(!actor)throw new HttpError(401);
        const f=await readForm(request,150000),id=f.get("id")??"",count=Number(f.get("count"));
        if(!uuid.test(id)||!Number.isInteger(count)||count<1||count>30)throw new HttpError(400);
        const marks=Array.from({length:count},(_,i)=>{
          const value=(k:string)=>f.get("mark."+i+"."+k);
          return {criterion:Number(value("criterion")),score:value("score")?.trim()?Number(value("score")):NaN,rationale:value("rationale"),start:value("start")?Number(value("start")):null,end:value("end")?Number(value("end")):null};
        });
        json(response,200,await gradeReasoning(pool,actor,id,{marks},calendarClock()));return;
      }
      if (url.pathname === "/api/v1/editorial/appeals") {
        const actor = await findSession(pool,token);
        if (!actor) throw new HttpError(401);
        if (actor.role !== "reviewer" && actor.role !== "admin") throw new EditorialDenied();
        const fields = await readForm(request,150_000);
        const id = fields.get("id") ?? "";
        const count = Number(fields.get("count"));
        if (!uuid.test(id) || !Number.isInteger(count) || count < 1 || count > 30) throw new HttpError(400);
        const marks = Array.from({length:count}, (_, index) => {
          const value = (field: string) => fields.get(`mark.${index}.${field}`);
          const offset = (field: string) => value(field) ? Number(value(field)) : null;
          const score = value("score");
          return {criterion:Number(value("criterion")),score:score?.trim() ? Number(score) : NaN,
            rationale:value("rationale"),start:offset("start"),end:offset("end")};
        });
        await resolveAttemptAppeal(pool,actor.id,id,fields.get("note") ?? "",{marks});
        response.writeHead(204).end();
        return;
      }
      if (url.pathname === "/api/v1/open-attempts") {
        const account = await findSession(pool,token);
        if (!account) throw new HttpError(401);
        const form = await readForm(request,150_000);
        const operation = form.get("operation");
        if (operation === "create") {
          const question = form.get("question") ?? "";
          const artifact = form.get("artifact") || undefined;
          if (!uuid.test(question) || (artifact && !uuid.test(artifact))) throw new HttpError(400);
          json(response,201,await createOpenAttempt(pool,account.id,question,{text:form.get("text") || undefined,artifact}));
          return;
        }
        const id = form.get("id") ?? "";
        if (!uuid.test(id)) throw new HttpError(400);
        if (operation === "appeal") await appealAttempt(pool,account.id,id,form.get("text") ?? "");
        else if (operation === "confirm") await confirmTranscript(pool,account.id,id,form.get("text") ?? "");
        else if (operation === "grade" || operation === "transcribe") {
          if (!grading) throw new HttpError(503);
          if (!await allowAuth(pool, url.pathname, request.socket.remoteAddress ?? "unknown", account.id)) throw new HttpError(429);
          await operateAttempt(pool,account.id,id,operation,grading);
        } else throw new HttpError(400);
        json(response,200,{attempt:await getOpenAttempt(pool,account.id,id),autoGrading:Boolean(grading)});
        return;
      }
      if (url.pathname === "/api/v1/editorial/matrices") {
        const actor = await findSession(pool, token);
        if (!actor) throw new HttpError(401);
        if (actor.role === "student") throw new EditorialDenied();
        const form = await readForm(request, 256_000);
        const field = (name: string) => (form.get(name) ?? "").trim();
        const operation = field("operation");
        if (operation === "create") {
          const count = Number(field("count"));
          if (!Number.isInteger(count) || count < 1 || count > 150) throw new HttpError(400);
          const skills = Array.from({ length: count }, (_, index) => ({
            id: field(`skill.${index}.id`), locator: field(`skill.${index}.locator`),moduleLabel: form.get(`skill.${index}.module`)??undefined,reasoningRequired:form.get(`skill.${index}.reasoning`)==="true",
            prerequisites: form.getAll(`skill.${index}.prerequisite`),
          }));
          if (skills.some(({id,prerequisites}) => !uuid.test(id) || prerequisites.some((value) => !uuid.test(value)))) throw new HttpError(400);
          const predecessor=field("revisionOf");
          if(predecessor&&!uuid.test(predecessor))throw new HttpError(400);
          json(response, 201, await draftMatrix(pool, actor, {
            objective: field("objective"), edition: field("edition"), phase: field("phase"),
            source: { url: field("sourceUrl"), title: field("sourceTitle"), publisher: field("sourcePublisher"),
              edition: field("sourceEdition"), rights: field("sourceRights") }, skills,
          },predecessor||undefined));
          return;
        }
        const id = field("id");
        if (!uuid.test(id) || (operation !== "submit" && operation !== "publish" && operation !== "retire" && operation !== "return")) throw new HttpError(400);
        await matrixAction(pool, actor, id, operation,field("reason"));
        response.writeHead(204).end();
        return;
      }
      if (url.pathname === "/api/v1/editorial") {
        const actor = await findSession(pool, token);
        if (!actor) throw new HttpError(401);
        if (actor.role === "student") throw new EditorialDenied();
        const form = await readForm(request, 512_000);
        const operation = form.get("operation");
        const id = form.get("id") || undefined;
        if (id && !uuid.test(id)) throw new HttpError(400);
        if (operation === "save") {
          const kind = form.get("kind");
          const skill = form.get("skill") ?? "";
          if (!uuid.test(skill) || (!isEditorialKind(kind))) {
            throw new HttpError(400);
          }
          const count = Number(form.get("count"));
          if (!Number.isInteger(count) || count < 1 || count > 30) throw new HttpError(400);
          const blocks = Array.from({ length: count }, (_, index) => {
            const value = (field: string) => form.get(`block.${index}.${field}`) || undefined;
            return { kind: value("kind") ?? "", body: value("body") ?? "", url: value("url"),
              rights: value("rights"), points: value("points") ? Number(value("points")) : undefined };
          });
          json(response, 200, await saveEditorial(pool, actor, {
            id, kind, skill, family: form.get("family") ?? undefined, purpose: form.get("purpose")||undefined, title: form.get("title") ?? "", blocks,level:form.get("level")??undefined,levelReason:form.get("levelReason")??undefined,
          }));
          return;
        }
        const revision = Number(form.get("revision"));
        if (!id || !Number.isInteger(revision) || revision < 1 || revision >= 2147483647 ||
            (operation !== "submit" && operation !== "publish" && operation !== "return" && operation !== "retire")) {
          throw new HttpError(400);
        }
        const note = form.get("reviewNote") ?? undefined;
        if (note && note.length > 2000) throw new HttpError(400);
        await editorialAction(pool, actor, id, revision, operation, note);
        response.writeHead(204).end();
        return;
      }
      if (url.pathname === "/api/v1/calendar/timer") {
        const account = await findSession(pool, token);
        if (!account) throw new HttpError(401);
        const form = await readForm(request);
        const sessionId = form.get("sessionId") ?? "";
        const operation = form.get("operation");
        const revision = Number(form.get("revision"));
        if (!uuid.test(sessionId) || (operation !== "get" && operation !== "start" && operation !== "heartbeat" && operation !== "pause") ||
            ((operation === "heartbeat" || operation === "pause") && (!Number.isInteger(revision) || revision < 1))) throw new HttpError(400);
        json(response, 200, await updateStudyTimer(pool, account.id, sessionId, operation, revision));
        return;
      }
      if(url.pathname==="/api/v1/planner"){
        const actor=await findSession(pool,token);if(!actor)throw new HttpError(401);
        const f=await readForm(request,32768);
        if(f.get("operation")==="apply"){
          const id=f.get("id")??"";if(!uuid.test(id))throw new HttpError(400);
          json(response,200,await applyPlan(pool,actor.id,id,calendarClock()));return;
        }
        const goal=f.get("goal")??"";if(f.get("operation")!=="preview"||!uuid.test(goal))throw new HttpError(400);
        const starts=f.getAll("start"),ends=f.getAll("end");if(starts.length!==ends.length)throw new HttpError(400);
        json(response,200,await previewPlan(pool,actor.id,goal,{windows:starts.map((start,i)=>({start,end:ends[i]})),timezone:f.get("timezone")??"UTC",weeklyMinutes:Number(f.get("weeklyMinutes"))},calendarClock()));return;
      }
      if(url.pathname==="/api/v1/calendar/lesson"){
        const actor=await findSession(pool,token);if(!actor)throw new HttpError(401);
        const f=await readForm(request),session=f.get("session")??"",entry=f.get("entry")??"",revision=Number(f.get("revision"));
        if(!uuid.test(session)||!uuid.test(entry)||!Number.isInteger(revision)||revision<1)throw new HttpError(400);
        await completeStudyLesson(pool,actor.id,session,entry,revision);json(response,200,{complete:true});return;
      }
      if (url.pathname === "/api/v1/calendar/sessions") {
        const account = await findSession(pool, token);
        if (!account) throw new HttpError(401);
        const form = await readForm(request);
        const operation = form.get("operation");
        if (operation === "undo") {
          const changeId = form.get("changeId") ?? "";
          if (!uuid.test(changeId)) throw new HttpError(400);
          await undoStudyChange(pool, account.id, changeId);
          response.writeHead(204).end();
          return;
        }
        if (operation === "preview-day" || operation === "cancel-day") {
          const sessions = form.getAll("session").map((value) => {
            const [id, number, extra] = value.split(":");
            const revision = Number(number);
            if (extra !== undefined || !uuid.test(id) || !Number.isInteger(revision) ||
                revision < 1 || revision >= 2147483647) throw new HttpError(400);
            return { id, revision };
          });
          json(response, 200, { changes: await cancelStudyDay(pool, account.id, form.get("day") ?? "",
            form.get("timezone") ?? "UTC", sessions, operation === "preview-day") });
          return;
        }
        if (operation === "create") {
          const goalId = form.get("goalId") ?? "";
          const flashcardIds = form.getAll("flashcardId");
          if (!uuid.test(goalId) || flashcardIds.some((id) => !uuid.test(id))) throw new HttpError(400);
          json(response, 201, await createStudySession(pool, account.id, {
            goalId, flashcardIds, title: form.get("title") ?? "", start: readInstant(form, "start"), end: readInstant(form, "end"),
          }));
        } else {
          if (operation !== "preview" && operation !== "apply") throw new HttpError(400);
          json(response, 200, { changes: await changeStudySession(pool, account.id, sessionChange(form), operation === "preview") });
        }
        return;
      }
      if (url.pathname === "/api/v1/flashcard-review") {
        const account = await findSession(pool, token);
        if (!account) throw new HttpError(401);
        const form = await readForm(request);
        const flashcardId = form.get("flashcardId") ?? "";
        const requestId = form.get("requestId") ?? "";
        const rating = form.get("rating");
        const sessionId = form.get("sessionId") ?? undefined;
        const uuid = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/;
        if (!uuid.test(flashcardId) || !uuid.test(requestId) || (sessionId !== undefined && !uuid.test(sessionId)) ||
            (rating !== "again" && rating !== "hard" && rating !== "good" && rating !== "easy")) {
          throw new HttpError(400);
        }
        json(response, 200, await recordReview(pool, account.id, { flashcardId, requestId, rating, sessionId }));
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
      if(error instanceof ParticipationError){
        json(response,error.status,{error:error.message});return;
      }
      if (error instanceof ReviewConflict || error instanceof NoteConflict || error instanceof StudyCalendarConflict || error instanceof EditorialConflict || error instanceof AttemptConflict || error instanceof AssistantConflict || error instanceof DiagnosticConflict || error instanceof LearningConflict || error instanceof ExamConflict) {
        json(response, 409, { error: error.message });
        return;
      }
      if (error instanceof CurriculumError) {
        json(response, 422, { error: error.code });
        return;
      }
      const status = error instanceof ProviderError ? 502 : error instanceof EditorialDenied ? 403 : error instanceof HttpError ? error.status : error instanceof RangeError ? 400 : 500;
      json(response, status, { error: status === 500 ? "INTERNAL_ERROR" : "REQUEST_REJECTED" });
    }
  }).setTimeout(15_000);
}
