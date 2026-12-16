CREATE TABLE curriculum_matrix_editorial (
    matrix_id uuid PRIMARY KEY REFERENCES curriculum_matrix(id),
    author_id uuid REFERENCES atlas_user(id) ON DELETE SET NULL,
    reviewer_id uuid REFERENCES atlas_user(id) ON DELETE SET NULL,
    state text NOT NULL DEFAULT 'draft' CHECK (state IN ('draft', 'submitted', 'published', 'retired')),
    updated_at timestamptz NOT NULL DEFAULT now()
);
