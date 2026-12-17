-- Editorially assigned module labels are attached to specific matrix versions.
-- Null preserves previously reviewed scope as a single-skill unit.
ALTER TABLE curriculum_matrix_skill ADD COLUMN module_label text
 CHECK(module_label IS NULL OR length(trim(module_label)) BETWEEN 1 AND 120);
CREATE FUNCTION freeze_module_label() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 IF NEW.module_label IS DISTINCT FROM OLD.module_label AND
 EXISTS(SELECT 1 FROM curriculum_matrix WHERE id=OLD.matrix_id AND published_at IS NOT NULL) THEN
  RAISE EXCEPTION 'Published matrix module immutable';
 END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER curriculum_module_freeze BEFORE UPDATE ON curriculum_matrix_skill FOR EACH ROW EXECUTE FUNCTION freeze_module_label();
