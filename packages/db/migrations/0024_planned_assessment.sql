CREATE TABLE study_assessment_activity (
 session_id uuid PRIMARY KEY,
 user_id uuid NOT NULL,
 goal_id uuid NOT NULL,
 kind text NOT NULL CHECK(kind IN ('practice','module_check','proficiency','retention')),
 skill_id uuid,
 maintenance_id uuid REFERENCES learning_maintenance(id) ON DELETE CASCADE,
 assessment_id uuid UNIQUE REFERENCES learning_assessment(id) ON DELETE CASCADE,
 completed_at timestamptz,
 FOREIGN KEY(session_id,user_id) REFERENCES study_calendar_session(id,user_id) ON DELETE CASCADE,
 FOREIGN KEY(goal_id,user_id) REFERENCES student_goal(id,user_id) ON DELETE CASCADE,
 FOREIGN KEY(goal_id,skill_id) REFERENCES student_goal_skill(goal_id,skill_id),
 CHECK((kind IN ('practice','module_check'))=(skill_id IS NOT NULL)),
 CHECK((kind='retention')=(maintenance_id IS NOT NULL)),
 CHECK(completed_at IS NULL OR assessment_id IS NOT NULL)
);
CREATE INDEX study_assessment_activity_pending ON study_assessment_activity(user_id,goal_id,kind,skill_id,maintenance_id) WHERE assessment_id IS NULL;
