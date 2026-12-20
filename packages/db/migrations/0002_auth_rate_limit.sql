CREATE TABLE auth_rate_limit (
    bucket text PRIMARY KEY,
    window_start timestamptz NOT NULL,
    attempts integer NOT NULL CHECK (attempts > 0)
);
CREATE INDEX auth_rate_limit_window ON auth_rate_limit (window_start);
