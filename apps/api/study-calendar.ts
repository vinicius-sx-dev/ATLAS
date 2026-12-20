import { randomUUID } from "node:crypto";
import type { Pool, PoolClient } from "pg";
import { isCalendarDate } from "./calendar-notes.ts";

export class StudyCalendarConflict extends Error {}
export type SessionChange =
  | { kind: "move"; id: string; revision: number; start: Date; end: Date }
  | { kind: "swap"; id: string; revision: number; otherId: string; otherRevision: number }
  | { kind: "cancel"; id: string; revision: number };

type Row = {
  id: string; title: string; start_at: Date; end_at: Date;
  revision: number; cancelled_at: Date | null; done: number; total: number;
};
type Slot = { row: Row; start: Date; end: Date; cancel: boolean };

function dayInZone(date: Date, timezone: string): string {
  return new Intl.DateTimeFormat("sv-SE", { timeZone: timezone, year: "numeric", month: "2-digit", day: "2-digit" }).format(date);
}

export function sessionStatus(row: Row, now: Date, timezone: string) {
  if (row.cancelled_at) return "CANCELED";
  if (row.total > 0 && row.done === row.total) return "COMPLETE";
  if (row.done > 0) return "PARTIAL";
  const day = dayInZone(row.start_at, timezone);
  const today = dayInZone(now, timezone);
  if (day < today) return "MISSED";
  return day > today ? "FUTURE" : "TODAY_PENDING";
}

function windowLength(start: Date, end: Date): void {
  const duration = end.getTime() - start.getTime();
  if (!Number.isFinite(duration) || duration <= 0 || duration > 8 * 3600_000) throw new RangeError("INVALID_SESSION_WINDOW");
}

const sessionColumns = `s.id, s.title, s.start_at, s.end_at, s.revision, s.cancelled_at,
  (count(a.flashcard_id) + (SELECT count(*) FROM study_lesson_activity l WHERE l.session_id=s.id) + (SELECT count(*) FROM study_assessment_activity x WHERE x.session_id=s.id))::int AS total,
  (count(a.review_request_id)+(SELECT count(*) FROM study_lesson_activity l WHERE l.session_id=s.id AND l.completed_at IS NOT NULL)+(SELECT count(*) FROM study_assessment_activity x WHERE x.session_id=s.id AND x.completed_at IS NOT NULL))::int AS done`;

export async function listStudySessions(pool: Pool, userId: string, from: string, through: string, timezone: string, now = new Date()) {
  if (!isCalendarDate(from) || !isCalendarDate(through) || through < from ||
      Date.parse(through) - Date.parse(from) > 42 * 86_400_000) throw new RangeError("INVALID_CALENDAR_RANGE");
  dayInZone(new Date(), timezone);
  const { rows } = await pool.query<Row>(`
    SELECT ${sessionColumns}
    FROM study_calendar_session s LEFT JOIN study_calendar_activity a ON a.session_id = s.id
    WHERE s.user_id = $1
      AND s.start_at >= $2::date::timestamp AT TIME ZONE $4
      AND s.start_at < ($3::date + 1)::timestamp AT TIME ZONE $4
    GROUP BY s.id ORDER BY s.start_at, s.id
  `, [userId, from, through, timezone]);
  return rows.map((row) => ({
    id: row.id, title: row.title, start: row.start_at, end: row.end_at, revision: row.revision,
    day: dayInZone(row.start_at, timezone), state: sessionStatus(row, now, timezone),
    done: row.done, total: row.total, late: !row.cancelled_at && row.done < row.total && row.end_at < now,
  }));
}

export async function calendarTransaction<T>(pool: Pool, userId: string, operation: (client: PoolClient) => Promise<T>): Promise<T> {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const owner = await client.query("SELECT id FROM atlas_user WHERE id = $1 AND verified_at IS NOT NULL FOR UPDATE", [userId]);
    if (owner.rowCount !== 1) throw new StudyCalendarConflict("SESSION_UNAVAILABLE");
    const value = await operation(client);
    await client.query("COMMIT");
    return value;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally { client.release(); }
}

async function overlaps(client: PoolClient, userId: string, start: Date, end: Date, excluded: string[]) {
  const conflict = await client.query(`
    SELECT id FROM study_calendar_session
    WHERE user_id = $1 AND cancelled_at IS NULL AND id <> ALL($4::uuid[])
      AND start_at < $3 AND end_at > $2 LIMIT 1
  `, [userId, start, end, excluded]);
  if (conflict.rowCount) throw new StudyCalendarConflict("SESSION_OVERLAP");
}

