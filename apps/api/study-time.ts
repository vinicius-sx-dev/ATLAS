import type {Pool} from "pg";
export async function studyTime(pool:Pool,user:string,from:string,to:string,timezone:string){
  const {rows:[totals]}=await pool.query(`
    WITH bounds AS (
      SELECT $2::date::timestamp AT TIME ZONE $4 AS lo, ($3::date+1)::timestamp AT TIME ZONE $4 AS hi
    ), actual AS (
      SELECT COALESCE(sum(extract(epoch FROM least(i.ended_at,b.hi)-greatest(i.started_at,b.lo))*1000),0)::bigint AS verified_ms,
        count(DISTINCT i.session_id)::int AS sessions
      FROM study_verified_interval i CROSS JOIN bounds b
      WHERE i.user_id=$1 AND i.started_at<b.hi AND i.ended_at>b.lo
    ), recorded AS (
      SELECT COALESCE(sum(extract(epoch FROM ended_at-started_at)*1000),0)::bigint AS ms FROM study_verified_interval WHERE user_id=$1
    ), accumulated AS (
      SELECT COALESCE(sum(verified_ms),0)::bigint AS ms FROM study_session_timer WHERE user_id=$1
    ) SELECT actual.verified_ms::text,actual.sessions,greatest(0,accumulated.ms-recorded.ms)::text AS unattributed_historical_ms
      FROM actual CROSS JOIN accumulated CROSS JOIN recorded
  `,[user,from,to,timezone]);
  return {...totals,range_basis:"verified_interval",manual_time_included:false};
}
