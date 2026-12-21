-- The CPNU historical morning form reuses the timed mixed attempt and
-- independent Atlas essay-review workflow. Its public score is separate.
ALTER TABLE written_exam_blueprint DROP CONSTRAINT written_exam_blueprint_subject_check;
ALTER TABLE written_exam_blueprint ADD CONSTRAINT written_exam_blueprint_subject_check
 CHECK(subject IN ('Matemática','Física','Química','Português','Língua Portuguesa'));

CREATE FUNCTION written_essay_subject(subject text) RETURNS boolean LANGUAGE sql IMMUTABLE STRICT AS $$
 SELECT subject IN ('Português','Língua Portuguesa')
$$;
CREATE FUNCTION written_matrix_matches(subject text,matrix_id uuid) RETURNS boolean LANGUAGE sql STABLE STRICT AS $$
 SELECT EXISTS(SELECT 1 FROM curriculum_matrix m WHERE m.id=matrix_id AND (
  subject='Língua Portuguesa' AND (m.objective,m.edition,m.phase)=
   ('CPNU — Bloco 8','2024 — retificação 21/11/2024','Primeira etapa — provas objetiva e redação')
  OR subject<>'Língua Portuguesa' AND (m.objective,m.edition,m.phase)=('ITA','2027','Segunda fase')
 ))
$$;

DO $$
DECLARE previous_check text;
BEGIN
 SELECT conname INTO STRICT previous_check FROM pg_constraint
 WHERE conrelid='written_exam_attempt'::regclass AND contype='c' AND pg_get_constraintdef(oid) LIKE '%deadline_at = (started_at +%';
 EXECUTE format('ALTER TABLE written_exam_attempt DROP CONSTRAINT %I',previous_check);
END $$;
CREATE FUNCTION guard_written_attempt_duration() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE duration interval;
BEGIN
 SELECT CASE WHEN subject='Língua Portuguesa' THEN interval '150 minutes' ELSE interval '4 hours' END
 INTO STRICT duration FROM written_exam_blueprint WHERE id=NEW.blueprint_id FOR SHARE;
 IF NEW.deadline_at<>NEW.started_at+duration
 THEN RAISE EXCEPTION 'Written attempt duration outside format'; END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER written_attempt_duration_guard BEFORE INSERT ON written_exam_attempt FOR EACH ROW EXECUTE FUNCTION guard_written_attempt_duration();

CREATE OR REPLACE FUNCTION guard_mixed_objective_blueprint() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE b written_exam_blueprint%ROWTYPE;
BEGIN
 SELECT * INTO b FROM written_exam_blueprint WHERE id=CASE WHEN TG_OP='INSERT' THEN NEW.blueprint_id ELSE OLD.blueprint_id END FOR UPDATE;
 IF b.published_at IS NOT NULL THEN RAISE EXCEPTION 'Published mixed blueprint immutable'; END IF;
 IF TG_OP='DELETE' THEN RETURN OLD; END IF;
 IF TG_OP='UPDATE' AND OLD.blueprint_id<>NEW.blueprint_id THEN RAISE EXCEPTION 'Blueprint immutable'; END IF;
 IF NOT written_essay_subject(b.subject) OR NOT EXISTS(SELECT 1 FROM diagnostic_item d JOIN curriculum_skill s ON s.id=d.skill_id
 JOIN curriculum_matrix_skill ms ON ms.skill_id=s.id WHERE d.id=NEW.item_id AND d.purpose='institutional_mixed' AND s.subject=b.subject AND ms.matrix_id=b.matrix_id AND written_matrix_matches(b.subject,b.matrix_id))
 THEN RAISE EXCEPTION 'Mixed objective outside scope'; END IF;
 RETURN NEW;
END $$;

