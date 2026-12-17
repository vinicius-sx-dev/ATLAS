-- Canonical immutable observations with source/version identity. The four
-- source streams are reconciled into one ledger by commit-time triggers.
CREATE TABLE learning_evidence_event (
 id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 user_id uuid NOT NULL REFERENCES atlas_user(id) ON DELETE CASCADE,
 skill_id uuid NOT NULL REFERENCES curriculum_skill(id),
 source_kind text NOT NULL CHECK(source_kind IN ('diagnostic','objective','open','essay','fsrs')),
 source_key text NOT NULL,
 source_version integer NOT NULL CHECK(source_version>0),
 family text,
 context text NOT NULL,
 score numeric CHECK(score BETWEEN 0 AND 1),
 memory_rating text CHECK(memory_rating IN ('again','hard','good','easy')),
 independent boolean NOT NULL,
 human_reviewed boolean,
 difficulty integer CHECK(difficulty BETWEEN 1 AND 3),
 occurred_at timestamptz NOT NULL,
 recorded_at timestamptz NOT NULL DEFAULT now(),
 UNIQUE(user_id,source_kind,source_key,source_version)
);
CREATE FUNCTION reject_evidence_update() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN RAISE EXCEPTION 'Evidence is append-only; corrections require a new source version'; END $$;
CREATE TRIGGER evidence_immutable BEFORE UPDATE ON learning_evidence_event FOR EACH ROW EXECUTE FUNCTION reject_evidence_update();
CREATE INDEX learning_evidence_owner_skill ON learning_evidence_event(user_id,skill_id,occurred_at,id);

CREATE VIEW source_learning_evidence AS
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
 FROM flashcard_review_event r JOIN flashcard c ON c.id=r.flashcard_id;

-- Existing authoritative records only; no inferred observations or synthetic filling.
INSERT INTO learning_evidence_event(user_id,skill_id,source_kind,source_key,source_version,family,context,score,memory_rating,independent,human_reviewed,difficulty,occurred_at)
 SELECT * FROM source_learning_evidence ON CONFLICT DO NOTHING;

CREATE FUNCTION append_learning_evidence() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE key text; kind text; version int; owner_id uuid;
BEGIN
 CASE TG_TABLE_NAME
  WHEN 'diagnostic_response' THEN
   IF NEW.status<>'answered' THEN RETURN NEW; END IF;
   key:=NEW.id::text; kind:='diagnostic'; version:=1;
  WHEN 'learning_assessment_item' THEN
   IF NEW.choice IS NULL THEN RETURN NEW; END IF;
   key:=NEW.assessment_id::text||':'||NEW.position; kind:='objective'; version:=1;
  WHEN 'open_attempt_assessment' THEN
   key:=NEW.attempt_id::text; version:=NEW.version;
   kind:=CASE WHEN EXISTS(SELECT 1 FROM essay_attempt WHERE attempt_id=NEW.attempt_id) THEN 'essay' ELSE 'open' END;
  WHEN 'flashcard_review_event' THEN
   key:=NEW.request_id::text; kind:='fsrs'; version:=NEW.review_version; owner_id:=NEW.user_id;
 END CASE;
 INSERT INTO learning_evidence_event(user_id,skill_id,source_kind,source_key,source_version,family,context,score,memory_rating,independent,human_reviewed,difficulty,occurred_at)
 SELECT * FROM source_learning_evidence s WHERE s.source_kind=kind AND s.source_key=key AND s.source_version=version AND (owner_id IS NULL OR s.user_id=owner_id)
 ON CONFLICT DO NOTHING;
 RETURN NEW;
END $$;
CREATE CONSTRAINT TRIGGER ledger_diagnostic AFTER INSERT OR UPDATE ON diagnostic_response DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION append_learning_evidence();
CREATE CONSTRAINT TRIGGER ledger_objective AFTER INSERT OR UPDATE ON learning_assessment_item DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION append_learning_evidence();
CREATE CONSTRAINT TRIGGER ledger_open AFTER INSERT ON open_attempt_assessment DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION append_learning_evidence();
CREATE CONSTRAINT TRIGGER ledger_fsrs AFTER INSERT ON flashcard_review_event DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION append_learning_evidence();

CREATE VIEW current_learning_evidence AS
 SELECT DISTINCT ON(user_id,source_kind,source_key) * FROM learning_evidence_event
 ORDER BY user_id,source_kind,source_key,source_version DESC,id DESC;
