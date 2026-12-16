CREATE TABLE study_session_timer (
    session_id uuid PRIMARY KEY,
    user_id uuid NOT NULL,
    verified_ms bigint NOT NULL DEFAULT 0 CHECK (verified_ms >= 0),
    last_seen_at timestamptz NOT NULL,
    active boolean NOT NULL,
    revision integer NOT NULL DEFAULT 1 CHECK (revision > 0),
    FOREIGN KEY (session_id, user_id) REFERENCES study_calendar_session(id, user_id) ON DELETE CASCADE
);
CREATE UNIQUE INDEX one_active_study_timer ON study_session_timer (user_id) WHERE active;
