CREATE TABLE student_identity (
 user_id uuid PRIMARY KEY REFERENCES atlas_user(id) ON DELETE CASCADE,
 nickname text NOT NULL CHECK(nickname ~ '^[A-Za-z0-9_]{3,24}$'),
 avatar jsonb NOT NULL CHECK(jsonb_typeof(avatar)='object'),
 photo_png bytea CHECK(octet_length(photo_png) BETWEEN 1 AND 40000),
 leaderboard_opt_in boolean NOT NULL DEFAULT false,
 show_photo boolean NOT NULL DEFAULT false,
 CHECK (NOT show_photo OR photo_png IS NOT NULL)
);
CREATE UNIQUE INDEX student_identity_unique_nickname ON student_identity(lower(nickname));

CREATE TABLE material_study (
 user_id uuid NOT NULL REFERENCES atlas_user(id) ON DELETE CASCADE,
 entry_id uuid NOT NULL REFERENCES editorial_entry(id) ON DELETE CASCADE,
 active_seconds integer NOT NULL DEFAULT 0 CHECK(active_seconds BETWEEN 0 AND 3600),
 completed_at timestamptz,
 PRIMARY KEY(user_id,entry_id)
);

CREATE TABLE material_study_interval (
 user_id uuid NOT NULL REFERENCES atlas_user(id) ON DELETE CASCADE,
 started_at timestamptz NOT NULL,
 ended_at timestamptz NOT NULL CHECK(ended_at>started_at AND ended_at-started_at<=interval '30 seconds'),
 PRIMARY KEY(user_id,ended_at)
);
CREATE INDEX material_study_interval_start ON material_study_interval(user_id,started_at);

CREATE TABLE material_comment (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 user_id uuid NOT NULL REFERENCES student_identity(user_id) ON DELETE CASCADE,
 entry_id uuid NOT NULL REFERENCES editorial_entry(id) ON DELETE CASCADE,
 body text NOT NULL CHECK (char_length(btrim(body)) BETWEEN 1 AND 1200),
 created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX material_comment_thread ON material_comment(entry_id,created_at DESC,id DESC);
CREATE INDEX material_comment_author ON material_comment(user_id,created_at DESC);

CREATE TABLE material_study_cursor (
 user_id uuid PRIMARY KEY REFERENCES atlas_user(id) ON DELETE CASCADE,
 entry_id uuid NOT NULL REFERENCES editorial_entry(id) ON DELETE CASCADE,
 client_id uuid NOT NULL,
 seen_at timestamptz NOT NULL
);
