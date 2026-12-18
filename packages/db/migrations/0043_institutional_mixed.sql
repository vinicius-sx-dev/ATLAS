-- An ITA Portuguese session shares the same timer, attempt revision and exposure rules.
ALTER TABLE written_exam_blueprint DROP CONSTRAINT written_exam_blueprint_subject_check;
ALTER TABLE written_exam_blueprint ADD CONSTRAINT written_exam_blueprint_subject_check CHECK(subject IN ('Matemática','Física','Química','Português'));
ALTER TABLE diagnostic_item DROP CONSTRAINT diagnostic_item_purpose_check, DROP CONSTRAINT diagnostic_item_option_format;
ALTER TABLE diagnostic_item ADD CONSTRAINT diagnostic_item_purpose_check CHECK(purpose IN ('diagnostic','practice','module_check','proficiency','retention','simulation','institutional_mixed')),
 ADD CONSTRAINT diagnostic_item_option_format CHECK(array_position(options,NULL) IS NULL AND
 (cardinality(options)=4 AND purpose<>'institutional_mixed' OR cardinality(options)=5 AND purpose IN ('simulation','institutional_mixed')) AND correct_index>=0 AND correct_index<cardinality(options));

CREATE TABLE written_exam_objective_blueprint(
 blueprint_id uuid NOT NULL REFERENCES written_exam_blueprint(id) ON DELETE CASCADE,
 position int NOT NULL CHECK(position BETWEEN 2 AND 16), item_id uuid NOT NULL REFERENCES diagnostic_item(id),
 PRIMARY KEY(blueprint_id,position), UNIQUE(blueprint_id,item_id)
);
CREATE FUNCTION guard_mixed_objective_blueprint() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE b written_exam_blueprint%ROWTYPE;
BEGIN
 SELECT * INTO b FROM written_exam_blueprint WHERE id=CASE WHEN TG_OP='INSERT' THEN NEW.blueprint_id ELSE OLD.blueprint_id END FOR UPDATE;
 IF b.published_at IS NOT NULL THEN RAISE EXCEPTION 'Published mixed blueprint immutable'; END IF;
 IF TG_OP='DELETE' THEN RETURN OLD; END IF;
 IF TG_OP='UPDATE' AND OLD.blueprint_id<>NEW.blueprint_id THEN RAISE EXCEPTION 'Blueprint immutable'; END IF;
 IF b.subject<>'Português' OR NOT EXISTS(SELECT 1 FROM diagnostic_item d JOIN curriculum_skill s ON s.id=d.skill_id
 JOIN curriculum_matrix_skill ms ON ms.skill_id=s.id WHERE d.id=NEW.item_id AND d.purpose='institutional_mixed' AND s.subject='Português' AND ms.matrix_id=b.matrix_id)
 THEN RAISE EXCEPTION 'Mixed objective outside scope'; END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER mixed_objective_blueprint_guard BEFORE INSERT OR UPDATE OR DELETE ON written_exam_objective_blueprint FOR EACH ROW EXECUTE FUNCTION guard_mixed_objective_blueprint();

CREATE OR REPLACE FUNCTION guard_written_blueprint_item() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE b written_exam_blueprint%ROWTYPE;
BEGIN
 SELECT * INTO b FROM written_exam_blueprint WHERE id=CASE WHEN TG_OP='INSERT' THEN NEW.blueprint_id ELSE OLD.blueprint_id END FOR UPDATE;
 IF b.published_at IS NOT NULL THEN RAISE EXCEPTION 'Published written blueprint immutable'; END IF;
 IF TG_OP='DELETE' THEN RETURN OLD; END IF;
 IF TG_OP='UPDATE' AND NEW.blueprint_id<>OLD.blueprint_id THEN RAISE EXCEPTION 'Blueprint identity immutable'; END IF;
 IF NOT EXISTS(SELECT 1 FROM editorial_entry e JOIN curriculum_skill s ON s.id=e.skill_id JOIN curriculum_matrix_skill ms ON ms.skill_id=s.id
 WHERE e.id=NEW.entry_id AND e.kind='open_question' AND e.assessment_purpose='institutional_written' AND (s.subject=b.subject AND b.subject<>'Português' OR b.subject='Português' AND s.subject='Redação' AND NEW.position=1) AND ms.matrix_id=b.matrix_id)
 THEN RAISE EXCEPTION 'Written question outside blueprint scope'; END IF;
 RETURN NEW;
