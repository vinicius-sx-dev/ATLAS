ALTER TABLE flashcard ADD COLUMN series_id uuid NOT NULL DEFAULT gen_random_uuid(),
 ADD COLUMN author_id uuid REFERENCES atlas_user(id),
 ADD COLUMN reviewer_id uuid REFERENCES atlas_user(id),
 ADD COLUMN created_at timestamptz NOT NULL DEFAULT now(),
 ADD CONSTRAINT flashcard_series_version UNIQUE(series_id,version),
 ADD CONSTRAINT flashcard_independent_review CHECK (author_id IS NULL OR published_at IS NULL OR (reviewer_id IS NOT NULL AND reviewer_id<>author_id)),
 ADD CONSTRAINT flashcard_retirement CHECK (retired_at IS NULL OR published_at IS NOT NULL);
CREATE UNIQUE INDEX flashcard_active_series ON flashcard(series_id) WHERE published_at IS NOT NULL AND retired_at IS NULL;
CREATE FUNCTION guard_flashcard_publication() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 IF OLD.published_at IS NOT NULL AND
  (NEW.id,NEW.skill_id,NEW.source_id,NEW.prompt,NEW.answer,NEW.version,NEW.series_id,NEW.author_id,NEW.reviewer_id,NEW.published_at,NEW.created_at)
 IS DISTINCT FROM
  (OLD.id,OLD.skill_id,OLD.source_id,OLD.prompt,OLD.answer,OLD.version,OLD.series_id,OLD.author_id,OLD.reviewer_id,OLD.published_at,OLD.created_at)
 THEN RAISE EXCEPTION 'Published card content is immutable'; END IF;
 IF OLD.retired_at IS NOT NULL AND NEW.retired_at IS DISTINCT FROM OLD.retired_at THEN
  RAISE EXCEPTION 'Retired cards cannot be restored'; END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER flashcard_immutable BEFORE UPDATE ON flashcard FOR EACH ROW EXECUTE FUNCTION guard_flashcard_publication();
