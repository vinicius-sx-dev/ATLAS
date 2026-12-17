-- Learning service is independent of research permission. No permission by default.
CREATE TABLE research_preference (
 user_id uuid PRIMARY KEY REFERENCES atlas_user(id) ON DELETE CASCADE,
 opted_in boolean NOT NULL DEFAULT false,
 policy_version text NOT NULL CHECK(policy_version='knowledge-research-v1'),
 changed_at timestamptz NOT NULL DEFAULT now()
);
-- Granted by an authorized operator only after verifying applicable requirements
-- (including guardian authorization where required). No identity documents here.
CREATE TABLE research_authorization (
 user_id uuid PRIMARY KEY REFERENCES atlas_user(id) ON DELETE CASCADE,
 reference text NOT NULL CHECK(length(reference) BETWEEN 1 AND 160),
 valid_until timestamptz NOT NULL,
 granted_at timestamptz NOT NULL DEFAULT now(),
 CHECK(valid_until>granted_at)
);
