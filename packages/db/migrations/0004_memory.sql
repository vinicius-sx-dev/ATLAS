CREATE TABLE flashcard (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    skill_id uuid NOT NULL REFERENCES curriculum_skill(id),
    source_id uuid NOT NULL REFERENCES curriculum_source(id),
    prompt text NOT NULL CHECK (btrim(prompt) <> ''),
    answer text NOT NULL CHECK (btrim(answer) <> ''),
    version integer NOT NULL DEFAULT 1 CHECK (version > 0),
    published_at timestamptz,
    retired_at timestamptz
);

CREATE TABLE learner_flashcard_memory (
    user_id uuid NOT NULL REFERENCES atlas_user(id) ON DELETE CASCADE,
    flashcard_id uuid NOT NULL REFERENCES flashcard(id),
    version integer NOT NULL CHECK (version > 0),
    policy_version text NOT NULL,
    desired_retention numeric NOT NULL CHECK (desired_retention BETWEEN 0.70 AND 0.97),
    due_at timestamptz NOT NULL,
    last_review_at timestamptz NOT NULL,
    card_state jsonb NOT NULL,
    CHECK (due_at > last_review_at),
    PRIMARY KEY (user_id, flashcard_id)
);
CREATE INDEX learner_flashcard_due ON learner_flashcard_memory (user_id, due_at, flashcard_id);

CREATE TABLE flashcard_review_event (
    user_id uuid NOT NULL REFERENCES atlas_user(id) ON DELETE CASCADE,
    flashcard_id uuid NOT NULL REFERENCES flashcard(id),
    request_id uuid NOT NULL,
    review_version integer NOT NULL,
    occurred_at timestamptz NOT NULL,
    rating text NOT NULL CHECK (rating IN ('again', 'hard', 'good', 'easy')),
    policy_version text NOT NULL,
    due_at timestamptz NOT NULL,
    PRIMARY KEY (user_id, request_id),
    UNIQUE (user_id, flashcard_id, review_version)
);
