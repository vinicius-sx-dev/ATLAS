import { crc32,deflateSync } from "node:zlib";
import type { Pool,PoolClient } from "pg";
import {avatarOptions,avatarPresetCount,validAvatar,type StudentAvatar} from "../../packages/domain/student-avatar.ts";
import {calendarTransaction} from "./study-calendar.ts";
import {studentPoints} from "./student-points.ts";

export class ParticipationError extends Error {
  readonly status:number;
  constructor(status:number,code:string){super(code);this.status=status;}
}

const nicknamePattern=/^[A-Za-z0-9_]{3,24}$/;
const photoSize=96;

function pngChunk(name:string,data:Buffer){
  const type=Buffer.from(name), header=Buffer.alloc(4), checksum=Buffer.alloc(4);
  header.writeUInt32BE(data.length);
  checksum.writeUInt32BE(crc32(Buffer.concat([type,data])));
  return Buffer.concat([header,type,data,checksum]);
}

function profilePng(base64:string){
  const rgb=Buffer.from(base64,"base64");
  if(rgb.length!==photoSize*photoSize*3||rgb.toString("base64")!==base64)throw new RangeError("INVALID_PROFILE_PHOTO");
  const header=Buffer.alloc(13);
  header.writeUInt32BE(photoSize,0);
  header.writeUInt32BE(photoSize,4);
  header[8]=8;
  header[9]=2;
  const stride=photoSize*3,raw=Buffer.alloc((stride+1)*photoSize);
  for(let row=0;row<photoSize;row++)rgb.copy(raw,row*(stride+1)+1,row*stride,(row+1)*stride);
  return Buffer.concat([Buffer.from("89504e470d0a1a0a","hex"),
    pngChunk("IHDR",header),pngChunk("IDAT",deflateSync(raw)),pngChunk("IEND",Buffer.alloc(0))]);
}

export async function readStudentIdentity(pool:Pool,userId:string,now:Date){
  const [identity,points]=await Promise.all([
    pool.query(`SELECT nickname,avatar,leaderboard_opt_in AS "leaderboardOptIn",show_photo AS "showPhoto",
      (photo_png IS NOT NULL) AS "hasPhoto" FROM student_identity WHERE user_id=$1`,[userId]),
    studentPoints(pool,userId,now),
  ]);
  return {profile:identity.rows[0]??null,points,avatarOptions,avatarPresetCount};
}

export async function saveStudentIdentity(pool:Pool,userId:string,input:{
  nickname:string; avatar:unknown; leaderboardOptIn:boolean; showPhoto:boolean; photo:string; removePhoto:boolean;
}){
  const nickname=input.nickname.trim();
  if(!nicknamePattern.test(nickname)||!validAvatar(input.avatar)||input.photo&&input.removePhoto)throw new RangeError("INVALID_PROFILE");
  const photo=input.photo?profilePng(input.photo):null;
  const avatar:StudentAvatar=input.avatar;
  try{
    await pool.query(`
      INSERT INTO student_identity(user_id,nickname,avatar,leaderboard_opt_in,show_photo,photo_png)
      VALUES($1,$2,$3,$4,$5 AND $6::bytea IS NOT NULL,$6)
      ON CONFLICT(user_id) DO UPDATE SET nickname=excluded.nickname,avatar=excluded.avatar,
       leaderboard_opt_in=excluded.leaderboard_opt_in,
       photo_png=CASE WHEN $7 THEN NULL ELSE coalesce(excluded.photo_png,student_identity.photo_png) END,
       show_photo=$5 AND NOT $7 AND coalesce(excluded.photo_png,student_identity.photo_png) IS NOT NULL
    `,[userId,nickname,JSON.stringify(avatar),input.leaderboardOptIn,input.showPhoto,photo,input.removePhoto]);
  }catch(error){
    if((error as {constraint?:string}).constraint==="student_identity_unique_nickname")
      throw new ParticipationError(409,"NICKNAME_TAKEN");
    throw error;
  }
}

export async function profilePhoto(pool:Pool,userId:string,nickname:string|null){
  if(nickname!==null&&!nicknamePattern.test(nickname))return null;
  const {rows:[row]}=nickname===null
    ?await pool.query<{photo_png:Buffer|null}>("SELECT photo_png FROM student_identity WHERE user_id=$1",[userId])
    :await pool.query<{photo_png:Buffer|null}>(`
     SELECT photo_png FROM student_identity i JOIN atlas_user u ON u.id=i.user_id
     WHERE lower(i.nickname)=lower($1) AND i.leaderboard_opt_in AND i.show_photo
       AND u.role='student' AND u.verified_at IS NOT NULL`,[nickname]);
  return row?.photo_png??null;
}

async function publishedMaterial(client:Pool|PoolClient,entry:string,discussion:boolean,lock=false){
  const {rows:[row]}=await client.query<{kind:"lesson"|"video"|"reading"}>(`
    SELECT e.kind FROM editorial_entry e JOIN editorial_revision r ON r.entry_id=e.id AND r.state='published'
    WHERE e.id=$1 AND e.retired_at IS NULL AND e.assessment_purpose='formative' AND (e.kind IN ('lesson','video') OR NOT $2::boolean AND e.kind='reading')
    ${lock?"FOR SHARE OF e,r":""}`,[entry,discussion]);
  if(!row)throw new ParticipationError(404,"MATERIAL_UNAVAILABLE");
  return row.kind;
}