END $$;
CREATE OR REPLACE FUNCTION guard_written_blueprint() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 IF NOT EXISTS(SELECT 1 FROM curriculum_matrix m WHERE m.id=NEW.matrix_id AND m.objective='ITA' AND m.edition='2027' AND m.phase='Segunda fase')
 THEN RAISE EXCEPTION 'Written matrix outside official edition'; END IF;
 IF TG_OP='UPDATE' AND OLD.published_at IS NOT NULL THEN
  IF OLD.retired_at IS NOT NULL OR NEW.retired_at IS NULL OR (to_jsonb(NEW)-'retired_at') IS DISTINCT FROM (to_jsonb(OLD)-'retired_at')
  THEN RAISE EXCEPTION 'Published written blueprint immutable'; END IF;
  RETURN NEW;
 END IF;
 IF NEW.published_at IS NOT NULL THEN
  IF NOT EXISTS(SELECT 1 FROM curriculum_matrix m JOIN curriculum_matrix_editorial w ON w.matrix_id=m.id WHERE m.id=NEW.matrix_id AND m.published_at IS NOT NULL AND m.retired_at IS NULL AND w.state='published' AND w.author_id<>w.reviewer_id)
   OR NOT EXISTS(SELECT 1 FROM atlas_user WHERE id=NEW.reviewer_id AND verified_at IS NOT NULL AND role IN('reviewer','admin'))
   OR (SELECT count(*) FROM written_exam_blueprint_item i WHERE i.blueprint_id=NEW.id)<>(CASE WHEN NEW.subject='Português' THEN 1 ELSE 10 END)
   OR (SELECT count(DISTINCT e.family) FROM written_exam_blueprint_item i JOIN editorial_entry e ON e.id=i.entry_id WHERE i.blueprint_id=NEW.id)<>(CASE WHEN NEW.subject='Português' THEN 1 ELSE 10 END)
   OR EXISTS(SELECT 1 FROM written_exam_blueprint_item i JOIN editorial_entry e ON e.id=i.entry_id JOIN editorial_revision r ON r.entry_id=i.entry_id AND r.revision=i.question_revision
    WHERE i.blueprint_id=NEW.id AND (r.state<>'published' OR e.retired_at IS NOT NULL OR r.reviewer_id IS NULL OR r.reviewer_id=r.author_id OR
      EXISTS(SELECT 1 FROM editorial_entry other WHERE other.id<>e.id AND other.family=e.family) OR
      EXISTS(SELECT 1 FROM diagnostic_item d WHERE d.family=e.family)))
  THEN RAISE EXCEPTION 'Written blueprint requires independent reviewed unique families'; END IF;
  IF NEW.subject='Português' THEN
   IF (SELECT count(*) FROM written_exam_objective_blueprint WHERE blueprint_id=NEW.id)<>15
    OR (SELECT count(DISTINCT d.family) FROM written_exam_objective_blueprint i JOIN diagnostic_item d ON d.id=i.item_id WHERE i.blueprint_id=NEW.id)<>15
    OR EXISTS(SELECT 1 FROM written_exam_objective_blueprint i JOIN diagnostic_item d ON d.id=i.item_id
     WHERE i.blueprint_id=NEW.id AND (d.published_at IS NULL OR d.reviewer_id IS NULL OR d.reviewer_id=d.author_id OR cardinality(d.options)<>5
       OR EXISTS(SELECT 1 FROM objective_item_retirement x WHERE x.item_id=d.id)
       OR EXISTS(SELECT 1 FROM diagnostic_item x WHERE x.family=d.family AND x.id<>d.id)
       OR EXISTS(SELECT 1 FROM editorial_entry e WHERE e.family=d.family)))
    OR NOT EXISTS(SELECT 1 FROM written_exam_blueprint_item i JOIN editorial_block b ON b.entry_id=i.entry_id AND b.revision=i.question_revision AND b.kind='rubric'
       WHERE i.blueprint_id=NEW.id GROUP BY i.entry_id HAVING count(*)=5 AND bool_and(b.points=20))
   THEN RAISE EXCEPTION 'Mixed blueprint requires 15 objectives and five essay criteria'; END IF;
  ELSIF EXISTS(SELECT 1 FROM written_exam_objective_blueprint WHERE blueprint_id=NEW.id) THEN RAISE EXCEPTION 'Unexpected mixed objectives'; END IF;
 END IF;
 RETURN NEW;
