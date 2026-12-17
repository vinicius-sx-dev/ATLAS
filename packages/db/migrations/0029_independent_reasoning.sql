-- Independent reasoning is a separately reserved, human-reviewed assessment.
ALTER TABLE editorial_entry ADD COLUMN assessment_purpose text NOT NULL DEFAULT 'formative'
 CHECK(assessment_purpose IN ('formative','independent_reasoning') AND (kind='open_question' OR assessment_purpose='formative'));
ALTER TABLE curriculum_matrix_skill ADD COLUMN reasoning_required boolean NOT NULL DEFAULT false;
CREATE FUNCTION freeze_reasoning_configuration() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 IF TG_TABLE_NAME='editorial_entry' THEN
  IF OLD.assessment_purpose IS DISTINCT FROM NEW.assessment_purpose THEN RAISE EXCEPTION 'Question purpose immutable'; END IF;
 ELSE
  IF OLD.reasoning_required IS DISTINCT FROM NEW.reasoning_required AND
    EXISTS(SELECT 1 FROM curriculum_matrix WHERE id=OLD.matrix_id AND published_at IS NOT NULL)
  THEN RAISE EXCEPTION 'Published reasoning gate immutable'; END IF;
 END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER editorial_purpose_freeze BEFORE UPDATE ON editorial_entry FOR EACH ROW EXECUTE FUNCTION freeze_reasoning_configuration();
CREATE TRIGGER matrix_reasoning_freeze BEFORE UPDATE ON curriculum_matrix_skill FOR EACH ROW EXECUTE FUNCTION freeze_reasoning_configuration();
CREATE TABLE reasoning_assignment (
 sequence bigint GENERATED ALWAYS AS IDENTITY UNIQUE,
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 user_id uuid NOT NULL,
 goal_id uuid NOT NULL,
 skill_id uuid NOT NULL,
 check_id uuid NOT NULL REFERENCES learning_assessment(id) ON DELETE CASCADE,
 entry_id uuid NOT NULL,
 question_revision int NOT NULL,
 family text NOT NULL,
 started_at timestamptz NOT NULL,
 deadline_at timestamptz NOT NULL CHECK(deadline_at>started_at),
 submitted_at timestamptz,
 attempt_id uuid UNIQUE REFERENCES open_attempt(id) ON DELETE CASCADE,
 FOREIGN KEY(goal_id,user_id) REFERENCES student_goal(id,user_id) ON DELETE CASCADE,
 FOREIGN KEY(goal_id,skill_id) REFERENCES student_goal_skill(goal_id,skill_id) ON DELETE CASCADE,
 FOREIGN KEY(entry_id,question_revision) REFERENCES editorial_revision(entry_id,revision),
 UNIQUE(user_id,family),
 CHECK((submitted_at IS NULL)=(attempt_id IS NULL)),
 CHECK(submitted_at IS NULL OR (submitted_at>=started_at AND submitted_at<=deadline_at))
);
CREATE INDEX reasoning_check ON reasoning_assignment(check_id,started_at DESC);
CREATE FUNCTION guard_reasoning_assignment() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 IF TG_OP='INSERT' THEN
  IF NOT EXISTS(SELECT 1 FROM learning_assessment a JOIN editorial_entry e ON e.id=NEW.entry_id
   JOIN editorial_revision r ON r.entry_id=e.id AND r.revision=NEW.question_revision
   WHERE a.id=NEW.check_id AND a.goal_id=NEW.goal_id AND a.skill_id=NEW.skill_id AND a.kind='module_check'
   AND a.status='passed' AND e.skill_id=NEW.skill_id AND e.family=NEW.family AND e.assessment_purpose='independent_reasoning'
   AND e.retired_at IS NULL AND r.state='published') THEN RAISE EXCEPTION 'Invalid reasoning assignment scope'; END IF;
 ELSE
  IF OLD.attempt_id IS NOT NULL OR (to_jsonb(NEW)-ARRAY['attempt_id','submitted_at']) IS DISTINCT FROM
     (to_jsonb(OLD)-ARRAY['attempt_id','submitted_at']) OR NOT EXISTS(SELECT 1 FROM open_attempt a
      WHERE a.id=NEW.attempt_id AND a.owner_id=NEW.user_id AND a.entry_id=NEW.entry_id AND a.question_revision=NEW.question_revision)
  THEN RAISE EXCEPTION 'Reasoning assignment immutable'; END IF;
 END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER reasoning_assignment_guard BEFORE INSERT OR UPDATE ON reasoning_assignment FOR EACH ROW EXECUTE FUNCTION guard_reasoning_assignment();
-- Only reserved reasoning forms contribute independent open evidence; the
-- form remains separate from the objective streams used to fit BKT.
CREATE OR REPLACE VIEW source_learning_evidence AS
 SELECT g.user_id,i.skill_id,'diagnostic'::text source_kind,r.id::text source_key,1 source_version,i.family,
  'diagnostic'::text context,r.correct::int::numeric score,NULL::text memory_rating,true independent,NULL::boolean human_reviewed,i.difficulty,r.answered_at occurred_at
 FROM diagnostic_response r JOIN diagnostic_item i ON i.id=r.item_id JOIN diagnostic_session d ON d.id=r.session_id JOIN student_goal g ON g.id=d.goal_id WHERE r.status='answered'
 UNION ALL
 SELECT g.user_id,i.skill_id,'objective',a.id::text||':'||r.position,1,i.family,a.kind,r.correct::int::numeric,NULL,true,NULL,i.difficulty,r.answered_at
 FROM learning_assessment_item r JOIN diagnostic_item i ON i.id=r.item_id JOIN learning_assessment a ON a.id=r.assessment_id JOIN student_goal g ON g.id=a.goal_id WHERE r.choice IS NOT NULL
 UNION ALL
 SELECT a.owner_id,e.skill_id,CASE WHEN essay.attempt_id IS NULL THEN 'open' ELSE 'essay' END,a.id::text,v.version,e.family,
  CASE WHEN ra.id IS NOT NULL THEN 'independent_reasoning' WHEN essay.attempt_id IS NULL THEN 'formative' ELSE 'essay_formative' END,
  v.score::numeric/100,NULL,ra.id IS NOT NULL,v.assessor_id IS NOT NULL,NULL,v.created_at
 FROM open_attempt_assessment v JOIN open_attempt a ON a.id=v.attempt_id JOIN editorial_entry e ON e.id=a.entry_id
 LEFT JOIN essay_attempt essay ON essay.attempt_id=a.id LEFT JOIN reasoning_assignment ra ON ra.attempt_id=a.id
 UNION ALL
 SELECT r.user_id,c.skill_id,'fsrs',r.request_id::text,r.review_version,NULL,r.policy_version,NULL,r.rating,false,NULL,NULL,r.occurred_at
 FROM flashcard_review_event r JOIN flashcard c ON c.id=r.flashcard_id
 UNION ALL SELECT * FROM exam_source_evidence;
