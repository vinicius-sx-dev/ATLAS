CREATE TABLE editorial_entry (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    owner_id uuid REFERENCES atlas_user(id) ON DELETE SET NULL,
    skill_id uuid NOT NULL REFERENCES curriculum_skill(id),
    kind text NOT NULL CHECK (kind IN ('lesson', 'open_question', 'resource')),
    family text,
    created_at timestamptz NOT NULL DEFAULT now(),
    retired_at timestamptz,
    CHECK ((kind = 'open_question') = (family IS NOT NULL))
);
CREATE INDEX editorial_entry_skill ON editorial_entry(skill_id, kind);

CREATE TABLE editorial_revision (
    entry_id uuid NOT NULL REFERENCES editorial_entry(id),
    revision integer NOT NULL CHECK (revision > 0),
    author_id uuid REFERENCES atlas_user(id) ON DELETE SET NULL,
    title text NOT NULL CHECK (char_length(btrim(title)) BETWEEN 1 AND 200),
    state text NOT NULL DEFAULT 'draft' CHECK (state IN ('draft', 'submitted', 'published', 'superseded')),
    submitted_at timestamptz,
    published_at timestamptz,
    reviewer_id uuid REFERENCES atlas_user(id) ON DELETE SET NULL,
    created_at timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (entry_id, revision),
    CHECK (state NOT IN ('published', 'superseded') OR published_at IS NOT NULL)
);
CREATE UNIQUE INDEX editorial_one_public ON editorial_revision(entry_id) WHERE state = 'published';
CREATE UNIQUE INDEX editorial_one_in_progress ON editorial_revision(entry_id) WHERE state IN ('draft', 'submitted');

CREATE TABLE editorial_block (
    entry_id uuid NOT NULL,
    revision integer NOT NULL,
    position integer NOT NULL CHECK (position >= 0),
    kind text NOT NULL CHECK (kind IN ('theory','formula','example','figure','reference','prompt','rubric','description','external_link')),
    body text NOT NULL CHECK (char_length(btrim(body)) BETWEEN 1 AND 8000),
    url text CHECK (url LIKE 'https://%'),
    rights text,
    points integer CHECK (points BETWEEN 1 AND 100),
    PRIMARY KEY (entry_id, revision, position),
    FOREIGN KEY (entry_id, revision) REFERENCES editorial_revision(entry_id, revision),
    CHECK ((kind IN ('figure', 'reference', 'external_link')) = (url IS NOT NULL)),
    CHECK ((kind IN ('figure', 'reference', 'external_link')) = (rights IS NOT NULL)),
    CHECK ((kind = 'rubric') = (points IS NOT NULL))
);

CREATE TABLE editorial_action (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    entry_id uuid NOT NULL,
    revision integer NOT NULL,
    actor_id uuid REFERENCES atlas_user(id) ON DELETE SET NULL,
    action text NOT NULL CHECK (action IN ('submit', 'publish', 'return', 'retire')),
    note text,
    occurred_at timestamptz NOT NULL DEFAULT now(),
    FOREIGN KEY (entry_id, revision) REFERENCES editorial_revision(entry_id, revision)
);
