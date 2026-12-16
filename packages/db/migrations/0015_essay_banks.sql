ALTER TABLE essay_theme DROP CONSTRAINT essay_theme_rubric_version_check;
ALTER TABLE essay_theme ADD CONSTRAINT essay_theme_rubric_version_check
    CHECK (rubric_version IN ('enem-2025-v1','ita-2027-atlas1'));

CREATE TABLE essay_practice_response (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    attempt_id uuid NOT NULL REFERENCES essay_attempt(attempt_id) ON DELETE CASCADE,
    assessment_version integer NOT NULL,
    criterion integer NOT NULL,
    response text NOT NULL CHECK (char_length(btrim(response)) BETWEEN 1 AND 4000),
    created_at timestamptz NOT NULL DEFAULT now(),
    FOREIGN KEY (attempt_id,assessment_version,criterion)
        REFERENCES open_attempt_mark(attempt_id,version,criterion) ON DELETE CASCADE
);
