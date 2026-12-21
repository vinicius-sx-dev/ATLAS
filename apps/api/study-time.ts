import type {Pool} from "pg";
export async function studyTime(pool:Pool,user:string,from:string,to:string,timezone:string){
  const {rows:[totals]}=await pool.query(`
    WITH bounds AS (
      SELECT $2::date::timestamp AT TIME ZONE $4 AS lo, ($3::date+1)::timestamp AT TIME ZONE $4 AS hi
    ), intervals AS (
      SELECT started_at,ended_at,session_id FROM study_verified_interval WHERE user_id=$1
      UNION ALL
      SELECT started_at,ended_at,NULL::uuid AS session_id FROM material_study_interval WHERE user_id=$1
    ), clipped AS (
      SELECT tstzrange(greatest(i.started_at,b.lo),least(i.ended_at,b.hi),'[)') AS span,i.session_id
      FROM intervals i CROSS JOIN bounds b WHERE i.started_at<b.hi AND i.ended_at>b.lo
    ), merged AS (
      SELECT range_agg(span) AS spans,count(DISTINCT session_id)::int AS sessions FROM clipped
    ), actual AS (
      SELECT COALESCE((SELECT sum(extract(epoch FROM upper(r.span)-lower(r.span))*1000)
        FROM unnest(merged.spans) r(span)),0)::bigint AS verified_ms,sessions FROM merged
    ), recorded AS (
      SELECT COALESCE(sum(extract(epoch FROM ended_at-started_at)*1000),0)::bigint AS ms FROM study_verified_interval WHERE user_id=$1
    ), accumulated AS (
      SELECT COALESCE(sum(verified_ms),0)::bigint AS ms FROM study_session_timer WHERE user_id=$1
    ) SELECT actual.verified_ms::text,actual.sessions,greatest(0,accumulated.ms-recorded.ms)::text AS unattributed_historical_ms
      FROM actual CROSS JOIN accumulated CROSS JOIN recorded
  `,[user,from,to,timezone]);
  return {...totals,range_basis:"verified_interval",manual_time_included:false};
}
