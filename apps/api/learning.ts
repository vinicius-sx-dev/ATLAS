import type {Pool,PoolClient} from "pg";
import {assessmentFormMinimum as minimum,assessmentFormBands} from "../../packages/domain/assessment-form.ts";
import {orderCurriculum,curriculumModules} from "../../packages/domain/curriculum.ts";
import {reasoningStates,reasoningPassed,reserveReasoning,reasoningMinutes,activateMaintenance} from "./reasoning.ts";
import {EditorialDenied} from "./editorial.ts";

export class LearningConflict extends Error {}
const policy="objective-skill-gate-v1";
// Engineering policy, not a calibrated measure of mastery.
const threshold=0.8;
const day=86_400_000;
export type Kind="practice"|"module_check"|"proficiency"|"retention";
type Assessment={id:string;goal_id:string;skill_id:string|null;kind:Kind;status:string;revision:number;deadline_at:Date;completed_at:Date|null;created_at:Date};
type Skill={id:string;title:string;subject:string;module_label:string|null;reasoning_required:boolean;prerequisites:string[]};
type Count={skill_id:string;dimension:string;total:number;correct:number;answered:number};

async function counts(c:PoolClient,assessment:string):Promise<Count[]>{
  return (await c.query<Count>(`SELECT i.skill_id,i.dimension,count(*)::int AS total,
    count(*) FILTER(WHERE ai.correct)::int AS correct,count(ai.choice)::int AS answered
    FROM learning_assessment_item ai JOIN diagnostic_item i ON i.id=ai.item_id WHERE ai.assessment_id=$1
    GROUP BY i.skill_id,i.dimension ORDER BY i.skill_id,i.dimension`,[assessment])).rows;
}
async function settle(c:PoolClient,a:Assessment,now:Date,abandon=false){
  const results=await counts(c,a.id);
  const passed=!abandon&&results.length>0&&results.every(r=>r.answered===r.total&&r.correct/r.total>=threshold);
  a.status=abandon?"abandoned":passed?"passed":"failed";
  a.completed_at=now;a.revision++;
  await c.query("UPDATE learning_assessment SET status=$2,completed_at=$3,revision=$4 WHERE id=$1",[a.id,a.status,now,a.revision]);
  if(!abandon&&results.length>0&&results.every(r=>r.answered===r.total)){
    await c.query("UPDATE study_assessment_activity SET completed_at=$2 WHERE assessment_id=$1",[a.id,now]);
  }
  await c.query("UPDATE study_session_timer SET active=false,revision=revision+1 WHERE active AND session_id IN(SELECT session_id FROM study_assessment_activity WHERE assessment_id=$1)",[a.id]);
  if(a.kind==="proficiency"&&passed)await activateMaintenance(c,a.goal_id,a.id,now);
  if(a.kind==="retention"){
    const finished=!abandon&&results.length>0&&results.every(r=>r.answered===r.total);
    if(finished)await c.query("UPDATE learning_maintenance SET status='completed' WHERE assessment_id=$1",[a.id]);
    else await c.query("UPDATE learning_maintenance SET assessment_id=NULL WHERE assessment_id=$1",[a.id]);
  }
}
async function active(c:PoolClient,goal:string,now:Date):Promise<Assessment|undefined>{
  const a=(await c.query<Assessment>("SELECT * FROM learning_assessment WHERE goal_id=$1 AND status='active' FOR UPDATE",[goal])).rows[0];
  if(a&&now>=a.deadline_at){await settle(c,a,now);return undefined;}
  return a;
}
export async function learningView(c:PoolClient,goal:string,now:Date){
  const skills=(await c.query<Skill>(`SELECT s.id,s.title,s.subject,ms.module_label,ms.reasoning_required,coalesce(array_agg(p.prerequisite_id ORDER BY p.prerequisite_id) FILTER(WHERE p.prerequisite_id IS NOT NULL),'{}') AS prerequisites
    FROM student_goal_skill gs JOIN curriculum_skill s ON s.id=gs.skill_id JOIN curriculum_matrix_skill ms ON ms.matrix_id=gs.matrix_id AND ms.skill_id=gs.skill_id LEFT JOIN curriculum_prerequisite p ON p.matrix_id=gs.matrix_id AND p.skill_id=s.id
    WHERE gs.goal_id=$1 GROUP BY s.id,ms.module_label,ms.reasoning_required ORDER BY s.subject,s.title,s.id`,[goal])).rows;
  const groups=curriculumModules(skills.map(s=>({...s,moduleLabel:s.module_label,prerequisiteIds:s.prerequisites})));
  const order=groups.flatMap(g=>g.skillIds);
  const history=(await c.query<Assessment>("SELECT * FROM learning_assessment WHERE goal_id=$1 ORDER BY created_at DESC,id DESC",[goal])).rows;
  const mastered=new Set<string>();
  const final=history.find(a=>a.kind==="proficiency"&&a.status==="passed");
  const finalFailed=history.find(a=>a.kind==="proficiency"&&a.status==="failed");
  // A failed final requires new practice and module checks in every failing skill,
  // not replay of the prior form. Successful checks remain in the history.
  const finalGaps=new Set<string>();
  if(finalFailed&&!final){
    for(const r of await counts(c,finalFailed.id)) if(r.correct/r.total<threshold||r.answered!==r.total)finalGaps.add(r.skill_id);
  }
  const written=await reasoningStates(c,goal);
  const modules=order.map(id=>{
    const skill=skills.find(s=>s.id===id)!;
    const check=history.find(a=>a.skill_id===id&&a.kind==="module_check"&&a.status!=="active");
    const gap=finalGaps.has(id)&&(!check?.completed_at||check.completed_at<=finalFailed!.completed_at!);
    const reasoning=written.find(w=>w.check_id===check?.id);
    if(!gap&&check?.status==="passed"&&(!skill.reasoning_required||reasoningPassed(reasoning)))mastered.add(id);
    return {skill,check,gap,reasoning};
  });
  const live=history.find(a=>a.status==="active");
  const activeWritten=written.some(w=>!w.submitted_at&&now<w.deadline_at);
  const finalReasoning=final?skills.filter(s=>s.reasoning_required).map(skill=>{
    const w=written.find(w=>w.check_id===final.id&&w.skill_id===skill.id);
    const passed=reasoningPassed(w);
    const pending=w&&w.state!=="graded"&&(w.submitted_at!==null||now<w.deadline_at);
    const retryAt=w?.state==="graded"&&!passed&&w.graded_at?new Date(w.graded_at.getTime()+day):null;
    return {id:skill.id,title:skill.title,checkId:final.id,passed,canReasoning:!passed&&!pending&&!live&&!activeWritten&&(!retryAt||now>=retryAt),retryAt,
      reasoning:w?{id:w.id,state:w.state,deadlineAt:w.deadline_at,score:w.score,submittedAt:w.submitted_at,passed}:null};
  }):[];
  const proficient=!!final&&finalReasoning.every(w=>w.passed);
  const moduleView=modules.map(({skill,check,gap,reasoning})=>{
    const group=groups.find(g=>g.skillIds.includes(skill.id))!;
    const required=group.prerequisiteIds.flatMap(id=>groups.find(g=>g.id===id)!.skillIds);
    const blocked=[...new Set([...skill.prerequisites,...required])].filter(id=>!mastered.has(id));
    const remediationAt=gap?finalFailed!.completed_at:check?.status!=="passed"?check?.completed_at:null;
    const practice=history.find(a=>a.skill_id===skill.id&&a.kind==="practice"&&a.status==="passed"&&(!remediationAt||a.completed_at!>remediationAt));
    const retryAt=remediationAt?new Date(remediationAt.getTime()+day):null;
    const objectivePassed=!gap&&check?.status==="passed";
    const needsReasoning=skill.reasoning_required&&objectivePassed&&!reasoningPassed(reasoning);
    const pending=reasoning&&reasoning.state!=="graded"&&(reasoning.submitted_at!==null||now<reasoning.deadline_at);
    return {...skill,blocked,needsReasoning,reasoning:reasoning?{id:reasoning.id,state:reasoning.state,deadlineAt:reasoning.deadline_at,score:reasoning.score,submittedAt:reasoning.submitted_at,passed:reasoningPassed(reasoning)}:null,
      canReasoning:!!needsReasoning&&!blocked.length&&!live&&!pending,checkId:check?.id??null,mastered:mastered.has(skill.id),remediation:!!remediationAt,practiceReady:!!practice,
      canPractice:!blocked.length&&!mastered.has(skill.id)&&!live&&!needsReasoning,
      canCheck:!blocked.length&&!mastered.has(skill.id)&&!!practice&&!live&&!needsReasoning&&(!retryAt||now>=retryAt),
      retryAt:retryAt?.toISOString()??null};
  });
  // Provide direct, scoped remediation links only outside a live assessment.
  // Counts are observations, not labels of a learner's cognitive process.
  const failures=modules.filter(m=>m.gap||m.check?.status==="failed");
  const failureIds=[...new Set(failures.map(m=>m.gap?finalFailed!.id:m.check!.id))];
  const {rows:failureCounts}=await c.query<Count & {assessment_id:string}>(`
    SELECT ai.assessment_id,i.skill_id,i.dimension,count(*)::int total,
     count(*) FILTER(WHERE ai.correct)::int correct,count(ai.choice)::int answered
    FROM learning_assessment_item ai JOIN diagnostic_item i ON i.id=ai.item_id
    WHERE ai.assessment_id=ANY($1::uuid[]) GROUP BY ai.assessment_id,i.skill_id,i.dimension
    ORDER BY i.dimension`,[failureIds]);
  const {rows:remediationMaterials}=await c.query<{skill_id:string;id:string;kind:string;title:string}>(`
    SELECT skill_id,id,kind,title FROM (
      SELECT e.skill_id,e.id,e.kind,r.title,row_number() OVER(PARTITION BY e.skill_id,e.kind ORDER BY e.id) AS n
      FROM editorial_entry e JOIN editorial_revision r ON r.entry_id=e.id AND r.state='published'
      WHERE e.skill_id=ANY($1::uuid[]) AND e.retired_at IS NULL AND e.kind IN ('lesson','open_question') AND e.assessment_purpose='formative'
      AND NOT EXISTS(SELECT 1 FROM essay_theme t WHERE t.entry_id=e.id AND t.revision=r.revision)
    ) ranked WHERE n<=3 ORDER BY skill_id,kind,title`,[live?[]:failures.map(m=>m.skill.id)]);
  const reinforcement=live?[]:failures.map(m=>({
    skill:m.skill.id,
    dimensions:failureCounts.filter(r=>r.assessment_id===(m.gap?finalFailed!.id:m.check!.id)&&r.skill_id===m.skill.id&&(r.correct/r.total<threshold||r.answered!==r.total)),
    materials:remediationMaterials.filter(r=>r.skill_id===m.skill.id).map(({id,kind,title})=>({id,kind,title,path:(kind==="lesson"?"/materiais?id=":"/questao?id=")+id}))
  }));
  const maintenance=(await c.query("SELECT id,due_at,status FROM learning_maintenance WHERE goal_id=$1 ORDER BY due_at",[goal])).rows;
  const current=live?(await c.query(`SELECT ai.position,i.prompt,i.options,i.dimension FROM learning_assessment_item ai JOIN diagnostic_item i ON i.id=ai.item_id
      WHERE ai.assessment_id=$1 AND ai.choice IS NULL ORDER BY ai.position LIMIT 1`,[live.id])).rows[0]??null:null;
  const progress=live?(await c.query("SELECT count(choice)::int AS answered,count(*)::int AS total FROM learning_assessment_item WHERE assessment_id=$1",[live.id])).rows[0]:null;
  const latest=history.find(a=>a.status!=="active");
  const practiceReview=!live&&latest?.kind==="practice"&&latest.status!=="active"?(await c.query(`SELECT ai.position,i.prompt,i.options,i.correct_index,i.solution,ai.choice FROM learning_assessment_item ai JOIN diagnostic_item i ON i.id=ai.item_id WHERE ai.assessment_id=$1 AND ai.choice IS NOT NULL ORDER BY ai.position`,[latest.id])).rows:[];
  return {policy,threshold,minimum,reinforcement,practiceReview,modules:moduleView,groups:groups.map(g=>({...g,mastered:g.skillIds.every(id=>mastered.has(id)),approvedSkills:g.skillIds.filter(id=>mastered.has(id)).length})),proficient,finalReasoning,finalObjectivePassed:!!final,
    canProficiency:!final&&!live&&moduleView.length>0&&moduleView.every(m=>m.mastered),
    assessment:live?{id:live.id,kind:live.kind,revision:live.revision,deadlineAt:live.deadline_at,progress,current}:null,
    latest:latest?{id:latest.id,kind:latest.kind,status:latest.status,completedAt:latest.completed_at,results:await counts(c,latest.id)}:null,
    maintenance:proficient?maintenance:[]};
}
export async function selectAssessmentItems(c:PoolClient,user:string,kind:Kind,requested:string[],excludedFamilies:string[]=[]){
  const selected:{id:string;family:string;expected_seconds:number}[]=[];
      const candidates=(await c.query<{id:string;skill_id:string;dimension:keyof typeof minimum;family:string;expected_seconds:number;difficulty:number}>(`
        SELECT i.id,i.skill_id,i.dimension,i.family,i.expected_seconds,i.difficulty FROM diagnostic_item i
        WHERE i.purpose=$2 AND i.skill_id=ANY($3::uuid[]) AND i.published_at IS NOT NULL
        AND NOT EXISTS(SELECT 1 FROM objective_item_retirement r WHERE r.item_id=i.id)
        AND NOT EXISTS(SELECT 1 FROM objective_family_exposure x WHERE x.user_id=$1 AND x.family=i.family)
        AND NOT EXISTS(SELECT 1 FROM editorial_entry e WHERE e.kind='open_question' AND e.family=i.family)
        AND i.family<>ALL($4::text[])
        ORDER BY i.difficulty,i.family,i.id FOR SHARE OF i`,[user,kind,requested,excludedFamilies])).rows;
      const used=new Set<string>();
      for(const skill of requested)for(const dimension of ["application","transfer"] as const){
        // Two items from each editorial difficulty band for application;
        // at least one advanced transfer item. Remaining slots fill deterministically.
        const available=candidates.filter(i=>i.skill_id===skill&&i.dimension===dimension);
        const take=(difficulty?:number)=>{
          const item=available.find(i=>!used.has(i.family)&&(difficulty===undefined||i.difficulty===difficulty));
          if(!item)throw new LearningConflict("INSUFFICIENT_UNSEEN_ITEMS");
          used.add(item.family);selected.push(item);
        };
        const bands=assessmentFormBands[dimension];
        for(const d of bands)take(d);
        for(let i=bands.length;i<minimum[dimension];i++)take();
      }
      if(!selected.length)throw new LearningConflict("EMPTY_ASSESSMENT");
      return selected;

}
type Input={goal:string;operation:string;session?:string;kind?:Kind;skill?:string;id?:string;revision?:number;position?:number;choice?:number;task?:string};
export async function learningOperation(pool:Pool,user:string,input:Input,now=new Date()){
  const c=await pool.connect();
  try{
    await c.query("BEGIN");
    await c.query("SELECT id FROM atlas_user WHERE id=$1 FOR UPDATE",[user]);
    if(!(await c.query("SELECT 1 FROM student_goal WHERE id=$1 AND user_id=$2",[input.goal,user])).rowCount)throw new EditorialDenied();
    let a=await active(c,input.goal,now);
    const state=await learningView(c,input.goal,now);
    if(["reasoning","start"].includes(input.operation)&&(await c.query(`SELECT 1 FROM exam_attempt WHERE user_id=$1 AND status='active' AND deadline_at>$2
      UNION ALL SELECT 1 FROM written_exam_attempt WHERE user_id=$1 AND status='active' AND deadline_at>$2
      UNION ALL SELECT 1 FROM reasoning_assignment WHERE user_id=$1 AND submitted_at IS NULL AND deadline_at>$2
      UNION ALL SELECT 1 FROM learning_assessment x JOIN student_goal g ON g.id=x.goal_id WHERE g.user_id=$1 AND x.status='active' AND x.deadline_at>$2
      UNION ALL SELECT 1 FROM diagnostic_session d JOIN student_goal g ON g.id=d.goal_id WHERE g.user_id=$1 AND d.status='active' AND d.active_since+(d.budget_seconds-d.consumed_seconds)*interval '1 second'>$2`,[user,now])).rowCount)throw new LearningConflict("ASSESSMENT_ALREADY_ACTIVE");
    if(input.operation==="reasoning"){
      const m=state.modules.find(m=>m.id===input.skill&&m.canReasoning)??state.finalReasoning.find(m=>m.id===input.skill);
      if(!m?.canReasoning||!m.checkId)throw new LearningConflict("EVIDENCE_OR_PREREQUISITE_GATE");
      if((await c.query("SELECT 1 FROM reasoning_assignment WHERE user_id=$1 AND submitted_at IS NULL AND deadline_at>$2",[user,now])).rowCount)throw new LearningConflict("ASSESSMENT_ALREADY_ACTIVE");
      if(input.session){
        const {rows:[activity]}=await c.query(`SELECT sa.*,extract(epoch FROM s.end_at-s.start_at)::int duration FROM study_assessment_activity sa JOIN study_calendar_session s ON s.id=sa.session_id
          WHERE sa.session_id=$1 AND sa.user_id=$2 AND sa.goal_id=$3 AND sa.skill_id=$4 AND sa.kind='reasoning' AND sa.reasoning_assignment_id IS NULL AND s.cancelled_at IS NULL FOR UPDATE OF sa`,[input.session,user,input.goal,m.id]);
        if(!activity||activity.duration<reasoningMinutes*60)throw new LearningConflict("ASSESSMENT_SESSION_UNAVAILABLE");
      }
      const assignment=await reserveReasoning(c,user,input.goal,m.id,m.checkId,now);
      if(input.session)await c.query("UPDATE study_assessment_activity SET reasoning_assignment_id=$2 WHERE session_id=$1",[input.session,assignment]);
    }else if(input.operation==="start"){
      if(a)throw new LearningConflict("ASSESSMENT_ALREADY_ACTIVE");
      const kind=input.kind!;
      const module=state.modules.find(m=>m.id===input.skill);
      if((kind==="practice"&&!module?.canPractice)||(kind==="module_check"&&!module?.canCheck)||(kind==="proficiency"&&!state.canProficiency))throw new LearningConflict("EVIDENCE_OR_PREREQUISITE_GATE");
      if(!["practice","module_check","proficiency","retention"].includes(kind))throw new RangeError("INVALID_ASSESSMENT_KIND");
      if(kind==="retention"&&!state.maintenance.some(t=>t.id===input.task&&t.status==="accepted"&&now>=t.due_at))throw new LearningConflict("MAINTENANCE_NOT_DUE");
      const requested=module&&["practice","module_check"].includes(kind)?[module.id]:state.modules.map(m=>m.id);
      const selected=await selectAssessmentItems(c,user,kind,requested);
      const duration=selected.reduce((sum,i)=>sum+i.expected_seconds,0);
      if(input.session){
        const {rows:[activity]}=await c.query(`SELECT sa.*,extract(epoch FROM s.end_at-s.start_at)::int AS duration FROM study_assessment_activity sa JOIN study_calendar_session s ON s.id=sa.session_id
         WHERE sa.session_id=$1 AND sa.user_id=$2 AND sa.goal_id=$3 AND s.goal_id=$3 AND s.cancelled_at IS NULL
           AND sa.assessment_id IS NULL FOR UPDATE OF sa`,[input.session,user,input.goal]);
        if(!activity||activity.duration<duration||activity.kind!==kind||(activity.skill_id??undefined)!==(["practice","module_check"].includes(kind)?module!.id:undefined)||(activity.maintenance_id??undefined)!==(kind==="retention"?input.task:undefined))throw new LearningConflict("ASSESSMENT_SESSION_UNAVAILABLE");
      }
      a=(await c.query<Assessment>(`INSERT INTO learning_assessment(goal_id,skill_id,kind,policy,created_at,deadline_at)
        VALUES($1,$2,$3,$4,$5,$6) RETURNING *`,[input.goal,["practice","module_check"].includes(kind)?module!.id:null,kind,policy,now,new Date(now.getTime()+duration*1000)])).rows[0];
      await c.query(`INSERT INTO learning_assessment_item(assessment_id,position,item_id) SELECT $1,ordinality,id FROM unnest($2::uuid[]) WITH ORDINALITY AS items(id,ordinality)`,[a.id,selected.map(i=>i.id)]);
      if(input.session)await c.query("UPDATE study_assessment_activity SET assessment_id=$2 WHERE session_id=$1",[input.session,a.id]);
      if(kind==="retention")await c.query("UPDATE learning_maintenance SET assessment_id=$2 WHERE id=$1",[input.task,a.id]);
    }else if(input.operation==="answer"||input.operation==="abandon"){
      if(!a||input.id!==a.id||input.revision!==a.revision)throw new LearningConflict("STALE_ASSESSMENT");
      if(input.operation==="abandon")await settle(c,a,now,true);
      else{
        if(!Number.isInteger(input.choice)||input.choice!<0||input.choice!>3||!Number.isInteger(input.position))throw new RangeError("INVALID_ANSWER");
        const r=await c.query(`UPDATE learning_assessment_item ai SET choice=$3,correct=(i.correct_index=$3),answered_at=$4 FROM diagnostic_item i
          WHERE ai.item_id=i.id AND ai.assessment_id=$1 AND ai.position=$2 AND ai.choice IS NULL
          AND ai.position=(SELECT min(position) FROM learning_assessment_item WHERE assessment_id=$1 AND choice IS NULL)`,[a.id,input.position,input.choice,now]);
        if(r.rowCount!==1)throw new LearningConflict("ITEM_NOT_CURRENT");
        if(!(await c.query("SELECT 1 FROM learning_assessment_item WHERE assessment_id=$1 AND choice IS NULL",[a.id])).rowCount)await settle(c,a,now);
        else await c.query("UPDATE learning_assessment SET revision=revision+1 WHERE id=$1",[a.id]);
      }
    }else if(["accept","skip","defer"].includes(input.operation)){
      const task=state.maintenance.find(t=>t.id===input.task);
      if(!task||task.status==="completed")throw new LearningConflict("TASK_UNAVAILABLE");
      const result=await c.query(`UPDATE learning_maintenance SET status=$2,due_at=CASE WHEN $3 THEN greatest(due_at,$4::timestamptz)+interval '7 days' ELSE due_at END
        WHERE id=$1 AND assessment_id IS NULL`,[input.task,input.operation==="skip"?"skipped":"accepted",input.operation==="defer",now]);
      if(!result.rowCount)throw new LearningConflict("TASK_UNAVAILABLE");
    }else if(input.operation!=="read")throw new RangeError("INVALID_OPERATION");
    const result=await learningView(c,input.goal,now);await c.query("COMMIT");return result;
  }catch(error){await c.query("ROLLBACK");throw error;}finally{c.release();}
}
