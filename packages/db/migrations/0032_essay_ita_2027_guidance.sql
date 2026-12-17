-- Keep historic scores attached to their original policy.
ALTER TABLE essay_theme DROP CONSTRAINT essay_theme_rubric_version_check;
ALTER TABLE essay_theme ADD CONSTRAINT essay_theme_rubric_version_check
 CHECK(rubric_version IN ('enem-2025-v1','enem-2026-v1','ita-2027-atlas1','ita-2027-atlas2'));
CREATE FUNCTION freeze_essay_theme_policy() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 IF (OLD.entry_id,OLD.revision,OLD.rubric_version) IS DISTINCT FROM (NEW.entry_id,NEW.revision,NEW.rubric_version) THEN
  RAISE EXCEPTION 'Essay theme policy immutable';
 END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER essay_theme_policy_guard BEFORE UPDATE ON essay_theme FOR EACH ROW EXECUTE FUNCTION freeze_essay_theme_policy();