END $$;

CREATE TABLE written_exam_objective_response(
 attempt_id uuid NOT NULL, user_id uuid NOT NULL, position int NOT NULL CHECK(position BETWEEN 2 AND 16),
 item_id uuid NOT NULL REFERENCES diagnostic_item(id), skill_id uuid NOT NULL REFERENCES curriculum_skill(id), family text NOT NULL,
 choice int CHECK(choice BETWEEN 0 AND 4), answered_at timestamptz,
 PRIMARY KEY(attempt_id,position), UNIQUE(user_id,family), CHECK((choice IS NULL)=(answered_at IS NULL)),
 FOREIGN KEY(attempt_id,user_id) REFERENCES written_exam_attempt(id,user_id) ON DELETE CASCADE
);
CREATE FUNCTION guard_mixed_objective_response() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 IF NOT EXISTS(SELECT 1 FROM written_exam_attempt a WHERE a.id=NEW.attempt_id AND a.status='active') THEN RAISE EXCEPTION 'Mixed assessment not active'; END IF;
 IF TG_OP='UPDATE' THEN
  IF (to_jsonb(NEW)-ARRAY['choice','answered_at']) IS DISTINCT FROM (to_jsonb(OLD)-ARRAY['choice','answered_at']) THEN RAISE EXCEPTION 'Mixed response immutable'; END IF;
 ELSE
  IF NOT EXISTS(SELECT 1 FROM written_exam_attempt a JOIN written_exam_blueprint b ON b.id=a.blueprint_id
    JOIN written_exam_objective_blueprint i ON i.blueprint_id=b.id AND i.position=NEW.position
    JOIN diagnostic_item d ON d.id=i.item_id JOIN student_goal_skill gs ON gs.goal_id=a.goal_id AND gs.skill_id=d.skill_id
    WHERE a.id=NEW.attempt_id AND b.subject='Português' AND b.published_at IS NOT NULL AND b.retired_at IS NULL
    AND d.published_at IS NOT NULL AND d.purpose='institutional_mixed' AND (d.id,d.skill_id,d.family)=(NEW.item_id,NEW.skill_id,NEW.family)
    AND NOT EXISTS(SELECT 1 FROM objective_item_retirement x WHERE x.item_id=d.id))
   OR EXISTS(SELECT 1 FROM objective_family_exposure x WHERE x.user_id=NEW.user_id AND x.family=NEW.family)
   OR EXISTS(SELECT 1 FROM written_exam_response x WHERE x.user_id=NEW.user_id AND x.family=NEW.family)
   OR EXISTS(SELECT 1 FROM reasoning_assignment x WHERE x.user_id=NEW.user_id AND x.family=NEW.family)
   OR EXISTS(SELECT 1 FROM open_attempt x JOIN editorial_entry e ON e.id=x.entry_id WHERE x.owner_id=NEW.user_id AND e.family=NEW.family)
  THEN RAISE EXCEPTION 'Mixed objective outside goal or already exposed'; END IF;
 END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER mixed_objective_response_guard BEFORE INSERT OR UPDATE ON written_exam_objective_response FOR EACH ROW EXECUTE FUNCTION guard_mixed_objective_response();