export function createStudySession(pool: Pool, userId: string, input: {
  goalId: string; title: string; start: Date; end: Date; flashcardIds: string[];
}) {
  windowLength(input.start, input.end);
  const title = input.title.trim();
  if (!title || title.length > 120 || !input.flashcardIds.length || input.flashcardIds.length > 50 ||
      new Set(input.flashcardIds).size !== input.flashcardIds.length) throw new RangeError("INVALID_SESSION");
  return calendarTransaction(pool, userId, async (client) => {
    const cards = await client.query(`
      SELECT card.id FROM flashcard card
      JOIN student_goal_skill membership ON membership.skill_id = card.skill_id
      JOIN student_goal goal ON goal.id = membership.goal_id
      WHERE goal.id = $1 AND goal.user_id = $2 AND card.id = ANY($3::uuid[])
        AND card.published_at IS NOT NULL AND card.retired_at IS NULL
    `, [input.goalId, userId, input.flashcardIds]);
    if (cards.rowCount !== input.flashcardIds.length) throw new StudyCalendarConflict("SESSION_ACTIVITY_OUTSIDE_GOAL");
    await overlaps(client, userId, input.start, input.end, []);
    const { rows: [created] } = await client.query<{ id: string }>(`
      INSERT INTO study_calendar_session(user_id, goal_id, title, start_at, end_at)
      VALUES ($1, $2, $3, $4, $5) RETURNING id
    `, [userId, input.goalId, title, input.start, input.end]);
    await client.query(`
      INSERT INTO study_calendar_activity(session_id, user_id, flashcard_id)
      SELECT $1, $2, id FROM unnest($3::uuid[]) AS cards(id)
    `, [created.id, userId, input.flashcardIds]);
    return created;
  });
}

export function changeStudySession(pool: Pool, userId: string, input: SessionChange, preview: boolean) {
  return calendarTransaction(pool,userId,(client) => changeStudySessionInTransaction(client,userId,input,preview));
}

export async function changeStudySessionInTransaction(client: PoolClient, userId: string, input: SessionChange, preview: boolean) {
  const changeId = preview ? null : randomUUID();
  const ids = input.kind === "swap" ? [input.id, input.otherId] : [input.id];
  const { rows } = await client.query<Row>(`
    SELECT ${sessionColumns}
    FROM study_calendar_session s LEFT JOIN study_calendar_activity a ON a.session_id = s.id
    WHERE s.user_id = $1 AND s.id = ANY($2::uuid[]) GROUP BY s.id
  `, [userId, ids]);
  if((await client.query("SELECT 1 FROM study_assessment_activity WHERE user_id=$1 AND session_id=ANY($2::uuid[]) AND (assessment_id IS NOT NULL OR reasoning_assignment_id IS NOT NULL)",[userId,ids])).rowCount)throw new StudyCalendarConflict("SESSION_MISSING_STALE_OR_STARTED");
  const first = rows.find((row) => row.id === input.id);
  if (!first || first.cancelled_at || first.revision !== input.revision || first.done > 0) {
    throw new StudyCalendarConflict("SESSION_MISSING_STALE_OR_STARTED");
  }
  let proposed: Slot[];
  if (input.kind === "cancel") {
    proposed = [{ row: first, start: first.start_at, end: first.end_at, cancel: true }];
  } else if (input.kind === "move") {
    windowLength(input.start, input.end);
    proposed = [{ row: first, start: input.start, end: input.end, cancel: false }];
  } else {
    const other = rows.find((row) => row.id === input.otherId && row.id !== first.id);
    if (!other || other.cancelled_at || other.revision !== input.otherRevision || other.done > 0) {
      throw new StudyCalendarConflict("SESSION_MISSING_STALE_OR_STARTED");
    }
    const shifted = (row: Row, start: Date) => ({
      row, start, end: new Date(start.getTime() + row.end_at.getTime() - row.start_at.getTime()), cancel: false,
    });
    proposed = [shifted(first, other.start_at), shifted(other, first.start_at)];
    const [a, b] = proposed;
    if (a.start < b.end && a.end > b.start) throw new StudyCalendarConflict("SESSION_OVERLAP");
  }
  for (const slot of proposed) {
    if (!slot.cancel) await overlaps(client, userId, slot.start, slot.end, ids);
    if (preview) continue;
    await client.query("UPDATE study_session_timer SET active = false, revision = revision + 1 WHERE session_id = $1 AND active", [slot.row.id]);
    await client.query(`
      INSERT INTO study_calendar_change(session_id, batch_id, old_revision, old_start_at, old_end_at, old_cancelled_at, kind)
      SELECT id, $3, revision, start_at, end_at, cancelled_at, $2 FROM study_calendar_session WHERE id = $1
    `, [slot.row.id, input.kind, changeId]);
    await client.query(`
      UPDATE study_calendar_session SET start_at = $2, end_at = $3,
        cancelled_at = CASE WHEN $4 THEN now() ELSE NULL END, revision = revision + 1 WHERE id = $1
    `, [slot.row.id, slot.start, slot.end, slot.cancel]);
  }
  return proposed.map(({ row, start, end, cancel }) => ({
    id: row.id, title: row.title, previousStart: row.start_at, previousEnd: row.end_at, start, end, cancel, changeId,
  }));
}

