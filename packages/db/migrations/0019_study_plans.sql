CREATE TABLE study_plan_proposal (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 user_id uuid NOT NULL REFERENCES atlas_user(id) ON DELETE CASCADE,
 goal_id uuid NOT NULL,
 inputs jsonb NOT NULL,
 preview jsonb NOT NULL,
 created_at timestamptz NOT NULL DEFAULT now(),
 expires_at timestamptz NOT NULL DEFAULT now()+interval '20 minutes',
 applied_at timestamptz,
 FOREIGN KEY(goal_id,user_id) REFERENCES student_goal(id,user_id) ON DELETE CASCADE
);
ALTER TABLE study_calendar_session ADD COLUMN plan_proposal_id uuid REFERENCES study_plan_proposal(id) ON DELETE SET NULL;
CREATE TABLE study_lesson_activity (
 session_id uuid NOT NULL,
 user_id uuid NOT NULL,
 entry_id uuid NOT NULL,
 revision integer NOT NULL,
 completed_at timestamptz,
 PRIMARY KEY(session_id,entry_id,revision),
 FOREIGN KEY(session_id,user_id) REFERENCES study_calendar_session(id,user_id) ON DELETE CASCADE,
 FOREIGN KEY(entry_id,revision) REFERENCES editorial_revision(entry_id,revision)
);
