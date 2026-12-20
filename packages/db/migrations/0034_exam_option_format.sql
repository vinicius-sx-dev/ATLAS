-- Permit institutional-style five-alternative objective forms without
-- silently mixing formats. Existing blueprints retain four alternatives.
ALTER TABLE diagnostic_item DROP CONSTRAINT diagnostic_item_options_check,
 DROP CONSTRAINT diagnostic_item_correct_index_check;
ALTER TABLE diagnostic_item ADD CONSTRAINT diagnostic_item_option_format CHECK(
 array_position(options,NULL) IS NULL AND
 (cardinality(options)=4 OR (purpose='simulation' AND cardinality(options)=5)) AND
 correct_index>=0 AND correct_index<cardinality(options));
ALTER TABLE exam_blueprint DROP CONSTRAINT exam_blueprint_duration_seconds_check,
 ADD CONSTRAINT exam_blueprint_duration_seconds_check CHECK(duration_seconds BETWEEN 300 AND 21600),
 ADD COLUMN option_count int NOT NULL DEFAULT 4 CHECK(option_count IN (4,5));
ALTER TABLE exam_attempt_item DROP CONSTRAINT exam_attempt_item_options_check,
 DROP CONSTRAINT exam_attempt_item_correct_index_check,
 DROP CONSTRAINT exam_attempt_item_choice_check;
ALTER TABLE exam_attempt_item ADD CONSTRAINT exam_attempt_item_option_format CHECK(
 cardinality(options) IN (4,5) AND array_position(options,NULL) IS NULL AND
 correct_index>=0 AND correct_index<cardinality(options) AND
 (choice IS NULL OR (choice>=0 AND choice<cardinality(options))));
CREATE OR REPLACE FUNCTION validate_exam_option_count() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 IF NOT EXISTS(SELECT 1 FROM exam_attempt a JOIN exam_blueprint b ON b.id=a.blueprint_id
  WHERE a.id=NEW.attempt_id AND cardinality(NEW.options)=b.option_count) THEN
  RAISE EXCEPTION 'Exam option count differs from blueprint';
 END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER exam_option_format_guard BEFORE INSERT ON exam_attempt_item FOR EACH ROW EXECUTE FUNCTION validate_exam_option_count();
