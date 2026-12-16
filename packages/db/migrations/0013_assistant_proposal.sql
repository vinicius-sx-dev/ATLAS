CREATE TABLE assistant_plan_proposal (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    conversation_id uuid NOT NULL,
    owner_id uuid NOT NULL,
    session_id uuid NOT NULL,
    session_revision integer NOT NULL CHECK (session_revision > 0),
    title text NOT NULL,
    before_start timestamptz NOT NULL,
    before_end timestamptz NOT NULL,
    proposed_start timestamptz NOT NULL,
    proposed_end timestamptz NOT NULL CHECK (proposed_end > proposed_start),
    expires_at timestamptz NOT NULL DEFAULT now() + interval '15 minutes',
    accepted_at timestamptz,
    FOREIGN KEY (conversation_id,owner_id) REFERENCES assistant_conversation(id,owner_id) ON DELETE CASCADE,
    FOREIGN KEY (session_id,owner_id) REFERENCES study_calendar_session(id,user_id) ON DELETE CASCADE
);
CREATE INDEX assistant_plan_proposal_owner ON assistant_plan_proposal(owner_id,conversation_id,expires_at);
