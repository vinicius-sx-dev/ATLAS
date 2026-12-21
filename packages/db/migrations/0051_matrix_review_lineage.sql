ALTER TABLE curriculum_matrix_editorial DROP CONSTRAINT curriculum_matrix_editorial_state_check;
ALTER TABLE curriculum_matrix_editorial ADD CONSTRAINT curriculum_matrix_editorial_state_check
 CHECK(state IN ('draft','submitted','changes_requested','published','retired'));
ALTER TABLE curriculum_matrix_editorial ADD COLUMN revision_of uuid REFERENCES curriculum_matrix(id),
 ADD CONSTRAINT matrix_revision_not_self CHECK(revision_of IS DISTINCT FROM matrix_id);
CREATE UNIQUE INDEX matrix_correction_once ON curriculum_matrix_editorial(revision_of) WHERE revision_of IS NOT NULL;

CREATE TABLE curriculum_matrix_review_return(
 matrix_id uuid PRIMARY KEY REFERENCES curriculum_matrix_editorial(matrix_id),
 reviewer_id uuid NOT NULL REFERENCES atlas_user(id),
 reason text NOT NULL CHECK(char_length(btrim(reason)) BETWEEN 20 AND 2000),
 returned_at timestamptz NOT NULL DEFAULT now()
);
CREATE FUNCTION freeze_matrix_review_return() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 RAISE EXCEPTION 'Matrix review return is immutable';
END $$;
CREATE TRIGGER matrix_review_return_immutable BEFORE UPDATE OR DELETE ON curriculum_matrix_review_return
 FOR EACH ROW EXECUTE FUNCTION freeze_matrix_review_return();
