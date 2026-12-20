-- Accepted timer intervals attribute activity to actual time rather than the
-- mutable scheduled session. Historical totals have no recoverable time split.
CREATE TABLE study_verified_interval (
    session_id uuid NOT NULL,
    user_id uuid NOT NULL,
    timer_revision integer NOT NULL CHECK (timer_revision > 0),
    started_at timestamptz NOT NULL,
    ended_at timestamptz NOT NULL CHECK (ended_at > started_at AND ended_at - started_at <= interval '30 seconds'),
    PRIMARY KEY (session_id,timer_revision),
    FOREIGN KEY (session_id,user_id) REFERENCES study_calendar_session(id,user_id) ON DELETE CASCADE,
    CHECK (started_at = date_trunc('milliseconds',started_at) AND ended_at = date_trunc('milliseconds',ended_at))
);
CREATE INDEX study_verified_interval_owner ON study_verified_interval(user_id,started_at);