CREATE OR REPLACE VIEW objective_family_exposure AS
 SELECT g.user_id,i.family FROM diagnostic_response r JOIN diagnostic_item i ON i.id=r.item_id JOIN diagnostic_session d ON d.id=r.session_id JOIN student_goal g ON g.id=d.goal_id
 UNION ALL SELECT g.user_id,i.family FROM learning_assessment_item r JOIN diagnostic_item i ON i.id=r.item_id JOIN learning_assessment a ON a.id=r.assessment_id JOIN student_goal g ON g.id=a.goal_id
 UNION ALL SELECT a.user_id,i.family FROM exam_attempt_item i JOIN exam_attempt a ON a.id=i.attempt_id
 UNION ALL SELECT user_id,family FROM written_exam_objective_response;

ALTER TABLE written_exam_grade ADD COLUMN zero_reason text CHECK(zero_reason IN ('theme','genre','copying','line_limit'));
CREATE VIEW written_grade_summary AS
 SELECT r.attempt_id,r.position,b.subject,g.n,g.hi,g.lo,g.total,g.top_gap,g.last_at,
 EXISTS(SELECT 1 FROM written_exam_grade x JOIN written_exam_grade y ON x.attempt_id=y.attempt_id AND x.position=y.position AND x.sequence=1 AND y.sequence=2
 CROSS JOIN LATERAL jsonb_array_elements(x.marks) xm CROSS JOIN LATERAL jsonb_array_elements(y.marks) ym
 WHERE x.attempt_id=r.attempt_id AND x.position=r.position AND xm->>'criterion'=ym->>'criterion' AND abs((xm->>'score')::int-(ym->>'score')::int)>=10) AS criteria_disagreement,
 EXISTS(SELECT 1 FROM written_exam_grade x JOIN written_exam_grade y ON x.attempt_id=y.attempt_id AND x.position=y.position AND x.sequence=1 AND y.sequence=2
 WHERE x.attempt_id=r.attempt_id AND x.position=r.position AND x.zero_reason IS DISTINCT FROM y.zero_reason) AS zero_disagreement
 FROM written_exam_response r JOIN written_exam_attempt a ON a.id=r.attempt_id JOIN written_exam_blueprint b ON b.id=a.blueprint_id
 LEFT JOIN LATERAL (SELECT count(*) n,max(score) hi,min(score) lo,sum(score) total,
 max(score)-(array_agg(score ORDER BY score DESC))[2] top_gap,max(graded_at) last_at FROM written_exam_grade WHERE attempt_id=r.attempt_id AND position=r.position) g ON true;

