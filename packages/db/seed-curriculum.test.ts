import {institutionalObjectiveFormats} from "../domain/institutional-exam.ts";
import {gradeWrittenExam,writtenBlueprintAction,startWrittenExam,updateWrittenExam,writtenCatalog} from "../../apps/api/written-exams.ts";
import {seedWrittenExams} from "./seed-written-exams.ts";
import {seedHistorical} from "./seed-historical.ts";
import {historicalAction,historicalList} from "../../apps/api/historical-exams.ts";
import {matrixAction} from "../../apps/api/matrix-editorial.ts";
import {blueprintAction,examCatalog,readExam,startExam,updateExam} from "../../apps/api/exams.ts";
import {seedExams} from "./seed-exams.ts";
import {draftDiagnosticItem,publishDiagnosticItem,retireDiagnosticItem} from "../../apps/api/diagnostics.ts";
import {draftCoverage} from "./draft-coverage.ts";
import {contentAudit,distinctGroups,matrixStudentCoverage} from "./content-audit.ts";
import {saveEditorial,editorialAction,readEditorial,reviewContentRelease} from "../../apps/api/editorial.ts";
import {initialMedia} from "./seeds/midias-iniciais.ts";
import {selectAssessmentItems} from "../../apps/api/learning.ts";
import {seedObjectives} from "./seed-objectives.ts";
import {seedFlashcards} from "./seed-flashcards.ts";
import {seedContent} from "./seed-content.ts";
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {test} from 'node:test';
import {Client,Pool} from 'pg';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {seedCurriculum} from './seed-curriculum.ts';
import {seedMatrices} from './seeds/curriculum.ts';
const exec=promisify(execFile);
const adminUrl=process.env.ATLAS_BACKUP_TEST_DATABASE_URL;
test('official-source curriculum drafts load idempotently with distinct phases and no automatic publication',{skip:!adminUrl},async()=>{
 const admin=new Client({connectionString:adminUrl});
 const database='atlas_seed_'+randomUUID().replaceAll('-','');
 const url=new URL(adminUrl!);url.pathname='/'+database;
 let pool:Pool|undefined;
 try{
  await admin.connect();await admin.query('CREATE DATABASE '+database);
  await exec(process.execPath,[new URL('./migrate.ts',import.meta.url).pathname],{env:{...process.env,DATABASE_URL:url.href}});
  pool=new Pool({connectionString:url.href});
  const author='fixture-editor@example.test';
  await assert.rejects(seedCurriculum(pool,author),/Verified editorial author/);
  await pool.query("INSERT INTO atlas_user(email,password_hash,verified_at,role) VALUES($1,'fixture-only',now(),'editor')",[author]);
  const first=await seedCurriculum(pool,author);
  assert.deepEqual(first,{created:13,matrices:13,publishedBySeed:0});
  const counts=await pool.query(`SELECT m.objective,m.phase,count(ms.skill_id)::int AS skills FROM curriculum_matrix m JOIN curriculum_matrix_skill ms ON ms.matrix_id=m.id GROUP BY m.id ORDER BY m.phase`);
  assert.equal(counts.rows.length,13);
  assert.equal(counts.rows.find(r=>r.objective==='ENEM').skills,120);
  assert.equal(counts.rows.find(r=>r.objective==='IME — CFG/Ativa').skills,63);
  const imeSkills=await pool.query(`SELECT s.subject,count(*)::int n FROM curriculum_skill s
   JOIN curriculum_matrix_skill ms ON ms.skill_id=s.id JOIN curriculum_matrix m ON m.id=ms.matrix_id
   WHERE m.objective='IME — CFG/Ativa' GROUP BY s.subject`);
  assert.deepEqual(Object.fromEntries(imeSkills.rows.map(r=>[r.subject,r.n])),{"Matemática":14,"Física":17,"Química":32});
  assert.equal(counts.rows.find(r=>r.objective==="PAS/UnB").skills,75);
  const {rows:pas}=await pool.query(`SELECT s.subject,count(*)::int n FROM curriculum_matrix m
   JOIN curriculum_matrix_skill ms ON ms.matrix_id=m.id JOIN curriculum_skill s ON s.id=ms.skill_id
   WHERE m.objective='PAS/UnB' GROUP BY s.subject`);
  assert.deepEqual(Object.fromEntries(pas.map(r=>[r.subject,r.n])),{"Humanidades":25,"Linguagens":20,"Matemática":16,"Ciências da Natureza":14});
  assert.equal(counts.rows.find(r=>r.objective==="UFPR").skills,88);
  assert.equal(counts.rows.find(r=>r.objective==="Unicamp").skills,81);
  const {rows:recentScope}=await pool.query(`SELECT m.objective,s.subject,count(*)::int n FROM curriculum_matrix m
   JOIN curriculum_matrix_skill ms ON ms.matrix_id=m.id JOIN curriculum_skill s ON s.id=ms.skill_id
   WHERE m.objective IN('UFPR','Unicamp') GROUP BY m.objective,s.subject`);
  assert.equal(recentScope.find(s=>s.objective==="UFPR"&&s.subject==="Compreensão e Produção de Textos")?.n,4);
  assert.equal(recentScope.find(s=>s.objective==="UFPR"&&s.subject==="Literatura Brasileira")?.n,8);
  assert.equal(recentScope.find(s=>s.objective==="Unicamp"&&s.subject==="Inglês")?.n,3);
  assert.ok(!recentScope.some(s=>s.subject==="Música"||s.subject==="Redação"));
  assert.equal(counts.rows.find(r=>r.phase==='Primeira fase').skills,49);
  assert.equal(counts.rows.find(r=>r.phase==='Segunda fase').skills,55);
  assert.equal((await pool.query("SELECT count(*)::int AS count FROM curriculum_matrix WHERE published_at IS NOT NULL")).rows[0].count,0);
  assert.equal((await pool.query("SELECT count(*)::int AS count FROM curriculum_matrix_editorial WHERE state='draft'")).rows[0].count,13);
  assert.equal((await pool.query(`SELECT count(*)::int AS count FROM curriculum_matrix_skill ms JOIN curriculum_matrix m ON m.id=ms.matrix_id JOIN curriculum_skill s ON s.id=ms.skill_id WHERE (m.objective='ITA' AND s.subject='Biologia') OR (m.objective='ENEM' AND s.subject='Computação')`)).rows[0].count,0);
  assert.equal((await pool.query('SELECT count(*)::int AS count FROM curriculum_skill')).rows[0].count,new Set(seedMatrices.flatMap(m=>m.skills.map(s=>s.code))).size);
  const replay=await seedCurriculum(pool,author);
  assert.deepEqual(replay,{created:0,matrices:13,publishedBySeed:0});
  assert.deepEqual((await pool.query(`SELECT m.objective,m.phase,count(ms.skill_id)::int AS skills FROM curriculum_matrix m JOIN curriculum_matrix_skill ms ON ms.matrix_id=m.id GROUP BY m.id ORDER BY m.phase`)).rows,counts.rows);
  assert.deepEqual(await seedContent(pool,author),{created:466,materials:466,publishedBySeed:0});
  assert.deepEqual(await seedContent(pool,author),{created:0,materials:466,publishedBySeed:0});
  assert.equal((await pool.query("SELECT count(*)::int n FROM editorial_revision WHERE state='published'")).rows[0].n,0);
  // Invalid levels must be rejected at draft insertion, not only at later review.
  const {rows:[lessonDraft]}=await pool.query("SELECT e.id,r.author_id FROM editorial_entry e JOIN editorial_revision r ON r.entry_id=e.id WHERE e.kind='lesson' LIMIT 1");
  await assert.rejects(pool.query("INSERT INTO editorial_revision(entry_id,revision,title,author_id,academic_level,level_reason) VALUES($1,2,'Invalid classified lesson',$2,'higher_education','Not a question; trigger must reject this')",[lessonDraft.id,lessonDraft.author_id]),/Academic level applicable only to questions/);

  assert.deepEqual((await pool.query("SELECT kind,count(*)::int n FROM editorial_entry GROUP BY kind ORDER BY kind")).rows,[{kind:"diagram",n:20},{kind:"lesson",n:117},{kind:"open_question",n:279},{kind:"reading",n:10},{kind:"resource",n:30},{kind:"video",n:10}]);
  assert.deepEqual(await seedFlashcards(pool,author),{created:100,cards:100,publishedBySeed:0});
  assert.deepEqual(await seedFlashcards(pool,author),{created:0,cards:100,publishedBySeed:0});
  assert.equal((await pool.query("SELECT count(*)::int n FROM flashcard WHERE published_at IS NOT NULL")).rows[0].n,0);
  assert.equal((await pool.query("SELECT count(*)::int n FROM editorial_entry WHERE assessment_purpose='independent_reasoning'")).rows[0].n,238);
  assert.deepEqual(await seedObjectives(pool,author),{created:2738,items:2738,publishedBySeed:0});
  assert.deepEqual(await seedObjectives(pool,author),{created:0,items:2738,publishedBySeed:0});
  assert.equal((await pool.query("SELECT count(*)::int n FROM diagnostic_item WHERE published_at IS NOT NULL")).rows[0].n,0);
  assert.deepEqual(await seedWrittenExams(pool,author),{created:5,blueprints:5,publishedBySeed:0});
  assert.deepEqual(await seedWrittenExams(pool,author),{created:0,blueprints:5,publishedBySeed:0});
  assert.equal((await pool.query("SELECT count(*)::int n FROM written_exam_blueprint WHERE published_at IS NOT NULL")).rows[0].n,0);
  assert.equal((await pool.query("SELECT count(*)::int n FROM written_exam_blueprint_item")).rows[0].n,32);
  assert.equal((await pool.query("SELECT count(*)::int n FROM editorial_entry WHERE assessment_purpose='institutional_written'")).rows[0].n,32);
  assert.equal((await pool.query("SELECT count(*)::int n FROM written_exam_objective_blueprint")).rows[0].n,30);
  // Audit the complete seeded inventory without claiming publication or semantic review.
  const {rows:drafts}=await pool.query(`SELECT d.id,d.skill_id,d.family,d.prompt,'objective' format,d.purpose,d.difficulty,d.dimension,d.academic_level,d.level_reason,true source_ok FROM diagnostic_item d
    UNION ALL SELECT e.id,e.skill_id,e.family,(SELECT string_agg(b.body,' ' ORDER BY b.position) FROM editorial_block b WHERE b.entry_id=e.id AND b.revision=r.revision AND b.kind='prompt'),'open',e.assessment_purpose,NULL,NULL,r.academic_level,r.level_reason,true
    FROM editorial_entry e JOIN editorial_revision r ON r.entry_id=e.id AND r.revision=1 WHERE e.kind='open_question' AND NOT EXISTS(SELECT 1 FROM essay_theme t WHERE t.entry_id=e.id AND t.revision=r.revision)`);
  const publishedBeforeDraftAudit=await contentAudit(pool);
  const candidates=await draftCoverage(pool);
  assert.equal(candidates.planningOnly,true);
  assert.equal(candidates.rawQuestions,3017);
  assert.equal(candidates.distinctGroups,3017);
  assert.equal(candidates.activeLessons,117);
  assert.equal(candidates.exactDuplicates,0);
  assert.equal(candidates.crossPoolGroups,0);
  assert.equal(candidates.levels.higher_education,168);
  assert.equal(candidates.levels.civil_service,187);
  assert.equal(candidates.matrices.length,13);
  for(const [objective,total] of [["Graduação — MIT 18.01SC",13],["CPNU — Bloco 8",49]] as const){
   const candidate=candidates.matrices.find(m=>m.objective===objective)!;
   assert.equal(candidate.total,total);
   assert.equal(candidate.withMinimum,objective==="Graduação — MIT 18.01SC"?4:3);
   assert.equal(candidate.published,false);
  }
  for(const objective of ["UFPR","Unicamp","PAS/UnB"]){
   const candidate=candidates.matrices.find(m=>m.objective===objective)!;
   assert.equal(candidate.published,false);
   assert.equal(candidate.withMinimum,0);
   assert.equal(candidate.prerequisiteGraphVerified,true);
  }
  const fuvestCandidate=candidates.matrices.find(m=>m.objective==="FUVEST")!;
  assert.equal(fuvestCandidate.total,81);assert.equal(fuvestCandidate.withMinimum,0);assert.equal(fuvestCandidate.published,false);
  const gradCandidate=candidates.matrices.find(m=>m.objective==="Graduação — MIT 18.01SC")!;
  assert.equal(gradCandidate.withPrerequisiteClosure,4);
  assert.deepEqual(gradCandidate.skills.find(s=>s.code==="MIT1801-CALC-04")!.blockedBy,[]);
  const {rows:[gradRetention]}=await pool.query("SELECT id FROM diagnostic_item WHERE family LIKE 'grad-approx-obj-%' AND purpose='retention' ORDER BY id LIMIT 1");
  await pool.query("UPDATE diagnostic_item SET purpose='simulation' WHERE id=$1",[gradRetention.id]);
  const missingGrad=(await draftCoverage(pool)).matrices.find(m=>m.objective==="Graduação — MIT 18.01SC")!;
  assert.deepEqual(missingGrad.skills.find(s=>s.code==="MIT1801-CALC-04")!.blockedBy,["MIT1801-CALC-03"]);
  assert.equal(missingGrad.withPrerequisiteClosure,2);
  assert.deepEqual(missingGrad.priority.find(p=>p.id==="MIT1801-CALC-03")!.newlyReady,["MIT1801-CALC-03","MIT1801-CALC-04"]);
  await pool.query("UPDATE diagnostic_item SET purpose='retention' WHERE id=$1",[gradRetention.id]);
  const enemCandidate=candidates.matrices.find(m=>m.objective==="ENEM")!;
  const mathCandidates=enemCandidate.skills.filter(s=>s.code.startsWith("ENEM-MT-"));
  assert.equal(mathCandidates.length,30);
  const natureCodes=["ENEM-CN-17","ENEM-CN-18","ENEM-CN-19","ENEM-CN-20","ENEM-CN-21","ENEM-CN-22"];
  const natureCandidates=enemCandidate.skills.filter(s=>natureCodes.includes(s.code));
  assert.equal(natureCandidates.length,natureCodes.length);
  for(const skill of natureCandidates){
   assert.deepEqual(skill.deficits,[]);
   assert.deepEqual(skill.blockedBy,[]);
   assert.equal(skill.lessons,2);
   assert.equal(skill.independentReasoning,4);
   assert.deepEqual(Object.fromEntries(Object.entries(skill.pools).filter(([p])=>p!=="simulation")),
    {diagnostic:3,practice:8,module_check:8,proficiency:8,retention:8});
  }
  const mathForReview=mathCandidates.find(s=>s.code==="ENEM-MT-14")!;
  assert.deepEqual(mathForReview.editorialWork,{objectivePending:36,objectiveReturned:0,lessonDraft:2,lessonSubmitted:0,lessonReturned:0,openDraft:4,openSubmitted:0,openReturned:0});
  assert.deepEqual(mathCandidates.filter(s=>s.deficits.length||s.blockedBy?.length).map(s=>({code:s.code,deficits:s.deficits,blockedBy:s.blockedBy})),[]);
  assert.deepEqual(enemCandidate.skills.find(s=>s.code==="ENEM-MT-01")?.deficits,[]);
  assert.deepEqual(enemCandidate.skills.find(s=>s.code==="ENEM-MT-02")?.deficits,[]);
  assert.deepEqual(enemCandidate.skills.find(s=>s.code==="ENEM-MT-03")?.deficits,[]);
  assert.deepEqual(enemCandidate.skills.find(s=>s.code==="ENEM-MT-03")?.blockedBy,[]);
  assert.deepEqual(enemCandidate.skills.find(s=>s.code==="ENEM-MT-04")?.deficits,[]);
  assert.deepEqual(enemCandidate.skills.find(s=>s.code==="ENEM-MT-05")?.deficits,[]);
  assert.deepEqual(enemCandidate.skills.find(s=>s.code==="ENEM-MT-06")?.deficits,[]);
  assert.deepEqual(enemCandidate.skills.find(s=>s.code==="ENEM-MT-07")?.deficits,[]);
  assert.deepEqual(enemCandidate.skills.find(s=>s.code==="ENEM-MT-08")?.deficits,[]);
  assert.deepEqual(enemCandidate.skills.find(s=>s.code==="ENEM-MT-08")?.blockedBy,[]);
  assert.deepEqual(enemCandidate.skills.find(s=>s.code==="ENEM-MT-09")?.deficits,[]);
  assert.deepEqual(enemCandidate.skills.find(s=>s.code==="ENEM-MT-10")?.deficits,[]);
  assert.deepEqual(enemCandidate.skills.find(s=>s.code==="ENEM-MT-11")?.deficits,[]);
  assert.deepEqual(enemCandidate.skills.find(s=>s.code==="ENEM-MT-12")?.deficits,[]);
  assert.deepEqual(enemCandidate.skills.find(s=>s.code==="ENEM-MT-12")?.blockedBy,[]);
  assert.deepEqual(enemCandidate.skills.find(s=>s.code==="ENEM-MT-17")?.deficits,[]);
  assert.deepEqual(enemCandidate.skills.find(s=>s.code==="ENEM-MT-18")?.deficits,[]);
  assert.deepEqual(enemCandidate.skills.find(s=>s.code==="ENEM-MT-22")?.deficits,[]);
  assert.deepEqual(enemCandidate.skills.find(s=>s.code==="ENEM-MT-23")?.deficits,[]);
  assert.deepEqual(enemCandidate.skills.find(s=>s.code==="ENEM-MT-24")?.deficits,[]);
  assert.deepEqual(enemCandidate.skills.find(s=>s.code==="ENEM-MT-25")?.deficits,[]);
  assert.deepEqual(enemCandidate.skills.find(s=>s.code==="ENEM-MT-26")?.deficits,[]);
  assert.deepEqual(enemCandidate.skills.find(s=>s.code==="ENEM-MT-29")?.deficits,[]);
  assert.deepEqual(enemCandidate.skills.find(s=>s.code==="ENEM-MT-30")?.deficits,[]);
  assert.equal(enemCandidate.prerequisiteGraphVerified,true);
  for(const code of ["ENEM-MT-15","ENEM-MT-16"]){
   const dep=enemSkill(code);
   assert.deepEqual(dep.deficits,[]);assert.deepEqual(dep.blockedBy,[]);
  }
  function enemSkill(code:string){return enemCandidate.skills.find(s=>s.code===code)!;}
  const {rows:[dependencyRetention]}=await pool.query("SELECT id FROM diagnostic_item WHERE family LIKE 'enem-dep-%' AND purpose='retention' ORDER BY id LIMIT 1");
  await pool.query("UPDATE diagnostic_item SET purpose='simulation' WHERE id=$1",[dependencyRetention.id]);
  const missingDependency=(await draftCoverage(pool)).matrices.find(m=>m.objective==="ENEM")!;
  assert.deepEqual(missingDependency.skills.find(s=>s.code==="ENEM-MT-16")!.blockedBy,["ENEM-MT-15"]);
  assert.equal(missingDependency.withPrerequisiteClosure,enemCandidate.withPrerequisiteClosure-2);
  assert.deepEqual(missingDependency.priority.find(p=>p.id==="ENEM-MT-15"),{id:"ENEM-MT-15",localDeficits:1,affectedDownstream:["ENEM-MT-16"],newlyReady:["ENEM-MT-15","ENEM-MT-16"]});
  await pool.query("UPDATE diagnostic_item SET purpose='retention' WHERE id=$1",[dependencyRetention.id]);
  const modeling= enemCandidate.skills.find(s=>s.code==="ENEM-MT-21")!;
  assert.deepEqual(modeling.deficits,[]);
  assert.deepEqual(modeling.blockedBy,[]);
  const graph=enemCandidate.skills.find(s=>s.code==="ENEM-MT-20")!;
  assert.deepEqual(graph.deficits,[]);
  assert.deepEqual(graph.blockedBy,[]);
  assert.ok(enemCandidate.withPrerequisiteClosure<=enemCandidate.withMinimum);
  assert.ok(candidates.matrices.every(m=>m.prerequisiteGraphVerified&&m.withPrerequisiteClosure<=m.withMinimum));
  const {rows:graphCandidateRetention}=await pool.query("SELECT id FROM diagnostic_item WHERE family LIKE 'enem-graph-%' AND purpose='retention' ORDER BY id LIMIT 1");
  assert.equal(graphCandidateRetention.length,1);
  // Removing one still-unreviewed item from the candidate inventory via temporary
  // purpose change causes the exact form loss, including downstream MT-21 closure.
  await pool.query("UPDATE diagnostic_item SET purpose='simulation' WHERE id=$1",[graphCandidateRetention[0].id]);
  const missingGraph=(await draftCoverage(pool)).matrices.find(m=>m.objective==="ENEM")!;
  assert.deepEqual(missingGraph.skills.find(s=>s.code==="ENEM-MT-21")!.blockedBy,["ENEM-MT-20"]);
  assert.equal(missingGraph.withPrerequisiteClosure,enemCandidate.withPrerequisiteClosure-2);
  await pool.query("UPDATE diagnostic_item SET purpose='retention' WHERE id=$1",[graphCandidateRetention[0].id]);
  const itaCandidate=candidates.matrices.find(m=>m.objective==="ITA"&&m.phase==="Primeira fase")!;
  assert.deepEqual(itaCandidate.skills.find(s=>s.code==="ITA-MAT-08")?.deficits,[]);
  assert.deepEqual(itaCandidate.skills.find(s=>s.code==="ITA-MAT-09")?.deficits,[]);
  assert.deepEqual(itaCandidate.skills.find(s=>s.code==="ITA-MAT-10")?.deficits,[]);
  assert.deepEqual(itaCandidate.skills.find(s=>s.code==="ITA-MAT-10")?.blockedBy,[]);
  assert.deepEqual(itaCandidate.skills.find(s=>s.code==="ITA-MAT-11")?.deficits,[]);
  assert.deepEqual(itaCandidate.skills.find(s=>s.code==="ITA-MAT-11")?.blockedBy,[]);
  for(const code of ["ITA-MAT-04","ITA-MAT-05","ITA-MAT-06","ITA-MAT-07"]){
   const skill=itaCandidate.skills.find(s=>s.code===code)!;
   assert.deepEqual(skill.deficits,[]);
   assert.deepEqual(skill.blockedBy,[]);
  }
  const {rows:[trigRetention]}=await pool.query("SELECT id FROM diagnostic_item WHERE family LIKE 'ita-trig-%' AND purpose='retention' ORDER BY id LIMIT 1");
  await pool.query("UPDATE diagnostic_item SET purpose='simulation' WHERE id=$1",[trigRetention.id]);
  const missingTrig=(await draftCoverage(pool)).matrices.find(m=>m.objective==="ITA"&&m.phase==="Primeira fase")!;
  assert.deepEqual(missingTrig.skills.find(s=>s.code==="ITA-MAT-05")!.blockedBy,["ITA-MAT-04"]);
  assert.equal(missingTrig.withPrerequisiteClosure,itaCandidate.withPrerequisiteClosure-3);
  await pool.query("UPDATE diagnostic_item SET purpose='retention' WHERE id=$1",[trigRetention.id]);
  assert.ok(!JSON.stringify(candidates).includes("correct_index"));
  assert.equal((await contentAudit(pool)).snapshotSha256,publishedBeforeDraftAudit.snapshotSha256);
  assert.equal(publishedBeforeDraftAudit.rawPublishedQuestions,0);
  assert.equal(publishedBeforeDraftAudit.releaseApproved,false);
  console.log(JSON.stringify({event:"candidate_coverage_preflight",planningOnly:true,questionGroups:candidates.distinctGroups,matrices:candidates.matrices.map(m=>({objective:m.objective,phase:m.phase,total:m.total,covered:m.withMinimum})),publications:0}));
  const draftGroups=distinctGroups(drafts);
  assert.equal(drafts.length,3017);
  assert.equal(draftGroups.groups.length,3017);
  assert.equal(draftGroups.duplicates.length,0);
  assert.equal(draftGroups.groups.filter(g=>new Set(g.map(i=>i.purpose??i.format)).size>1).length,0);
  const draftCivil=draftGroups.groups.filter(g=>g.every(i=>i.academic_level==="civil_service")).length;
  assert.equal(draftCivil,187);
  const draftHigher=draftGroups.groups.filter(g=>g.every(i=>i.academic_level==="higher_education")).length;
  assert.equal(draftHigher,168);
  const draftAdvanced=draftGroups.groups.filter(g=>g.every(i=>i.academic_level==="military_advanced"&&i.level_reason&&i.level_reason.length>=20)).length;
  assert.ok(draftAdvanced>=100);
  console.log(JSON.stringify({event:"draft_inventory_distinctness",notEditorialApproval:true,questions:drafts.length,groups:draftGroups.groups.length,advancedMilitaryCandidates:draftAdvanced,higherEducationCandidates:draftHigher,civilServiceCandidates:draftCivil,possibleNumericVariants:draftGroups.possibleNumericVariants.length,exactDuplicates:0,crossPoolGroups:0}));
  // Regression: an untouched old probability draft overlapped the ENEM form;
  // repair in place, keeping stable identity and still zero publications.
  const {rows:[overlap]}=await pool.query("SELECT id,prompt,options,correct_index,solution FROM diagnostic_item WHERE family='prob-obj-pelo-menos-uma'");
  const oldOptions=["3/8","1/8","3/4"];oldOptions.splice(overlap.correct_index,0,"7/8");
  await pool.query("UPDATE diagnostic_item SET prompt=$2,options=$3,solution=$4 WHERE id=$1",[overlap.id,"Uma moeda justa é lançada três vezes independentemente. Qual a chance de pelo menos uma cara?",oldOptions,"O complemento é nenhuma cara, probabilidade (1/2)³=1/8; então 7/8."]);
  assert.deepEqual(await seedObjectives(pool,author),{created:0,items:2738,publishedBySeed:0});
  assert.deepEqual((await pool.query("SELECT id,prompt,options,correct_index,solution FROM diagnostic_item WHERE id=$1",[overlap.id])).rows[0],overlap);
  const objectiveCounts=await pool.query("SELECT s.code,i.purpose,count(*)::int n,count(DISTINCT i.family)::int families FROM diagnostic_item i JOIN curriculum_skill s ON s.id=i.skill_id WHERE cardinality(i.options)=4 AND i.family NOT LIKE 'unicamp-phase1-%' GROUP BY s.code,i.purpose ORDER BY s.code,i.purpose");
  assert.equal(objectiveCounts.rowCount,351);
  for(const row of objectiveCounts.rows){assert.equal(row.n,["simulation","diagnostic"].includes(row.purpose)?3:8);assert.equal(row.families,row.n);}
  const full=await pool.query("SELECT s.subject,count(*)::int n,count(DISTINCT i.family)::int families FROM diagnostic_item i JOIN curriculum_skill s ON s.id=i.skill_id WHERE i.purpose='simulation' AND cardinality(i.options)=5 GROUP BY s.subject ORDER BY s.subject");
  assert.equal(full.rowCount,15);
  const expectedCounts:Record<string,number>={"Matemática":99,"Ciências da Natureza":45,"Física":35,"Química":30,"Inglês":18,"Noções de Direito":15,"Realidade Brasileira":15,"Português":12,"Artes":2,"Educação Física":2,"Biologia":8,"Geografia":8,"História":8,"Filosofia":3,"Sociologia":3};
  for(const row of full.rows){assert.equal(row.n,expectedCounts[row.subject]);assert.equal(row.families,row.n);}
  assert.deepEqual((await pool.query("SELECT correct_index,count(*)::int n FROM diagnostic_item WHERE family LIKE 'fuvest-phase1-%' GROUP BY correct_index ORDER BY correct_index")).rows.map(r=>r.n),[16,16,16,16,16]);
  assert.deepEqual(await seedExams(pool,author),{created:6,blueprints:6,publishedBySeed:0});
  assert.deepEqual(await seedExams(pool,author),{created:0,blueprints:6,publishedBySeed:0});
  assert.equal((await pool.query("SELECT count(*)::int n FROM exam_blueprint WHERE published_at IS NOT NULL")).rows[0].n,0);
  assert.equal((await pool.query("SELECT sum(quantity)::int n FROM exam_blueprint_quota")).rows[0].n,375);
  assert.deepEqual(await seedHistorical(pool,author),{created:3,records:3,publishedBySeed:0});
  assert.deepEqual(await seedHistorical(pool,author),{created:0,records:3,publishedBySeed:0});
  assert.equal((await pool.query("SELECT count(*)::int n FROM historical_exam WHERE published_at IS NOT NULL")).rows[0].n,0);
  const rubrics=await pool.query("SELECT b.entry_id,sum(b.points)::int total FROM editorial_block b WHERE b.kind='rubric' GROUP BY b.entry_id");
  assert.equal(rubrics.rowCount,279);assert.ok(rubrics.rows.every(r=>r.total===100));
  // Only in this disposable test database: exercise the real editorial transition.
  const {rows:[owner]}=await pool.query("SELECT id,role FROM atlas_user WHERE email=$1",[author]);
  const {rows:[reviewer]}=await pool.query("INSERT INTO atlas_user(email,password_hash,verified_at,role) VALUES('reviewer@example.test','fixture-only',now(),'reviewer') RETURNING id,role");
  const {rows:[enem]}=await pool.query("SELECT id FROM curriculum_matrix WHERE objective='ENEM' AND edition='2026'");
  await matrixAction(pool,owner,enem.id,"submit");await matrixAction(pool,reviewer,enem.id,"publish");
  // Review dedicated chance bank solely in this disposable database, including full lesson layout.
  const {rows:probabilityMaterials}=await pool.query("SELECT e.id,e.kind FROM editorial_entry e JOIN curriculum_skill s ON s.id=e.skill_id WHERE s.code='ENEM-MT-28'");
  assert.equal(probabilityMaterials.length,6);
  for(const material of probabilityMaterials){await editorialAction(pool,owner,material.id,1,"submit");await editorialAction(pool,reviewer,material.id,1,"publish");if(material.kind==="lesson")assert.ok(await readEditorial(pool,material.id));}
  const {rows:probabilityItems}=await pool.query("SELECT id,editorial_revision FROM diagnostic_item WHERE family LIKE 'prob-obj-%'");
  assert.equal(probabilityItems.length,38);
  for(const item of probabilityItems)await publishDiagnosticItem(pool,reviewer,item.id,item.editorial_revision);
  const chanceCoverage=(await contentAudit(pool)).perSkill.find(s=>s.code==="ENEM-MT-28")!;
  assert.equal(chanceCoverage.questionPools.independent_reasoning,4);
  assert.equal(chanceCoverage.lessons,2);assert.deepEqual(chanceCoverage.deficits,[]);
  console.log(JSON.stringify({event:"probability_seed_inventory",fixtureDatabase:true,objectiveDrafts:38,lessons:2,independentOpen:4,productionPublications:0}));
  // The 30 external links have complete independent-review metadata and
  // remain invisible until explicit publication. Publish only in this disposable DB.
  const {rows:resources}=await pool.query("SELECT id FROM editorial_entry WHERE kind='resource' ORDER BY id");
  assert.equal(resources.length,30);
  assert.equal((await contentAudit(pool)).metrics.find(m=>m.metric==="reviewed_external_resources_verified")?.actual,0);
  for(const r of resources){
   assert.equal(await readEditorial(pool,r.id),null);
   await editorialAction(pool,owner,r.id,1,"submit");
   await editorialAction(pool,reviewer,r.id,1,"publish");
   assert.ok(await readEditorial(pool,r.id));
  }
  assert.equal((await contentAudit(pool)).metrics.find(m=>m.metric==="reviewed_external_resources_verified")?.actual,30);
  for(const r of resources)await editorialAction(pool,owner,r.id,1,"retire");
  assert.equal((await contentAudit(pool)).metrics.find(m=>m.metric==="reviewed_external_resources_verified")?.actual,0);
  console.log(JSON.stringify({event:"external_resource_inventory",drafts:30,distinctReviewedFixture:30,productionPublications:0,retiredFixture:30}));
  const {rows:[asset]}=await pool.query("SELECT e.id,e.skill_id,r.title FROM editorial_entry e JOIN editorial_revision r ON e.id=r.entry_id WHERE e.kind='diagram' AND r.title='Boxplot: leitura da distribuição' LIMIT 1");
  const original=initialMedia.find(m=>m.title===asset.title)!;
  const draft=await saveEditorial(pool,owner,{kind:"diagram",skill:asset.skill_id,title:asset.title+" — duplicado",blocks:original.blocks});
  assert.equal(await readEditorial(pool,asset.id),null);
  await assert.rejects(saveEditorial(pool,owner,{kind:"diagram",skill:asset.skill_id,title:"Sem licença",blocks:original.blocks.filter(b=>b.kind!=="media_license")}),/EDITORIAL_BLOCKS_REQUIRED/);
  await editorialAction(pool,owner,asset.id,1,"submit");
  await assert.rejects(editorialAction(pool,owner,asset.id,1,"publish"));
  await editorialAction(pool,reviewer,asset.id,1,"publish");
  await editorialAction(pool,owner,draft.id,1,"submit");
  await editorialAction(pool,reviewer,draft.id,1,"publish");
  let audited=await contentAudit(pool);
  assert.equal(audited.metrics.find(m=>m.metric==="licensed_diagrams_verified")?.actual,1);
  assert.equal(audited.metrics.find(m=>m.metric==="licensed_videos_verified")?.actual,0);
  assert.ok(await readEditorial(pool,asset.id));
  await editorialAction(pool,owner,asset.id,1,"retire");
  await editorialAction(pool,owner,draft.id,1,"retire");
  audited=await contentAudit(pool);
  assert.equal(audited.metrics.find(m=>m.metric==="licensed_diagrams_verified")?.actual,0);
  const {rows:media}=await pool.query("SELECT id FROM editorial_entry WHERE kind IN ('diagram','video','reading') AND retired_at IS NULL ORDER BY id");
  assert.equal(media.length,39); // one seeded diagram retired; duplicate also retired
  for(const r of media){await editorialAction(pool,owner,r.id,1,"submit");await editorialAction(pool,reviewer,r.id,1,"publish");}
  const mediaAudit=await contentAudit(pool);
  assert.equal(mediaAudit.metrics.find(m=>m.metric==="licensed_diagrams_verified")?.actual,18+1);
  assert.equal(mediaAudit.metrics.find(m=>m.metric==="licensed_videos_verified")?.actual,10);
  assert.equal(mediaAudit.metrics.find(m=>m.metric==="licensed_readings_verified")?.actual,10);
  for(const r of media)await editorialAction(pool,owner,r.id,1,"retire");
  console.log(JSON.stringify({event:"media_inventory",fixture:true,diagrams:20,videos:10,readings:10,remainingReviewedDiagrams:19,productionPublications:0}));
  assert.equal(audited.releaseApproved,false);
  assert.equal(audited.metrics.find(m=>m.metric==="advanced_military_questions_verified")?.actual,0);
  const {rows:[advanced]}=await pool.query("SELECT id FROM diagnostic_item WHERE academic_level='military_advanced' LIMIT 1");
  assert.ok(advanced);
  await assert.rejects(publishDiagnosticItem(pool,owner,advanced.id));
  await publishDiagnosticItem(pool,reviewer,advanced.id);
  audited=await contentAudit(pool);
  assert.equal(audited.metrics.find(m=>m.metric==="advanced_military_questions_verified")?.actual,1);
  assert.equal(audited.releaseApproved,false);
  // Exercise the actual 48 authored questions with test identities in this
  // disposable database only; this is not independent pedagogical approval.
  const {rows:[ita]}=await pool.query("SELECT id FROM curriculum_matrix WHERE objective='ITA' AND edition='2027' AND phase='Primeira fase'");
  await matrixAction(pool,owner,ita.id,"submit");
  await matrixAction(pool,reviewer,ita.id,"publish");
  const {rows:simItems}=await pool.query("SELECT id FROM diagnostic_item WHERE family LIKE 'ita-phase1-%'");
  assert.equal(simItems.length,48);
  for(const item of simItems)await publishDiagnosticItem(pool,reviewer,item.id);
  const {rows:[blueprint]}=await pool.query("SELECT id FROM exam_blueprint WHERE format_policy='ita-2027-phase1'");
  await blueprintAction(pool,reviewer,blueprint.id,"publish");
  const {rows:[student]}=await pool.query("INSERT INTO atlas_user(email,password_hash,verified_at,role) VALUES('seed-student@example.test','fixture-only',now(),'student') RETURNING id");
  const {rows:[goal]}=await pool.query("INSERT INTO student_goal(user_id,matrix_id,target_date) VALUES($1,$2,current_date+30) RETURNING id",[student.id,ita.id]);
  await pool.query("INSERT INTO student_goal_skill(goal_id,matrix_id,skill_id) SELECT $1,$2,skill_id FROM curriculum_matrix_skill WHERE matrix_id=$2",[goal.id,ita.id]);
  const started=await startExam(pool,student.id,{goal:goal.id,blueprint:blueprint.id,request:randomUUID()});
  assert.equal(started.items.length,48);assert.ok(started.items.every(i=>i.correct_index===null&&i.options.length===5));
  const submitted=await updateExam(pool,student.id,{id:started.attempt.id,operation:"submit",revision:started.attempt.revision,request:randomUUID()});
  assert.equal(submitted.result?.blank,48);assert.equal(submitted.result?.institutional?.complete,true);
  assert.equal((await contentAudit(pool)).metrics.find(m=>m.metric==="verified_exam_blueprints")?.actual,1);
  // Full ENEM authored form, published exclusively in the disposable database.
  const {rows:enemItems}=await pool.query("SELECT id FROM diagnostic_item WHERE family LIKE 'enem-day2-%'");
  assert.equal(enemItems.length,90);
  for(const item of enemItems)await publishDiagnosticItem(pool,reviewer,item.id);
  const {rows:[enemBlueprint]}=await pool.query("SELECT id FROM exam_blueprint WHERE format_policy='enem-2026-day2'");
  await blueprintAction(pool,reviewer,enemBlueprint.id,"publish");
  const {rows:[enemGoal]}=await pool.query("INSERT INTO student_goal(user_id,matrix_id,target_date) VALUES($1,$2,current_date+30) RETURNING id",[student.id,enem.id]);
  await pool.query("INSERT INTO student_goal_skill(goal_id,matrix_id,skill_id) SELECT $1,$2,skill_id FROM curriculum_matrix_skill WHERE matrix_id=$2",[enemGoal.id,enem.id]);
  const form=await startExam(pool,student.id,{goal:enemGoal.id,blueprint:enemBlueprint.id,request:randomUUID()});
  assert.equal(form.items.length,90);assert.ok(form.items.every(i=>i.correct_index===null&&i.options.length===5));
  const done=await updateExam(pool,student.id,{id:form.attempt.id,operation:"submit",revision:form.attempt.revision,request:randomUUID()});
  assert.equal(done.result?.blank,90);assert.equal(done.result?.institutional?.complete,true);
  assert.equal(done.result?.institutional?.itaIndicativeMean,null);
  assert.deepEqual(done.result?.institutional?.sections.map(s=>[s.subject,s.total]),[["Ciências da Natureza",45],["Matemática",45]]);
  assert.equal((await contentAudit(pool)).metrics.find(m=>m.metric==="verified_exam_blueprints")?.actual,2);
  console.log(JSON.stringify({event:"authored_enem_day2_seed_form",fixtureDatabase:true,questions:90,blank:90,productionPublications:0}));
  const {rows:graphMaterials}=await pool.query("SELECT e.id FROM editorial_entry e JOIN curriculum_skill s ON s.id=e.skill_id WHERE s.code='ENEM-MT-20' AND e.kind IN('lesson','open_question')");
  assert.equal(graphMaterials.length,6);
  for(const material of graphMaterials){await editorialAction(pool,owner,material.id,1,"submit");await editorialAction(pool,reviewer,material.id,1,"publish");}
  const {rows:graphItems}=await pool.query("SELECT id FROM diagnostic_item WHERE family LIKE 'enem-graph-%'");
  assert.equal(graphItems.length,38);
  for(const item of graphItems)await publishDiagnosticItem(pool,reviewer,item.id);
  const graphAudit=(await contentAudit(pool)).perSkill.find(s=>s.code==="ENEM-MT-20")!;
  assert.equal(graphAudit.lessons,2);assert.equal(graphAudit.questionPools.independent_reasoning,4);assert.deepEqual(graphAudit.deficits,[]);
  console.log(JSON.stringify({event:"enem_graph_pool_validation",fixtureDatabase:true,questions:38,lessons:2,independentWritten:4,deficits:graphAudit.deficits,productionPublications:0}));
  const {rows:modelMaterials}=await pool.query("SELECT e.id FROM editorial_entry e JOIN curriculum_skill s ON s.id=e.skill_id WHERE s.code='ENEM-MT-21' AND e.kind IN('lesson','open_question')");
  assert.equal(modelMaterials.length,6);
  for(const material of modelMaterials){await editorialAction(pool,owner,material.id,1,"submit");await editorialAction(pool,reviewer,material.id,1,"publish");}
  const {rows:modelItems}=await pool.query("SELECT id FROM diagnostic_item WHERE family LIKE 'enem-model-%'");
  assert.equal(modelItems.length,38);
  for(const item of modelItems)await publishDiagnosticItem(pool,reviewer,item.id);
  const modelAudit=(await contentAudit(pool)).perSkill.find(s=>s.code==="ENEM-MT-21")!;
  assert.equal(modelAudit.lessons,2);assert.equal(modelAudit.questionPools.independent_reasoning,4);assert.deepEqual(modelAudit.deficits,[]);
  console.log(JSON.stringify({event:"enem_modeling_pool_validation",fixtureDatabase:true,questions:38,lessons:2,independentWritten:4,deficits:modelAudit.deficits,productionPublications:0}));
  // Exercise all three actual authored written sessions only in the disposable database.
  const {rows:[secondPhase]}=await pool.query("SELECT id FROM curriculum_matrix WHERE objective='ITA' AND edition='2027' AND phase='Segunda fase'");
  await matrixAction(pool,owner,secondPhase.id,"submit");await matrixAction(pool,reviewer,secondPhase.id,"publish");
  const {rows:porMaterials}=await pool.query("SELECT e.id FROM editorial_entry e JOIN curriculum_skill s ON s.id=e.skill_id WHERE (s.code LIKE 'ITA-POR-%' OR s.code LIKE 'ITA-RED-%') AND e.assessment_purpose<>'institutional_written'");
  assert.equal(porMaterials.length,27);
  for(const material of porMaterials){await editorialAction(pool,owner,material.id,1,"submit");await editorialAction(pool,reviewer,material.id,1,"publish");}
  const porCoverage=(await contentAudit(pool)).perSkill.filter(s=>s.code.startsWith("ITA-POR-")||s.code.startsWith("ITA-RED-"));
  assert.equal(porCoverage.length,9);assert.ok(porCoverage.every(s=>s.lessons===1&&s.questionPools.independent_reasoning===2));
  const {rows:operationalPortuguese}=await pool.query("SELECT id FROM diagnostic_item WHERE family LIKE 'por-operational-%' OR family LIKE 'red-operational-%'");
  assert.equal(operationalPortuguese.length,342);
  for(const item of operationalPortuguese)await publishDiagnosticItem(pool,reviewer,item.id);
  const operationalAudit=await contentAudit(pool);
  const completedPortuguese=operationalAudit.perSkill.filter(s=>s.code.startsWith("ITA-POR-")||s.code.startsWith("ITA-RED-"));
  assert.equal(completedPortuguese.length,9);
  assert.ok(completedPortuguese.every(s=>s.lessons===1&&s.deficits.length===0&&s.questionPools.independent_reasoning===2&&s.questionPools.diagnostic===3&&s.questionPools.practice===8&&s.questionPools.module_check===8&&s.questionPools.proficiency===8&&s.questionPools.retention===8));
  const selector=await pool.connect();
  try{
   await selector.query("BEGIN");
   const reserved=new Set<string>();
   for(const kind of ["practice","module_check","proficiency","retention"] as const){
    const form=await selectAssessmentItems(selector,student.id,kind,completedPortuguese.map(s=>s.id));
    assert.equal(form.length,72);
    for(const item of form){assert.ok(!reserved.has(item.family));reserved.add(item.family);}
   }
   assert.equal(reserved.size,288);
   await selector.query("ROLLBACK");
  }finally{selector.release();}
  assert.equal(operationalAudit.exactDuplicates.length,0);
  assert.equal(operationalAudit.crossPoolGroups.length,0);
  console.log(JSON.stringify({event:"portuguese_operational_pool_validation",fixtureDatabase:true,questions:342,skills:completedPortuguese.map(s=>({code:s.code,pools:s.questionPools,deficits:s.deficits})),productionPublications:0}));
  const {rows:arithMaterials}=await pool.query("SELECT e.id FROM editorial_entry e JOIN curriculum_skill s ON s.id=e.skill_id WHERE s.code='ITA-MAT-01' AND e.assessment_purpose<>'institutional_written'");
  assert.equal(arithMaterials.length,6);
  for(const material of arithMaterials){await editorialAction(pool,owner,material.id,1,"submit");await editorialAction(pool,reviewer,material.id,1,"publish");}
  const {rows:arithItems}=await pool.query("SELECT id FROM diagnostic_item WHERE family LIKE 'ita-arith-%'");
  assert.equal(arithItems.length,38);
  for(const item of arithItems)await publishDiagnosticItem(pool,reviewer,item.id);
  const arithAudit=(await contentAudit(pool)).perSkill.find(s=>s.code==="ITA-MAT-01")!;
  assert.equal(arithAudit.lessons,2);assert.equal(arithAudit.questionPools.independent_reasoning,4);assert.deepEqual(arithAudit.deficits,[]);
  console.log(JSON.stringify({event:"ita_arithmetic_pool_validation",fixtureDatabase:true,questions:38,lessons:2,independentWritten:4,deficits:arithAudit.deficits,productionPublications:0}));
  const {rows:funcMaterials}=await pool.query("SELECT e.id FROM editorial_entry e JOIN curriculum_skill s ON s.id=e.skill_id WHERE s.code='ITA-MAT-03' AND e.kind IN('lesson','open_question') AND e.assessment_purpose<>'institutional_written'");
  assert.equal(funcMaterials.length,6);
  for(const material of funcMaterials){await editorialAction(pool,owner,material.id,1,"submit");await editorialAction(pool,reviewer,material.id,1,"publish");}
  const {rows:funcItems}=await pool.query("SELECT id FROM diagnostic_item WHERE family LIKE 'ita-func-%'");
  assert.equal(funcItems.length,38);
  for(const item of funcItems)await publishDiagnosticItem(pool,reviewer,item.id);
  const funcAudit=(await contentAudit(pool)).perSkill.find(s=>s.code==="ITA-MAT-03")!;
  assert.equal(funcAudit.lessons,2);assert.equal(funcAudit.questionPools.independent_reasoning,4);assert.deepEqual(funcAudit.deficits,[]);
  console.log(JSON.stringify({event:"ita_functions_pool_validation",fixtureDatabase:true,questions:38,lessons:2,independentWritten:4,deficits:funcAudit.deficits,productionPublications:0}));
  const {rows:depMaterials}=await pool.query("SELECT e.id FROM editorial_entry e JOIN curriculum_skill s ON s.id=e.skill_id WHERE s.code='ENEM-MT-15' AND e.kind IN('lesson','open_question')");
  assert.equal(depMaterials.length,6);
  for(const material of depMaterials){await editorialAction(pool,owner,material.id,1,"submit");await editorialAction(pool,reviewer,material.id,1,"publish");}
  const {rows:depItems}=await pool.query("SELECT id FROM diagnostic_item WHERE family LIKE 'enem-dep-%'");
  assert.equal(depItems.length,38);
  for(const item of depItems)await publishDiagnosticItem(pool,reviewer,item.id);
  const depAudit=(await contentAudit(pool)).perSkill.find(s=>s.code==="ENEM-MT-15")!;
  assert.equal(depAudit.lessons,2);assert.equal(depAudit.questionPools.independent_reasoning,4);assert.deepEqual(depAudit.deficits,[]);
  console.log(JSON.stringify({event:"enem_dependence_pool_validation",fixtureDatabase:true,questions:38,lessons:2,independentWritten:4,deficits:depAudit.deficits,productionPublications:0}));
  const {rows:trigMaterials}=await pool.query("SELECT e.id FROM editorial_entry e JOIN curriculum_skill s ON s.id=e.skill_id WHERE s.code='ITA-MAT-04' AND e.kind IN('lesson','open_question') AND e.assessment_purpose<>'institutional_written'");
  assert.equal(trigMaterials.length,6);
  for(const material of trigMaterials){await editorialAction(pool,owner,material.id,1,"submit");await editorialAction(pool,reviewer,material.id,1,"publish");}
  const {rows:trigItems}=await pool.query("SELECT id FROM diagnostic_item WHERE family LIKE 'ita-trig-%'");
  assert.equal(trigItems.length,38);
  for(const item of trigItems)await publishDiagnosticItem(pool,reviewer,item.id);
  const trigAudit=(await contentAudit(pool)).perSkill.find(s=>s.code==="ITA-MAT-04")!;
  assert.equal(trigAudit.lessons,2);assert.equal(trigAudit.questionPools.independent_reasoning,4);assert.deepEqual(trigAudit.deficits,[]);
  console.log(JSON.stringify({event:"ita_trigonometry_pool_validation",fixtureDatabase:true,questions:38,lessons:2,independentWritten:4,deficits:trigAudit.deficits,productionPublications:0}));
  const {rows:polyMaterials}=await pool.query("SELECT e.id FROM editorial_entry e JOIN curriculum_skill s ON s.id=e.skill_id WHERE s.code='ITA-MAT-06' AND e.kind IN('lesson','open_question') AND e.assessment_purpose<>'institutional_written'");
  assert.equal(polyMaterials.length,6);
  for(const material of polyMaterials){await editorialAction(pool,owner,material.id,1,"submit");await editorialAction(pool,reviewer,material.id,1,"publish");}
  const {rows:polyItems}=await pool.query("SELECT id FROM diagnostic_item WHERE family LIKE 'ita-poly-%'");
  assert.equal(polyItems.length,38);
  for(const item of polyItems)await publishDiagnosticItem(pool,reviewer,item.id);
  const polyAudit=(await contentAudit(pool)).perSkill.find(s=>s.code==="ITA-MAT-06")!;
  assert.equal(polyAudit.lessons,2);assert.equal(polyAudit.questionPools.independent_reasoning,4);assert.deepEqual(polyAudit.deficits,[]);
  console.log(JSON.stringify({event:"ita_polynomials_pool_validation",fixtureDatabase:true,questions:38,lessons:2,independentWritten:4,deficits:polyAudit.deficits,productionPublications:0}));
  const {rows:countMaterials}=await pool.query("SELECT e.id FROM editorial_entry e JOIN curriculum_skill s ON s.id=e.skill_id WHERE s.code='ITA-MAT-07' AND e.kind IN('lesson','open_question') AND e.assessment_purpose<>'institutional_written'");
  assert.equal(countMaterials.length,6);
  for(const material of countMaterials){await editorialAction(pool,owner,material.id,1,"submit");await editorialAction(pool,reviewer,material.id,1,"publish");}
  const {rows:countItems}=await pool.query("SELECT id FROM diagnostic_item WHERE family LIKE 'ita-count-%'");
  assert.equal(countItems.length,38);
  for(const item of countItems)await publishDiagnosticItem(pool,reviewer,item.id);
  const countAudit=(await contentAudit(pool)).perSkill.find(s=>s.code==="ITA-MAT-07")!;
  assert.equal(countAudit.lessons,2);assert.equal(countAudit.questionPools.independent_reasoning,4);assert.deepEqual(countAudit.deficits,[]);
  console.log(JSON.stringify({event:"ita_counting_pool_validation",fixtureDatabase:true,questions:38,lessons:2,independentWritten:4,deficits:countAudit.deficits,productionPublications:0}));
  const {rows:seqCxMaterials}=await pool.query("SELECT e.id FROM editorial_entry e JOIN curriculum_skill s ON s.id=e.skill_id WHERE s.code IN('ITA-MAT-02','ITA-MAT-05') AND e.kind IN('lesson','open_question') AND e.assessment_purpose<>'institutional_written'");
  assert.equal(seqCxMaterials.length,12);
  for(const material of seqCxMaterials){await editorialAction(pool,owner,material.id,1,"submit");await editorialAction(pool,reviewer,material.id,1,"publish");}
  const {rows:seqCxItems}=await pool.query("SELECT id FROM diagnostic_item WHERE family LIKE 'ita-seq-%' OR family LIKE 'ita-cx-%'");
  assert.equal(seqCxItems.length,76);
  for(const item of seqCxItems)await publishDiagnosticItem(pool,reviewer,item.id);
  const seqCxAudit=await contentAudit(pool);
  const seqCxSkills=seqCxAudit.perSkill.filter(s=>["ITA-MAT-02","ITA-MAT-05"].includes(s.code));
  assert.equal(seqCxSkills.length,2);
  for(const skill of seqCxSkills){
   assert.equal(skill.lessons,2);assert.equal(skill.questionPools.independent_reasoning,4);
   assert.deepEqual(skill.deficits,[]);
  }
  const seqCxSelector=await pool.connect();
  try{
   await seqCxSelector.query("BEGIN");
   const families=new Set<string>();
   for(const kind of ["practice","module_check","proficiency","retention"] as const){
    const form=await selectAssessmentItems(seqCxSelector,student.id,kind,seqCxSkills.map(s=>s.id));
    assert.equal(form.length,16);
    for(const item of form){assert.ok(!families.has(item.family));families.add(item.family);}
   }
   assert.equal(families.size,64);
   await seqCxSelector.query("ROLLBACK");
  }finally{seqCxSelector.release();}
  assert.equal(seqCxAudit.exactDuplicates.length,0);
  assert.equal(seqCxAudit.crossPoolGroups.length,0);
  console.log(JSON.stringify({event:"ita_sequences_complex_pool_validation",fixtureDatabase:true,questions:76,lessons:4,independentWritten:8,assessmentSlots:64,skills:seqCxSkills.map(s=>({code:s.code,pools:s.questionPools,deficits:s.deficits})),productionPublications:0}));
  const {rows:[grad]}=await pool.query("SELECT id FROM curriculum_matrix WHERE objective='Graduação — MIT 18.01SC'");
  assert.equal(counts.rows.find(r=>r.objective==="Graduação — MIT 18.01SC").skills,13);
  await matrixAction(pool,owner,grad.id,"submit");await matrixAction(pool,reviewer,grad.id,"publish");
  const {rows:gradMaterials}=await pool.query("SELECT e.id FROM editorial_entry e JOIN curriculum_skill s ON s.id=e.skill_id WHERE s.code='MIT1801-CALC-01'");
  assert.equal(gradMaterials.length,7);
  for(const item of gradMaterials){await editorialAction(pool,owner,item.id,1,"submit");await editorialAction(pool,reviewer,item.id,1,"publish");}
  const {rows:gradItems}=await pool.query("SELECT id FROM diagnostic_item WHERE family LIKE 'grad-calc-obj-%'");
  assert.equal(gradItems.length,38);
  for(const item of gradItems)await publishDiagnosticItem(pool,reviewer,item.id);
  const {rows:implicitMaterials}=await pool.query("SELECT e.id FROM editorial_entry e JOIN curriculum_skill s ON s.id=e.skill_id WHERE s.code='MIT1801-CALC-02'");
  assert.equal(implicitMaterials.length,6);
  for(const item of implicitMaterials){await editorialAction(pool,owner,item.id,1,"submit");await editorialAction(pool,reviewer,item.id,1,"publish");}
  const {rows:implicitItems}=await pool.query("SELECT id FROM diagnostic_item WHERE family LIKE 'grad-implicit-obj-%'");
  assert.equal(implicitItems.length,38);
  for(const item of implicitItems)await publishDiagnosticItem(pool,reviewer,item.id);
  const {rows:approximationMaterials}=await pool.query("SELECT e.id FROM editorial_entry e JOIN curriculum_skill s ON s.id=e.skill_id WHERE s.code='MIT1801-CALC-03'");
  assert.equal(approximationMaterials.length,6);
  for(const item of approximationMaterials){await editorialAction(pool,owner,item.id,1,"submit");await editorialAction(pool,reviewer,item.id,1,"publish");}
  const {rows:approximationItems}=await pool.query("SELECT id FROM diagnostic_item WHERE family LIKE 'grad-approx-obj-%'");
  assert.equal(approximationItems.length,38);
  for(const item of approximationItems)await publishDiagnosticItem(pool,reviewer,item.id);
  const {rows:optMaterials}=await pool.query("SELECT e.id FROM editorial_entry e JOIN curriculum_skill s ON s.id=e.skill_id WHERE s.code='MIT1801-CALC-04'");
  assert.equal(optMaterials.length,6);
  for(const item of optMaterials){await editorialAction(pool,owner,item.id,1,"submit");await editorialAction(pool,reviewer,item.id,1,"publish");}
  const {rows:optItems}=await pool.query("SELECT id FROM diagnostic_item WHERE family LIKE 'grad-opt-%'");
  assert.equal(optItems.length,38);
  for(const item of optItems)await publishDiagnosticItem(pool,reviewer,item.id);
  const gradAudit=await contentAudit(pool);
  const gradSkills=gradAudit.perSkill.filter(s=>s.code.startsWith("MIT1801-CALC-"));
  assert.equal(gradSkills.length,13);
  const gradSkill=gradSkills.find(s=>s.code==="MIT1801-CALC-01")!;
  assert.equal(gradSkill.lessons,3);assert.deepEqual(gradSkill.deficits,[]);assert.equal(gradSkill.questionPools.independent_reasoning,4);
  assert.equal(gradSkills.filter(s=>s.deficits.length===0).length,4);
  const approximationSkill=gradSkills.find(s=>s.code==="MIT1801-CALC-03")!;
  assert.equal(approximationSkill.lessons,2);assert.deepEqual(approximationSkill.deficits,[]);
  assert.equal(approximationSkill.questionPools.independent_reasoning,4);
  const implicitSkill=gradSkills.find(s=>s.code==="MIT1801-CALC-02")!;
  assert.equal(implicitSkill.lessons,2);assert.deepEqual(implicitSkill.deficits,[]);
  assert.equal(implicitSkill.questionPools.independent_reasoning,4);
  const optSkill=gradSkills.find(s=>s.code==="MIT1801-CALC-04")!;
  assert.equal(optSkill.lessons,2);assert.deepEqual(optSkill.deficits,[]);assert.equal(optSkill.questionPools.independent_reasoning,4);
  assert.equal(gradAudit.exactDuplicates.length,0);assert.equal(gradAudit.crossPoolGroups.length,0);
  console.log(JSON.stringify({event:"mit1801_candidate_curriculum",fixtureDatabase:true,skills:13,covered:4,questions:168,lessons:9,productionPublications:0}));
  const {rows:[cpnu]}=await pool.query("SELECT id FROM curriculum_matrix WHERE objective='CPNU — Bloco 8'");
  assert.equal(counts.rows.find(r=>r.objective==="CPNU — Bloco 8").skills,49);
  await matrixAction(pool,owner,cpnu.id,"submit");await matrixAction(pool,reviewer,cpnu.id,"publish");
  const {rows:cpnuMaterials}=await pool.query("SELECT e.id FROM editorial_entry e JOIN curriculum_skill s ON s.id=e.skill_id WHERE s.code='CPNU8-MT-01'");
  assert.equal(cpnuMaterials.length,6);
  for(const item of cpnuMaterials){await editorialAction(pool,owner,item.id,1,"submit");await editorialAction(pool,reviewer,item.id,1,"publish");}
  const {rows:cpnuItems}=await pool.query("SELECT id FROM diagnostic_item WHERE family LIKE 'cpnu-num-obj-%'");
  assert.equal(cpnuItems.length,38);
  for(const item of cpnuItems)await publishDiagnosticItem(pool,reviewer,item.id);
  const {rows:measuresMaterials}=await pool.query("SELECT e.id FROM editorial_entry e JOIN curriculum_skill s ON s.id=e.skill_id WHERE s.code='CPNU8-MT-02'");
  assert.equal(measuresMaterials.length,6);
  for(const item of measuresMaterials){await editorialAction(pool,owner,item.id,1,"submit");await editorialAction(pool,reviewer,item.id,1,"publish");}
  const {rows:measuresItems}=await pool.query("SELECT id FROM diagnostic_item WHERE family LIKE 'cpnu-measures-obj-%'");
  assert.equal(measuresItems.length,38);
  for(const item of measuresItems)await publishDiagnosticItem(pool,reviewer,item.id);
  const {rows:proportionsMaterials}=await pool.query("SELECT e.id FROM editorial_entry e JOIN curriculum_skill s ON s.id=e.skill_id WHERE s.code='CPNU8-MT-03'");
  assert.equal(proportionsMaterials.length,6);
  for(const item of proportionsMaterials){await editorialAction(pool,owner,item.id,1,"submit");await editorialAction(pool,reviewer,item.id,1,"publish");}
  const {rows:proportionsItems}=await pool.query("SELECT id FROM diagnostic_item WHERE family LIKE 'cpnu-ratio-obj-%'");
  assert.equal(proportionsItems.length,38);
  for(const item of proportionsItems)await publishDiagnosticItem(pool,reviewer,item.id);
  // Full historical afternoon session, never the entire contest or a real score.
  const {rows:cpnuExamItems}=await pool.query("SELECT id FROM diagnostic_item WHERE family LIKE 'cpnu-tarde-%'");
  assert.equal(cpnuExamItems.length,45);
  for(const item of cpnuExamItems)await publishDiagnosticItem(pool,reviewer,item.id);
  const {rows:[cpnuBlueprint]}=await pool.query("SELECT id FROM exam_blueprint WHERE format_policy='cpnu-2024-bloco8-afternoon'");
  await assert.rejects(pool.query("UPDATE exam_blueprint SET duration_seconds=18000 WHERE id=$1",[cpnuBlueprint.id]),/Institutional format mismatch/);
  await blueprintAction(pool,reviewer,cpnuBlueprint.id,"publish");
  const {rows:[cpnuGoal]}=await pool.query("INSERT INTO student_goal(user_id,matrix_id,target_date) VALUES($1,$2,current_date+30) RETURNING id",[student.id,cpnu.id]);
  await pool.query("INSERT INTO student_goal_skill(goal_id,matrix_id,skill_id) SELECT $1,$2,skill_id FROM curriculum_matrix_skill WHERE matrix_id=$2",[cpnuGoal.id,cpnu.id]);
  const cpnuForm=await startExam(pool,student.id,{goal:cpnuGoal.id,blueprint:cpnuBlueprint.id,request:randomUUID()});
  assert.equal(cpnuForm.items.length,45);assert.ok(cpnuForm.items.every(i=>i.correct_index===null&&i.options.length===5));
  const cpnuDone=await updateExam(pool,student.id,{id:cpnuForm.attempt.id,operation:"submit",revision:cpnuForm.attempt.revision,request:randomUUID()});
  assert.equal(cpnuDone.result?.blank,45);
  assert.equal(cpnuDone.result?.institutional?.complete,true);
  assert.equal(cpnuDone.result?.institutional?.itaIndicativeMean,null);
  assert.deepEqual(cpnuDone.result?.institutional?.sections.map(s=>[s.subject,s.total]),[["Noções de Direito",15],["Matemática",15],["Realidade Brasileira",15]]);
  assert.match(cpnuDone.result?.institutional?.scoring??"",/Não é a nota oficial/);
  assert.equal((await contentAudit(pool)).metrics.find(m=>m.metric==="verified_exam_blueprints")?.actual,3);
  console.log(JSON.stringify({event:"authored_cpnu_afternoon_seed_form",fixtureDatabase:true,questions:45,blank:45,productionPublications:0}));
  const cpnuAudit=await contentAudit(pool);
  const cpnuSkills=cpnuAudit.perSkill.filter(s=>s.code.startsWith("CPNU8-"));
  assert.equal(cpnuSkills.length,49);
  const cpnuSkill=cpnuSkills.find(s=>s.code==="CPNU8-MT-01")!;
  assert.equal(cpnuSkill.lessons,2);assert.deepEqual(cpnuSkill.deficits,[]);assert.equal(cpnuSkill.questionPools.independent_reasoning,4);
  assert.equal(cpnuSkills.filter(s=>s.deficits.length===0).length,3);
  const proportionsSkill=cpnuSkills.find(s=>s.code==="CPNU8-MT-03")!;
  assert.equal(proportionsSkill.lessons,2);assert.deepEqual(proportionsSkill.deficits,[]);
  assert.equal(proportionsSkill.questionPools.independent_reasoning,4);
  const measuresSkill=cpnuSkills.find(s=>s.code==="CPNU8-MT-02")!;
  assert.equal(measuresSkill.lessons,2);assert.deepEqual(measuresSkill.deficits,[]);
  assert.equal(measuresSkill.questionPools.independent_reasoning,4);
  assert.equal(cpnuAudit.exactDuplicates.length,0);assert.equal(cpnuAudit.crossPoolGroups.length,0);
  const cpnuPublic=await matrixStudentCoverage(pool,cpnu.id);
  assert.deepEqual(cpnuPublic.coverage,{total:49,withMinimum:3,verifiedMatrix:true});
  assert.equal(cpnuPublic.skills.filter(s=>s.coverage.minimumAvailable).length,3);
  assert.ok(cpnuPublic.skills.filter(s=>!s.coverage.minimumAvailable).every(s=>s.coverage.deficits.includes("lesson")));
  const {rows:[draftMatrix]}=await pool.query("SELECT id FROM curriculum_matrix WHERE edition='2027 — Anexo D a verificar' LIMIT 1");
  assert.deepEqual((await matrixStudentCoverage(pool,draftMatrix.id)).skills,[]);
  console.log(JSON.stringify({event:"cpnu8_candidate_curriculum",fixtureDatabase:true,skills:49,covered:3,questions:187,lessons:6,productionPublications:0}));
  const {rows:[fuvest]}=await pool.query("SELECT id FROM curriculum_matrix WHERE objective='FUVEST'");
  const {rows:[fuvestBlueprint]}=await pool.query("SELECT id FROM exam_blueprint WHERE format_policy='fuvest-2027-phase1-atlas'");
  await assert.rejects(pool.query("UPDATE exam_blueprint SET duration_seconds=14400 WHERE id=$1",[fuvestBlueprint.id]),/Institutional format mismatch/);
  await assert.rejects(pool.query("UPDATE exam_blueprint SET option_count=4 WHERE id=$1",[fuvestBlueprint.id]),/Institutional format mismatch/);
  await matrixAction(pool,owner,fuvest.id,"submit");await matrixAction(pool,reviewer,fuvest.id,"publish");
  await assert.rejects(blueprintAction(pool,reviewer,fuvestBlueprint.id,"publish"));
  const {rows:fuvestItems}=await pool.query("SELECT id FROM diagnostic_item WHERE family LIKE 'fuvest-phase1-%'");
  assert.equal(fuvestItems.length,80);
  for(const item of fuvestItems)await publishDiagnosticItem(pool,reviewer,item.id);
  await blueprintAction(pool,reviewer,fuvestBlueprint.id,"publish");
  const {rows:[fuvestGoal]}=await pool.query("INSERT INTO student_goal(user_id,matrix_id,target_date) VALUES($1,$2,current_date+30) RETURNING id",[student.id,fuvest.id]);
  await pool.query("INSERT INTO student_goal_skill(goal_id,matrix_id,skill_id) SELECT $1,$2,skill_id FROM curriculum_matrix_skill WHERE matrix_id=$2",[fuvestGoal.id,fuvest.id]);
  const fuvestForm=await startExam(pool,student.id,{goal:fuvestGoal.id,blueprint:fuvestBlueprint.id,request:randomUUID()});
  assert.equal(fuvestForm.items.length,80);assert.ok(fuvestForm.items.every(i=>i.correct_index===null&&i.options.length===5));
  const fuvestDone=await updateExam(pool,student.id,{id:fuvestForm.attempt.id,operation:"submit",revision:fuvestForm.attempt.revision,request:randomUUID()});
  assert.equal(fuvestDone.result?.blank,80);assert.equal(fuvestDone.result?.institutional?.complete,true);
  assert.equal(fuvestDone.result?.institutional?.sections.length,12);assert.equal(fuvestDone.result?.institutional?.itaIndicativeMean,null);
  assert.match(fuvestDone.result?.institutional?.scoring??"",/não quotas oficiais/);
  assert.deepEqual((await matrixStudentCoverage(pool,fuvest.id)).coverage,{total:81,withMinimum:0,verifiedMatrix:true});
  console.log(JSON.stringify({event:"authored_fuvest_phase1_seed_form",fixtureDatabase:true,questions:80,blank:80,sections:12,productionPublications:0}));
  const {rows:writtenItems}=await pool.query("SELECT id FROM editorial_entry WHERE assessment_purpose='institutional_written'");
  for(const item of writtenItems){await editorialAction(pool,owner,item.id,1,"submit");await editorialAction(pool,reviewer,item.id,1,"publish");}
  const {rows:[writtenGoal]}=await pool.query("INSERT INTO student_goal(user_id,matrix_id,target_date) VALUES($1,$2,current_date+30) RETURNING id",[student.id,secondPhase.id]);
  await pool.query("INSERT INTO student_goal_skill(goal_id,matrix_id,skill_id) SELECT $1,$2,skill_id FROM curriculum_matrix_skill WHERE matrix_id=$2",[writtenGoal.id,secondPhase.id]);
  const {rows:writtenForms}=await pool.query("SELECT id,subject FROM written_exam_blueprint WHERE subject<>'Língua Portuguesa' ORDER BY subject");
  assert.equal(writtenForms.length,4);
  const {rows:mixedItems}=await pool.query("SELECT id FROM diagnostic_item WHERE family LIKE 'ita-mixed-2027-%'");
  assert.equal(mixedItems.length,15);
  assert.deepEqual((await pool.query("SELECT correct_index,count(*)::int n FROM diagnostic_item WHERE family LIKE 'ita-mixed-2027-%' GROUP BY correct_index ORDER BY correct_index")).rows.map(r=>r.n),[3,3,3,3,3]);
  for(const i of mixedItems)await publishDiagnosticItem(pool,reviewer,i.id);
  for(const b of writtenForms){
   await writtenBlueprintAction(pool,reviewer,b.id,"publish");
   const started=await startWrittenExam(pool,student.id,{goal:writtenGoal.id,blueprint:b.id,request:randomUUID()},()=>new Date());
   assert.equal(started.items.length,b.subject==="Português"?16:10);assert.ok(started.items.every(i=>i.prompt&&(!("kind" in i)||i.kind!=="objective"?i.feedback===null&&i.score===null:i.correct_index===null)));
   const done=await updateWrittenExam(pool,student.id,{id:started.attempt.id,operation:"submit",revision:started.attempt.revision,request:randomUUID()},()=>new Date());
   assert.equal(done.result?.blank,b.subject==="Português"?16:10);assert.equal(done.result?.score,0);
  }
  const aggregate=(await writtenCatalog(pool,student.id,writtenGoal.id,new Date())).phaseSummary!;
  assert.equal(aggregate.secondComplete,true);assert.equal(aggregate.firstPhaseMean,0);
  assert.equal(aggregate.indicativeOverall,0);assert.equal(aggregate.attempts.length,4);
  assert.equal(aggregate.portugueseThreshold,false);
  const writtenAudit=await contentAudit(pool);
  assert.equal(writtenAudit.metrics.find(m=>m.metric==="verified_ita_written_sessions")?.actual,3);
  assert.equal(writtenAudit.metrics.find(m=>m.metric==="verified_ita_mixed_sessions")?.actual,1);
  assert.equal(writtenAudit.metrics.find(m=>m.metric==="verified_exam_blueprints")?.actual,4);
  await writtenBlueprintAction(pool,reviewer,writtenForms[0].id,"retire");
  assert.equal((await contentAudit(pool)).metrics.find(m=>m.metric==="verified_ita_written_sessions")?.actual,2);
  console.log(JSON.stringify({event:"authored_ita_written_seed_forms",fixtureDatabase:true,sessions:4,questions:46,productionPublications:0,verifiedBeforeRetire:3,verifiedAfterRetire:2}));
  const {rows:[cpnuMorning]}=await pool.query("SELECT id FROM written_exam_blueprint WHERE subject='Língua Portuguesa'");
  await assert.rejects(writtenBlueprintAction(pool,reviewer,cpnuMorning.id,"publish"),/WRITTEN_POOL_UNAVAILABLE/);
  const {rows:cpnuMorningItems}=await pool.query("SELECT id FROM diagnostic_item WHERE family LIKE 'cpnu8-2024-morning-%'");
  assert.equal(cpnuMorningItems.length,15);
  assert.deepEqual((await pool.query("SELECT correct_index,count(*)::int n FROM diagnostic_item WHERE family LIKE 'cpnu8-2024-morning-%' GROUP BY correct_index ORDER BY correct_index")).rows.map(r=>r.n),[3,3,3,3,3]);
  for(const item of cpnuMorningItems)await publishDiagnosticItem(pool,reviewer,item.id);
  await assert.rejects(writtenBlueprintAction(pool,owner,cpnuMorning.id,"publish"));
  await writtenBlueprintAction(pool,reviewer,cpnuMorning.id,"publish");
  await assert.rejects(startWrittenExam(pool,student.id,{goal:writtenGoal.id,blueprint:cpnuMorning.id,request:randomUUID()},new Date()),/WRITTEN_BLUEPRINT_UNAVAILABLE/);
  const now=new Date();
  const morning=await startWrittenExam(pool,student.id,{goal:cpnuGoal.id,blueprint:cpnuMorning.id,request:randomUUID()},now);
  assert.equal(morning.attempt.remainingSeconds,9000);
  assert.equal(morning.items.length,16);
  assert.equal(morning.result,null);
  assert.ok(morning.items.slice(0,15).every(i=>i.correct_index===null&&i.options.length===5));
  assert.equal(morning.items[15].solution,null);
  const updated=await updateWrittenExam(pool,student.id,{id:morning.attempt.id,operation:"save",position:1,answer:"Texto de teste apresenta uma tese e explica os critérios de acesso.",revision:morning.attempt.revision,request:randomUUID()},now);
  const finished=await updateWrittenExam(pool,student.id,{id:morning.attempt.id,operation:"submit",revision:updated.attempt.revision,request:randomUUID()},now);
  assert.equal(finished.result?.complete,false);
  assert.ok(finished.result&&"essayScore" in finished.result);assert.equal(finished.result.essayScore,null);
  assert.equal(finished.result?.blank,15);
  const {rows:[{entry_id:essayId}]}=await pool.query("SELECT entry_id FROM written_exam_response WHERE attempt_id=$1 AND position=1",[morning.attempt.id]);
  const {rows:criteria}=await pool.query("SELECT position FROM editorial_block WHERE kind='rubric' AND entry_id=$1 AND revision=1",[essayId]);
  const marks={marks:criteria.map(r=>({criterion:r.position,score:16,rationale:"A justificativa de teste aponta um trecho válido do texto.",start:0,end:20}))};
  await gradeWrittenExam(pool,reviewer,{id:morning.attempt.id,position:1,marks});
  const {rows:[otherReviewer]}=await pool.query("INSERT INTO atlas_user(email,password_hash,verified_at,role) VALUES('second-reviewer@example.test','fixture-only',now(),'reviewer') RETURNING id,role");
  await gradeWrittenExam(pool,otherReviewer,{id:morning.attempt.id,position:1,marks});
  const reviewed=await updateWrittenExam(pool,student.id,{id:morning.attempt.id,operation:"submit",revision:updated.attempt.revision,request:randomUUID()},now);
  assert.equal(reviewed.result?.complete,true);
  assert.ok(reviewed.result&&"essayScore" in reviewed.result);assert.equal(reviewed.result.essayScore,80);
  assert.equal(reviewed.result?.score,null);
  assert.equal((await pool.query("SELECT context,score::float8 score FROM learning_evidence_event WHERE source_key=$1",["written-exam:"+morning.attempt.id+":1"])).rows[0].score,0.8);
  console.log(JSON.stringify({event:"authored_cpnu_morning_seed_form",fixtureDatabase:true,questions:15,essay:1,seconds:9000,productionPublications:0}));
  for(const historical of await historicalList(pool,reviewer,true))await historicalAction(pool,reviewer,historical.id,"publish");
  assert.equal((await historicalList(pool,{...student,role:"student"})).length,3);
  assert.equal((await contentAudit(pool)).historicalLinked,3);
  assert.equal((await contentAudit(pool)).metrics.find(m=>m.metric==="authorized_historical_exams")?.actual,0);
  // Exercise selection from the new candidate pools only in this fixture.
  const newEnemSkills = ["ENEM-MT-18","ENEM-MT-22","ENEM-MT-23","ENEM-MT-24","ENEM-MT-25","ENEM-MT-26","ENEM-MT-29","ENEM-MT-30"];
  const {rows: skillsForSelection} = await pool.query("SELECT id FROM curriculum_skill WHERE code=ANY($1::text[])",[newEnemSkills]);
  assert.equal(skillsForSelection.length,8);
  const skillIds = skillsForSelection.map(s=>s.id);
  const {rows: newItems} = await pool.query(
   "SELECT id FROM diagnostic_item WHERE skill_id=ANY($1::uuid[]) AND family LIKE ANY($2::text[])",
   [skillIds,["enem-vardec-obj-%","enem-algarg-obj-%","enem-geodec-obj-%","enem-datainf-obj-%","enem-tabprob-obj-%","enem-dataarg-obj-%","enem-statarg-obj-%","enem-statdec-obj-%"]]
  );
  assert.equal(newItems.length,280);
  for(const item of newItems) await publishDiagnosticItem(pool,reviewer,item.id);
  const client = await pool.connect();
  try {
   const families = new Set<string>();
   for(const kind of ["practice","module_check","proficiency","retention"] as const){
    const selected = await selectAssessmentItems(client,student.id,kind,skillIds);
    assert.equal(selected.length,64);
    for(const item of selected){
     assert.ok(!families.has(item.family));
     families.add(item.family);
    }
   }
   assert.equal(families.size,256);
   await assert.rejects(selectAssessmentItems(client,student.id,"proficiency",skillIds,[...families]),/INSUFFICIENT_UNSEEN_ITEMS/);
  } finally {
   client.release();
  }
  console.log(JSON.stringify({event:"enem_new_candidate_selector_validation",fixtureDatabase:true,skills:newEnemSkills,distinctSlots:256,productionPublications:0}));
  const {rows:[ime]}=await pool.query("SELECT id FROM curriculum_matrix WHERE objective='IME — CFG/Ativa'");
  const {rows:[imeBlueprint]}=await pool.query("SELECT id FROM exam_blueprint WHERE format_policy='ime-cfg-ativa-2026-2027-phase1-atlas'");
  await assert.rejects(pool.query("UPDATE exam_blueprint SET duration_seconds=14400 WHERE id=$1",[imeBlueprint.id]),/Institutional format mismatch/);
  await matrixAction(pool,owner,ime.id,"submit");await matrixAction(pool,reviewer,ime.id,"publish");
  await assert.rejects(blueprintAction(pool,reviewer,imeBlueprint.id,"publish"));
  const {rows:imeItems}=await pool.query("SELECT id FROM diagnostic_item WHERE family LIKE 'ime-phase1-%'");
  assert.equal(imeItems.length,40);
  assert.deepEqual((await pool.query("SELECT count(*)::int n FROM diagnostic_item WHERE family LIKE 'ime-phase1-%' GROUP BY correct_index ORDER BY correct_index")).rows.map(r=>r.n),[8,8,8,8,8]);
  for(const item of imeItems)await publishDiagnosticItem(pool,reviewer,item.id);
  await blueprintAction(pool,reviewer,imeBlueprint.id,"publish");
  const {rows:[imeGoal]}=await pool.query("INSERT INTO student_goal(user_id,matrix_id,target_date) VALUES($1,$2,current_date+30) RETURNING id",[student.id,ime.id]);
  await pool.query("INSERT INTO student_goal_skill(goal_id,matrix_id,skill_id) SELECT $1,$2,skill_id FROM curriculum_matrix_skill WHERE matrix_id=$2",[imeGoal.id,ime.id]);
  const imeForm=await startExam(pool,student.id,{goal:imeGoal.id,blueprint:imeBlueprint.id,request:randomUUID()});
  assert.equal(imeForm.items.length,40);assert.ok(imeForm.items.every(i=>i.correct_index===null&&i.options.length===5));
  const imeDone=await updateExam(pool,student.id,{id:imeForm.attempt.id,operation:"submit",revision:imeForm.attempt.revision,request:randomUUID()});
  assert.equal(imeDone.result?.blank,40);assert.equal(imeDone.result?.institutional?.complete,true);
  assert.deepEqual(imeDone.result?.institutional?.sections.map(s=>[s.subject,s.total]),[["Matemática",15],["Física",15],["Química",10]]);
  assert.equal(imeDone.result?.institutional?.itaIndicativeMean,null);
  console.log(JSON.stringify({event:"authored_ime_phase1_seed_form",fixtureDatabase:true,questions:40,blank:40,productionPublications:0}));
  const {rows:formatRegistry}=await pool.query("SELECT * FROM exam_objective_format ORDER BY policy");
  assert.deepEqual(Object.fromEntries(formatRegistry.map(f=>[f.policy,[f.objective,f.edition,f.phase,f.duration_seconds,f.option_count,f.source_url,f.sections]])),
   Object.fromEntries(Object.entries(institutionalObjectiveFormats).map(([k,f])=>[k,[f.objective,f.edition,f.phase,f.seconds,f.optionCount,f.source,f.sections]])));
  const {rows:[unicamp]}=await pool.query("SELECT id FROM curriculum_matrix WHERE objective='Unicamp'");
  const {rows:[unicampBlueprint]}=await pool.query("SELECT id FROM exam_blueprint WHERE format_policy='unicamp-2027-phase1-atlas'");
  const {rows:unicampItems}=await pool.query("SELECT id FROM diagnostic_item WHERE family LIKE 'unicamp-phase1-%'");
  assert.equal(unicampItems.length,72);
  assert.deepEqual((await pool.query("SELECT correct_index,count(*)::int n FROM diagnostic_item WHERE family LIKE 'unicamp-phase1-%' GROUP BY correct_index ORDER BY correct_index")).rows.map(r=>r.n),[18,18,18,18]);
  await matrixAction(pool,owner,unicamp.id,"submit");
  await matrixAction(pool,reviewer,unicamp.id,"publish");
  await assert.rejects(pool.query("UPDATE exam_blueprint SET option_count=5 WHERE id=$1",[unicampBlueprint.id]),/Institutional format mismatch/);
  await assert.rejects(blueprintAction(pool,reviewer,unicampBlueprint.id,"publish"),/EXAM_QUOTA_UNAVAILABLE/);
  for(const item of unicampItems)await publishDiagnosticItem(pool,reviewer,item.id);
  await blueprintAction(pool,reviewer,unicampBlueprint.id,"publish");
  const {rows:[unicampGoal]}=await pool.query("INSERT INTO student_goal(user_id,matrix_id,target_date) VALUES($1,$2,current_date+30) RETURNING id",[student.id,unicamp.id]);
  await pool.query("INSERT INTO student_goal_skill(goal_id,matrix_id,skill_id) SELECT $1,$2,skill_id FROM curriculum_matrix_skill WHERE matrix_id=$2",[unicampGoal.id,unicamp.id]);
  const unicampForm=await startExam(pool,student.id,{goal:unicampGoal.id,blueprint:unicampBlueprint.id,request:randomUUID()});
  assert.equal(unicampForm.items.length,72);
  assert.ok(unicampForm.items.every(i=>i.correct_index===null&&i.options.length===4));
  const unicampDone=await updateExam(pool,student.id,{id:unicampForm.attempt.id,operation:"submit",revision:unicampForm.attempt.revision,request:randomUUID()});
  assert.equal(unicampDone.result?.blank,72);
  assert.equal(unicampDone.result?.institutional?.complete,true);
  assert.deepEqual(unicampDone.result?.institutional?.sections.map(s=>[s.subject,s.total]),Object.entries(institutionalObjectiveFormats["unicamp-2027-phase1-atlas"].sections));
  assert.equal((await contentAudit(pool)).metrics.find(m=>m.metric==="verified_exam_blueprints")?.actual,6);
  console.log(JSON.stringify({event:"authored_unicamp_phase1_seed_form",fixtureDatabase:true,questions:72,blank:72,productionPublications:0}));
  // Two different labels for identical questions cannot satisfy separate slots.
  const {rows:[removed,duplicated]}=await pool.query("SELECT * FROM diagnostic_item WHERE family LIKE 'unicamp-phase1-%' ORDER BY family LIMIT 2");
  await retireDiagnosticItem(pool,reviewer,removed.id,"Retirar questão para verificar a cobertura da forma.");
  const duplicate=await draftDiagnosticItem(pool,owner,{
   skill:removed.skill_id,purpose:"simulation",family:"unicamp-repeated-prompt",prompt:duplicated.prompt,
   options:duplicated.options,correct:duplicated.correct_index,difficulty:removed.difficulty,seconds:removed.expected_seconds,
   source:duplicated.source_url,rights:duplicated.rights,solution:duplicated.solution,
  });
  await publishDiagnosticItem(pool,reviewer,duplicate.id);
  assert.equal((await contentAudit(pool)).metrics.find(m=>m.metric==="verified_exam_blueprints")?.actual,5);
  await retireDiagnosticItem(pool,reviewer,duplicate.id,"Remover a duplicata inserida na verificação do acervo.");
  assert.equal((await readExam(pool,student.id,unicampForm.attempt.id)).result?.blank,72);
  await matrixAction(pool,owner,unicamp.id,"retire");
  assert.equal((await examCatalog(pool,student.id,unicampGoal.id)).blueprints.length,0);
  assert.equal((await examCatalog(pool,student.id,unicampGoal.id)).history[0].id,unicampForm.attempt.id);
  await assert.rejects(startExam(pool,student.id,{goal:unicampGoal.id,blueprint:unicampBlueprint.id,request:randomUUID()}),/BLUEPRINT_OUTSIDE_GOAL_OR_UNAVAILABLE/);

  // Verify the whole mathematics scope through the published selector policy,
  // using independent test roles and a disposable database only.
  const {rows:enemDrafts}=await pool.query(`SELECT d.id FROM diagnostic_item d JOIN curriculum_skill s ON s.id=d.skill_id
   WHERE (s.code LIKE 'ENEM-MT-%' OR s.code=ANY($1)) AND d.published_at IS NULL AND d.purpose IN('diagnostic','practice','module_check','proficiency','retention')`,[natureCodes]);
  for(const item of enemDrafts)await publishDiagnosticItem(pool,reviewer,item.id);
  const {rows:enemEntries}=await pool.query(`SELECT e.id,r.revision FROM editorial_entry e JOIN curriculum_skill s ON s.id=e.skill_id
   JOIN editorial_revision r ON r.entry_id=e.id AND r.state='draft'
   WHERE (s.code LIKE 'ENEM-MT-%' OR s.code=ANY($1)) AND (e.kind='lesson' OR e.assessment_purpose='independent_reasoning')`,[natureCodes]);
  for(const item of enemEntries){
   await editorialAction(pool,owner,item.id,item.revision,"submit");
   await editorialAction(pool,reviewer,item.id,item.revision,"publish");
  }
  const mathPublished=await matrixStudentCoverage(pool,enem.id);
  const mathSkills=mathPublished.skills.filter(s=>s.subject==="Matemática");
  assert.equal(mathSkills.length,30);
  const coveredNature=mathPublished.skills.filter(s=>s.subject==="Ciências da Natureza"&&s.coverage.minimumAvailable);
  assert.equal(coveredNature.length,natureCodes.length);
  console.log(JSON.stringify({event:"enem_natureza_scope",fixtureDatabase:true,skills:natureCodes,minimumAvailable:coveredNature.length,productionPublications:0}));
  assert.deepEqual(mathSkills.filter(s=>!s.coverage.minimumAvailable).map(s=>[s.title,s.coverage.deficits]),[]);
  const postReview=(await draftCoverage(pool)).matrices.find(m=>m.id===enem.id)!;
  assert.equal(postReview.skills.find(s=>s.code==="ENEM-MT-14")?.editorialWork,null);
  console.log(JSON.stringify({event:"enem_mathematics_scope",fixtureDatabase:true,skills:mathSkills.length,minimumAvailable:mathSkills.length,productionPublications:0}));
  for(const material of probabilityMaterials)await editorialAction(pool,owner,material.id,1,"retire");
  const retiredCoverage=(await contentAudit(pool)).perSkill.find(s=>s.code==="ENEM-MT-28")!;
  assert.equal(retiredCoverage.questionPools.independent_reasoning,0);
  assert.ok(retiredCoverage.deficits.includes("independent_reasoning"));
  const before=await contentAudit(pool);
  const portable=await contentAudit(pool,{includeManifest:true});
  assert.equal(portable.snapshotSha256,before.snapshotSha256);
  assert.equal(before.manifest,undefined);
  assert.ok(portable.manifest);
  assert.ok(portable.manifest.objectiveForms.some(b=>b.id===imeBlueprint.id));
  assert.equal(portable.manifest.historical.length,3);
  const serialized=JSON.stringify(portable.manifest);
  for(const key of ["correct_index","prompt","answer","solution","body","rubric","author_id","reviewer_id","user_id","answer_key_url"]){
   assert.ok(!serialized.includes('"'+key+'":'),"unexpected field in manifest: "+key);
  }
  assert.equal(before.releaseApproved,false);assert.equal(before.eligibleForReview,false);
  // The fixture now crosses the numerical targets for questions and lessons.
  // Release still requires curricular coverage and independently reviewed formats.
  assert.ok(before.metrics.find(m=>m.metric==="question_groups_after_exact_dedupe")?.minimumReached);
  assert.ok(before.metrics.find(m=>m.metric==="reviewed_lesson_candidates")?.minimumReached);
  assert.ok(!before.blockers.includes("MINIMUM:reviewed_lesson_candidates"));
  assert.ok(before.metrics.find(m=>m.metric==="higher_education_questions_verified")?.minimumReached);
  assert.ok(before.metrics.find(m=>m.metric==="civil_service_questions_verified")?.minimumReached);
  assert.ok(before.blockers.includes("MINIMUM:verified_exam_blueprints"));
  const releaseRequest={snapshot:before.snapshotSha256,decision:"approve",rationale:"Teste exclusivamente de engenharia; não é aprovação editorial de produção.",confirmed:true};
  assert.equal((await contentAudit(pool)).snapshotSha256,before.snapshotSha256);
  await assert.rejects(reviewContentRelease(pool,owner,releaseRequest));
  await assert.rejects(reviewContentRelease(pool,reviewer,releaseRequest),/CORPUS_GATE_INCOMPLETE/);
  await assert.rejects(reviewContentRelease(pool,reviewer,{...releaseRequest,snapshot:"a".repeat(64)}),/CORPUS_SNAPSHOT_CHANGED/);
  assert.equal((await pool.query("SELECT count(*)::int n FROM content_release_review")).rows[0].n,0);
  // Retiring the real draft form changes the corpus fingerprint, even though
  // the recorded attempt remains intact. No old attestation can carry over.
  await blueprintAction(pool,reviewer,blueprint.id,"retire");
  assert.notEqual((await contentAudit(pool)).snapshotSha256,before.snapshotSha256);
  console.log(JSON.stringify({event:"corpus_gate_incomplete",blocked:true,staleDigestRejected:true,approvalRows:0}));
  console.log(JSON.stringify({event:"authored_ita_seed_form",fixtureDatabase:true,questions:48,blank:48,productionPublications:0}));
  console.log(JSON.stringify({event:'seed_draft_validation',matrixCounts:counts.rows,seedPublications:0,replay:0}));
 } finally {
  await pool?.end();
  try{await admin.query('DROP DATABASE IF EXISTS '+database);}finally{await admin.end();}
 }
});
