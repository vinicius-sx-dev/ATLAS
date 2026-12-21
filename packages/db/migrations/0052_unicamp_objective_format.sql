-- Preserve the exact former rules in a versioned catalogue. New forms add a
-- row; published format policies stay fixed for existing blueprints.
CREATE TABLE exam_objective_format(
 policy text PRIMARY KEY,
 objective text NOT NULL, edition text NOT NULL, phase text NOT NULL,
 duration_seconds integer NOT NULL CHECK(duration_seconds BETWEEN 300 AND 21600),
 option_count integer NOT NULL CHECK(option_count IN (4,5)),
 source_url text NOT NULL CHECK(source_url LIKE 'https://%'),
 sections jsonb NOT NULL CHECK(jsonb_typeof(sections)='object' AND sections<>'{}'::jsonb)
);
INSERT INTO exam_objective_format VALUES
 ('ita-2027-phase1','ITA','2027','Primeira fase',18000,5,'https://www.vestibular.ita.br/instrucoes/edital_2027.pdf','{"Matemática":12,"Física":12,"Química":12,"Inglês":12}'),
 ('enem-2026-day2','ENEM','2026','Prova objetiva — matriz de referência',18000,5,'https://www.gov.br/inep/pt-br/acesso-a-informacao/perguntas-frequentes/exame-nacional-do-ensino-medio-enem/no-dia-do-exame-orientacoes/em-que-horario-serao-aplicadas','{"Ciências da Natureza":45,"Matemática":45}'),
 ('ime-cfg-ativa-2026-2027-phase1-atlas','IME — CFG/Ativa','2026/2027','Primeira fase — exame objetivo',18000,5,'https://www.ime.eb.mil.br/images/arquivos/admissao/cfg/2026-2027/CFG%20ATIVA%202026.pdf','{"Matemática":15,"Física":15,"Química":10}'),
 ('unicamp-2027-phase1-atlas','Unicamp','2027','Primeira fase — prova objetiva',18000,4,'https://www.comvest.unicamp.br/wp-content/uploads/2026/07/Manual-Programa_provas_VU2027.pdf','{"Matemática":12,"Língua Portuguesa e Literaturas de Língua Portuguesa":12,"Inglês":7,"Biologia":7,"Física":7,"Química":7,"História":6,"Geografia":6,"Filosofia":4,"Sociologia":4}'),
 ('fuvest-2027-phase1-atlas','FUVEST','2027','Primeira fase — conhecimentos gerais',18000,5,'https://fuvest.br/arquivos/vestibular/fuvest2027-resolucao-DOE.pdf','{"Matemática":12,"Português":12,"Inglês":6,"Artes":2,"Educação Física":2,"Física":8,"Química":8,"Biologia":8,"Geografia":8,"História":8,"Filosofia":3,"Sociologia":3}'),
 ('cpnu-2024-bloco8-afternoon','CPNU — Bloco 8','2024 — retificação 21/11/2024','Primeira etapa — provas objetiva e redação',10800,5,'https://www.gov.br/gestao/pt-br/concursonacional/editais/edital_bloco8_versaoretificada-21nov2024.pdf','{"Noções de Direito":15,"Matemática":15,"Realidade Brasileira":15}');

ALTER TABLE exam_blueprint DROP CONSTRAINT exam_blueprint_format_policy,
 ADD CONSTRAINT exam_blueprint_format_policy CHECK((kind='institutional_full_objective')=(format_policy IS NOT NULL)),
 ADD CONSTRAINT exam_blueprint_format_policy_ref FOREIGN KEY(format_policy) REFERENCES exam_objective_format(policy);

CREATE FUNCTION freeze_objective_format() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 RAISE EXCEPTION 'Institutional objective policy is immutable';
END $$;
CREATE TRIGGER objective_format_immutable BEFORE UPDATE OR DELETE ON exam_objective_format
 FOR EACH ROW EXECUTE FUNCTION freeze_objective_format();

CREATE OR REPLACE FUNCTION verify_full_objective_format() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE m curriculum_matrix%ROWTYPE; f exam_objective_format%ROWTYPE; actual jsonb;
BEGIN
 IF NEW.kind<>'institutional_full_objective' THEN RETURN NEW; END IF;
 IF TG_OP='UPDATE' AND OLD.published_at IS NOT NULL THEN RETURN NEW; END IF;
 SELECT * INTO f FROM exam_objective_format WHERE policy=NEW.format_policy;
 IF NOT FOUND THEN RAISE EXCEPTION 'Unsupported institutional format'; END IF;
 SELECT * INTO m FROM curriculum_matrix WHERE id=NEW.matrix_id;
 IF (m.objective,m.edition,m.phase,NEW.duration_seconds,NEW.option_count,NEW.source_url)
  IS DISTINCT FROM (f.objective,f.edition,f.phase,f.duration_seconds,f.option_count,f.source_url)
 THEN RAISE EXCEPTION 'Institutional format mismatch'; END IF;
 IF NEW.published_at IS NOT NULL THEN
  IF m.retired_at IS NOT NULL OR m.published_at IS NULL THEN RAISE EXCEPTION 'Institutional matrix unavailable'; END IF;
  SELECT jsonb_object_agg(subject,n) INTO actual FROM (
   SELECT s.subject,sum(q.quantity)::int n FROM exam_blueprint_quota q JOIN curriculum_skill s ON s.id=q.skill_id
   WHERE q.blueprint_id=NEW.id GROUP BY s.subject
  ) totals;
  IF actual IS DISTINCT FROM f.sections THEN RAISE EXCEPTION 'Institutional quota mismatch'; END IF;
  IF NOT EXISTS(SELECT 1 FROM curriculum_matrix_editorial e WHERE e.matrix_id=m.id AND e.state='published'
   AND e.author_id IS NOT NULL AND e.reviewer_id IS NOT NULL AND e.reviewer_id<>e.author_id)
  THEN RAISE EXCEPTION 'Institutional matrix requires independent review'; END IF;
 END IF;
 RETURN NEW;
END $$;