export async function studySessionOptions(pool: Pool, userId: string) {
  const { rows } = await pool.query<{ goal_id: string; objective: string; title: string; id: string }>(`
    SELECT goal.id AS goal_id, matrix.objective, card.prompt AS title, card.id
    FROM student_goal goal
    JOIN curriculum_matrix matrix ON matrix.id = goal.matrix_id
    JOIN student_goal_skill membership ON membership.goal_id = goal.id
    JOIN flashcard card ON card.skill_id = membership.skill_id
    WHERE goal.user_id = $1 AND card.published_at IS NOT NULL AND card.retired_at IS NULL
    ORDER BY goal.created_at DESC, goal.id, card.id
    LIMIT 250
  `, [userId]);
  return rows;
}

export async function studySessionActivities(pool: Pool, userId: string, sessionId: string) {
  const { rows } = await pool.query(`
    SELECT card.id, card.prompt, card.answer, a.review_request_id IS NOT NULL AS complete,'flashcard' AS kind,NULL::int AS revision,s.goal_id,NULL::text AS assessment_kind,NULL::uuid AS skill_id,NULL::uuid AS maintenance_id,NULL::uuid AS assessment_id
    FROM study_calendar_activity a
    JOIN study_calendar_session s ON s.id = a.session_id
    JOIN flashcard card ON card.id = a.flashcard_id
    WHERE a.session_id = $1 AND a.user_id = $2 AND s.cancelled_at IS NULL
      AND card.published_at IS NOT NULL AND card.retired_at IS NULL
    UNION ALL
    SELECT l.entry_id,r.title,'' AS answer,l.completed_at IS NOT NULL,'lesson',l.revision,s.goal_id,NULL::text,NULL::uuid,NULL::uuid,NULL::uuid
    FROM study_lesson_activity l JOIN study_calendar_session s ON s.id=l.session_id
    JOIN editorial_entry e ON e.id=l.entry_id JOIN editorial_revision r ON r.entry_id=l.entry_id AND r.revision=l.revision
    WHERE l.session_id=$1 AND l.user_id=$2 AND s.cancelled_at IS NULL AND e.retired_at IS NULL AND r.state='published'
    UNION ALL
    SELECT a.session_id,s.title,'' AS answer,a.completed_at IS NOT NULL,'assessment',NULL::int,a.goal_id,a.kind,a.skill_id,a.maintenance_id,coalesce(a.assessment_id,a.reasoning_assignment_id)
    FROM study_assessment_activity a JOIN study_calendar_session s ON s.id=a.session_id
    WHERE a.session_id=$1 AND a.user_id=$2 AND s.cancelled_at IS NULL
    ORDER BY id
  `, [sessionId, userId]);
  return rows;
}

