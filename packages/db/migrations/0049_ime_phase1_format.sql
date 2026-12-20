-- IME CFG/Ativa 2026/2027: published subject allocation and time; Atlas authored form.
ALTER TABLE exam_blueprint DROP CONSTRAINT exam_blueprint_format_policy,
 ADD CONSTRAINT exam_blueprint_format_policy CHECK(
 (kind='institutional_full_objective' AND format_policy IS NOT NULL AND format_policy IN ('ita-2027-phase1','enem-2026-day2','cpnu-2024-bloco8-afternoon','fuvest-2027-phase1-atlas','ime-cfg-ativa-2026-2027-phase1-atlas'))
 OR (kind<>'institutional_full_objective' AND format_policy IS NULL));
CREATE OR REPLACE FUNCTION verify_full_objective_format() RETURNS trigger LANGUAGE plpgsql AS $$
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
 ELSIF NEW.format_policy='cpnu-2024-bloco8-afternoon' THEN
   IF m.objective<>'CPNU — Bloco 8' OR m.edition<>'2024 — retificação 21/11/2024' OR m.phase<>'Primeira etapa — provas objetiva e redação' OR NEW.duration_seconds<>10800 OR NEW.option_count<>5 OR NEW.source_url<>'https://www.gov.br/gestao/pt-br/concursonacional/editais/edital_bloco8_versaoretificada-21nov2024.pdf' THEN
    RAISE EXCEPTION 'Institutional format mismatch';
   END IF;
   expected='{"Noções de Direito":15,"Matemática":15,"Realidade Brasileira":15}'::jsonb;
 ELSIF NEW.format_policy='fuvest-2027-phase1-atlas' THEN
   IF m.objective<>'FUVEST' OR m.edition<>'2027' OR m.phase<>'Primeira fase — conhecimentos gerais' OR NEW.duration_seconds<>18000 OR NEW.option_count<>5 OR NEW.source_url<>'https://fuvest.br/arquivos/vestibular/fuvest2027-resolucao-DOE.pdf' THEN
    RAISE EXCEPTION 'Institutional format mismatch';
   END IF;
   expected='{"Matemática":12,"Português":12,"Inglês":6,"Artes":2,"Educação Física":2,"Física":8,"Química":8,"Biologia":8,"Geografia":8,"História":8,"Filosofia":3,"Sociologia":3}'::jsonb;
 ELSIF NEW.format_policy='ime-cfg-ativa-2026-2027-phase1-atlas' THEN
   IF m.objective<>'IME — CFG/Ativa' OR m.edition<>'2026/2027' OR m.phase<>'Primeira fase — exame objetivo' OR NEW.duration_seconds<>18000 OR NEW.option_count<>5 OR NEW.source_url<>'https://www.ime.eb.mil.br/images/arquivos/admissao/cfg/2026-2027/CFG%20ATIVA%202026.pdf' THEN
    RAISE EXCEPTION 'Institutional format mismatch';
   END IF;
   expected='{"Matemática":15,"Física":15,"Química":10}'::jsonb;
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
