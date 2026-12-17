# Atlas V2.2 — registro de aceite (incompleto, não é release)

**SHA de implementação validado:** `b6c7726cdc1d979a04c68230cf8a3ab2d882f23c`. Branch [feat/atlas-mvp-rebuild](https://github.com/vinicius-sx-dev/ATLAS/tree/feat/atlas-mvp-rebuild), pushes progressivos confirmados por fetch remoto e igualdade de árvores Git. [Execução GitHub Actions vinculada ao SHA](https://github.com/vinicius-sx-dev/ATLAS/actions/runs/50044976398). Não existe tag de release aprovado.

## Matriz binária V2.2

| ID | Estado | Evidência de engenharia | Pendência determinante |
|---|---|---|---|
| C01 | REPROVADO | Seed em PostgreSQL novo e replay; goals.test.ts; matriz CMS e API; 3 matrizes candidatas reais (ENEM 120, ITA 49 e 55) | Retificações oficiais e revisão humana das matrizes/blueprints, corpus publicado aprofundado. |
| C02 | REPROVADO | SMTP real loopback; verificação e expiração; worker e retry; VAPID/RFC8291 TLS verificado e calendário; Chromium Service Worker | Inscrição nativa PushManager não comprovada. CDP não equivale a inscrição/entrega de provedor. |
| C03 | APROVADO | C03-a: diagnostic.browser.ts, divergência, orçamento 1200 s ativo com expiração, pause/resume; C03-b: evidence.test.ts e diagnóstico desktop/mobile, retificação HTTP pelo CMS + replay e invalidação; C03-c: BKT/FSRS unit, DKT/AKT pipeline CPU, registry, inferência/avaliação, pesquisa consentida, fallback; job knowledge-model | Validação de eficácia, calibração por aluno e promoção neural Atlas não realizadas, conforme limites V2.2. A aprovação refere-se estritamente aos casos de cold start e pipeline técnico, não ao futuro desempenho em população real. |
| C04 | REPROVADO | Gates de pré-requisito, pools inéditos, prova de proficiência e retenção; agenda de avaliações vinculada à tentativa real, capacidade total; learning.browser.ts | Agrupamento curricular completo, remediação pedagógica aprofundada, discursivas e simulados institucionais integrados. |
| C05 | APROVADO | C05-a/b/c: calendar.browser.ts, study-calendar.test.ts, persistência, drag/drop, troca, cancelamento, teclado/toque, estados e 1440/768/390/320 px | Nenhuma falha nos casos próprios C05. Não é certificação de acessibilidade geral. |
| C06 | REPROVADO | CMS de lições, questões, matrizes, obras, revisão e auditoria; seed 3 lições/9 questões autorais em rascunho | Metas: 800 questões, 100 lições, recursos, outras metas editoriais, revisão humana independente real; content:validate bloqueia. |
| C07 | REPROVADO | Pipeline texto/fórmula, PDF real de duas páginas, duas fotos sintéticas de engenharia, regiões, confirmação, nota parcial, método alternativo, contestação e isolamento | Fotos representativas reais e integração curricular completa. Sem alegação de acurácia externa. |
| C08 | REPROVADO | ENEM e ITA, marcações inline, exercícios de lacuna, reescrita e tema independente; API HTTP local | Rubrica ITA interna qualitativa, conferência da edição oficial e revisão editorial exigidas. |
| C09 | APROVADO | C09-a: assistant.browser.ts + planner.browser.ts, tool-calling local HTTP real, horas reconciliadas, resumo de lição/fonte, questão e caminhos; C09-b: confirmação, schema, isolamento, recusa de skill fora do escopo; C09-c: resposta errada/correta, FSRS real v2, plano atualizado e histórico preservado/capacidade global | Qualidade do provedor externo não avaliada. Aprovação dos casos locais, não do módulo de simulados. |
| C10 | REPROVADO | Clone remoto limpo, frozen, 25 migrations/replay, seed, Node, Chromium, CI compose/backup/PyTorch | Seed publicado completo, simulados institucionais e E2E integral da jornada, acessibilidade global. |

**3/10 critérios aprovados.** A entrega permanece incompleta. A revisão independente de produção é requisito explícito do pacote e exige pessoas responsáveis e documentação reais. Não há autorização para transformar contas de teste em revisão de produção, publicar conteúdo não revisado ou declarar validação externa/calibração que não ocorreu.

## Comandos e resultado no clone remoto

- `git clone --branch feat/atlas-mvp-rebuild --single-branch https://github.com/vinicius-sx-dev/ATLAS.git /tmp/atlas-clean-build`, SHA verificado.
- `pnpm install --frozen-lockfile --store-dir /tmp/atlas-clean-build-store-final`: 69 pacotes obtidos do lockfile, store novo.
- `pnpm check`: exit 0.
- PostgreSQL 17.5 UTF-8 novo; `pnpm --filter @atlas/db migrate`: 25; replay: 0.
- `pnpm test`: 31 testes, 29 pass, 2 skip condicionado a ambiente (seed e backup); seed executado isoladamente logo após: 1 pass, 3 matrizes criadas, 12 materiais rascunho, zero publicação e replay.
- `pnpm test:browser`: 8/8 fluxos Chromium 133 de navegador real; subcaso de exibição positiva de Web Push NOT RUN por permissão negada; demais fluxos passaram.
- `pnpm --filter @atlas/db content:validate`: exit 1, como esperado para acervo incompleto.
- CI anterior [50044326535](https://github.com/vinicius-sx-dev/ATLAS/actions/runs/50044326535) em `6211f1975fc646645f86491ea0bdd3339f51304d`: checks 154274306426, Compose 154274305967, PyTorch 154274306428, todos success; restauração e navegador real executados. No SHA atual, os três jobs do run 50044976398 foram confirmados success: checks 154276548781, Compose 154276548306 e PyTorch 154276548768. O log remoto de checks registrou backup/restauração com `artifact_reconciled=true`, `migrations_reconciled=true`, seed idempotente e 8/8 fluxos Chromium; o Chromium full executou o caso positivo de exibição de push via CDP, sem o aviso NOT RUN, mas não prova inscrição nativa/entrega externa.

Os logs locais sanitizados e screenshots dos casos acima são evidências de engenharia, não de qualidade de um acervo publicado. Consulte também `docs/CHECKPOINTS.md`, `docs/arquitetura-ia.md` e o workflow CI para reexecução.

Evidências locais versionadas: [unit.log.txt](evidencias/b6c7726/unit.log.txt), [seed.log.txt](evidencias/b6c7726/seed.log.txt), [browser.log.txt](evidencias/b6c7726/browser.log.txt), [content.log.json](evidencias/b6c7726/content.log.json), [SHA256SUMS.txt](evidencias/b6c7726/SHA256SUMS.txt). As imagens Chromium correspondentes estão disponíveis no artefato do run GitHub, e o ZIP suplementar preserva as capturas locais.