export function cancelStudyDay(pool: Pool, userId: string, day: string, timezone: string,
  expected: { id: string; revision: number }[], preview: boolean) {
  if (!isCalendarDate(day) || expected.length > 100) throw new RangeError("INVALID_CALENDAR_RANGE");
  dayInZone(new Date(), timezone);
  const changeId = preview ? null : randomUUID();
  return calendarTransaction(pool, userId, async (client) => {
    const { rows } = await client.query<Row>(`
      SELECT ${sessionColumns}
      FROM study_calendar_session s LEFT JOIN study_calendar_activity a ON a.session_id = s.id
      WHERE s.user_id = $1 AND s.cancelled_at IS NULL AND s.start_at >= $2::date::timestamp AT TIME ZONE $3
        AND s.start_at < ($2::date + 1)::timestamp AT TIME ZONE $3
      GROUP BY s.id HAVING count(a.review_request_id) = 0 AND NOT EXISTS(SELECT 1 FROM study_lesson_activity l WHERE l.session_id=s.id AND l.completed_at IS NOT NULL) AND NOT EXISTS(SELECT 1 FROM study_assessment_activity x WHERE x.session_id=s.id AND (x.assessment_id IS NOT NULL OR x.reasoning_assignment_id IS NOT NULL)) ORDER BY s.start_at, s.id
    `, [userId, day, timezone]);
    const versions = new Map(expected.map(({ id, revision }) => [id, revision]));
    if (!rows.length || rows.length !== versions.size || rows.some(({ id, revision }) => versions.get(id) !== revision)) {
      throw new StudyCalendarConflict("DAY_MISSING_STALE_OR_STARTED");
    }
    if (!preview) {
      const ids = rows.map(({ id }) => id);
      await client.query("UPDATE study_session_timer SET active = false, revision = revision + 1 WHERE session_id = ANY($1::uuid[]) AND active", [ids]);
      await client.query(`
        INSERT INTO study_calendar_change(session_id, batch_id, old_revision, old_start_at, old_end_at, old_cancelled_at, kind)
        SELECT id, $2, revision, start_at, end_at, cancelled_at, 'cancel' FROM study_calendar_session WHERE id = ANY($1::uuid[])
      `, [ids, changeId]);
      await client.query(`
        UPDATE study_calendar_session SET cancelled_at = now(), revision = revision + 1 WHERE id = ANY($1::uuid[])
      `, [ids]);
    }
    return rows.map(({ id, title }) => ({ id, title, changeId }));
  });
}

export function undoStudyChange(pool: Pool, userId: string, changeId: string): Promise<void> {
  const undoId = randomUUID();
  return calendarTransaction(pool, userId, async (client) => {
    const { rows } = await client.query<{
      id: string; revision: number; old_revision: number; old_start_at: Date; old_end_at: Date;
      old_cancelled_at: Date | null; started: boolean;
    }>(`
      SELECT s.id, s.revision, history.old_revision, history.old_start_at, history.old_end_at, history.old_cancelled_at,
        (EXISTS (SELECT 1 FROM study_calendar_activity a WHERE a.session_id = s.id AND a.review_request_id IS NOT NULL) OR EXISTS(SELECT 1 FROM study_lesson_activity l WHERE l.session_id=s.id AND l.completed_at IS NOT NULL) OR EXISTS(SELECT 1 FROM study_assessment_activity a WHERE a.session_id=s.id AND (a.assessment_id IS NOT NULL OR a.reasoning_assignment_id IS NOT NULL))) AS started
      FROM study_calendar_change history JOIN study_calendar_session s ON s.id = history.session_id
      WHERE s.user_id = $1 AND history.batch_id = $2 AND history.kind <> 'undo'
    `, [userId, changeId]);
    if (!rows.length || rows.some((row) => row.started || row.revision !== row.old_revision + 1)) {
      throw new StudyCalendarConflict("CHANGE_MISSING_OR_STALE");
    }
    const ids = rows.map(({ id }) => id);
    for (const row of rows) {
      if (!row.old_cancelled_at) await overlaps(client, userId, row.old_start_at, row.old_end_at, ids);
    }
    for (const row of rows) {
      await client.query(`
        INSERT INTO study_calendar_change(session_id, batch_id, old_revision, old_start_at, old_end_at, old_cancelled_at, kind)
        SELECT id, $2, revision, start_at, end_at, cancelled_at, 'undo' FROM study_calendar_session WHERE id = $1
      `, [row.id, undoId]);
      await client.query(`
        UPDATE study_calendar_session SET start_at = $2, end_at = $3,
          cancelled_at = $4, revision = revision + 1 WHERE id = $1
      `, [row.id, row.old_start_at, row.old_end_at, row.old_cancelled_at]);
    }
  });
}

type Timer = { active: boolean; revision: number; verifiedMs: number };

