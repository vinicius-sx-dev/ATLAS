-- Final proficiency requires a separate unseen written assessment for each reasoning-required skill.
CREATE OR REPLACE FUNCTION guard_reasoning_assignment() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 IF TG_OP='INSERT' THEN
  IF NOT EXISTS(SELECT 1 FROM learning_assessment a JOIN editorial_entry e ON e.id=NEW.entry_id
   JOIN editorial_revision r ON r.entry_id=e.id AND r.revision=NEW.question_revision
   WHERE a.id=NEW.check_id AND a.goal_id=NEW.goal_id AND ((a.skill_id=NEW.skill_id AND a.kind='module_check') OR (a.kind='proficiency' AND EXISTS(SELECT 1 FROM student_goal_skill gs JOIN curriculum_matrix_skill ms ON ms.matrix_id=gs.matrix_id AND ms.skill_id=gs.skill_id WHERE gs.goal_id=NEW.goal_id AND gs.skill_id=NEW.skill_id AND ms.reasoning_required)))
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
