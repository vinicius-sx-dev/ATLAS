-- Separate the unseen institutional pool from formative and proficiency pools.
DO $$
DECLARE constraint_name text;
BEGIN
 SELECT conname INTO STRICT constraint_name FROM pg_constraint
 WHERE conrelid='editorial_entry'::regclass AND contype='c' AND pg_get_constraintdef(oid) LIKE '%independent_reasoning%';
 EXECUTE format('ALTER TABLE editorial_entry DROP CONSTRAINT %I',constraint_name);
END $$;
ALTER TABLE editorial_entry ADD CONSTRAINT editorial_entry_assessment_purpose_check CHECK(
 assessment_purpose IN ('formative','independent_reasoning','institutional_written') AND (kind='open_question' OR assessment_purpose='formative'));
CREATE TABLE written_exam_blueprint(
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 matrix_id uuid NOT NULL REFERENCES curriculum_matrix(id),
 subject text NOT NULL CHECK(subject IN('Matemática','Física','Química')),
 title text NOT NULL CHECK(length(trim(title)) BETWEEN 1 AND 160),
 version int NOT NULL CHECK(version>0),
 author_id uuid NOT NULL REFERENCES atlas_user(id),
 reviewer_id uuid REFERENCES atlas_user(id),
 published_at timestamptz,
 retired_at timestamptz,
 UNIQUE(matrix_id,subject,title,version), UNIQUE(id,matrix_id),
 CHECK((published_at IS NULL)=(reviewer_id IS NULL)),
 CHECK(reviewer_id IS DISTINCT FROM author_id),
 CHECK(retired_at IS NULL OR published_at IS NOT NULL)
);
CREATE TABLE written_exam_blueprint_item(
 blueprint_id uuid NOT NULL REFERENCES written_exam_blueprint(id) ON DELETE CASCADE,
 position int NOT NULL CHECK(position BETWEEN 1 AND 10),
 entry_id uuid NOT NULL, question_revision int NOT NULL,
 PRIMARY KEY(blueprint_id,position), UNIQUE(blueprint_id,entry_id),
 FOREIGN KEY(entry_id,question_revision) REFERENCES editorial_revision(entry_id,revision)
);
CREATE FUNCTION guard_written_blueprint_item() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE b written_exam_blueprint%ROWTYPE;
BEGIN
 SELECT * INTO b FROM written_exam_blueprint WHERE id=CASE WHEN TG_OP='INSERT' THEN NEW.blueprint_id ELSE OLD.blueprint_id END FOR UPDATE;
 IF b.published_at IS NOT NULL THEN RAISE EXCEPTION 'Published written blueprint immutable'; END IF;
 IF TG_OP='DELETE' THEN RETURN OLD; END IF;
 IF TG_OP='UPDATE' AND NEW.blueprint_id<>OLD.blueprint_id THEN RAISE EXCEPTION 'Blueprint identity immutable'; END IF;
 IF NOT EXISTS(SELECT 1 FROM editorial_entry e JOIN curriculum_skill s ON s.id=e.skill_id JOIN curriculum_matrix_skill ms ON ms.skill_id=s.id
 WHERE e.id=NEW.entry_id AND e.kind='open_question' AND e.assessment_purpose='institutional_written' AND s.subject=b.subject AND ms.matrix_id=b.matrix_id)
 THEN RAISE EXCEPTION 'Written question outside blueprint scope'; END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER written_blueprint_item_guard BEFORE INSERT OR UPDATE OR DELETE ON written_exam_blueprint_item FOR EACH ROW EXECUTE FUNCTION guard_written_blueprint_item();
CREATE FUNCTION guard_written_blueprint() RETURNS trigger LANGUAGE plpgsql AS $$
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
   OR (SELECT count(*) FROM written_exam_blueprint_item i WHERE i.blueprint_id=NEW.id)<>10
   OR (SELECT count(DISTINCT e.family) FROM written_exam_blueprint_item i JOIN editorial_entry e ON e.id=i.entry_id WHERE i.blueprint_id=NEW.id)<>10
   OR EXISTS(SELECT 1 FROM written_exam_blueprint_item i JOIN editorial_entry e ON e.id=i.entry_id JOIN editorial_revision r ON r.entry_id=i.entry_id AND r.revision=i.question_revision
    WHERE i.blueprint_id=NEW.id AND (r.state<>'published' OR e.retired_at IS NOT NULL OR r.reviewer_id IS NULL OR r.reviewer_id=r.author_id OR
      EXISTS(SELECT 1 FROM editorial_entry other WHERE other.id<>e.id AND other.family=e.family) OR
      EXISTS(SELECT 1 FROM diagnostic_item d WHERE d.family=e.family)))
  THEN RAISE EXCEPTION 'Written blueprint requires ten independently reviewed unique families'; END IF;
 END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER written_blueprint_guard BEFORE INSERT OR UPDATE ON written_exam_blueprint FOR EACH ROW EXECUTE FUNCTION guard_written_blueprint();

