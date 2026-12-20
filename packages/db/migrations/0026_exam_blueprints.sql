-- Independent objective simulations. Never reuse diagnosis/proficiency pools
-- and never label authored partial forms as complete institutional replicas.
ALTER TABLE diagnostic_item DROP CONSTRAINT diagnostic_item_purpose_check;
ALTER TABLE diagnostic_item ADD CONSTRAINT diagnostic_item_purpose_check
 CHECK(purpose IN ('diagnostic','practice','module_check','proficiency','retention','simulation'));

CREATE TABLE exam_blueprint (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 matrix_id uuid NOT NULL REFERENCES curriculum_matrix(id),
 title text NOT NULL CHECK(length(trim(title)) BETWEEN 1 AND 160),
 version int NOT NULL CHECK(version>0),
 kind text NOT NULL CHECK(kind IN ('personalized_objective','institutional_partial_objective')),
 duration_seconds int NOT NULL CHECK(duration_seconds BETWEEN 300 AND 14400),
 source_url text NOT NULL CHECK(source_url LIKE 'https://%'),
 rights_note text NOT NULL CHECK(length(trim(rights_note)) BETWEEN 8 AND 1000),
 scope_note text NOT NULL CHECK(length(trim(scope_note)) BETWEEN 20 AND 2000),
 author_id uuid NOT NULL REFERENCES atlas_user(id),
 reviewer_id uuid REFERENCES atlas_user(id),
 created_at timestamptz NOT NULL DEFAULT now(),
 published_at timestamptz,
 retired_at timestamptz,
 CHECK((published_at IS NULL)=(reviewer_id IS NULL)),
 CHECK(reviewer_id IS DISTINCT FROM author_id),
 CHECK(retired_at IS NULL OR published_at IS NOT NULL),
 UNIQUE(matrix_id,title,version),
 UNIQUE(id,matrix_id)
);
CREATE TABLE exam_blueprint_quota (
 blueprint_id uuid NOT NULL,
 matrix_id uuid NOT NULL,
 skill_id uuid NOT NULL,
 difficulty int NOT NULL CHECK(difficulty BETWEEN 1 AND 3),
 quantity int NOT NULL CHECK(quantity BETWEEN 1 AND 40),
 PRIMARY KEY(blueprint_id,skill_id,difficulty),
 FOREIGN KEY(blueprint_id,matrix_id) REFERENCES exam_blueprint(id,matrix_id) ON DELETE CASCADE,
 FOREIGN KEY(matrix_id,skill_id) REFERENCES curriculum_matrix_skill(matrix_id,skill_id)
);
CREATE FUNCTION freeze_exam_blueprint() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 IF OLD.published_at IS NOT NULL AND
   (TG_OP='DELETE' OR (to_jsonb(NEW)-'retired_at') IS DISTINCT FROM (to_jsonb(OLD)-'retired_at')
    OR (OLD.retired_at IS NOT NULL AND NEW.retired_at IS DISTINCT FROM OLD.retired_at)) THEN
  RAISE EXCEPTION 'Published blueprint immutable';
 END IF;
 IF TG_OP='DELETE' THEN RETURN OLD; END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER exam_blueprint_freeze BEFORE UPDATE OR DELETE ON exam_blueprint FOR EACH ROW EXECUTE FUNCTION freeze_exam_blueprint();
CREATE FUNCTION freeze_exam_quota() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 IF EXISTS(SELECT 1 FROM exam_blueprint WHERE id=CASE WHEN TG_OP='INSERT' THEN NEW.blueprint_id ELSE OLD.blueprint_id END AND published_at IS NOT NULL)
 OR (TG_OP='UPDATE' AND EXISTS(SELECT 1 FROM exam_blueprint WHERE id=NEW.blueprint_id AND published_at IS NOT NULL)) THEN
  RAISE EXCEPTION 'Published blueprint quotas immutable';
 END IF;
 IF TG_OP='DELETE' THEN RETURN OLD; END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER exam_quota_freeze BEFORE INSERT OR UPDATE OR DELETE ON exam_blueprint_quota FOR EACH ROW EXECUTE FUNCTION freeze_exam_quota();