CREATE OR REPLACE FUNCTION guard_written_blueprint_item() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE b written_exam_blueprint%ROWTYPE;
BEGIN
 SELECT * INTO b FROM written_exam_blueprint WHERE id=CASE WHEN TG_OP='INSERT' THEN NEW.blueprint_id ELSE OLD.blueprint_id END FOR UPDATE;
 IF b.published_at IS NOT NULL THEN RAISE EXCEPTION 'Published written blueprint immutable'; END IF;
 IF TG_OP='DELETE' THEN RETURN OLD; END IF;
 IF TG_OP='UPDATE' AND NEW.blueprint_id<>OLD.blueprint_id THEN RAISE EXCEPTION 'Blueprint identity immutable'; END IF;
 IF NOT EXISTS(SELECT 1 FROM editorial_entry e JOIN curriculum_skill s ON s.id=e.skill_id JOIN curriculum_matrix_skill ms ON ms.skill_id=s.id
 WHERE e.id=NEW.entry_id AND e.kind='open_question' AND e.assessment_purpose='institutional_written' AND (s.subject=b.subject AND NOT written_essay_subject(b.subject) OR written_essay_subject(b.subject) AND s.subject='Redação' AND NEW.position=1) AND ms.matrix_id=b.matrix_id)
 THEN RAISE EXCEPTION 'Written question outside blueprint scope'; END IF;
 RETURN NEW;
END $$;

CREATE OR REPLACE FUNCTION guard_written_blueprint() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 IF NOT written_matrix_matches(NEW.subject,NEW.matrix_id)
 THEN RAISE EXCEPTION 'Written matrix outside official edition'; END IF;
 IF TG_OP='UPDATE' AND OLD.published_at IS NOT NULL THEN
  IF OLD.retired_at IS NOT NULL OR NEW.retired_at IS NULL OR (to_jsonb(NEW)-'retired_at') IS DISTINCT FROM (to_jsonb(OLD)-'retired_at')
  THEN RAISE EXCEPTION 'Published written blueprint immutable'; END IF;
  RETURN NEW;
 END IF;
 IF NEW.published_at IS NOT NULL THEN
  IF NOT EXISTS(SELECT 1 FROM curriculum_matrix m JOIN curriculum_matrix_editorial w ON w.matrix_id=m.id WHERE m.id=NEW.matrix_id AND m.published_at IS NOT NULL AND m.retired_at IS NULL AND w.state='published' AND w.author_id<>w.reviewer_id)
   OR NOT EXISTS(SELECT 1 FROM atlas_user WHERE id=NEW.reviewer_id AND verified_at IS NOT NULL AND role IN('reviewer','admin'))
   OR (SELECT count(*) FROM written_exam_blueprint_item i WHERE i.blueprint_id=NEW.id)<>(CASE WHEN written_essay_subject(NEW.subject) THEN 1 ELSE 10 END)
   OR (SELECT count(DISTINCT e.family) FROM written_exam_blueprint_item i JOIN editorial_entry e ON e.id=i.entry_id WHERE i.blueprint_id=NEW.id)<>(CASE WHEN written_essay_subject(NEW.subject) THEN 1 ELSE 10 END)
   OR EXISTS(SELECT 1 FROM written_exam_blueprint_item i JOIN editorial_entry e ON e.id=i.entry_id JOIN editorial_revision r ON r.entry_id=i.entry_id AND r.revision=i.question_revision
    JOIN curriculum_skill s ON s.id=e.skill_id
    WHERE i.blueprint_id=NEW.id AND (r.state<>'published' OR e.retired_at IS NOT NULL OR r.reviewer_id IS NULL OR r.reviewer_id=r.author_id OR
      NOT EXISTS(SELECT 1 FROM curriculum_matrix_skill w WHERE w.skill_id=e.skill_id AND w.matrix_id=NEW.matrix_id) OR
      s.subject<>CASE WHEN written_essay_subject(NEW.subject) THEN 'Redação' ELSE NEW.subject END OR
      EXISTS(SELECT 1 FROM editorial_entry other WHERE other.id<>e.id AND other.family=e.family) OR
      EXISTS(SELECT 1 FROM diagnostic_item d WHERE d.family=e.family)))
  THEN RAISE EXCEPTION 'Written blueprint requires independent reviewed unique families'; END IF;
  IF written_essay_subject(NEW.subject) THEN
   IF (SELECT count(*) FROM written_exam_objective_blueprint WHERE blueprint_id=NEW.id)<>15
    OR (SELECT count(DISTINCT d.family) FROM written_exam_objective_blueprint i JOIN diagnostic_item d ON d.id=i.item_id WHERE i.blueprint_id=NEW.id)<>15
    OR EXISTS(SELECT 1 FROM written_exam_objective_blueprint i JOIN diagnostic_item d ON d.id=i.item_id JOIN curriculum_skill s ON s.id=d.skill_id
     WHERE i.blueprint_id=NEW.id AND (d.purpose<>'institutional_mixed' OR s.subject<>NEW.subject OR
       NOT EXISTS(SELECT 1 FROM curriculum_matrix_skill w WHERE w.skill_id=d.skill_id AND w.matrix_id=NEW.matrix_id) OR
       d.published_at IS NULL OR d.reviewer_id IS NULL OR d.reviewer_id=d.author_id OR cardinality(d.options)<>5
       OR EXISTS(SELECT 1 FROM objective_item_retirement x WHERE x.item_id=d.id)
       OR EXISTS(SELECT 1 FROM diagnostic_item x WHERE x.family=d.family AND x.id<>d.id)
       OR EXISTS(SELECT 1 FROM editorial_entry e WHERE e.family=d.family)))
    OR NOT EXISTS(SELECT 1 FROM written_exam_blueprint_item i JOIN editorial_block b ON b.entry_id=i.entry_id AND b.revision=i.question_revision AND b.kind='rubric'
       WHERE i.blueprint_id=NEW.id GROUP BY i.entry_id HAVING count(*)=5 AND bool_and(b.points=20))
   THEN RAISE EXCEPTION 'Mixed blueprint requires 15 objectives and five essay criteria'; END IF;
  ELSIF EXISTS(SELECT 1 FROM written_exam_objective_blueprint WHERE blueprint_id=NEW.id) THEN RAISE EXCEPTION 'Unexpected mixed objectives'; END IF;
 END IF;
 RETURN NEW;
