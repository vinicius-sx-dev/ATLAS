import type { Pool } from "pg";

export const noteColors = ["sand", "mint", "lilac", "sky"] as const;
type NoteColor = typeof noteColors[number];

type NoteInput = { day: string; body: string; color: NoteColor };
type Note = NoteInput & { id: string; revision: number };

export class NoteConflict extends Error {}

export function isCalendarDate(value: string): boolean {
  const date = new Date(value);
  return /^\d{4}-\d{2}-\d{2}$/.test(value) && Number.isFinite(date.getTime()) &&
    date.toISOString().slice(0, 10) === value && value >= "1900-01-01" && value <= "2200-12-31";
}

export async function listNotes(pool: Pool, userId: string, start: string, end: string): Promise<Note[]> {
  if (!isCalendarDate(start) || !isCalendarDate(end) || end < start ||
      (Date.parse(end) - Date.parse(start)) / 86_400_000 > 42) {
    throw new RangeError("Invalid calendar date range");
  }
  const { rows } = await pool.query<Note>(`
    SELECT id, day::text, body, color, revision FROM calendar_postit
    WHERE user_id = $1 AND day BETWEEN $2 AND $3 AND deleted_at IS NULL ORDER BY day, created_at, id
  `, [userId, start, end]);
  return rows;
}

export async function createNote(pool: Pool, userId: string, note: NoteInput): Promise<Note> {
  validateNote(note);
  const { rows: [created] } = await pool.query<Note>(`
    INSERT INTO calendar_postit (user_id, day, body, color) VALUES ($1, $2, $3, $4)
    RETURNING id, day::text, body, color, revision
  `, [userId, note.day, note.body.trim(), note.color]);
  return created;
}

export async function replaceNote(pool: Pool, userId: string, id: string, revision: number, note: NoteInput): Promise<Note> {
  validateNote(note);
  const { rows: [updated] } = await pool.query<Note>(`
    UPDATE calendar_postit SET day = $4, body = $5, color = $6, revision = revision + 1
    WHERE user_id = $1 AND id = $2 AND revision = $3 AND deleted_at IS NULL
    RETURNING id, day::text, body, color, revision
  `, [userId, id, revision, note.day, note.body.trim(), note.color]);
  if (!updated) throw new NoteConflict("NOTE_MISSING_OR_STALE");
  return updated;
}

export async function removeNote(pool: Pool, userId: string, id: string, revision: number): Promise<number> {
  const { rows: [deleted] } = await pool.query<{revision: number}>(`
    UPDATE calendar_postit SET deleted_at = now(), revision = revision + 1
    WHERE user_id = $1 AND id = $2 AND revision = $3 AND deleted_at IS NULL RETURNING revision
  `, [userId, id, revision]);
  if (!deleted) throw new NoteConflict("NOTE_MISSING_OR_STALE");
  return deleted.revision;
}

export async function restoreNote(pool: Pool, userId: string, id: string, revision: number): Promise<Note> {
  const { rows: [restored] } = await pool.query<Note>(`
    UPDATE calendar_postit SET deleted_at = NULL, revision = revision + 1
    WHERE user_id = $1 AND id = $2 AND revision = $3 AND deleted_at IS NOT NULL
    RETURNING id, day::text, body, color, revision
  `, [userId, id, revision]);
  if (!restored) throw new NoteConflict("NOTE_MISSING_OR_STALE");
  return restored;
}

function validateNote({ day, body, color }: NoteInput): void {
  if (!isCalendarDate(day) || !body.trim() || body.trim().length > 2000 || !noteColors.includes(color)) {
    throw new RangeError("Invalid calendar note");
  }
}
