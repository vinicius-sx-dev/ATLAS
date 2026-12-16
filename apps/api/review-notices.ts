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
