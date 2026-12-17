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
  assert.deepEqual(first,{created:3,matrices:3,publishedBySeed:0});
  const counts=await pool.query(`SELECT m.objective,m.phase,count(ms.skill_id)::int AS skills FROM curriculum_matrix m JOIN curriculum_matrix_skill ms ON ms.matrix_id=m.id GROUP BY m.id ORDER BY m.phase`);
  assert.equal(counts.rows.length,3);
  assert.equal(counts.rows.find(r=>r.objective==='ENEM').skills,120);
  assert.equal(counts.rows.find(r=>r.phase==='Primeira fase').skills,49);
  assert.equal(counts.rows.find(r=>r.phase==='Segunda fase').skills,55);
  assert.equal((await pool.query("SELECT count(*)::int AS count FROM curriculum_matrix WHERE published_at IS NOT NULL")).rows[0].count,0);
  assert.equal((await pool.query("SELECT count(*)::int AS count FROM curriculum_matrix_editorial WHERE state='draft'")).rows[0].count,3);
  assert.equal((await pool.query(`SELECT count(*)::int AS count FROM curriculum_matrix_skill ms JOIN curriculum_matrix m ON m.id=ms.matrix_id JOIN curriculum_skill s ON s.id=ms.skill_id WHERE (m.objective='ITA' AND s.subject='Biologia') OR (m.objective='ENEM' AND s.subject='Computação')`)).rows[0].count,0);
  assert.equal((await pool.query('SELECT count(*)::int AS count FROM curriculum_skill')).rows[0].count,new Set(seedMatrices.flatMap(m=>m.skills.map(s=>s.code))).size);
  const replay=await seedCurriculum(pool,author);
  assert.deepEqual(replay,{created:0,matrices:3,publishedBySeed:0});
  assert.deepEqual((await pool.query(`SELECT m.objective,m.phase,count(ms.skill_id)::int AS skills FROM curriculum_matrix m JOIN curriculum_matrix_skill ms ON ms.matrix_id=m.id GROUP BY m.id ORDER BY m.phase`)).rows,counts.rows);
  assert.deepEqual(await seedContent(pool,author),{created:27,materials:27,publishedBySeed:0});
  assert.deepEqual(await seedContent(pool,author),{created:0,materials:27,publishedBySeed:0});
  assert.equal((await pool.query("SELECT count(*)::int n FROM editorial_revision WHERE state='published'")).rows[0].n,0);
  assert.deepEqual((await pool.query("SELECT kind,count(*)::int n FROM editorial_entry GROUP BY kind ORDER BY kind")).rows,[{kind:"lesson",n:3},{kind:"open_question",n:21},{kind:"resource",n:3}]);
  assert.deepEqual(await seedFlashcards(pool,author),{created:30,cards:30,publishedBySeed:0});
  assert.deepEqual(await seedFlashcards(pool,author),{created:0,cards:30,publishedBySeed:0});
  assert.equal((await pool.query("SELECT count(*)::int n FROM flashcard WHERE published_at IS NOT NULL")).rows[0].n,0);
  assert.equal((await pool.query("SELECT count(*)::int n FROM editorial_entry WHERE assessment_purpose='independent_reasoning'")).rows[0].n,12);
  assert.deepEqual(await seedObjectives(pool,author),{created:114,items:114,publishedBySeed:0});
  assert.deepEqual(await seedObjectives(pool,author),{created:0,items:114,publishedBySeed:0});
  assert.equal((await pool.query("SELECT count(*)::int n FROM diagnostic_item WHERE published_at IS NOT NULL")).rows[0].n,0);
  const objectiveCounts=await pool.query("SELECT s.code,i.purpose,count(*)::int n,count(DISTINCT i.family)::int families FROM diagnostic_item i JOIN curriculum_skill s ON s.id=i.skill_id GROUP BY s.code,i.purpose ORDER BY s.code,i.purpose");
  assert.equal(objectiveCounts.rowCount,18);
  for(const row of objectiveCounts.rows){assert.equal(row.n,["simulation","diagnostic"].includes(row.purpose)?3:8);assert.equal(row.families,row.n);}
  const rubrics=await pool.query("SELECT b.entry_id,sum(b.points)::int total FROM editorial_block b WHERE b.kind='rubric' GROUP BY b.entry_id");
  assert.equal(rubrics.rowCount,21);assert.ok(rubrics.rows.every(r=>r.total===100));
  console.log(JSON.stringify({event:'seed_draft_validation',matrixCounts:counts.rows,publications:0,replay:0}));
 } finally {
  await pool?.end();
  try{await admin.query('DROP DATABASE IF EXISTS '+database);}finally{await admin.end();}
 }
});
