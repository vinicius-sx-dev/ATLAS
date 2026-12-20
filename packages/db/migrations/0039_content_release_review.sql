-- Append-only human editorial attestation bound to the exact published snapshot.
-- This is a corpus gate, not the 10-point application release gate.
CREATE TABLE content_release_review(
 id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 snapshot_sha256 text NOT NULL CHECK(snapshot_sha256~'^[a-f0-9]{64}$'),
 reviewer_id uuid NOT NULL REFERENCES atlas_user(id),
 decision text NOT NULL CHECK(decision IN('approve','revoke')),
 rationale text NOT NULL CHECK(length(btrim(rationale)) BETWEEN 40 AND 4000),
 occurred_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX content_release_review_snapshot ON content_release_review(snapshot_sha256,id DESC);
CREATE FUNCTION guard_content_release_review() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 IF TG_OP<>'INSERT' THEN RAISE EXCEPTION 'Editorial release review append-only'; END IF;
 IF NOT EXISTS(SELECT 1 FROM atlas_user WHERE id=NEW.reviewer_id AND role IN('reviewer','admin') AND verified_at IS NOT NULL)
 THEN RAISE EXCEPTION 'Verified reviewer required'; END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER content_release_review_guard BEFORE INSERT OR UPDATE OR DELETE ON content_release_review
 FOR EACH ROW EXECUTE FUNCTION guard_content_release_review();
