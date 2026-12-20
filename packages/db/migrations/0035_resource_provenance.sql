-- New external-resource revisions have explicit bibliographic fields and
-- verification dates. Old entries, if any, remain visible but cannot count
-- toward verified inventory until revised and independently reviewed.
ALTER TABLE editorial_block DROP CONSTRAINT editorial_block_kind_check;
ALTER TABLE editorial_block ADD CONSTRAINT editorial_block_kind_check CHECK(kind IN (
 'theory','formula','example','figure','reference','prompt','rubric','description','external_link',
 'resource_author','resource_edition','resource_language','resource_level','resource_access','resource_checked'));
CREATE FUNCTION verify_resource_metadata() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 IF NEW.state IN ('submitted','published') AND NEW.state IS DISTINCT FROM OLD.state AND
 EXISTS(SELECT 1 FROM editorial_entry e WHERE e.id=NEW.entry_id AND e.kind='resource') THEN
 IF EXISTS(SELECT 1 FROM unnest(ARRAY['description','external_link','resource_author','resource_edition','resource_language','resource_level','resource_access','resource_checked']) field
   WHERE (SELECT count(*) FROM editorial_block b WHERE b.entry_id=NEW.entry_id AND b.revision=NEW.revision AND b.kind=field)<>1) THEN
   RAISE EXCEPTION 'Resource bibliographic metadata required';
 END IF;
 IF NOT EXISTS(SELECT 1 FROM editorial_block b WHERE b.entry_id=NEW.entry_id AND b.revision=NEW.revision AND b.kind='resource_checked'
   AND b.body~'^\d{4}-\d{2}-\d{2}$' AND b.body::date<=current_date) THEN
   RAISE EXCEPTION 'Resource verification date invalid';
 END IF;
 END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER resource_metadata_guard BEFORE UPDATE ON editorial_revision FOR EACH ROW EXECUTE FUNCTION verify_resource_metadata();
