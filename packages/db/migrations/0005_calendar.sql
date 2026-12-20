CREATE TABLE calendar_postit (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id uuid NOT NULL REFERENCES atlas_user(id) ON DELETE CASCADE,
    day date NOT NULL,
    body text NOT NULL CHECK (char_length(btrim(body)) BETWEEN 1 AND 2000),
    color text NOT NULL CHECK (color IN ('sand', 'mint', 'lilac', 'sky')),
    revision integer NOT NULL DEFAULT 1 CHECK (revision > 0),
    created_at timestamptz NOT NULL DEFAULT now(),
    deleted_at timestamptz
);
CREATE INDEX calendar_postit_range ON calendar_postit (user_id, day, id) WHERE deleted_at IS NULL;
