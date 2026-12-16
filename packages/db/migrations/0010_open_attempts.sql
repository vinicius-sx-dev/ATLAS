CREATE TABLE private_answer_artifact (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    owner_id uuid NOT NULL REFERENCES atlas_user(id) ON DELETE CASCADE,
    sha256 text NOT NULL CHECK (sha256 ~ '^[0-9a-f]{64}$'),
    mime text NOT NULL CHECK (mime IN ('image/png', 'image/jpeg', 'image/webp', 'application/pdf')),
    payload bytea NOT NULL CHECK (octet_length(payload) BETWEEN 1 AND 8388608),
    created_at timestamptz NOT NULL DEFAULT now(),
    UNIQUE (owner_id,sha256),
    UNIQUE (id,owner_id)
);

CREATE TABLE open_attempt (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    owner_id uuid NOT NULL REFERENCES atlas_user(id) ON DELETE CASCADE,
    entry_id uuid NOT NULL,
    question_revision integer NOT NULL,
    artifact_id uuid,
    transcript text CHECK (char_length(btrim(transcript)) BETWEEN 1 AND 12000),
    candidate jsonb,
    state text NOT NULL CHECK (state IN ('awaiting_transcription','confirm_transcription','ready','graded')),
    running_id uuid,
    running_until timestamptz,
    assessment_version integer NOT NULL DEFAULT 0 CHECK (assessment_version >= 0),
    score integer CHECK (score BETWEEN 0 AND 100),
    created_at timestamptz NOT NULL DEFAULT now(),
    CHECK ((running_id IS NULL) = (running_until IS NULL)),
    CHECK ((state = 'graded') = (score IS NOT NULL)),
    CHECK ((score IS NOT NULL) = (assessment_version > 0)),
    FOREIGN KEY (entry_id,question_revision) REFERENCES editorial_revision(entry_id,revision),
    FOREIGN KEY (artifact_id,owner_id) REFERENCES private_answer_artifact(id,owner_id) ON DELETE CASCADE
);
CREATE INDEX open_attempt_owner ON open_attempt(owner_id,created_at DESC,id);

CREATE TABLE open_attempt_assessment (
    attempt_id uuid NOT NULL REFERENCES open_attempt(id) ON DELETE CASCADE,
    version integer NOT NULL CHECK (version > 0),
    assessor_id uuid REFERENCES atlas_user(id) ON DELETE SET NULL,
    score integer NOT NULL CHECK (score BETWEEN 0 AND 100),
    created_at timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (attempt_id,version)
);

CREATE TABLE open_attempt_mark (
    attempt_id uuid NOT NULL,
    version integer NOT NULL,
    criterion integer NOT NULL CHECK (criterion >= 0),
    score integer NOT NULL CHECK (score BETWEEN 0 AND 100),
    rationale text NOT NULL CHECK (char_length(btrim(rationale)) BETWEEN 1 AND 800),
    anchor_start integer CHECK (anchor_start >= 0),
    anchor_end integer CHECK (anchor_end > anchor_start),
    CHECK ((anchor_start IS NULL) = (anchor_end IS NULL)),
    FOREIGN KEY (attempt_id,version) REFERENCES open_attempt_assessment(attempt_id,version) ON DELETE CASCADE,
    PRIMARY KEY (attempt_id,version,criterion)
);

CREATE TABLE open_attempt_appeal (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    attempt_id uuid NOT NULL REFERENCES open_attempt(id) ON DELETE CASCADE,
    assessment_version integer NOT NULL,
    request_note text NOT NULL CHECK (char_length(btrim(request_note)) BETWEEN 1 AND 2000),
    review_note text CHECK (char_length(btrim(review_note)) BETWEEN 1 AND 2000),
    resolved_at timestamptz,
    FOREIGN KEY (attempt_id,assessment_version) REFERENCES open_attempt_assessment(attempt_id,version) ON DELETE CASCADE,
    UNIQUE (attempt_id,assessment_version),
    CHECK ((review_note IS NULL) = (resolved_at IS NULL))
);

CREATE TABLE open_attempt_evidence (
    attempt_id uuid PRIMARY KEY REFERENCES open_attempt(id) ON DELETE CASCADE,
    assessment_version integer NOT NULL,
    skill_id uuid NOT NULL REFERENCES curriculum_skill(id),
    FOREIGN KEY (attempt_id,assessment_version) REFERENCES open_attempt_assessment(attempt_id,version) ON DELETE CASCADE
);
