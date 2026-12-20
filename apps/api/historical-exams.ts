import type {Pool} from "pg";
import {EditorialDenied,EditorialConflict,isEditor} from "./editorial.ts";
type Actor={id:string;role:string};
export type HistoricalDraft={institution:string;edition:string;phase:string;paper:string;answer:string;catalog:string;pages:number;questions:number;minutes:number;consulted:string;rightsMode:string;proof:string;rights:string;description:string};
const modes=["link_only","public_domain","licensed","explicit_permission"];
export async function historicalDraft(pool:Pool,actor:Actor,input:HistoricalDraft){
 if(!["editor","admin"].includes(actor.role))throw new EditorialDenied();
 const stringok=(s:string,min:number,max:number)=>s.trim().length>=min&&s.trim().length<=max;
 const urls=[input.paper,input.answer,input.catalog,input.proof].map(s=>URL.parse(s));
 if(!stringok(input.institution,2,160)||!stringok(input.edition,2,80)||!stringok(input.phase,2,100)||!stringok(input.rights,30,2000)||!stringok(input.description,30,2000)||
 !modes.includes(input.rightsMode)||!Number.isInteger(input.pages)||input.pages<1||input.pages>500||!Number.isInteger(input.questions)||input.questions<1||input.questions>250||
 !Number.isInteger(input.minutes)||input.minutes<5||input.minutes>720||!/^\d{4}-\d{2}-\d{2}$/.test(input.consulted)||!Number.isFinite(Date.parse(input.consulted))||new Date(input.consulted).toISOString().slice(0,10)!==input.consulted||input.consulted>new Date().toISOString().slice(0,10)||
 urls.some(u=>!u||u.protocol!=="https:"||u.username||u.password||u.href.length>2048)||urls[0]!.href===urls[1]!.href)throw new RangeError("INVALID_HISTORICAL_EXAM");
 const c=await pool.connect();try{
  await c.query("BEGIN");const [institution,edition,phase]=[input.institution,input.edition,input.phase].map(s=>s.trim());
  await c.query("SELECT pg_advisory_xact_lock(hashtextextended($1,0))",[JSON.stringify([institution,edition,phase])]);
  const {rows:[r]}=await c.query(`INSERT INTO historical_exam(institution,edition,phase,version,paper_url,answer_key_url,catalog_url,pages,question_count,duration_seconds,consulted_on,rights_mode,rights_evidence_url,rights_note,description,author_id)
 SELECT $1,$2,$3,coalesce(max(version),0)+1,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15 FROM historical_exam WHERE institution=$1 AND edition=$2 AND phase=$3 RETURNING id,version`,
 [institution,edition,phase,urls[0]!.href,urls[1]!.href,urls[2]!.href,input.pages,input.questions,input.minutes*60,input.consulted,input.rightsMode,urls[3]!.href,input.rights.trim(),input.description.trim(),actor.id]);
  await c.query("COMMIT");return r;
 }catch(e){await c.query("ROLLBACK");throw e;}finally{c.release();}
}
export async function historicalList(pool:Pool,actor:Actor,editorial=false){
 if(editorial&&!isEditor(actor))throw new EditorialDenied();
 if(!editorial)return (await pool.query(`SELECT id,institution,edition,phase,version,paper_url,answer_key_url,catalog_url,pages,question_count,duration_seconds,consulted_on,rights_mode,rights_note,description
 FROM historical_exam WHERE published_at IS NOT NULL AND retired_at IS NULL ORDER BY institution,edition DESC,phase LIMIT 150`)).rows;
 return (await pool.query("SELECT * FROM historical_exam WHERE $1<>'editor' OR author_id=$2 ORDER BY institution,edition DESC,phase,version DESC LIMIT 150",[actor.role,actor.id])).rows;
}
export async function historicalAction(pool:Pool,actor:Actor,id:string,action:string){
 if(!["reviewer","admin"].includes(actor.role))throw new EditorialDenied();
 const c=await pool.connect();try{
  await c.query("BEGIN");
  const {rows:[seed]}=await c.query("SELECT institution,edition,phase FROM historical_exam WHERE id=$1",[id]);
  if(!seed)throw new EditorialConflict("HISTORICAL_EXAM_UNAVAILABLE");
  await c.query("SELECT pg_advisory_xact_lock(hashtextextended($1,0))",[JSON.stringify([seed.institution,seed.edition,seed.phase])]);
  const {rows:[r]}=await c.query("SELECT * FROM historical_exam WHERE id=$1 FOR UPDATE",[id]);
  if(action==="publish"&&!r.published_at&&!r.retired_at){
   if(r.author_id===actor.id)throw new EditorialDenied();
   if((await c.query("SELECT 1 FROM historical_exam WHERE institution=$1 AND edition=$2 AND phase=$3 AND version>$4 AND published_at IS NOT NULL",[r.institution,r.edition,r.phase,r.version])).rowCount)throw new EditorialConflict("NEWER_HISTORICAL_EXAM_PUBLISHED");
   await c.query("UPDATE historical_exam SET retired_at=now() WHERE institution=$1 AND edition=$2 AND phase=$3 AND published_at IS NOT NULL AND retired_at IS NULL",[r.institution,r.edition,r.phase]);
   await c.query("UPDATE historical_exam SET published_at=now(),reviewer_id=$2 WHERE id=$1",[id,actor.id]);
  }else if(action==="retire"&&r.published_at&&!r.retired_at){
   await c.query("UPDATE historical_exam SET retired_at=now() WHERE id=$1",[id]);
  }else throw new EditorialConflict("HISTORICAL_EXAM_UNAVAILABLE");
  await c.query("COMMIT");return {ok:true};
 }catch(e){await c.query("ROLLBACK");throw e;}finally{c.release();}
}
