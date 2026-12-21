import type { Pool } from "pg";

// Events keep their original activity day, even when an answer is later corrected.
const scores = `
WITH participant AS (
 SELECT u.id FROM atlas_user u LEFT JOIN student_identity p ON p.user_id=u.id
 WHERE u.role='student' AND u.verified_at IS NOT NULL
 AND CASE WHEN $2::boolean THEN p.leaderboard_opt_in ELSE u.id=$1::uuid END
), answers AS (
 SELECT DISTINCT ON(e.user_id,coalesce(e.family,e.source_kind||':'||e.source_key))
   e.user_id, (e.occurred_at AT TIME ZONE 'America/Sao_Paulo')::date AS study_day,
   CASE WHEN e.source_kind IN ('open','essay') THEN (CASE WHEN e.human_reviewed THEN 10 ELSE 6 END)
        ELSE (ARRAY[2,3,5])[coalesce(e.difficulty,1)] + (e.score=1)::int END AS points
 FROM current_learning_evidence e JOIN participant p ON p.id=e.user_id
 WHERE e.source_kind IN ('objective','diagnostic','open','essay') AND e.score IS NOT NULL
 ORDER BY e.user_id,coalesce(e.family,e.source_kind||':'||e.source_key),e.occurred_at,e.id
), reviews AS (
 SELECT DISTINCT r.user_id,(r.occurred_at AT TIME ZONE 'America/Sao_Paulo')::date study_day,r.flashcard_id
 FROM flashcard_review_event r JOIN participant p ON p.id=r.user_id
 WHERE r.rating IN ('hard','good','easy')
), reading_events AS (
 SELECT m.user_id,m.entry_id,m.completed_at,
   CASE e.kind WHEN 'video' THEN 5 WHEN 'lesson' THEN 4 ELSE 3 END AS points
 FROM material_study m JOIN participant p ON p.id=m.user_id JOIN editorial_entry e ON e.id=m.entry_id
 WHERE m.completed_at IS NOT NULL
 UNION ALL
 SELECT a.user_id,a.entry_id,a.completed_at,4
 FROM study_lesson_activity a JOIN participant p ON p.id=a.user_id
 WHERE a.completed_at IS NOT NULL
), readings AS (
 SELECT DISTINCT ON(user_id,entry_id) user_id,(completed_at AT TIME ZONE 'America/Sao_Paulo')::date study_day,points
 FROM reading_events ORDER BY user_id,entry_id,completed_at
), stages AS (
 SELECT DISTINCT ON(g.user_id,g.matrix_id,a.kind,a.skill_id) g.user_id,
  (a.completed_at AT TIME ZONE 'America/Sao_Paulo')::date study_day,
  CASE a.kind WHEN 'proficiency' THEN 24 WHEN 'retention' THEN 16 ELSE 10 END points
 FROM learning_assessment a JOIN student_goal g ON g.id=a.goal_id JOIN participant p ON p.id=g.user_id
 WHERE a.status='passed' AND a.kind IN ('module_check','proficiency','retention')
 ORDER BY g.user_id,g.matrix_id,a.kind,a.skill_id,a.completed_at
), usage_interval AS (
 SELECT i.user_id,i.started_at,i.ended_at FROM study_verified_interval i JOIN participant p ON p.id=i.user_id
 UNION ALL
 SELECT i.user_id,i.started_at,i.ended_at FROM material_study_interval i JOIN participant p ON p.id=i.user_id
), day_slices AS (
 SELECT i.user_id,k.study_day::date,
  tstzrange(greatest(i.started_at,k.study_day AT TIME ZONE 'America/Sao_Paulo'),
   least(i.ended_at,(k.study_day+interval '1 day') AT TIME ZONE 'America/Sao_Paulo'),'[)') span
 FROM usage_interval i CROSS JOIN LATERAL generate_series(
   date_trunc('day', i.started_at AT TIME ZONE 'America/Sao_Paulo'),
   date_trunc('day', i.ended_at AT TIME ZONE 'America/Sao_Paulo'),interval '1 day') AS k(study_day)
), merged AS (
 SELECT user_id,study_day,range_agg(span) spans FROM day_slices GROUP BY user_id,study_day
), time_points AS (
 SELECT user_id,study_day,least(12,floor(sum(extract(epoch FROM upper(r.span)-lower(r.span)))/300))::int points
 FROM merged CROSS JOIN LATERAL unnest(spans) r(span) GROUP BY user_id,study_day
), planned AS (
 SELECT s.user_id,s.id,coalesce(change.old_start_at,s.start_at) AS scheduled_at,
   (change.session_id IS NOT NULL OR s.cancelled_at IS NOT NULL) AS disqualified
 FROM study_calendar_session s JOIN participant p ON p.id=s.user_id
 JOIN study_plan_proposal plan ON plan.id=s.plan_proposal_id AND plan.user_id=s.user_id
 LEFT JOIN LATERAL (
  SELECT c.session_id,c.old_start_at FROM study_calendar_change c
  WHERE c.session_id=s.id AND c.changed_at>=c.old_start_at AND c.kind<>'undo'
  ORDER BY c.changed_at,c.old_revision LIMIT 1
 ) change ON true
 WHERE plan.applied_at IS NOT NULL AND plan.applied_at<=coalesce(change.old_start_at,s.start_at)
   AND (s.cancelled_at IS NULL OR s.cancelled_at>=coalesce(change.old_start_at,s.start_at))
), planned_days AS (
 SELECT b.*, (b.scheduled_at AT TIME ZONE 'America/Sao_Paulo')::date study_day,
  completed.total>0 AND completed.finished=completed.total AND NOT b.disqualified AS kept
 FROM planned b CROSS JOIN LATERAL (
  SELECT count(*) total,count(*) FILTER(WHERE (activity.done AT TIME ZONE 'America/Sao_Paulo')::date
   = (b.scheduled_at AT TIME ZONE 'America/Sao_Paulo')::date) finished
  FROM (
   SELECT r.occurred_at AS done FROM study_calendar_activity c
   LEFT JOIN flashcard_review_event r ON r.user_id=c.user_id AND r.request_id=c.review_request_id AND r.flashcard_id=c.flashcard_id
   WHERE c.session_id=b.id
   UNION ALL SELECT completed_at FROM study_lesson_activity WHERE session_id=b.id
   UNION ALL SELECT completed_at FROM study_assessment_activity WHERE session_id=b.id
  ) activity
 ) completed
), qualified_week AS (
 SELECT user_id,date_trunc('week',study_day)::date AS week
 FROM planned_days
 WHERE study_day<date_trunc('week',$3::timestamptz AT TIME ZONE 'America/Sao_Paulo')::date
 GROUP BY user_id,date_trunc('week',study_day)
 HAVING count(DISTINCT study_day)>=3 AND bool_and(kept)
), week_island AS (
 SELECT user_id,week-(7*row_number() OVER(PARTITION BY user_id ORDER BY week))::int AS series
 FROM qualified_week
), bonuses AS (
 SELECT user_id,60*sum(weeks/2)::int AS points FROM
 (SELECT user_id,count(*)::int weeks FROM week_island GROUP BY user_id,series) a GROUP BY user_id
), daily AS (
 SELECT user_id,study_day,least(sum(points),60)::int AS points FROM (
  SELECT * FROM answers
  UNION ALL SELECT user_id,study_day,least(count(*),8)::int FROM reviews GROUP BY user_id,study_day
  UNION ALL SELECT user_id,study_day,least(sum(points),12)::int FROM readings GROUP BY user_id,study_day
  UNION ALL SELECT * FROM stages
 ) a GROUP BY user_id,study_day
), totals AS (
 SELECT p.id,
    coalesce((SELECT sum(d.points) FROM daily d WHERE d.user_id=p.id),0)::int activity,
    coalesce((SELECT sum(t.points) FROM time_points t WHERE t.user_id=p.id),0)::int study_time,
    coalesce(b.points,0)::int consistency
 FROM participant p LEFT JOIN bonuses b ON b.user_id=p.id
)
`;

export async function studentPoints(pool:Pool,userId:string,now:Date){
  const {rows:[row]}=await pool.query<{activity:number;study_time:number;consistency:number}>(scores+
    "SELECT activity,study_time,consistency FROM totals",[userId,false,now]);
  return {activity:row.activity,studyTime:row.study_time,consistency:row.consistency,total:row.activity+row.study_time+row.consistency};
}

export async function leaderboard(pool:Pool,now:Date){
  const {rows}=await pool.query(scores+`
    SELECT p.nickname,p.avatar,(p.show_photo AND p.photo_png IS NOT NULL) AS "hasPhoto"
    FROM totals t JOIN student_identity p ON p.user_id=t.id
    WHERE t.activity+t.study_time+t.consistency>0
    ORDER BY t.activity+t.study_time+t.consistency DESC,lower(p.nickname),p.user_id LIMIT 30
  `,[null,true,now]);
  return rows;
}