CREATE OR REPLACE FUNCTION guard_written_grade() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE x written_exam_response%ROWTYPE; n int; delta int; total int; summary written_grade_summary%ROWTYPE;
BEGIN
 IF TG_OP='DELETE' THEN
  IF EXISTS(SELECT 1 FROM written_exam_response WHERE attempt_id=OLD.attempt_id AND position=OLD.position) THEN RAISE EXCEPTION 'Written grades immutable'; END IF;
  RETURN OLD;
 END IF;
 IF TG_OP='UPDATE' THEN RAISE EXCEPTION 'Written grades immutable'; END IF;
 SELECT * INTO x FROM written_exam_response WHERE attempt_id=NEW.attempt_id AND position=NEW.position FOR UPDATE;
 IF NOT FOUND OR trim(x.answer)='' OR NOT EXISTS(SELECT 1 FROM written_exam_attempt a WHERE a.id=x.attempt_id AND a.status<>'active')
 OR NOT EXISTS(SELECT 1 FROM atlas_user u JOIN editorial_revision r ON r.entry_id=x.entry_id AND r.revision=x.question_revision
 WHERE u.id=NEW.reviewer_id AND u.verified_at IS NOT NULL AND u.role IN('reviewer','admin') AND u.id<>x.user_id AND u.id<>r.author_id)
 THEN RAISE EXCEPTION 'Written grading not authorized'; END IF;
 SELECT count(*),max(score)-min(score) INTO n,delta FROM written_exam_grade WHERE attempt_id=NEW.attempt_id AND position=NEW.position;
 SELECT * INTO summary FROM written_grade_summary WHERE attempt_id=NEW.attempt_id AND position=NEW.position;
 IF NEW.zero_reason IS NOT NULL AND (summary.subject<>'Português' OR NEW.score<>0) THEN RAISE EXCEPTION 'Invalid zero determination'; END IF;
 IF NEW.zero_reason='line_limit' THEN RAISE EXCEPTION 'Physical line count cannot be inferred from digital text'; END IF;
 IF NEW.sequence<>n+1 OR n>=3 OR (n=2 AND delta<=20 AND NOT (summary.subject='Português' AND (summary.criteria_disagreement OR summary.zero_disagreement))) THEN RAISE EXCEPTION 'Written grade sequence invalid'; END IF;
 SELECT coalesce(sum((item->>'score')::int),0) INTO total FROM jsonb_array_elements(NEW.marks) item;
 IF total<>NEW.score OR jsonb_array_length(NEW.marks)<>(SELECT count(*) FROM editorial_block WHERE entry_id=x.entry_id AND revision=x.question_revision AND kind='rubric')
 OR EXISTS(SELECT 1 FROM jsonb_array_elements(NEW.marks) item WHERE NOT EXISTS(SELECT 1 FROM editorial_block b WHERE b.entry_id=x.entry_id AND b.revision=x.question_revision AND b.kind='rubric'
 AND b.position=(item->>'criterion')::int AND (item->>'score')::int BETWEEN 0 AND b.points))
 OR (SELECT count(DISTINCT item->>'criterion') FROM jsonb_array_elements(NEW.marks) item)<>jsonb_array_length(NEW.marks)
 THEN RAISE EXCEPTION 'Written rubric invalid'; END IF;
 RETURN NEW;
END $$;

