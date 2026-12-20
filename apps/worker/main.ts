import {expireWrittenExams} from "../api/written-exams.ts";
import {expireExams} from "../api/exams.ts";
import {createWebPush,queueReviewPush,sendReviewPush} from "./web-push.ts";
import {scheduleReviewNotices,sendReviewMail} from "./review-notices.ts";
import { setTimeout } from "node:timers/promises";
import { Pool } from "pg";
import { readMailKey } from "../../packages/db/mail-payload.ts";
import { createSmtp } from "./smtp.ts";
import { sendVerificationMail } from "./verification-mail.ts";

const { DATABASE_URL, APP_PUBLIC_URL } = process.env;
if (!DATABASE_URL || !APP_PUBLIC_URL) throw new Error("DATABASE_URL and APP_PUBLIC_URL are required");
const publicUrl = new URL(APP_PUBLIC_URL);
if (!["http:", "https:"].includes(publicUrl.protocol) ||
    (process.env.NODE_ENV === "production" && publicUrl.protocol !== "https:")) {
  throw new Error("Invalid APP_PUBLIC_URL");
}
const key = readMailKey();
const smtp = createSmtp();
const push = createWebPush();
const pool = new Pool({ connectionString: DATABASE_URL });
let stopping = false;
for (const signal of ["SIGTERM", "SIGINT"] as const) {
  process.once(signal, () => { stopping = true; });
}
try {
  while (!stopping) {
    try {
      await expireExams(pool);await expireWrittenExams(pool);
      await scheduleReviewNotices(pool,key);
      const identity=await sendVerificationMail(pool,smtp,key,publicUrl);
      const review=await sendReviewMail(pool,smtp,key,publicUrl);
      if(push)await queueReviewPush(pool);
      const pushResult=push?await sendReviewPush(pool,push):"idle";
      if(identity==="idle"&&review==="idle"&&pushResult==="idle")await setTimeout(1000);
    } catch {
      console.error(JSON.stringify({ event: "mail_worker_error" }));
      await setTimeout(5000);
    }
  }
} finally {
  await pool.end();
}
