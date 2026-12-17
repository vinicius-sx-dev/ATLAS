import type {Pool} from "pg";
export async function reviewNotices(pool:Pool,user:string){
 const preference=(await pool.query("SELECT email_enabled FROM review_notification_preference WHERE user_id=$1",[user])).rows[0];
 const {rows}=await pool.query(`SELECT n.id,n.due_at,n.created_at,n.read_at,g.id AS goal_id,m.status,j.status AS email_status FROM review_notice n
  JOIN learning_maintenance m ON m.id=n.maintenance_id JOIN student_goal g ON g.id=m.goal_id LEFT JOIN mail_outbox j ON j.id=n.mail_id
  WHERE g.user_id=$1 AND m.due_at=n.due_at ORDER BY n.created_at DESC,n.id LIMIT 100`,[user]);
 return {emailEnabled:preference?.email_enabled??false,notices:rows};
}
export async function reviewPreference(pool:Pool,user:string,enabled:boolean){
 await pool.query(`INSERT INTO review_notification_preference(user_id,email_enabled) VALUES($1,$2)
 ON CONFLICT(user_id) DO UPDATE SET email_enabled=excluded.email_enabled,updated_at=now()`,[user,enabled]);
 return reviewNotices(pool,user);
}
export async function readReviewNotice(pool:Pool,user:string,id:string){
 const result=await pool.query(`UPDATE review_notice n SET read_at=coalesce(read_at,now()) FROM learning_maintenance m,student_goal g
 WHERE n.id=$1 AND n.maintenance_id=m.id AND m.goal_id=g.id AND g.user_id=$2`,[id,user]);
 return result.rowCount===1;
}

// Deadline markers are not timed study sessions. They do not consume capacity,
// count towards study hours, or change the due date without the learning flow.
export async function calendarReviews(pool:Pool,user:string,from:string,through:string,timezone:string,now=new Date()){
 const {rows}=await pool.query(`SELECT m.id,m.goal_id,m.due_at,m.status,
   to_char(m.due_at AT TIME ZONE $4,'YYYY-MM-DD') AS day,
   CASE WHEN m.status='completed' THEN 'Concluída' WHEN m.due_at<=$5 THEN 'Disponível' ELSE 'Aceita' END AS label
   FROM learning_maintenance m JOIN student_goal g ON g.id=m.goal_id
   WHERE g.user_id=$1 AND m.status IN('accepted','completed')
    AND m.due_at >= $2::date::timestamp AT TIME ZONE $4
    AND m.due_at < ($3::date+1)::timestamp AT TIME ZONE $4
   ORDER BY m.due_at,m.id`,[user,from,through,timezone,now]);
 return rows;
}
