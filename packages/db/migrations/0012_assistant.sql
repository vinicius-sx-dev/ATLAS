CREATE TABLE assistant_conversation (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    owner_id uuid NOT NULL REFERENCES atlas_user(id) ON DELETE CASCADE,
    created_at timestamptz NOT NULL DEFAULT now(),
    UNIQUE (id,owner_id)
);

CREATE TABLE assistant_message (
    id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    conversation_id uuid NOT NULL REFERENCES assistant_conversation(id) ON DELETE CASCADE,
    role text NOT NULL CHECK (role IN ('user','assistant')),
    body text NOT NULL CHECK (char_length(btrim(body)) BETWEEN 1 AND 12000),
    created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX assistant_message_conversation ON assistant_message(conversation_id,id DESC);

CREATE TABLE assistant_tool_audit (
    id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    conversation_id uuid NOT NULL REFERENCES assistant_conversation(id) ON DELETE CASCADE,
    tool_name text NOT NULL,
    status text NOT NULL CHECK (status IN ('ok','rejected','error')),
    created_at timestamptz NOT NULL DEFAULT now()
);
