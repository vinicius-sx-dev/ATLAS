ALTER TABLE student_goal ADD CONSTRAINT student_goal_owned UNIQUE (id, user_id);
ALTER TABLE flashcard_review_event ADD CONSTRAINT review_event_card UNIQUE (user_id, request_id, flashcard_id);

CREATE TABLE study_calendar_session (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id uuid NOT NULL REFERENCES atlas_user(id) ON DELETE CASCADE,
    goal_id uuid NOT NULL,
    title text NOT NULL CHECK (char_length(btrim(title)) BETWEEN 1 AND 120),
    start_at timestamptz NOT NULL,
    end_at timestamptz NOT NULL CHECK (end_at > start_at AND end_at - start_at <= interval '8 hours'),
    revision integer NOT NULL DEFAULT 1 CHECK (revision > 0),
    cancelled_at timestamptz,
    FOREIGN KEY (goal_id, user_id) REFERENCES student_goal(id, user_id) ON DELETE CASCADE,
    UNIQUE (id, user_id)
);
CREATE INDEX study_calendar_range ON study_calendar_session (user_id, start_at, id);

CREATE TABLE study_calendar_activity (
    session_id uuid NOT NULL,
    user_id uuid NOT NULL,
    flashcard_id uuid NOT NULL REFERENCES flashcard(id),
    review_request_id uuid,
    PRIMARY KEY (session_id, flashcard_id),
    FOREIGN KEY (session_id, user_id) REFERENCES study_calendar_session(id, user_id) ON DELETE CASCADE,
    FOREIGN KEY (user_id, review_request_id, flashcard_id)
        REFERENCES flashcard_review_event(user_id, request_id, flashcard_id) DEFERRABLE INITIALLY DEFERRED,
    UNIQUE (user_id, review_request_id)
);

CREATE TABLE study_calendar_change (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    session_id uuid NOT NULL REFERENCES study_calendar_session(id) ON DELETE CASCADE,
    batch_id uuid NOT NULL,
    old_revision integer NOT NULL,
    old_start_at timestamptz NOT NULL,
    old_end_at timestamptz NOT NULL,
    old_cancelled_at timestamptz,
    changed_at timestamptz NOT NULL DEFAULT now(),
    kind text NOT NULL CHECK (kind IN ('move', 'swap', 'cancel', 'undo')),
    UNIQUE (session_id, old_revision)
);
CREATE INDEX study_calendar_change_batch ON study_calendar_change (batch_id, session_id);
