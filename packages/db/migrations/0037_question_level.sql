-- Classify actual questions independently of difficulty and audience.
-- Existing rows are unclassified; no retroactive credit for unreviewed labels.
ALTER TABLE diagnostic_item ADD COLUMN academic_level text NOT NULL DEFAULT 'unclassified'
 CHECK(academic_level IN ('unclassified','secondary','higher_education','military_advanced','civil_service')),
 ADD COLUMN level_reason text NOT NULL DEFAULT '',
 ADD CONSTRAINT diagnostic_level_reason CHECK((academic_level='unclassified' AND level_reason='') OR
 (academic_level<>'unclassified' AND length(btrim(level_reason)) BETWEEN 20 AND 1000));
ALTER TABLE editorial_revision ADD COLUMN academic_level text NOT NULL DEFAULT 'unclassified'
 CHECK(academic_level IN ('unclassified','secondary','higher_education','military_advanced','civil_service')),
 ADD COLUMN level_reason text NOT NULL DEFAULT '',
 ADD CONSTRAINT editorial_level_reason CHECK((academic_level='unclassified' AND level_reason='') OR
 (academic_level<>'unclassified' AND length(btrim(level_reason)) BETWEEN 20 AND 1000));
CREATE FUNCTION freeze_reviewed_level() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 IF OLD.state IN ('submitted','published','superseded') AND
   (NEW.academic_level,NEW.level_reason) IS DISTINCT FROM (OLD.academic_level,OLD.level_reason) THEN
   RAISE EXCEPTION 'Question level requires a new draft revision';
 END IF;
 IF NEW.academic_level<>'unclassified' AND NOT EXISTS(SELECT 1 FROM editorial_entry WHERE id=NEW.entry_id AND kind='open_question') THEN
   RAISE EXCEPTION 'Academic level applicable only to questions';
 END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER question_level_guard BEFORE UPDATE ON editorial_revision FOR EACH ROW EXECUTE FUNCTION freeze_reviewed_level();