CREATE TABLE written_exam_attempt(
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid NOT NULL, goal_id uuid NOT NULL, matrix_id uuid NOT NULL,
 blueprint_id uuid NOT NULL, start_request uuid NOT NULL, started_at timestamptz NOT NULL,
 deadline_at timestamptz NOT NULL, finished_at timestamptz,
 status text NOT NULL DEFAULT 'active' CHECK(status IN('active','submitted','expired')),
 revision int NOT NULL DEFAULT 1 CHECK(revision>0),
 FOREIGN KEY(goal_id,user_id) REFERENCES student_goal(id,user_id) ON DELETE CASCADE,
 FOREIGN KEY(goal_id,matrix_id) REFERENCES student_goal(id,matrix_id) ON DELETE CASCADE,
 FOREIGN KEY(blueprint_id,matrix_id) REFERENCES written_exam_blueprint(id,matrix_id),
 UNIQUE(user_id,start_request), UNIQUE(id,user_id),
 CHECK(deadline_at=started_at+interval '4 hours'),
 CHECK((status='active')=(finished_at IS NULL)),
 CHECK(finished_at IS NULL OR finished_at BETWEEN started_at AND deadline_at)
);
CREATE UNIQUE INDEX written_exam_one_active ON written_exam_attempt(user_id) WHERE status='active';
CREATE TABLE written_exam_response(
 attempt_id uuid NOT NULL, user_id uuid NOT NULL, position int NOT NULL CHECK(position BETWEEN 1 AND 10),
 entry_id uuid NOT NULL, question_revision int NOT NULL, skill_id uuid NOT NULL REFERENCES curriculum_skill(id), family text NOT NULL,
 answer text NOT NULL DEFAULT '' CHECK(length(answer)<=12000), saved_at timestamptz,
 PRIMARY KEY(attempt_id,position), UNIQUE(user_id,family),
 FOREIGN KEY(attempt_id,user_id) REFERENCES written_exam_attempt(id,user_id) ON DELETE CASCADE,
 FOREIGN KEY(entry_id,question_revision) REFERENCES editorial_revision(entry_id,revision)
);
CREATE FUNCTION guard_written_response() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 IF NOT EXISTS(SELECT 1 FROM written_exam_attempt a WHERE a.id=NEW.attempt_id AND a.status='active')
 THEN RAISE EXCEPTION 'Written exam not active'; END IF;
 IF TG_OP='UPDATE' THEN
  IF (to_jsonb(NEW)-ARRAY['answer','saved_at']) IS DISTINCT FROM (to_jsonb(OLD)-ARRAY['answer','saved_at']) THEN RAISE EXCEPTION 'Written response immutable'; END IF;
 ELSE
  IF NOT EXISTS(SELECT 1 FROM written_exam_attempt a JOIN written_exam_blueprint b ON b.id=a.blueprint_id
    JOIN written_exam_blueprint_item i ON i.blueprint_id=b.id AND i.position=NEW.position
    JOIN editorial_entry e ON e.id=i.entry_id JOIN editorial_revision r ON r.entry_id=e.id AND r.revision=i.question_revision
    JOIN student_goal_skill gs ON gs.goal_id=a.goal_id AND gs.skill_id=e.skill_id
    WHERE a.id=NEW.attempt_id AND b.published_at IS NOT NULL AND b.retired_at IS NULL AND e.retired_at IS NULL AND r.state='published'
    AND (e.id,r.revision,e.skill_id,e.family)=(NEW.entry_id,NEW.question_revision,NEW.skill_id,NEW.family))
   OR EXISTS(SELECT 1 FROM objective_family_exposure x WHERE x.user_id=NEW.user_id AND x.family=NEW.family)
   OR EXISTS(SELECT 1 FROM reasoning_assignment x WHERE x.user_id=NEW.user_id AND x.family=NEW.family)
   OR EXISTS(SELECT 1 FROM open_attempt x JOIN editorial_entry e ON e.id=x.entry_id WHERE x.owner_id=NEW.user_id AND e.family=NEW.family)
  THEN RAISE EXCEPTION 'Written question outside goal or already exposed'; END IF;
 END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER written_response_guard BEFORE INSERT OR UPDATE ON written_exam_response FOR EACH ROW EXECUTE FUNCTION guard_written_response();