END $$;

CREATE OR REPLACE FUNCTION guard_mixed_objective_response() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 IF NOT EXISTS(SELECT 1 FROM written_exam_attempt a WHERE a.id=NEW.attempt_id AND a.status='active') THEN RAISE EXCEPTION 'Mixed assessment not active'; END IF;
 IF TG_OP='UPDATE' THEN
  IF (to_jsonb(NEW)-ARRAY['choice','answered_at']) IS DISTINCT FROM (to_jsonb(OLD)-ARRAY['choice','answered_at']) THEN RAISE EXCEPTION 'Mixed response immutable'; END IF;
 ELSE
  IF NOT EXISTS(SELECT 1 FROM written_exam_attempt a JOIN written_exam_blueprint b ON b.id=a.blueprint_id
    JOIN written_exam_objective_blueprint i ON i.blueprint_id=b.id AND i.position=NEW.position
    JOIN diagnostic_item d ON d.id=i.item_id JOIN student_goal_skill gs ON gs.goal_id=a.goal_id AND gs.skill_id=d.skill_id
    WHERE a.id=NEW.attempt_id AND written_essay_subject(b.subject) AND b.published_at IS NOT NULL AND b.retired_at IS NULL
    AND EXISTS(SELECT 1 FROM curriculum_skill s WHERE s.id=d.skill_id AND s.subject=b.subject)
    AND d.published_at IS NOT NULL AND d.purpose='institutional_mixed' AND (d.id,d.skill_id,d.family)=(NEW.item_id,NEW.skill_id,NEW.family)
    AND NOT EXISTS(SELECT 1 FROM objective_item_retirement x WHERE x.item_id=d.id))
   OR EXISTS(SELECT 1 FROM objective_family_exposure x WHERE x.user_id=NEW.user_id AND x.family=NEW.family)
   OR EXISTS(SELECT 1 FROM written_exam_response x WHERE x.user_id=NEW.user_id AND x.family=NEW.family)
   OR EXISTS(SELECT 1 FROM reasoning_assignment x WHERE x.user_id=NEW.user_id AND x.family=NEW.family)
   OR EXISTS(SELECT 1 FROM open_attempt x JOIN editorial_entry e ON e.id=x.entry_id WHERE x.owner_id=NEW.user_id AND e.family=NEW.family)
  THEN RAISE EXCEPTION 'Mixed objective outside goal or already exposed'; END IF;
 END IF;
 RETURN NEW;
