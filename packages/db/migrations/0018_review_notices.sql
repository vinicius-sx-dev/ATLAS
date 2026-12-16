CREATE TABLE review_notification_preference (
 user_id uuid PRIMARY KEY REFERENCES atlas_user(id) ON DELETE CASCADE,
 email_enabled boolean NOT NULL DEFAULT false,
 updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE review_notice (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 maintenance_id uuid NOT NULL REFERENCES learning_maintenance(id) ON DELETE CASCADE,
 due_at timestamptz NOT NULL,
 created_at timestamptz NOT NULL,
 mail_id uuid UNIQUE REFERENCES mail_outbox(id) ON DELETE SET NULL,
 read_at timestamptz,
 UNIQUE(maintenance_id,due_at)
);
CREATE INDEX review_notice_task ON review_notice(maintenance_id,due_at);
