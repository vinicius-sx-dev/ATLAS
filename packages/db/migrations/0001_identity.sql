CREATE TABLE atlas_user (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    email text NOT NULL UNIQUE CHECK (email = lower(btrim(email))),
    password_hash text NOT NULL,
    role text NOT NULL DEFAULT 'student' CHECK (role IN ('student', 'editor', 'reviewer', 'admin')),
    created_at timestamptz NOT NULL DEFAULT now(),
    verified_at timestamptz
);

CREATE TABLE identity_token (
    digest text PRIMARY KEY CHECK (digest ~ '^[a-f0-9]{64}$'),
    user_id uuid NOT NULL REFERENCES atlas_user(id) ON DELETE CASCADE,
    purpose text NOT NULL CHECK (purpose IN ('verify_email', 'reset_password')),
    issued_at timestamptz NOT NULL DEFAULT now(),
    expires_at timestamptz NOT NULL CHECK (expires_at > issued_at),
    consumed_at timestamptz,
    revoked_at timestamptz,
    CHECK (consumed_at IS NULL OR revoked_at IS NULL)
);
CREATE INDEX identity_token_owner_purpose ON identity_token (user_id, purpose, expires_at);

CREATE TABLE user_session (
    digest text PRIMARY KEY CHECK (digest ~ '^[a-f0-9]{64}$'),
    user_id uuid NOT NULL REFERENCES atlas_user(id) ON DELETE CASCADE,
    issued_at timestamptz NOT NULL DEFAULT now(),
    expires_at timestamptz NOT NULL CHECK (expires_at > issued_at),
    revoked_at timestamptz
);
CREATE INDEX user_session_owner ON user_session (user_id, expires_at);

CREATE TABLE mail_outbox (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id uuid NOT NULL REFERENCES atlas_user(id) ON DELETE CASCADE,
    dedupe_key text NOT NULL UNIQUE,
    kind text NOT NULL CHECK (kind IN ('verify_email', 'reset_password', 'study_review')),
    status text NOT NULL DEFAULT 'queued' CHECK (
        status IN ('queued', 'sending', 'accepted', 'retry', 'failed', 'expired')
    ),
    encrypted_payload bytea,
    attempts integer NOT NULL DEFAULT 0 CHECK (attempts >= 0),
    created_at timestamptz NOT NULL DEFAULT now(),
    run_at timestamptz NOT NULL DEFAULT now(),
    expires_at timestamptz NOT NULL CHECK (expires_at > created_at),
    lease_expires_at timestamptz,
    CHECK ((status = 'sending') = (lease_expires_at IS NOT NULL)),
    CHECK ((status IN ('accepted', 'failed', 'expired')) = (encrypted_payload IS NULL))
);
CREATE INDEX mail_outbox_pending ON mail_outbox (run_at, id) WHERE status IN ('queued', 'retry');
CREATE INDEX mail_outbox_leases ON mail_outbox (lease_expires_at) WHERE status = 'sending';
