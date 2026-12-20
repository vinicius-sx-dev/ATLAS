-- Separate assessment forms from diagnosis. Published items cannot change
-- purpose or key; each learner is exposed to a family at most once across pools.
ALTER TABLE diagnostic_item ADD COLUMN purpose text NOT NULL DEFAULT 'diagnostic'
 CHECK (purpose IN ('diagnostic','practice','module_check','proficiency','retention'));
ALTER TABLE diagnostic_item ADD COLUMN dimension text NOT NULL DEFAULT 'application'
 CHECK (dimension IN ('application','transfer'));
CREATE INDEX assessment_pool ON diagnostic_item(purpose,skill_id,dimension,family) WHERE published_at IS NOT NULL;
CREATE FUNCTION freeze_published_objective_item() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 IF OLD.published_at IS NOT NULL AND NEW IS DISTINCT FROM OLD THEN
  RAISE EXCEPTION 'Published objective item is immutable';
 END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER immutable_objective_item BEFORE UPDATE ON diagnostic_item
 FOR EACH ROW EXECUTE FUNCTION freeze_published_objective_item();

CREATE TABLE learning_assessment (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 goal_id uuid NOT NULL REFERENCES student_goal(id) ON DELETE CASCADE,
 skill_id uuid,
 kind text NOT NULL CHECK(kind IN ('practice','module_check','proficiency','retention')),
 policy text NOT NULL,
 status text NOT NULL DEFAULT 'active' CHECK(status IN ('active','passed','failed','abandoned')),
 revision integer NOT NULL DEFAULT 1 CHECK(revision>0),
 created_at timestamptz NOT NULL,
 deadline_at timestamptz NOT NULL CHECK(deadline_at>created_at),
 completed_at timestamptz,
 CHECK ((kind IN ('practice','module_check'))=(skill_id IS NOT NULL)),
 CHECK ((status='active')=(completed_at IS NULL)),
 FOREIGN KEY(goal_id,skill_id) REFERENCES student_goal_skill(goal_id,skill_id)
);
CREATE UNIQUE INDEX learning_assessment_active ON learning_assessment(goal_id) WHERE status='active';
CREATE INDEX learning_assessment_goal ON learning_assessment(goal_id,kind,skill_id,completed_at DESC);
CREATE TABLE learning_assessment_item (
 assessment_id uuid NOT NULL REFERENCES learning_assessment(id) ON DELETE CASCADE,
 position integer NOT NULL CHECK(position>0),
 item_id uuid NOT NULL REFERENCES diagnostic_item(id),
 choice integer CHECK(choice BETWEEN 0 AND 3),
 correct boolean,
 answered_at timestamptz,
 CHECK ((choice IS NULL)=(answered_at IS NULL) AND (choice IS NULL)=(correct IS NULL)),
 PRIMARY KEY(assessment_id,position),
 UNIQUE(assessment_id,item_id)
);
CREATE INDEX learning_assessment_item_lookup ON learning_assessment_item(item_id);
CREATE TABLE learning_maintenance (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 goal_id uuid NOT NULL REFERENCES student_goal(id) ON DELETE CASCADE,
 proficiency_id uuid NOT NULL REFERENCES learning_assessment(id) ON DELETE CASCADE,
 cadence_days integer NOT NULL CHECK(cadence_days IN (7,30,60,90)),
 due_at timestamptz NOT NULL,
 status text NOT NULL DEFAULT 'offered' CHECK(status IN ('offered','accepted','skipped','completed')),
 assessment_id uuid UNIQUE REFERENCES learning_assessment(id) ON DELETE SET NULL,
 UNIQUE(proficiency_id,cadence_days)
);
CREATE INDEX learning_maintenance_goal ON learning_maintenance(goal_id,due_at);
