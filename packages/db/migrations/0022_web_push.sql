CREATE TABLE review_push_subscription (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 user_id uuid NOT NULL REFERENCES atlas_user(id) ON DELETE CASCADE,
 endpoint text NOT NULL UNIQUE CHECK(length(endpoint) BETWEEN 10 AND 2048),
 p256dh text NOT NULL CHECK(length(p256dh)=87),
 auth text NOT NULL CHECK(length(auth)=22),
 created_at timestamptz NOT NULL DEFAULT now(),
 UNIQUE(id,user_id)
);
CREATE TABLE review_push_delivery (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 notice_id uuid NOT NULL REFERENCES review_notice(id) ON DELETE CASCADE,
 subscription_id uuid NOT NULL REFERENCES review_push_subscription(id) ON DELETE CASCADE,
 status text NOT NULL DEFAULT 'queued' CHECK(status IN ('queued','sending','retry','accepted','failed','expired')),
 attempts int NOT NULL DEFAULT 0 CHECK(attempts BETWEEN 0 AND 4),
 run_at timestamptz NOT NULL,
 expires_at timestamptz NOT NULL,
 lease_expires_at timestamptz,
 UNIQUE(notice_id,subscription_id)
);
CREATE INDEX review_push_due ON review_push_delivery(run_at,id) WHERE status IN ('queued','retry','sending');
