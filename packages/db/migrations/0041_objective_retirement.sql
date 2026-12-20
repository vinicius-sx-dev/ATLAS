-- Keep published item immutable, with a separate append-only withdrawal record.
CREATE TABLE objective_item_retirement(
 item_id uuid PRIMARY KEY REFERENCES diagnostic_item(id),
 actor_id uuid NOT NULL REFERENCES atlas_user(id),
 reason text NOT NULL CHECK (length(trim(reason)) BETWEEN 20 AND 1000),
 retired_at timestamptz NOT NULL DEFAULT now()
);
CREATE FUNCTION guard_objective_retirement() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE original diagnostic_item%ROWTYPE;
BEGIN
 IF TG_OP<>'INSERT' THEN RAISE EXCEPTION 'Objective retirement is append-only'; END IF;
 SELECT * INTO original FROM diagnostic_item WHERE id=NEW.item_id FOR UPDATE;
 IF NOT FOUND OR original.published_at IS NULL THEN RAISE EXCEPTION 'Only published objective items may be retired'; END IF;
 IF NOT EXISTS(SELECT 1 FROM atlas_user u WHERE u.id=NEW.actor_id AND u.verified_at IS NOT NULL AND
  (u.role IN('reviewer','admin') OR (u.role='editor' AND u.id=original.author_id))) THEN
  RAISE EXCEPTION 'Objective retirement not authorized';
 END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER objective_retirement_guard BEFORE INSERT OR UPDATE OR DELETE ON objective_item_retirement
 FOR EACH ROW EXECUTE FUNCTION guard_objective_retirement();

-- A selection already committed remains readable and gradable. New selection
-- and withdrawal serialize on the original item, including direct SQL.
CREATE FUNCTION reject_retired_objective_selection() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 PERFORM 1 FROM diagnostic_item WHERE id=NEW.item_id FOR SHARE;
 IF EXISTS(SELECT 1 FROM objective_item_retirement WHERE item_id=NEW.item_id) THEN
  RAISE EXCEPTION 'Objective item retired: new selection forbidden';
 END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER diagnostic_retired_guard BEFORE INSERT ON diagnostic_response
 FOR EACH ROW EXECUTE FUNCTION reject_retired_objective_selection();
CREATE TRIGGER learning_retired_guard BEFORE INSERT ON learning_assessment_item
 FOR EACH ROW EXECUTE FUNCTION reject_retired_objective_selection();
CREATE TRIGGER exam_retired_guard BEFORE INSERT ON exam_attempt_item
 FOR EACH ROW EXECUTE FUNCTION reject_retired_objective_selection();
