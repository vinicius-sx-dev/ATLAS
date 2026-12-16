CREATE TABLE diagnostic_item (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    skill_id uuid NOT NULL REFERENCES curriculum_skill(id),
    family text NOT NULL CHECK (family ~ '^[a-z0-9-]{1,120}$'),
    prompt text NOT NULL CHECK (char_length(btrim(prompt)) BETWEEN 1 AND 8000),
    options text[] NOT NULL CHECK (cardinality(options) = 4 AND array_position(options,NULL) IS NULL),
    correct_index integer NOT NULL CHECK (correct_index BETWEEN 0 AND 3),
    difficulty integer NOT NULL CHECK (difficulty BETWEEN 1 AND 3),
    expected_seconds integer NOT NULL CHECK (expected_seconds BETWEEN 30 AND 240),
    source_url text NOT NULL CHECK (source_url LIKE 'https://%'),
    rights text NOT NULL CHECK (btrim(rights) <> ''),
    author_id uuid NOT NULL REFERENCES atlas_user(id),
    reviewer_id uuid REFERENCES atlas_user(id),
    published_at timestamptz,
    CHECK ((reviewer_id IS NULL) = (published_at IS NULL)),
    CHECK (reviewer_id IS DISTINCT FROM author_id)
);
CREATE INDEX diagnostic_item_skill ON diagnostic_item(skill_id) WHERE published_at IS NOT NULL;
CREATE TABLE diagnostic_session (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    goal_id uuid NOT NULL REFERENCES student_goal(id) ON DELETE CASCADE,
    policy text NOT NULL,
    status text NOT NULL CHECK (status IN ('active','paused','finished')),
    revision integer NOT NULL DEFAULT 1,
    budget_seconds integer NOT NULL DEFAULT 1200 CHECK (budget_seconds BETWEEN 1200 AND 2400),
    consumed_seconds integer NOT NULL DEFAULT 0 CHECK (consumed_seconds >= 0 AND consumed_seconds <= budget_seconds),
    active_since timestamptz,
    created_at timestamptz NOT NULL DEFAULT now(),
    CHECK ((status='active') = (active_since IS NOT NULL))
);
CREATE UNIQUE INDEX diagnostic_one_live ON diagnostic_session(goal_id) WHERE status <> 'finished';
CREATE TABLE diagnostic_response (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    session_id uuid NOT NULL REFERENCES diagnostic_session(id) ON DELETE CASCADE,
    item_id uuid NOT NULL REFERENCES diagnostic_item(id),
    position integer NOT NULL CHECK (position > 0),
    selection_reason text NOT NULL,
    status text NOT NULL CHECK (status IN ('current','answered','skipped','timeout')),
    choice integer CHECK (choice BETWEEN 0 AND 3),
    correct boolean,
    answered_at timestamptz,
    CHECK ((status='answered') = (choice IS NOT NULL AND correct IS NOT NULL)),
    CHECK ((status='current') = (answered_at IS NULL)),
    UNIQUE(session_id,item_id), UNIQUE(session_id,position)
);
CREATE UNIQUE INDEX diagnostic_current ON diagnostic_response(session_id) WHERE status='current';
CREATE INDEX diagnostic_response_item ON diagnostic_response(item_id);
