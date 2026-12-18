-- Historical papers are separate from generated exam blueprints. This catalog
-- references the complete paper and answer key at the publisher, never mirrors
-- protected material. Link-only records are not licensed historical inventory.
CREATE TABLE historical_exam (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 institution text NOT NULL CHECK(length(btrim(institution)) BETWEEN 2 AND 160),
 edition text NOT NULL CHECK(length(btrim(edition)) BETWEEN 2 AND 80),
 phase text NOT NULL CHECK(length(btrim(phase)) BETWEEN 2 AND 100),
 version int NOT NULL CHECK(version>0),
 paper_url text NOT NULL CHECK(paper_url LIKE 'https://%'),
 answer_key_url text NOT NULL CHECK(answer_key_url LIKE 'https://%'),
 catalog_url text NOT NULL CHECK(catalog_url LIKE 'https://%'),
 pages int NOT NULL CHECK(pages BETWEEN 1 AND 500),
 question_count int NOT NULL CHECK(question_count BETWEEN 1 AND 250),
 duration_seconds int NOT NULL CHECK(duration_seconds BETWEEN 300 AND 43200),
 consulted_on date NOT NULL,
 rights_mode text NOT NULL CHECK(rights_mode IN('link_only','public_domain','licensed','explicit_permission')),
 rights_evidence_url text NOT NULL CHECK(rights_evidence_url LIKE 'https://%'),
 rights_note text NOT NULL CHECK(length(btrim(rights_note)) BETWEEN 30 AND 2000),
 description text NOT NULL CHECK(length(btrim(description)) BETWEEN 30 AND 2000),
 author_id uuid NOT NULL REFERENCES atlas_user(id),
 reviewer_id uuid REFERENCES atlas_user(id),
 created_at timestamptz NOT NULL DEFAULT now(),
 published_at timestamptz,
 retired_at timestamptz,
 CHECK((published_at IS NULL)=(reviewer_id IS NULL)),
 CHECK(reviewer_id IS DISTINCT FROM author_id),
 CHECK(retired_at IS NULL OR published_at IS NOT NULL),
 UNIQUE(institution,edition,phase,version)
);
CREATE UNIQUE INDEX historical_exam_active ON historical_exam(institution,edition,phase)
 WHERE published_at IS NOT NULL AND retired_at IS NULL;
CREATE FUNCTION guard_historical_exam() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 IF TG_OP='DELETE' THEN
  IF OLD.published_at IS NOT NULL THEN RAISE EXCEPTION 'Published historical record immutable'; END IF;
  RETURN OLD;
 END IF;
 IF TG_OP='UPDATE' AND OLD.published_at IS NOT NULL AND
   ((to_jsonb(NEW)-'retired_at') IS DISTINCT FROM (to_jsonb(OLD)-'retired_at') OR
    (OLD.retired_at IS NOT NULL AND NEW.retired_at IS DISTINCT FROM OLD.retired_at)) THEN
  RAISE EXCEPTION 'Published historical record immutable';
 END IF;
 IF NEW.consulted_on>current_date THEN RAISE EXCEPTION 'Invalid consultation date'; END IF;
 IF NEW.published_at IS NOT NULL AND NOT EXISTS(SELECT 1 FROM atlas_user WHERE id=NEW.reviewer_id AND verified_at IS NOT NULL AND role IN('reviewer','admin')) THEN
   RAISE EXCEPTION 'Independent reviewer required';
 END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER historical_exam_guard BEFORE INSERT OR UPDATE OR DELETE ON historical_exam
 FOR EACH ROW EXECUTE FUNCTION guard_historical_exam();
