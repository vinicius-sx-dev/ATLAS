CREATE TABLE curriculum_source (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    url text NOT NULL CHECK (url LIKE 'https://%'),
    title text NOT NULL CHECK (btrim(title) <> ''),
    publisher text NOT NULL CHECK (btrim(publisher) <> ''),
    consulted_on date NOT NULL,
    edition_label text NOT NULL,
    rights_note text NOT NULL CHECK (btrim(rights_note) <> ''),
    UNIQUE (url, edition_label)
);

CREATE TABLE curriculum_matrix (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    objective text NOT NULL CHECK (btrim(objective) <> ''),
    edition text NOT NULL CHECK (btrim(edition) <> ''),
    phase text NOT NULL CHECK (btrim(phase) <> ''),
    version integer NOT NULL CHECK (version > 0),
    source_id uuid NOT NULL REFERENCES curriculum_source(id),
    published_at timestamptz,
    retired_at timestamptz,
    CHECK (retired_at IS NULL OR published_at IS NOT NULL),
    UNIQUE (objective, edition, phase, version)
);

CREATE TABLE curriculum_skill (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    code text NOT NULL UNIQUE CHECK (btrim(code) <> ''),
    subject text NOT NULL CHECK (btrim(subject) <> ''),
    title text NOT NULL CHECK (btrim(title) <> '')
);

CREATE TABLE curriculum_matrix_skill (
    matrix_id uuid NOT NULL REFERENCES curriculum_matrix(id),
    skill_id uuid NOT NULL REFERENCES curriculum_skill(id),
    source_locator text NOT NULL CHECK (btrim(source_locator) <> ''),
    PRIMARY KEY (matrix_id, skill_id)
);

CREATE TABLE curriculum_prerequisite (
    matrix_id uuid NOT NULL,
    skill_id uuid NOT NULL,
    prerequisite_id uuid NOT NULL,
    FOREIGN KEY (matrix_id, skill_id) REFERENCES curriculum_matrix_skill(matrix_id, skill_id),
    FOREIGN KEY (matrix_id, prerequisite_id) REFERENCES curriculum_matrix_skill(matrix_id, skill_id),
    CHECK (skill_id <> prerequisite_id),
    PRIMARY KEY (matrix_id, skill_id, prerequisite_id)
);

CREATE TABLE student_goal (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id uuid NOT NULL REFERENCES atlas_user(id) ON DELETE CASCADE,
    matrix_id uuid NOT NULL REFERENCES curriculum_matrix(id),
    target_date date NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now(),
    UNIQUE (id, matrix_id)
);
CREATE INDEX student_goal_owner ON student_goal (user_id, created_at DESC);

CREATE TABLE student_goal_skill (
    goal_id uuid NOT NULL,
    matrix_id uuid NOT NULL,
    skill_id uuid NOT NULL,
    FOREIGN KEY (goal_id, matrix_id) REFERENCES student_goal(id, matrix_id) ON DELETE CASCADE,
    FOREIGN KEY (matrix_id, skill_id) REFERENCES curriculum_matrix_skill(matrix_id, skill_id),
    PRIMARY KEY (goal_id, skill_id)
);