CREATE TABLE written_essay_panel(
 attempt_id uuid NOT NULL, position int NOT NULL, version int NOT NULL CHECK(version>0),
 coordinator_id uuid NOT NULL REFERENCES atlas_user(id), marks jsonb NOT NULL CHECK(jsonb_typeof(marks)='array'),
 score int NOT NULL CHECK(score BETWEEN 0 AND 100), rationale text NOT NULL CHECK(length(trim(rationale)) BETWEEN 20 AND 2000),
 zero_reason text CHECK(zero_reason IN ('theme','genre','copying')), proposed_at timestamptz NOT NULL DEFAULT now(),
 CHECK(zero_reason IS NULL OR score=0),
 PRIMARY KEY(attempt_id,position,version), FOREIGN KEY(attempt_id,position) REFERENCES written_exam_response(attempt_id,position) ON DELETE CASCADE
);
CREATE TABLE written_essay_panel_vote(
 attempt_id uuid NOT NULL, position int NOT NULL, version int NOT NULL, reviewer_id uuid NOT NULL REFERENCES atlas_user(id),
 approved boolean NOT NULL, rationale text NOT NULL CHECK(length(trim(rationale)) BETWEEN 20 AND 2000), voted_at timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY(attempt_id,position,version,reviewer_id), FOREIGN KEY(attempt_id,position,version) REFERENCES written_essay_panel(attempt_id,position,version) ON DELETE CASCADE
);
CREATE FUNCTION written_panel_guard() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE s written_grade_summary%ROWTYPE; previous int; author uuid;
BEGIN
 IF TG_OP='DELETE' THEN
  IF EXISTS(SELECT 1 FROM written_exam_response WHERE attempt_id=OLD.attempt_id AND position=OLD.position) THEN RAISE EXCEPTION 'Panel record immutable'; END IF;
  RETURN OLD;
 END IF;
 IF TG_OP='UPDATE' THEN RAISE EXCEPTION 'Panel record immutable'; END IF;
 PERFORM 1 FROM written_exam_response WHERE attempt_id=NEW.attempt_id AND position=NEW.position FOR UPDATE;
 SELECT * INTO s FROM written_grade_summary WHERE attempt_id=NEW.attempt_id AND position=NEW.position;
 IF s.subject<>'Português' OR s.n<>3 OR s.top_gap<=20 THEN RAISE EXCEPTION 'Panel not required'; END IF;
 SELECT max(version) INTO previous FROM written_essay_panel WHERE attempt_id=NEW.attempt_id AND position=NEW.position;
 IF TG_TABLE_NAME='written_essay_panel' THEN
  SELECT v.author_id INTO author FROM written_exam_response r JOIN editorial_revision v ON v.entry_id=r.entry_id AND v.revision=r.question_revision WHERE r.attempt_id=NEW.attempt_id AND r.position=NEW.position;
  IF NEW.version<>coalesce(previous,0)+1 OR NOT EXISTS(SELECT 1 FROM atlas_user WHERE id=NEW.coordinator_id AND role='admin' AND verified_at IS NOT NULL AND id<>author)
   OR EXISTS(SELECT 1 FROM written_exam_grade WHERE attempt_id=NEW.attempt_id AND position=NEW.position AND reviewer_id=NEW.coordinator_id)
   OR (previous IS NOT NULL AND NOT EXISTS(SELECT 1 FROM written_essay_panel_vote WHERE attempt_id=NEW.attempt_id AND position=NEW.position AND version=previous AND NOT approved))
  THEN RAISE EXCEPTION 'Panel coordinator or version invalid'; END IF;
  IF jsonb_array_length(NEW.marks)<>5 OR (SELECT sum((m->>'score')::int) FROM jsonb_array_elements(NEW.marks) m)<>NEW.score
   OR (SELECT count(DISTINCT m->>'criterion') FROM jsonb_array_elements(NEW.marks) m)<>5
   OR EXISTS(SELECT 1 FROM jsonb_array_elements(NEW.marks) m WHERE NOT EXISTS(SELECT 1 FROM written_exam_response r JOIN editorial_block b ON b.entry_id=r.entry_id AND b.revision=r.question_revision AND b.kind='rubric' WHERE r.attempt_id=NEW.attempt_id AND r.position=NEW.position AND b.position=(m->>'criterion')::int AND (m->>'score')::int BETWEEN 0 AND b.points))
  THEN RAISE EXCEPTION 'Panel rubric invalid'; END IF;
 ELSE
  IF NEW.version<>previous OR NOT EXISTS(SELECT 1 FROM written_exam_grade g JOIN atlas_user u ON u.id=g.reviewer_id WHERE g.attempt_id=NEW.attempt_id AND g.position=NEW.position AND g.reviewer_id=NEW.reviewer_id AND u.verified_at IS NOT NULL AND u.role IN('reviewer','admin'))
   OR EXISTS(SELECT 1 FROM written_essay_panel_vote WHERE attempt_id=NEW.attempt_id AND position=NEW.position AND version=previous AND NOT approved)
  THEN RAISE EXCEPTION 'Panel vote invalid'; END IF;
 END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER written_panel_guard BEFORE INSERT OR UPDATE OR DELETE ON written_essay_panel FOR EACH ROW EXECUTE FUNCTION written_panel_guard();
