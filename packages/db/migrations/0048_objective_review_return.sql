ALTER TABLE diagnostic_item ADD COLUMN return_reason text
 CHECK (return_reason IS NULL OR (published_at IS NULL AND length(btrim(return_reason)) BETWEEN 20 AND 2000));

CREATE TABLE objective_review_return (
 item_id uuid NOT NULL REFERENCES diagnostic_item(id),
 revision integer NOT NULL CHECK (revision >= 1),
 reviewer_id uuid NOT NULL REFERENCES atlas_user(id),
 reason text NOT NULL CHECK (length(btrim(reason)) BETWEEN 20 AND 2000),
 returned_at timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY (item_id, revision)
);

CREATE FUNCTION keep_objective_review_return() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 RAISE EXCEPTION 'Objective review return history is append-only';
END
$$;

CREATE TRIGGER objective_review_return_append_only
 BEFORE UPDATE OR DELETE ON objective_review_return
 FOR EACH ROW EXECUTE FUNCTION keep_objective_review_return();
