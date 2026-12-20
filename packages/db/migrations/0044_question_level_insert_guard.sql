-- The level invariant must also hold for directly seeded and imported drafts.
-- No existing reviewed revision is modified.
CREATE OR REPLACE FUNCTION freeze_reviewed_level() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 IF TG_OP='UPDATE' THEN
   IF OLD.state IN ('submitted','published','superseded') AND
     (NEW.academic_level,NEW.level_reason) IS DISTINCT FROM (OLD.academic_level,OLD.level_reason) THEN
     RAISE EXCEPTION 'Question level requires a new draft revision';
   END IF;
 END IF;
 IF NEW.academic_level<>'unclassified' AND NOT EXISTS(SELECT 1 FROM editorial_entry WHERE id=NEW.entry_id AND kind='open_question') THEN
   RAISE EXCEPTION 'Academic level applicable only to questions';
 END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER question_level_insert_guard BEFORE INSERT ON editorial_revision
 FOR EACH ROW EXECUTE FUNCTION freeze_reviewed_level();
