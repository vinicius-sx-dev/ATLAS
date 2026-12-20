-- Do not expose the globally sequential internal event identity for review.
-- PostgreSQL fills each existing row with a distinct cryptographically random
-- token during the schema rewrite; future versions receive a fresh token.
ALTER TABLE learning_evidence_event ADD COLUMN review_token uuid NOT NULL DEFAULT gen_random_uuid();
ALTER TABLE learning_evidence_event ADD CONSTRAINT evidence_review_token_unique UNIQUE(review_token);
-- The original view used SELECT *; views have fixed output columns at creation.
CREATE OR REPLACE VIEW current_learning_evidence AS
 SELECT DISTINCT ON(user_id,source_kind,source_key) * FROM learning_evidence_event
 ORDER BY user_id,source_kind,source_key,source_version DESC,id DESC;
