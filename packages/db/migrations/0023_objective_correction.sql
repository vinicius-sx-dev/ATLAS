-- A correction records the reviewer, prior version and explanation separately
-- from the immutable observation. Student erasure cascades to this audit.
CREATE TABLE objective_evidence_correction (
 request_id uuid PRIMARY KEY,
 prior_event_id bigint NOT NULL UNIQUE REFERENCES learning_evidence_event(id) ON DELETE CASCADE,
 replacement_event_id bigint NOT NULL UNIQUE REFERENCES learning_evidence_event(id) ON DELETE CASCADE,
 reviewer_id uuid REFERENCES atlas_user(id) ON DELETE SET NULL,
 reason text NOT NULL CHECK(length(trim(reason)) BETWEEN 20 AND 2000),
 created_at timestamptz NOT NULL DEFAULT now(),
 CHECK(prior_event_id<>replacement_event_id)
);
