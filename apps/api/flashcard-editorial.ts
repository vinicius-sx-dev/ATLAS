import type {Pool} from "pg";
import {randomUUID} from "node:crypto";
import {EditorialConflict,EditorialDenied} from "./editorial.ts";
type Actor={id:string;role:string};
const uuid=/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/;
export async function listCards(pool:Pool,actor:Actor){
 if(!["editor","reviewer","admin"].includes(actor.role))throw new EditorialDenied();
 return (await pool.query(`SELECT f.*,s.code,s.title AS skill,src.url,src.title AS source_title,src.publisher,src.edition_label,src.rights_note
 FROM flashcard f JOIN curriculum_skill s ON s.id=f.skill_id JOIN curriculum_source src ON src.id=f.source_id
 WHERE f.author_id IS NOT NULL AND ($1<>'editor' OR f.author_id=$2 OR f.published_at IS NOT NULL)
 ORDER BY f.created_at DESC,f.id LIMIT 500`,[actor.role,actor.id])).rows;
}
export async function draftCard(pool:Pool,actor:Actor,input:{skill:string;prompt:string;answer:string;source:string;title:string;publisher:string;edition:string;rights:string;previous?:string}){
 if(!["editor","admin"].includes(actor.role))throw new EditorialDenied();
 const url=URL.parse(input.source);
 const limits:[[string,number,number],[string,number,number],[string,number,number],[string,number,number],[string,number,number],[string,number,number]]=[
 [input.prompt,8,600],[input.answer,8,1600],[input.title,3,240],[input.publisher,3,180],[input.edition,1,120],[input.rights,8,1000]];
 if(!uuid.test(input.skill)||input.previous&&!uuid.test(input.previous)||!url||url.protocol!=="https:"||url.username||url.password||url.href.length>2048||limits.some(([v,a,b])=>v.trim().length<a||v.length>b)||input.prompt.trim()===input.answer.trim())throw new RangeError("INVALID_FLASHCARD");
 const c=await pool.connect();try{
  await c.query("BEGIN");
  let series=randomUUID();
  if(input.previous){
   const {rows:[prev]}=await c.query("SELECT series_id,skill_id FROM flashcard WHERE id=$1 AND author_id IS NOT NULL",[input.previous]);
   if(!prev||prev.skill_id!==input.skill)throw new EditorialConflict("CARD_VERSION_UNAVAILABLE");
   series=prev.series_id;
  }
  await c.query("SELECT pg_advisory_xact_lock(hashtextextended($1,0))",[series]);
  if(!(await c.query("SELECT 1 FROM curriculum_skill WHERE id=$1",[input.skill])).rowCount)throw new EditorialConflict("SKILL_UNAVAILABLE");
  await c.query(`INSERT INTO curriculum_source(url,title,publisher,consulted_on,edition_label,rights_note) VALUES($1,$2,$3,current_date,$4,$5) ON CONFLICT(url,edition_label) DO NOTHING`,[url.href,input.title.trim(),input.publisher.trim(),input.edition.trim(),input.rights.trim()]);
  const {rows:[src]}=await c.query("SELECT id FROM curriculum_source WHERE url=$1 AND title=$2 AND publisher=$3 AND edition_label=$4 AND rights_note=$5",[url.href,input.title.trim(),input.publisher.trim(),input.edition.trim(),input.rights.trim()]);
  if(!src)throw new EditorialConflict("SOURCE_METADATA_CONFLICT");
  const {rows:[card]}=await c.query(`INSERT INTO flashcard(skill_id,source_id,prompt,answer,version,series_id,author_id)
   SELECT $1,$2,$3,$4,coalesce(max(version),0)+1,$5,$6 FROM flashcard WHERE series_id=$5 RETURNING id,version`,[input.skill,src.id,input.prompt.trim(),input.answer.trim(),series,actor.id]);
  await c.query("COMMIT");return card;
 }catch(e){await c.query("ROLLBACK");throw e;}finally{c.release();}
}
export async function cardAction(pool:Pool,actor:Actor,id:string,operation:string){
 if(!["reviewer","admin"].includes(actor.role))throw new EditorialDenied();
 const c=await pool.connect();try{
  await c.query("BEGIN");
  const {rows:[initial]}=await c.query("SELECT series_id FROM flashcard WHERE id=$1 AND author_id IS NOT NULL",[id]);
  if(!initial)throw new EditorialConflict("CARD_UNAVAILABLE");
  await c.query("SELECT pg_advisory_xact_lock(hashtextextended($1,0))",[initial.series_id]);
  const {rows:[card]}=await c.query("SELECT * FROM flashcard WHERE id=$1 FOR UPDATE",[id]);
  if(operation==="publish"){
   if(card.author_id===actor.id)throw new EditorialDenied();
   if(card.published_at||card.retired_at||(await c.query("SELECT 1 FROM flashcard WHERE series_id=$1 AND version>$2 AND published_at IS NOT NULL",[card.series_id,card.version])).rowCount)throw new EditorialConflict("CARD_VERSION_UNAVAILABLE");
   await c.query("UPDATE flashcard SET retired_at=now() WHERE series_id=$1 AND published_at IS NOT NULL AND retired_at IS NULL",[card.series_id]);
   await c.query("UPDATE flashcard SET published_at=now(),reviewer_id=$2 WHERE id=$1",[id,actor.id]);
  }else if(operation==="retire"&&card.published_at&&!card.retired_at)await c.query("UPDATE flashcard SET retired_at=now() WHERE id=$1",[id]);
  else throw new EditorialConflict("CARD_UNAVAILABLE");
  await c.query("COMMIT");return {ok:true};
 }catch(e){await c.query("ROLLBACK");throw e;}finally{c.release();}
}
