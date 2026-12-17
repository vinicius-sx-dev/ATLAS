ALTER TABLE study_assessment_activity ADD COLUMN reasoning_assignment_id uuid UNIQUE REFERENCES reasoning_assignment(id) ON DELETE CASCADE;
ALTER TABLE study_assessment_activity DROP CONSTRAINT study_assessment_activity_kind_check,
 DROP CONSTRAINT study_assessment_activity_check,
 DROP CONSTRAINT study_assessment_activity_check2;
ALTER TABLE study_assessment_activity ADD CONSTRAINT planned_kind CHECK(kind IN ('practice','module_check','proficiency','retention','reasoning')),
 ADD CONSTRAINT planned_skill CHECK((kind IN ('practice','module_check','reasoning'))=(skill_id IS NOT NULL)),
 ADD CONSTRAINT planned_completion CHECK(completed_at IS NULL OR assessment_id IS NOT NULL OR reasoning_assignment_id IS NOT NULL),
 ADD CONSTRAINT planned_reasoning_scope CHECK((kind='reasoning' AND assessment_id IS NULL) OR (kind<>'reasoning' AND reasoning_assignment_id IS NULL));
CREATE FUNCTION validate_planned_reasoning() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 IF NEW.reasoning_assignment_id IS NOT NULL AND NOT EXISTS(SELECT 1 FROM reasoning_assignment ra WHERE ra.id=NEW.reasoning_assignment_id AND ra.user_id=NEW.user_id AND ra.goal_id=NEW.goal_id AND ra.skill_id=NEW.skill_id AND (NEW.completed_at IS NULL OR NEW.completed_at=ra.submitted_at)) THEN
  RAISE EXCEPTION 'Invalid planned reasoning scope';
 END IF;
 IF TG_OP='UPDATE' AND OLD.reasoning_assignment_id IS NOT NULL AND OLD.reasoning_assignment_id IS DISTINCT FROM NEW.reasoning_assignment_id THEN RAISE EXCEPTION 'Planned reasoning immutable'; END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER planned_reasoning_guard BEFORE INSERT OR UPDATE ON study_assessment_activity FOR EACH ROW EXECUTE FUNCTION validate_planned_reasoning();
