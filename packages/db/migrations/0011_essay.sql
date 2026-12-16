CREATE TABLE essay_theme (
    entry_id uuid NOT NULL,
    revision integer NOT NULL,
    rubric_version text NOT NULL CHECK (rubric_version = 'enem-2025-v1'),
    registered_by uuid REFERENCES atlas_user(id) ON DELETE SET NULL,
    created_at timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (entry_id,revision),
    FOREIGN KEY (entry_id,revision) REFERENCES editorial_revision(entry_id,revision)
);

CREATE TABLE essay_attempt (
    attempt_id uuid PRIMARY KEY REFERENCES open_attempt(id) ON DELETE CASCADE,
    entry_id uuid NOT NULL,
    revision integer NOT NULL,
    rewrite_of uuid REFERENCES essay_attempt(attempt_id) ON DELETE SET NULL,
    FOREIGN KEY (entry_id,revision) REFERENCES essay_theme(entry_id,revision),
    CHECK (rewrite_of IS NULL OR rewrite_of <> attempt_id)
);