END $$;

-- The same moderation policy applies to both types of essay.
CREATE OR REPLACE VIEW written_grade_summary AS
 SELECT r.attempt_id,r.position,CASE WHEN written_essay_subject(b.subject) THEN 'Português' ELSE b.subject END subject,g.n,g.hi,g.lo,g.total,g.top_gap,g.last_at,
 EXISTS(SELECT 1 FROM written_exam_grade x JOIN written_exam_grade y ON x.attempt_id=y.attempt_id AND x.position=y.position AND x.sequence=1 AND y.sequence=2
 CROSS JOIN LATERAL jsonb_array_elements(x.marks) xm CROSS JOIN LATERAL jsonb_array_elements(y.marks) ym
 WHERE x.attempt_id=r.attempt_id AND x.position=r.position AND xm->>'criterion'=ym->>'criterion' AND abs((xm->>'score')::int-(ym->>'score')::int)>=10) AS criteria_disagreement,
 EXISTS(SELECT 1 FROM written_exam_grade x JOIN written_exam_grade y ON x.attempt_id=y.attempt_id AND x.position=y.position AND x.sequence=1 AND y.sequence=2
 WHERE x.attempt_id=r.attempt_id AND x.position=r.position AND x.zero_reason IS DISTINCT FROM y.zero_reason) AS zero_disagreement
 FROM written_exam_response r JOIN written_exam_attempt a ON a.id=r.attempt_id JOIN written_exam_blueprint b ON b.id=a.blueprint_id
 LEFT JOIN LATERAL (SELECT count(*) n,max(score) hi,min(score) lo,sum(score) total,
 max(score)-(array_agg(score ORDER BY score DESC))[2] top_gap,max(graded_at) last_at FROM written_exam_grade WHERE attempt_id=r.attempt_id AND position=r.position) g ON true;

CREATE OR REPLACE VIEW exam_source_evidence AS
 SELECT a.user_id,i.skill_id,'objective'::text source_kind,'exam:'||a.id::text||':'||i.position source_key,1 source_version,i.family,
 'simulation'::text context,(i.choice=i.correct_index)::int::numeric score,NULL::text memory_rating,true independent,NULL::boolean human_reviewed,i.difficulty,i.answered_at occurred_at
 FROM exam_attempt_item i JOIN exam_attempt a ON a.id=i.attempt_id WHERE a.status IN('submitted','expired') AND i.choice IS NOT NULL
 UNION ALL SELECT r.user_id,r.skill_id,CASE WHEN written_essay_subject(b.subject) THEN 'essay' ELSE 'open' END,'written-exam:'||r.attempt_id::text||':'||r.position,1,r.family,
 CASE WHEN written_essay_subject(b.subject) THEN 'institutional_essay' ELSE 'institutional_written' END,r.score/10,NULL,true,true,NULL,r.last_at
 FROM written_exam_resolved r JOIN written_exam_attempt a ON a.id=r.attempt_id JOIN written_exam_blueprint b ON b.id=a.blueprint_id WHERE r.correction_state='resolved'
 UNION ALL SELECT a.user_id,r.skill_id,'objective','mixed-exam:'||a.id::text||':'||r.position,1,r.family,'institutional_mixed',(r.choice=d.correct_index)::int::numeric,NULL,true,NULL,d.difficulty,r.answered_at
 FROM written_exam_objective_response r JOIN written_exam_attempt a ON a.id=r.attempt_id JOIN diagnostic_item d ON d.id=r.item_id WHERE a.status<>'active' AND r.choice IS NOT NULL;
