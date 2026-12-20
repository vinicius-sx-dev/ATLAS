-- The original published row remains immutable. New submissions require a
-- solution via the editorial service; historical rows without one are
-- reported as incomplete rather than silently inventing an explanation.
ALTER TABLE diagnostic_item ADD COLUMN solution text CHECK(solution IS NULL OR length(trim(solution)) BETWEEN 20 AND 8000);
ALTER TABLE exam_attempt_item ADD COLUMN solution text;
-- Exam forms include the frozen solution, which is never served before submit.
CREATE OR REPLACE FUNCTION verify_exam_snapshot_insert() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE limit_count int;
BEGIN
 SELECT q.quantity INTO limit_count
 FROM exam_attempt a JOIN exam_blueprint_quota q ON q.blueprint_id=a.blueprint_id AND q.skill_id=NEW.skill_id AND q.difficulty=NEW.difficulty
 JOIN student_goal_skill gs ON gs.goal_id=a.goal_id AND gs.skill_id=q.skill_id
 JOIN diagnostic_item i ON i.id=NEW.item_id AND i.skill_id=NEW.skill_id AND i.family=NEW.family AND i.difficulty=NEW.difficulty
 WHERE a.id=NEW.attempt_id AND a.status='active' AND i.purpose='simulation' AND i.published_at IS NOT NULL
 AND (i.prompt,i.options,i.correct_index,i.expected_seconds,i.source_url,i.rights)=(NEW.prompt,NEW.options,NEW.correct_index,NEW.expected_seconds,NEW.source_url,NEW.rights)
 AND i.solution IS NOT DISTINCT FROM NEW.solution;
 IF limit_count IS NULL OR (SELECT count(*) FROM exam_attempt_item WHERE attempt_id=NEW.attempt_id AND skill_id=NEW.skill_id AND difficulty=NEW.difficulty)>=limit_count THEN
  RAISE EXCEPTION 'Invalid exam snapshot scope or quota';
 END IF;
 RETURN NEW;
END $$;
