-- Complete objective institutional formats must be tied to an explicit,
-- edition-specific format, not an arbitrary title attached to a partial exam.
ALTER TABLE exam_blueprint DROP CONSTRAINT exam_blueprint_kind_check,
 ADD CONSTRAINT exam_blueprint_kind_check CHECK(kind IN('personalized_objective','institutional_partial_objective','institutional_full_objective')),
 ADD COLUMN format_policy text,
 ADD CONSTRAINT exam_blueprint_format_policy CHECK(
 (kind='institutional_full_objective' AND format_policy IS NOT NULL AND format_policy IN ('ita-2027-phase1','enem-2026-day2'))
 OR (kind<>'institutional_full_objective' AND format_policy IS NULL));
CREATE FUNCTION verify_full_objective_format() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE m curriculum_matrix%ROWTYPE; actual jsonb; expected jsonb;
BEGIN
 IF NEW.kind<>'institutional_full_objective' THEN RETURN NEW; END IF;
 IF TG_OP='UPDATE' AND OLD.published_at IS NOT NULL THEN RETURN NEW; END IF;
 SELECT * INTO m FROM curriculum_matrix WHERE id=NEW.matrix_id;
 IF NEW.format_policy='ita-2027-phase1' THEN
   IF m.objective<>'ITA' OR m.edition<>'2027' OR m.phase<>'Primeira fase' OR NEW.duration_seconds<>18000 OR NEW.option_count<>5 OR NEW.source_url<>'https://www.vestibular.ita.br/instrucoes/edital_2027.pdf' THEN
    RAISE EXCEPTION 'Institutional format mismatch';
   END IF;
   expected='{"Matemática":12,"Física":12,"Química":12,"Inglês":12}'::jsonb;
 ELSIF NEW.format_policy='enem-2026-day2' THEN
   IF m.objective<>'ENEM' OR m.edition<>'2026' OR m.phase<>'Prova objetiva — matriz de referência' OR NEW.duration_seconds<>18000 OR NEW.option_count<>5 OR NEW.source_url<>'https://www.gov.br/inep/pt-br/acesso-a-informacao/perguntas-frequentes/exame-nacional-do-ensino-medio-enem/no-dia-do-exame-orientacoes/em-que-horario-serao-aplicadas' THEN
    RAISE EXCEPTION 'Institutional format mismatch';
   END IF;
   expected='{"Matemática":45,"Ciências da Natureza":45}'::jsonb;
 ELSE RAISE EXCEPTION 'Unsupported institutional format';
 END IF;
 IF NEW.published_at IS NOT NULL THEN
   IF m.retired_at IS NOT NULL OR m.published_at IS NULL THEN RAISE EXCEPTION 'Institutional matrix unavailable'; END IF;
   SELECT jsonb_object_agg(subject,n) INTO actual FROM (
    SELECT s.subject,sum(q.quantity)::int n FROM exam_blueprint_quota q JOIN curriculum_skill s ON s.id=q.skill_id
    WHERE q.blueprint_id=NEW.id GROUP BY s.subject) totals;
   IF actual IS DISTINCT FROM expected THEN RAISE EXCEPTION 'Institutional quota mismatch'; END IF;
   IF NOT EXISTS(SELECT 1 FROM curriculum_matrix_editorial e WHERE e.matrix_id=m.id AND e.state='published'
     AND e.author_id IS NOT NULL AND e.reviewer_id IS NOT NULL AND e.reviewer_id<>e.author_id) THEN
      RAISE EXCEPTION 'Institutional matrix requires independent review';
   END IF;
 END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER exam_full_format_guard BEFORE INSERT OR UPDATE ON exam_blueprint
 FOR EACH ROW EXECUTE FUNCTION verify_full_objective_format();