CREATE TRIGGER written_attempt_freeze BEFORE UPDATE ON written_exam_attempt FOR EACH ROW EXECUTE FUNCTION freeze_exam_attempt();
CREATE TABLE written_exam_request(
 attempt_id uuid NOT NULL REFERENCES written_exam_attempt(id) ON DELETE CASCADE,
 request_id uuid NOT NULL, digest text NOT NULL CHECK(digest~'^[a-f0-9]{64}$'), PRIMARY KEY(attempt_id,request_id)
);
-- Each correction is blind to other marks; only independently resolved scores
-- enter evidence. Integer rubric points 0–100 map to the ITA 0–10 scale.
CREATE TABLE written_exam_grade(
 attempt_id uuid NOT NULL, position int NOT NULL, reviewer_id uuid NOT NULL REFERENCES atlas_user(id),
 sequence int NOT NULL CHECK(sequence BETWEEN 1 AND 3),
 marks jsonb NOT NULL CHECK(jsonb_typeof(marks)='array'),
 score int NOT NULL CHECK(score BETWEEN 0 AND 100),
 graded_at timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY(attempt_id,position,sequence), UNIQUE(attempt_id,position,reviewer_id),
 FOREIGN KEY(attempt_id,position) REFERENCES written_exam_response(attempt_id,position) ON DELETE CASCADE
);
CREATE FUNCTION guard_written_grade() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE x written_exam_response%ROWTYPE; n int; delta int; total int;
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
 IF NEW.sequence<>n+1 OR n>=3 OR (n=2 AND delta<=20) THEN RAISE EXCEPTION 'Written grade sequence invalid'; END IF;
 SELECT coalesce(sum((item->>'score')::int),0) INTO total FROM jsonb_array_elements(NEW.marks) item;
 IF total<>NEW.score OR jsonb_array_length(NEW.marks)<>(SELECT count(*) FROM editorial_block WHERE entry_id=x.entry_id AND revision=x.question_revision AND kind='rubric')
 OR EXISTS(SELECT 1 FROM jsonb_array_elements(NEW.marks) item WHERE NOT EXISTS(SELECT 1 FROM editorial_block b WHERE b.entry_id=x.entry_id AND b.revision=x.question_revision AND b.kind='rubric'
 AND b.position=(item->>'criterion')::int AND (item->>'score')::int BETWEEN 0 AND b.points))
 OR (SELECT count(DISTINCT item->>'criterion') FROM jsonb_array_elements(NEW.marks) item)<>jsonb_array_length(NEW.marks)
 THEN RAISE EXCEPTION 'Written rubric invalid'; END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER written_grade_guard BEFORE INSERT OR UPDATE OR DELETE ON written_exam_grade FOR EACH ROW EXECUTE FUNCTION guard_written_grade();
CREATE VIEW written_exam_resolved AS
 SELECT a.user_id,r.attempt_id,r.position,r.skill_id,r.family,
 CASE WHEN trim(r.answer)='' THEN 0::numeric
 WHEN g.n=2 AND g.hi-g.lo<=20 THEN (g.hi+g.lo)::numeric/20
 WHEN g.n=3 THEN (g.total-g.lo)::numeric/20 END AS score,
 CASE WHEN trim(r.answer)='' THEN 'blank' WHEN g.n=2 AND g.hi-g.lo<=20 OR g.n=3 THEN 'resolved'
 WHEN g.n=2 THEN 'third_required' ELSE 'pending' END AS correction_state, g.last_at
 FROM written_exam_response r JOIN written_exam_attempt a ON a.id=r.attempt_id
 LEFT JOIN LATERAL (SELECT count(*) n,max(score) hi,min(score) lo,sum(score) total,max(graded_at) last_at FROM written_exam_grade WHERE attempt_id=r.attempt_id AND position=r.position) g ON true
 WHERE a.status<>'active';
CREATE OR REPLACE VIEW exam_source_evidence AS
 SELECT a.user_id,i.skill_id,'objective'::text source_kind,'exam:'||a.id::text||':'||i.position source_key,1 source_version,i.family,
  'simulation'::text context,(i.choice=i.correct_index)::int::numeric score,NULL::text memory_rating,true independent,NULL::boolean human_reviewed,i.difficulty,i.answered_at occurred_at
 FROM exam_attempt_item i JOIN exam_attempt a ON a.id=i.attempt_id WHERE a.status IN('submitted','expired') AND i.choice IS NOT NULL
 UNION ALL SELECT user_id,skill_id,'open','written-exam:'||attempt_id::text||':'||position,1,family,'institutional_written',score/10,NULL,true,true,NULL,last_at
 FROM written_exam_resolved WHERE correction_state='resolved';
CREATE FUNCTION append_written_exam_evidence() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 INSERT INTO learning_evidence_event(user_id,skill_id,source_kind,source_key,source_version,family,context,score,memory_rating,independent,human_reviewed,difficulty,occurred_at)
 SELECT * FROM exam_source_evidence WHERE source_key='written-exam:'||NEW.attempt_id::text||':'||NEW.position
 ON CONFLICT DO NOTHING;
 RETURN NEW;
END $$;
CREATE CONSTRAINT TRIGGER ledger_written_grade AFTER INSERT ON written_exam_grade DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION append_written_exam_evidence();