CREATE TRIGGER written_panel_vote_guard BEFORE INSERT OR UPDATE OR DELETE ON written_essay_panel_vote FOR EACH ROW EXECUTE FUNCTION written_panel_guard();
CREATE OR REPLACE VIEW written_exam_resolved AS
 SELECT a.user_id,r.attempt_id,r.position,r.skill_id,r.family,
 CASE WHEN trim(r.answer)='' THEN 0::numeric
 WHEN p.score IS NOT NULL THEN p.score::numeric/10
 WHEN g.n=2 AND g.hi-g.lo<=20 AND NOT(g.subject='Português' AND (g.criteria_disagreement OR g.zero_disagreement)) THEN (g.hi+g.lo)::numeric/20
 WHEN g.n=3 AND NOT(g.subject='Português' AND g.top_gap>20) THEN (g.total-g.lo)::numeric/20 END score,
 CASE WHEN trim(r.answer)='' THEN 'blank' WHEN p.score IS NOT NULL THEN 'resolved'
 WHEN g.n=2 AND g.hi-g.lo<=20 AND NOT(g.subject='Português' AND (g.criteria_disagreement OR g.zero_disagreement)) THEN 'resolved'
 WHEN g.n=3 AND g.subject='Português' AND g.top_gap>20 THEN 'panel_required'
 WHEN g.n=3 THEN 'resolved' WHEN g.n=2 THEN 'third_required' ELSE 'pending' END correction_state,
 coalesce(p.last_at,g.last_at) last_at
 FROM written_exam_response r JOIN written_exam_attempt a ON a.id=r.attempt_id JOIN written_grade_summary g ON g.attempt_id=r.attempt_id AND g.position=r.position
 LEFT JOIN LATERAL (SELECT p.score,max(v.voted_at) last_at FROM written_essay_panel p JOIN written_essay_panel_vote v USING(attempt_id,position,version)
 WHERE p.attempt_id=r.attempt_id AND p.position=r.position GROUP BY p.version,p.score HAVING count(*)=3 AND bool_and(v.approved) ORDER BY p.version DESC LIMIT 1) p ON true
 WHERE a.status<>'active';
CREATE OR REPLACE VIEW exam_source_evidence AS
 SELECT a.user_id,i.skill_id,'objective'::text source_kind,'exam:'||a.id::text||':'||i.position source_key,1 source_version,i.family,
 'simulation'::text context,(i.choice=i.correct_index)::int::numeric score,NULL::text memory_rating,true independent,NULL::boolean human_reviewed,i.difficulty,i.answered_at occurred_at
 FROM exam_attempt_item i JOIN exam_attempt a ON a.id=i.attempt_id WHERE a.status IN('submitted','expired') AND i.choice IS NOT NULL
 UNION ALL SELECT r.user_id,r.skill_id,CASE WHEN b.subject='Português' THEN 'essay' ELSE 'open' END,'written-exam:'||r.attempt_id::text||':'||r.position,1,r.family,
 CASE WHEN b.subject='Português' THEN 'institutional_essay' ELSE 'institutional_written' END,r.score/10,NULL,true,true,NULL,r.last_at
 FROM written_exam_resolved r JOIN written_exam_attempt a ON a.id=r.attempt_id JOIN written_exam_blueprint b ON b.id=a.blueprint_id WHERE r.correction_state='resolved'
 UNION ALL SELECT a.user_id,r.skill_id,'objective','mixed-exam:'||a.id::text||':'||r.position,1,r.family,'institutional_mixed',(r.choice=d.correct_index)::int::numeric,NULL,true,NULL,d.difficulty,r.answered_at
 FROM written_exam_objective_response r JOIN written_exam_attempt a ON a.id=r.attempt_id JOIN diagnostic_item d ON d.id=r.item_id WHERE a.status<>'active' AND r.choice IS NOT NULL;
CREATE CONSTRAINT TRIGGER ledger_written_panel AFTER INSERT ON written_essay_panel_vote DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION append_written_exam_evidence();
CREATE FUNCTION append_mixed_objective_evidence() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 IF NEW.status<>'active' AND OLD.status='active' THEN
 INSERT INTO learning_evidence_event(user_id,skill_id,source_kind,source_key,source_version,family,context,score,memory_rating,independent,human_reviewed,difficulty,occurred_at)
 SELECT * FROM exam_source_evidence WHERE source_key LIKE 'mixed-exam:'||NEW.id::text||':%' ON CONFLICT DO NOTHING;
 END IF;
 RETURN NEW;
END $$;
CREATE CONSTRAINT TRIGGER ledger_mixed_attempt AFTER UPDATE ON written_exam_attempt DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION append_mixed_objective_evidence();
