-- Independently reviewed linked learning assets, with evidence of authorization.
-- The original asset stays on the rights holder's server; this is not a media mirror.
ALTER TABLE editorial_entry DROP CONSTRAINT editorial_entry_kind_check;
ALTER TABLE editorial_entry ADD CONSTRAINT editorial_entry_kind_check
 CHECK(kind IN ('lesson','open_question','resource','diagram','video','reading'));
ALTER TABLE editorial_block DROP CONSTRAINT editorial_block_kind_check;
ALTER TABLE editorial_block ADD CONSTRAINT editorial_block_kind_check CHECK(kind IN (
 'theory','formula','example','figure','reference','prompt','rubric','description','external_link',
 'resource_author','resource_edition','resource_language','resource_level','resource_access','resource_checked',
 'media_license','media_locator'));
CREATE OR REPLACE FUNCTION verify_resource_metadata() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE material_kind text; fields text[];
BEGIN
 IF NEW.state NOT IN ('submitted','published') OR NEW.state IS NOT DISTINCT FROM OLD.state THEN RETURN NEW; END IF;
 SELECT kind INTO material_kind FROM editorial_entry WHERE id=NEW.entry_id;
 IF material_kind NOT IN ('resource','diagram','video','reading') THEN RETURN NEW; END IF;
 fields:=ARRAY['description','external_link','resource_author','resource_edition','resource_language','resource_level','resource_access','resource_checked'];
 IF material_kind<>'resource' THEN fields:=fields||ARRAY['media_license','media_locator','reference']; END IF;
 IF (SELECT count(*) FROM editorial_block WHERE entry_id=NEW.entry_id AND revision=NEW.revision)<>cardinality(fields)
 OR EXISTS(SELECT 1 FROM unnest(fields) field WHERE (SELECT count(*) FROM editorial_block b WHERE b.entry_id=NEW.entry_id AND b.revision=NEW.revision AND b.kind=field)<>1) THEN
   RAISE EXCEPTION 'Resource bibliographic metadata required';
 END IF;
 IF NOT EXISTS(SELECT 1 FROM editorial_block b WHERE b.entry_id=NEW.entry_id AND b.revision=NEW.revision AND b.kind='resource_checked'
   AND b.body~'^\d{4}-\d{2}-\d{2}$' AND b.body::date<=current_date) THEN
   RAISE EXCEPTION 'Resource verification date invalid';
 END IF;
 IF material_kind<>'resource' AND NOT EXISTS(SELECT 1 FROM editorial_block b WHERE b.entry_id=NEW.entry_id AND b.revision=NEW.revision AND b.kind='media_license'
 AND b.body IN ('ORIGINAL','PUBLIC_DOMAIN','CC0-1.0','CC-BY-3.0','CC-BY-4.0','CC-BY-SA-3.0','CC-BY-SA-4.0','CC-BY-NC-SA-4.0','CC-BY-NC-SA-3.0','AUTHORIZED')) THEN
   RAISE EXCEPTION 'Media rights evidence required';
 END IF;
 RETURN NEW;
END $$;