CREATE TABLE exam_attempt (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 user_id uuid NOT NULL,
 goal_id uuid NOT NULL,
 matrix_id uuid NOT NULL,
 blueprint_id uuid NOT NULL,
 start_request uuid NOT NULL,
 status text NOT NULL DEFAULT 'active' CHECK(status IN ('active','submitted','expired')),
 revision int NOT NULL DEFAULT 1 CHECK(revision>0),
 started_at timestamptz NOT NULL,
 deadline_at timestamptz NOT NULL CHECK(deadline_at>started_at),
 finished_at timestamptz,
 form_sha256 text NOT NULL CHECK(form_sha256~'^[0-9a-f]{64}$'),
 FOREIGN KEY(goal_id,user_id) REFERENCES student_goal(id,user_id) ON DELETE CASCADE,
 FOREIGN KEY(goal_id,matrix_id) REFERENCES student_goal(id,matrix_id) ON DELETE CASCADE,
 FOREIGN KEY(blueprint_id,matrix_id) REFERENCES exam_blueprint(id,matrix_id),
 UNIQUE(user_id,start_request),
 CHECK((status='active')=(finished_at IS NULL))
);
CREATE UNIQUE INDEX exam_one_active ON exam_attempt(user_id) WHERE status='active';
CREATE INDEX exam_expiry ON exam_attempt(deadline_at) WHERE status='active';
CREATE TABLE exam_attempt_item (
 attempt_id uuid NOT NULL REFERENCES exam_attempt(id) ON DELETE CASCADE,
 position int NOT NULL CHECK(position>0),
 item_id uuid NOT NULL REFERENCES diagnostic_item(id),
 skill_id uuid NOT NULL REFERENCES curriculum_skill(id),
 family text NOT NULL,
 prompt text NOT NULL,
 options text[] NOT NULL CHECK(cardinality(options)=4),
 correct_index int NOT NULL CHECK(correct_index BETWEEN 0 AND 3),
 difficulty int NOT NULL CHECK(difficulty BETWEEN 1 AND 3),
 expected_seconds int NOT NULL CHECK(expected_seconds BETWEEN 30 AND 240),
 source_url text NOT NULL,
 rights text NOT NULL,
 choice int CHECK(choice BETWEEN 0 AND 3),
 flagged boolean NOT NULL DEFAULT false,
 answered_at timestamptz,
 CHECK((choice IS NULL)=(answered_at IS NULL)),
 PRIMARY KEY(attempt_id,position),
 UNIQUE(attempt_id,family)
);
CREATE INDEX exam_seen_family ON exam_attempt_item(family,attempt_id);
CREATE TABLE exam_response_request (
 attempt_id uuid NOT NULL REFERENCES exam_attempt(id) ON DELETE CASCADE,
 request_id uuid NOT NULL,
 operation text NOT NULL CHECK(operation IN ('save','submit')),
 payload_sha256 text NOT NULL CHECK(payload_sha256~'^[0-9a-f]{64}$'),
 created_at timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY(attempt_id,request_id)
);
CREATE FUNCTION freeze_exam_snapshot() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 IF (to_jsonb(NEW)-ARRAY['choice','flagged','answered_at']) IS DISTINCT FROM (to_jsonb(OLD)-ARRAY['choice','flagged','answered_at'])
 OR EXISTS(SELECT 1 FROM exam_attempt WHERE id=OLD.attempt_id AND status<>'active') THEN
  RAISE EXCEPTION 'Exam snapshot or finished response immutable';
 END IF;
 RETURN NEW;
END $$;
CREATE FUNCTION verify_exam_snapshot_insert() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE limit_count int;
BEGIN
 SELECT q.quantity INTO limit_count
 FROM exam_attempt a JOIN exam_blueprint_quota q ON q.blueprint_id=a.blueprint_id AND q.skill_id=NEW.skill_id AND q.difficulty=NEW.difficulty
 JOIN student_goal_skill gs ON gs.goal_id=a.goal_id AND gs.skill_id=q.skill_id
 JOIN diagnostic_item i ON i.id=NEW.item_id AND i.skill_id=NEW.skill_id AND i.family=NEW.family AND i.difficulty=NEW.difficulty
 WHERE a.id=NEW.attempt_id AND a.status='active' AND i.purpose='simulation' AND i.published_at IS NOT NULL
 AND (i.prompt,i.options,i.correct_index,i.expected_seconds,i.source_url,i.rights)=(NEW.prompt,NEW.options,NEW.correct_index,NEW.expected_seconds,NEW.source_url,NEW.rights);
 IF limit_count IS NULL OR (SELECT count(*) FROM exam_attempt_item WHERE attempt_id=NEW.attempt_id AND skill_id=NEW.skill_id AND difficulty=NEW.difficulty)>=limit_count THEN
  RAISE EXCEPTION 'Invalid exam snapshot scope or quota';
 END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER exam_snapshot_insert BEFORE INSERT ON exam_attempt_item FOR EACH ROW EXECUTE FUNCTION verify_exam_snapshot_insert();