export async function materialProgress(pool:Pool,userId:string,entry:string){
  const kind=await publishedMaterial(pool,entry,false);
  const {rows:[row]}=await pool.query<{active_seconds:number;completed_at:Date|null}>(
    "SELECT active_seconds,completed_at FROM material_study WHERE user_id=$1 AND entry_id=$2",[userId,entry]);
  return {seconds:row?.active_seconds??0,minimum:kind==="video"?30:20,completed:!!row?.completed_at};
}

export function recordMaterialStudy(pool:Pool,userId:string,entry:string,clientId:string,operation:"pulse"|"pause"|"finish",now:Date){
  return calendarTransaction(pool,userId,async client=>{
    const kind=await publishedMaterial(client,entry,false,true),minimum=kind==="video"?30:20;
    const {rows:[cursor]}=await client.query<{entry_id:string;client_id:string;seen_at:Date}>(
      "SELECT entry_id,client_id,seen_at FROM material_study_cursor WHERE user_id=$1",[userId]);
    const same=cursor?.entry_id===entry&&cursor.client_id===clientId;
    const elapsed=cursor?Math.floor((now.getTime()-cursor.seen_at.getTime())/1000):Infinity;
    const credit=same&&elapsed>=5&&elapsed<=30?elapsed:0;
    if(operation==="pause"){
      if(same)await client.query("DELETE FROM material_study_cursor WHERE user_id=$1",[userId]);
    }else if(same||!cursor||cursor.client_id===clientId||elapsed>30){
      if(credit||!same||elapsed>30)await client.query(`
       INSERT INTO material_study_cursor VALUES($1,$2,$3,$4) ON CONFLICT(user_id) DO UPDATE
       SET entry_id=excluded.entry_id,client_id=excluded.client_id,seen_at=excluded.seen_at`,[userId,entry,clientId,now]);
    }
    if(credit){
      await client.query(`INSERT INTO material_study_interval VALUES($1,$2,$3) ON CONFLICT DO NOTHING`,
        [userId,cursor.seen_at,now]);
      await client.query(`INSERT INTO material_study(user_id,entry_id,active_seconds) VALUES($1,$2,$3)
        ON CONFLICT(user_id,entry_id) DO UPDATE SET active_seconds=least(3600,material_study.active_seconds+excluded.active_seconds)`,
        [userId,entry,credit]);
    }
    if(operation==="finish")await client.query(`
      UPDATE material_study SET completed_at=$3 WHERE user_id=$1 AND entry_id=$2
       AND active_seconds>=$4 AND completed_at IS NULL`,[userId,entry,now,minimum]);
    const {rows:[current]}=await client.query<{active_seconds:number;completed_at:Date|null}>(
      "SELECT active_seconds,completed_at FROM material_study WHERE user_id=$1 AND entry_id=$2",[userId,entry]);
    return {seconds:current?.active_seconds??0,minimum,completed:!!current?.completed_at};
  });
}

export async function materialComments(pool:Pool,userId:string,entry:string,offset:number){
  const {rows}=await pool.query(`
   SELECT c.id,c.body,c.created_at AS "createdAt",c.user_id=$2 AS own,p.nickname,p.avatar
   FROM material_comment c JOIN student_identity p ON p.user_id=c.user_id
   JOIN editorial_entry e ON e.id=c.entry_id AND e.retired_at IS NULL AND e.assessment_purpose='formative' AND e.kind IN ('lesson','video')
   JOIN editorial_revision r ON r.entry_id=e.id AND r.state='published'
   WHERE c.entry_id=$1 ORDER BY c.created_at DESC,c.id DESC LIMIT 31 OFFSET $3`,[entry,userId,offset]);
  if(!rows.length)await publishedMaterial(pool,entry,true);
  return {comments:rows.slice(0,30),hasMore:rows.length>30};
}

export function addMaterialComment(pool:Pool,userId:string,entry:string,body:string,now:Date){
  const clean=body.trim();
  if(!clean||Array.from(clean).length>1200)throw new RangeError("INVALID_COMMENT");
  return calendarTransaction(pool,userId,async client=>{
    await publishedMaterial(client,entry,true,true);
    const identity=await client.query("SELECT 1 FROM student_identity WHERE user_id=$1",[userId]);
    if(!identity.rowCount)throw new ParticipationError(409,"NICKNAME_REQUIRED");
    const {rows:[{count}]}=await client.query<{count:number}>(`
     SELECT count(*)::int FROM material_comment WHERE user_id=$1 AND created_at>=$2::timestamptz-interval '1 minute'`,[userId,now]);
    if(count>=5)throw new ParticipationError(429,"COMMENT_LIMIT");
    await client.query("INSERT INTO material_comment(user_id,entry_id,body,created_at) VALUES($1,$2,$3,$4)",
      [userId,entry,clean,now]);
  });
}

export async function removeMaterialComment(pool:Pool,userId:string,id:string){
  const result=await pool.query("DELETE FROM material_comment WHERE id=$1 AND user_id=$2",[id,userId]);
  if(!result.rowCount)throw new ParticipationError(404,"COMMENT_UNAVAILABLE");
}