export function updateStudyTimer(
  pool: Pool, userId: string, sessionId: string, operation: "get" | "start" | "heartbeat" | "pause", revision?: number,
): Promise<Timer> {
  return calendarTransaction(pool, userId, async (client) => {
    const session = await client.query(`
      SELECT id FROM study_calendar_session WHERE id = $1 AND user_id = $2 AND cancelled_at IS NULL
    `, [sessionId, userId]);
    if (session.rowCount !== 1) throw new StudyCalendarConflict("SESSION_UNAVAILABLE");
    const { rows: [{ now }] } = await client.query<{ now: Date }>("SELECT clock_timestamp() AS now");
    await client.query(`
      UPDATE study_session_timer SET active = false, revision = revision + 1
      WHERE user_id = $1 AND active AND last_seen_at < $2::timestamptz - interval '30 seconds'
    `, [userId, now]);
    const { rows: [timer] } = await client.query<{
      active: boolean; revision: number; verified_ms: string; last_seen_at: Date;
    }>("SELECT active, revision, verified_ms, last_seen_at FROM study_session_timer WHERE session_id = $1", [sessionId]);
    const saved = timer ?? { active: false, revision: 0, verified_ms: "0", last_seen_at: now };
    const view = (value: typeof saved): Timer => ({
      active: value.active, revision: value.revision, verifiedMs: Number(value.verified_ms),
    });
    if (operation === "get") return view(saved);
    if (operation === "start") {
      const remaining = await client.query(`
        SELECT 1 FROM study_calendar_activity WHERE session_id = $1 AND review_request_id IS NULL UNION ALL SELECT 1 FROM study_lesson_activity WHERE session_id=$1 AND completed_at IS NULL UNION ALL SELECT 1 FROM study_assessment_activity WHERE session_id=$1 AND completed_at IS NULL LIMIT 1
      `, [sessionId]);
      if (remaining.rowCount !== 1) throw new StudyCalendarConflict("SESSION_COMPLETE");
      if (saved.active) return view(saved);
      const active = await client.query("SELECT session_id FROM study_session_timer WHERE user_id = $1 AND active", [userId]);
      if (active.rowCount !== 0) throw new StudyCalendarConflict("OTHER_TIMER_ACTIVE");
      const { rows: [started] } = await client.query<typeof saved>(`
        INSERT INTO study_session_timer(session_id,user_id,last_seen_at,active)
        VALUES ($1,$2,$3,true) ON CONFLICT (session_id) DO UPDATE
        SET last_seen_at = excluded.last_seen_at, active = true, revision = study_session_timer.revision + 1
        RETURNING active, revision, verified_ms, last_seen_at
      `, [sessionId, userId, now]);
      return view(started);
    }
    if (!saved.active || saved.revision !== revision) return view(saved);
    const interval = Math.max(0, Math.min(30_000, now.getTime() - saved.last_seen_at.getTime()));
    const { rows: [updated] } = await client.query<typeof saved>(`
      UPDATE study_session_timer SET verified_ms = verified_ms + $2, active = $3,
        last_seen_at = $4, revision = revision + 1 WHERE session_id = $1
      RETURNING active, revision, verified_ms, last_seen_at
    `, [sessionId, interval, operation === "heartbeat", now]);
    if(interval>0){
      await client.query(`INSERT INTO study_verified_interval(session_id,user_id,timer_revision,started_at,ended_at)
        VALUES($1,$2,$3,$4,$5)`,[sessionId,userId,updated.revision,new Date(now.getTime()-interval),now]);
    }
    return view(updated);
  });
}


export function completeStudyLesson(pool:Pool,user:string,session:string,entry:string,revision:number){
 return calendarTransaction(pool,user,async c=>{
  const r=await c.query(`UPDATE study_lesson_activity l SET completed_at=coalesce(completed_at,now()) FROM study_calendar_session s,editorial_entry e,editorial_revision r
   WHERE l.session_id=$1 AND l.user_id=$2 AND l.entry_id=$3 AND l.revision=$4 AND s.id=l.session_id AND s.cancelled_at IS NULL
   AND e.id=l.entry_id AND e.retired_at IS NULL AND e.kind='lesson' AND r.entry_id=l.entry_id AND r.revision=l.revision AND r.state='published'`,[session,user,entry,revision]);
  if(!r.rowCount)throw new StudyCalendarConflict("LESSON_UNAVAILABLE_OR_REVISED");
 });
}