CREATE FUNCTION freeze_exam_attempt() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 IF OLD.status<>'active' OR NEW.revision<>OLD.revision+1 OR
  (to_jsonb(NEW)-ARRAY['status','revision','finished_at']) IS DISTINCT FROM (to_jsonb(OLD)-ARRAY['status','revision','finished_at']) THEN
  RAISE EXCEPTION 'Exam attempt immutable';
 END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER exam_attempt_freeze BEFORE UPDATE ON exam_attempt FOR EACH ROW EXECUTE FUNCTION freeze_exam_attempt();
CREATE TRIGGER exam_snapshot_freeze BEFORE UPDATE ON exam_attempt_item FOR EACH ROW EXECUTE FUNCTION freeze_exam_snapshot();

-- A common exposure view protects independent forms in every objective pool,
-- including skipped/blank reserved items, not only scored responses.
CREATE VIEW objective_family_exposure AS
 SELECT g.user_id,i.family FROM diagnostic_response r JOIN diagnostic_item i ON i.id=r.item_id JOIN diagnostic_session d ON d.id=r.session_id JOIN student_goal g ON g.id=d.goal_id
 UNION ALL SELECT g.user_id,i.family FROM learning_assessment_item r JOIN diagnostic_item i ON i.id=r.item_id JOIN learning_assessment a ON a.id=r.assessment_id JOIN student_goal g ON g.id=a.goal_id
 UNION ALL SELECT a.user_id,i.family FROM exam_attempt_item i JOIN exam_attempt a ON a.id=i.attempt_id;

-- Simulation has an objective observation only once submitted or expired;
-- unanswered items are not cognitive errors.
CREATE VIEW exam_source_evidence AS
 SELECT a.user_id,i.skill_id,'objective'::text source_kind,'exam:'||a.id::text||':'||i.position source_key,1 source_version,i.family,
  'simulation'::text context,(i.choice=i.correct_index)::int::numeric score,NULL::text memory_rating,true independent,NULL::boolean human_reviewed,i.difficulty,i.answered_at occurred_at
 FROM exam_attempt_item i JOIN exam_attempt a ON a.id=i.attempt_id
 WHERE a.status IN('submitted','expired') AND i.choice IS NOT NULL;

CREATE OR REPLACE VIEW source_learning_evidence AS
 SELECT g.user_id,i.skill_id,'diagnostic'::text source_kind,r.id::text source_key,1 source_version,i.family,
  'diagnostic'::text context,r.correct::int::numeric score,NULL::text memory_rating,true independent,NULL::boolean human_reviewed,i.difficulty,r.answered_at occurred_at
 FROM diagnostic_response r JOIN diagnostic_item i ON i.id=r.item_id JOIN diagnostic_session d ON d.id=r.session_id JOIN student_goal g ON g.id=d.goal_id
 WHERE r.status='answered'
 UNION ALL
 SELECT g.user_id,i.skill_id,'objective',a.id::text||':'||r.position,1,i.family,a.kind,r.correct::int::numeric,NULL,true,NULL,i.difficulty,r.answered_at
 FROM learning_assessment_item r JOIN diagnostic_item i ON i.id=r.item_id JOIN learning_assessment a ON a.id=r.assessment_id JOIN student_goal g ON g.id=a.goal_id
 WHERE r.choice IS NOT NULL
 UNION ALL
 SELECT a.owner_id,e.skill_id,CASE WHEN essay.attempt_id IS NULL THEN 'open' ELSE 'essay' END,a.id::text,v.version,e.family,
  CASE WHEN essay.attempt_id IS NULL THEN 'formative' ELSE 'essay_formative' END,v.score::numeric/100,NULL,false,v.assessor_id IS NOT NULL,NULL,v.created_at
 FROM open_attempt_assessment v JOIN open_attempt a ON a.id=v.attempt_id JOIN editorial_entry e ON e.id=a.entry_id LEFT JOIN essay_attempt essay ON essay.attempt_id=a.id
 UNION ALL
 SELECT r.user_id,c.skill_id,'fsrs',r.request_id::text,r.review_version,NULL,r.policy_version,NULL,r.rating,false,NULL,NULL,r.occurred_at
 FROM flashcard_review_event r JOIN flashcard c ON c.id=r.flashcard_id
 UNION ALL SELECT * FROM exam_source_evidence;
