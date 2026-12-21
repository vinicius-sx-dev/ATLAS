# Atlas V2.2 — registro de aceite (incompleto, não é release)

**SHA de implementação validado anteriormente:** `b6c7726cdc1d979a04c68230cf8a3ab2d882f23c`. Branch [feat/atlas-mvp-rebuild](https://github.com/vinicius-sx-dev/ATLAS/tree/feat/atlas-mvp-rebuild), pushes progressivos confirmados por fetch remoto e igualdade de árvores Git. [Execução GitHub Actions vinculada ao SHA](https://github.com/vinicius-sx-dev/ATLAS/actions/runs/50044976398). Não existe tag de release aprovado.

## Estado atualizado — continuação (21/12/2026)

| ID | Estado | Evidência e pendência |
|---|---|---|
| C01 | REPROVADO | Nove famílias candidatas (ENEM, ITA, MIT 18.01SC histórico, CPNU 2024 Bloco 8, FUVEST 2027, IME CFG/Ativa, UFPR, Unicamp e PAS/UnB), proteção de escopo e lacunas no onboarding testadas; cobertura e publicação insuficientes, revisão independente de fontes/retificações pendente. |
| C02 | APROVADO | SMTP e scheduler real, inscrição Web Push nativa Firefox local e revogação; não alegada entrega externa. |
| C03 | APROVADO | BKT/FSRS, DKT/AKT, diagnóstico, retificação e registry testados; sem promoção neural não calibrada. |
| C04 | REPROVADO | DAG, provas inéditas, revisão, reforço e proficiência combinada implementados/testados; quatro sessões ITA segunda fase, sessão mista CPNU e seis formas objetivas autorais candidatas, incluindo recortes ENEM/CPNU; mínimos candidatos ENEM 34/120 (30/30 de Matemática e 4/30 de Ciências da Natureza), ITA 12/49 e 21/55, MIT 4/13, CPNU 3/49, FUVEST 0/81; faltam os demais formatos e cobertura curricular. |
| C05 | APROVADO | Calendário persistente, estados, mouse/toque/teclado e responsividade. |
| C06 | REPROVADO | CMS e recursos estruturados; fila de curadoria por habilidade e estado, devoluções com motivo e filtros próprios; corpus de rascunhos insuficiente (2668 objetivas, 271 abertas, 113 lições, 100 cartões, 30 recursos), metas de outros formatos e revisão independente real pendentes. |
| C07 | APROVADO | PDF, texto, fórmulas, duas fotos autênticas licenciadas, nota parcial e confirmação; integração local, sem validação externa. |
| C08 | APROVADO | Rubricas e reescrita longitudinal, integração local comprovada. |
| C09 | APROVADO | Tools reais, dados conciliados, replanejamento determinístico. |
| C10 | APROVADO | Clone limpo b6df067, 21/22 browser local (1 skip Firefox), zero falhas, três jobs CI aprovados; restore e Firefox já comprovados em rodadas anteriores. Gate editorial permanece bloqueado. |

**7/10 critérios aprovados no escopo técnico já demonstrado.** Não é liberação final nem estado em que reste somente teste humano. A matriz histórica abaixo registra o estado anterior, não substitui esta atualização. A revisão humana real e a expansão técnica/editorial ainda são necessárias.

### Verificação de Ciências da Natureza e revisão editorial

- O seed acrescenta 140 questões objetivas, 16 discursivas com rubricas analíticas e 8 lições para H17, H20, H21 e H22 de Ciências da Natureza do ENEM. O [INEP](https://download.inep.gov.br/download/enem/matriz_referencia.pdf#page=10) é a referência de escopo. Os itens Atlas são candidatos autorais; o seed não publica conteúdos.
- No PostgreSQL descartável, o seed foi executado duas vezes e o seletor publicado de teste reconheceu cobertura mínima nas quatro habilidades. O inventário contou 2.939 famílias, sem duplicação textual exata ou promoção de rascunhos.
- O simulador recusou a publicação de uma forma que dependia de enunciados repetidos sob rótulos diferentes. Recusou também repetir textos já entregues ao aluno sob novas famílias. O navegador verificou respostas, retomada, expiração e composição compatível com o tempo. Formas gravadas preservam suas famílias e o histórico.
- O CMS apresenta o motivo da devolução no catálogo editorial e durante a edição. A fila mantém as devoluções visíveis quando a habilidade perde o mínimo candidato. O teste Chromium verificou devolução, correção, nova submissão, publicação por revisor separado e acesso do aluno à versão publicada anterior até a aprovação da nova.
- A atualização do schema 53 para o 55 foi executada em um banco descartável com registros anteriores: a devolução existente continuou visível, a revisão publicada foi preservada e um simulado ativo manteve a alternativa salva e o prazo. A reaplicação executou zero migrations.
- A execução de `pnpm test` em PostgreSQL novo aplicou 55 migrations, reaplicou zero e passou em 54/54 testes, incluindo restauração do backup e verificação dos quatro conjuntos em Ciências da Natureza. As publicações nesse teste ocorreram exclusivamente no banco descartável.
- Casos executados em PostgreSQL local com Chromium real: `node --test --test-concurrency=1 tests/browser/editorial.browser.ts tests/browser/exams.browser.ts packages/db/seed-curriculum.test.ts` (3/3). Os aceites C01, C04 e C06 permanecem pendentes.

## Matriz binária V2.2 — registro histórico b6c7726

| ID | Estado | Evidência de engenharia | Pendência determinante |
|---|---|---|---|
| C01 | REPROVADO | Seed em PostgreSQL novo e replay; goals.test.ts; matriz CMS e API; 3 matrizes candidatas reais (ENEM 120, ITA 49 e 55) | Retificações oficiais e revisão humana das matrizes/blueprints, corpus publicado aprofundado. |
| C02 | REPROVADO | SMTP real loopback; verificação e expiração; worker e retry; VAPID/RFC8291 TLS verificado e calendário; Chromium Service Worker | Inscrição nativa PushManager não comprovada. CDP não equivale a inscrição/entrega de provedor. |
| C03 | APROVADO | C03-a: diagnostic.browser.ts, divergência, orçamento 1200 s ativo com expiração, pause/resume; C03-b: evidence.test.ts e diagnóstico desktop/mobile, retificação HTTP pelo CMS + replay e invalidação; C03-c: BKT/FSRS unit, DKT/AKT pipeline CPU, registry, inferência/avaliação, pesquisa consentida, fallback; job knowledge-model | Validação de eficácia, calibração por aluno e promoção neural Atlas não realizadas, conforme limites V2.2. A aprovação refere-se estritamente aos casos de cold start e pipeline técnico, não ao futuro desempenho em população real. |
| C04 | REPROVADO | DAG contraído de módulos, gate por conjunto de checks, ciclos rejeitados; pools inéditos, prova de proficiência e retenção; remediação por dimensões observadas e materiais publicados; simulados objetivos parciais com quotas, snapshots e expiração; learning.browser.ts/modules.test.ts/exams.browser.ts | Revisão curricular dos agrupamentos, remediação pedagógica aprofundada, avaliação combinada e discursiva integrada à proficiência, simulados institucionais completos. |
| C05 | APROVADO | C05-a/b/c: calendar.browser.ts, study-calendar.test.ts, persistência, drag/drop, troca, cancelamento, teclado/toque, estados e 1440/768/390/320 px | Nenhuma falha nos casos próprios C05. Não é certificação de acessibilidade geral. |
| C06 | REPROVADO | CMS de lições, questões, matrizes, obras, cartões, blueprints de simulados, revisão e auditoria; seed 3 lições/9 questões abertas/12 cartões autorais em rascunho | Metas: 800 questões, 100 lições, recursos, outras metas editoriais, revisão humana independente real; content:validate bloqueia. |
| C07 | REPROVADO | Pipeline texto/fórmula, PDF real de duas páginas, duas fotos sintéticas de engenharia, regiões, confirmação, nota parcial, método alternativo, contestação e isolamento | Fotos representativas reais e integração curricular completa. Sem alegação de acurácia externa. |
| C08 | REPROVADO | ENEM e ITA, marcações inline, exercícios de lacuna, reescrita e tema independente; API HTTP local | Rubrica ITA interna qualitativa, conferência da edição oficial e revisão editorial exigidas. |
| C09 | APROVADO | C09-a: assistant.browser.ts + planner.browser.ts, tool-calling local HTTP real, horas reconciliadas, resumo de lição/fonte, questão e caminhos; C09-b: confirmação, schema, isolamento, recusa de skill fora do escopo; C09-c: resposta errada/correta, FSRS real v2, plano atualizado e histórico preservado/capacidade global | Qualidade do provedor externo não avaliada. Aprovação dos casos locais, não do módulo de simulados. |
| C10 | REPROVADO | Clone remoto limpo, frozen, 28 migrations/replay, seed, Node, 10 fluxos Chromium, CI compose/backup/PyTorch | Seed publicado completo, simulados institucionais e E2E integral da jornada, acessibilidade global. |

**3/10 critérios aprovados.** A entrega permanece incompleta. A revisão independente de produção é requisito explícito do pacote e exige pessoas responsáveis e documentação reais. Não há autorização para transformar contas de teste em revisão de produção, publicar conteúdo não revisado ou declarar validação externa/calibração que não ocorreu.

## Comandos e resultado no clone remoto anterior (b6c7726)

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

## Nova execução — SHA `b60ff7aef78daf83b655f3c2cc8f33c2063570c1`

Clone remoto novamente em `/tmp/atlas-clean-build` com store novo de dependências:
69 pacotes baixados por lockfile congelado, zero erros tsc, PostgreSQL 17.5
vazio com 28 migrations aplicadas e replay zero. A primeira tentativa de iniciar
o PostgreSQL novo no port 55436 colidiu com port ocupado; a repetição utilizou
port livre dinâmico e o mesmo cluster recém-inicializado, ainda sem migrations.
`pnpm test`: 34 testes, 31 passaram, 3 skips condicionais (backup, seed e Poppler).
O seed foi executado isoladamente no clone: 1/1 aprovado, 3 matrizes oficiais
candidatas, 3 lições, 9 questões abertas e 12 cartões em rascunho, zero publicação
automática, zero duplicação. Backup/restauração e Poppler foram executados no CI.

`pnpm test:browser`: 10/10 fluxos reais Chromium, desktop/mobile, incluindo
simulados, módulos, nova recuperação FSRS e reforço contextual. O subcaso
positivo de notificação nativa Web Push continuou NOT RUN (permissão negada);
não confundir envio TLS para harness nem CDP com inscrição PushManager real.
As capturas estão no ZIP suplementar e no artefato de navegador da CI.
`content:validate` no banco de testes sem publicações reais retornou 1.
O banco de teste isolado de seed também comprovou ausência de publicação.

Logs sanitizados e verificáveis: [build](evidencias/b60ff7a/build.log.txt),
[migrations](evidencias/b60ff7a/migrations.log.txt),
[unit](evidencias/b60ff7a/unit.log.txt), [seed](evidencias/b60ff7a/seed.log.txt),
[browser](evidencias/b60ff7a/browser.log.txt), [gate de conteúdo](evidencias/b60ff7a/content.log.txt),
[exit](evidencias/b60ff7a/content-exit.txt) e [SHA256](evidencias/b60ff7a/SHA256SUMS.txt).

CI dos commits anteriores desta continuação: 50051843012 (simulados),
50052739850 (módulos), 50053482657 (cartões), todos concluídos success.
A CI do SHA b60ff7a é [50054112650](https://github.com/vinicius-sx-dev/ATLAS/actions/runs/50054112650).
Primeira tentativa Compose: imagem Atlas construída, mas pull PostgreSQL no
registry externo retornou `toomanyrequests: Rate exceeded`. Job solicitado
novamente. Os jobs checks e knowledge-model já constam success; Compose ainda em execução no momento do registro. A aprovação de Compose depende do resultado efetivo desse rerun.

A matriz continua **3/10 APROVADO**, C03, C05 e C09. O avanço técnico não
substitui os requisitos de publicação e validação. O pacote normativo
`FONTES_E_ACERVO.md` § workflow exige revisão humana independente e proíbe
publicação automática quando não houver revisor real. Sem um revisor humano
autorizado, não há como aprovar genuinamente o corpus; não foram criadas
identidades fictícias de revisão de produção. Outros bloqueios registrados
incluem a inscrição nativa Web Push, fotos manuscritas representativas,
rubrica oficial ITA confirmada e jornada integral com axe validada.

## Continuação de 17/12/2026 — avaliação discursiva, conteúdo e acessibilidade

- SHA `1869007e83b49cc3ef3fa63f43d7d01fad490160`: avaliação discursiva inédita independente, prazo, proteção contra acesso ao pool reservado, revisão humana, gate curricular, ledger separado do BKT e seis questões autorais adicionais em rascunho. CI [50057714394](https://github.com/vinicius-sx-dev/ATLAS/actions/runs/50057714394): success.
- SHA `660b0ccf3a1485b4f86a08a0af366b3934e9e474`: solução comentada obrigatória para novas questões objetivas, snapshots protegidos até entrega e 38 questões autorais de proporcionalidade. Auditoria axe-core 4.10.3 em 12 rotas do aluno, 7 editoriais, login e diálogos CMS, em 1440 e 320 px; zero violações WCAG 2.0/2.1 A/AA detectadas nesses estados, zero overflow e erros JS. A primeira execução apontou região rolável do perfil não focável; corrigida e reexecutada. Testes locais: 31 passaram, 3 skips condicionados; navegador 12/12, com subcaso nativo Web Push NOT RUN. CI [50059341197](https://github.com/vinicius-sx-dev/ATLAS/actions/runs/50059341197): success.
- SHA `9eb7f353910228ec834ca116c2a259a5bf61e2b9`: planejamento e calendário da avaliação discursiva, início consome questão inédita, entrega marca atividade concluída sem significar aprovação. Clone remoto em `/tmp/atlas-clean-build`, install frozen com store novo, tsc, 31 migrations/replay zero, testes Node 31 pass/3 skips, seed isolado 1/1. Chromium 11/12, falha no teardown do simulado: conexão terminada pelo comando administrativo `DROP DATABASE WITH (FORCE)`. O teste isolado após remover FORCE passou. CI [50059861597](https://github.com/vinicius-sx-dev/ATLAS/actions/runs/50059861597): success.
- SHA `b7e9b8ec9316e24c927565ac9171959280d4278a`: expansão para 76 questões objetivas originais, separadas em dois bancos de 38, cada item com alternativas, justificativa, solução e família. Seed isolado em PostgreSQL: 1/1, replay e publicação zero; simulado Chromium isolado 1/1 após corrigir teardown. CI [50118044168](https://github.com/vinicius-sx-dev/ATLAS/actions/runs/50118044168): jobs Compose/PyTorch success; checks falhou no navegador, timeout de criação de rascunho de simulado (11/12 passaram). Corrigida condição de corrida de carregamento duplicado de quotas por matriz no próximo commit; teste de simulado isolado passou 3/3 consecutivas. Nenhuma publicação automática de conteúdo.

A auditoria automatizada WCAG não equivale à revisão humana de acessibilidade de todos os estados. O C04 avançou em avaliação discursiva realmente bloqueante, mas a etapa final e os simulados ainda não abrangem integralmente os formatos institucionais; C06 ainda abaixo dos volumes e da cobertura requeridos, C01 depende de corpus e confirmação oficial, C02 carece da inscrição nativa push, C07 de fotos reais representativas, C08 da confirmação de edição e C10 de uma jornada E2E única e todos os critérios. **A pontuação conservadora permanece 3/10; não é uma entrega pronta para somente teste humano.**


### C08 — nova conferência documental e implementação

Em 17/12/2026, confirmou-se que o site oficial ITA liga a orientações de redação expressamente rotuladas 2027 (não apenas o Anexo D com título 2026): https://www.vestibular.ita.br/orientacoes_redacao_2027.pdf. A página institucional também disponibiliza as expectativas da banca da prova 2027. O Inep disponibiliza a cartilha 2026 por https://www.gov.br/inep/pt-br/centrais-de-conteudo/acervo-linha-editorial/publicacoes-institucionais/avaliacoes-e-exames-da-educacao-basica/a-redacao-do-enem-2026-cartilha-do-a-participante. As políticas versionadas incorporam essas referências e regras, com critérios obrigatórios, fonte exata, aviso de limites manuscritos, escala formativa, histórico separado e freeze no banco (migration 0032). O teste Chromium com PostgreSQL novo e adaptador HTTP percorreu as políticas 2025/2026 ENEM e 2027 ITA, marcações por critério, exercício, reescrita, tema independente, isolamento e recusa de alteração histórica. Execução final isolada: 1/1, exit 0. Não se alega validade psicométrica nem nota oficial de banca.

**C08 APROVADO no escopo V2.2 de integração local e rubricas verificadas. Resultado revisado: 4/10 (C03/C05/C08/C09).** A adequação do corpus publicado é gate separado (C06); a verificação humana da correção externa não foi realizada. A revisão da matriz curricular ITA 2026/2027 também continua pendente. Os outros seis critérios não foram aprovados.

### C02 — inscrição e entrega nativas em navegador real pelo transporte local

Em 17/12/2026 o fluxo de Web Push foi validado no Firefox 146.0.1 real, sem FCM ou credenciais externas. O harness de transporte local implementa handshake WebSocket do Firefox e encaminha o payload criptografado do worker; não cria uma PushSubscription sintética, não injeta evento e não decifra a mensagem. O browser realiza a inscrição nativa, persiste as chaves nativas via API, recebe o ciphertext, devolve ACK 100 e o Service Worker de produção exibe a notificação verificável via API nativa. Revogação elimina a inscrição e impede nova entrega. Execução isolada passou 3 vezes; as duas últimas também testam revisão posterior à revogação. Resultado de log: `{"event":"native_web_push","engine":"146.0.1","registration":true,"encryptedPost":1,"ack":100,"notification":true,"unsubscribed":true}`. Consulte [web-push-local.md](web-push-local.md) para o procedimento e as limitações.

A inscrição local anterior em Chromium headless permanecia bloqueada por permissão e não foi declarada sucesso. O fluxo real em Firefox fecha o subcaso C02-c do roteiro V2.2. Com os testes SMTP, tokens, retry/dedupe, calendário e preferências anteriormente executados, **C02 APROVADO no escopo de integração local; resultado total 5/10 (C02, C03, C05, C08, C09).** Ainda não houve entrega externa em dispositivos reais.

Clone limpo do SHA `cfd90971ec222236d92910259d03bd864f2e0bfa` após o ajuste das rubricas e quotas: 70 pacotes pelo lockfile congelado, TypeScript exit 0, 32 migrations e replay zero, Node 31 pass/3 skips condicionais, seed isolado 1/1 e Chromium 12/12. O caso nativo de Firefox foi introduzido depois desse clone. [Build](evidencias/cfd9097/build.log.txt), [migrations](evidencias/cfd9097/migrations.log.txt), [unit](evidencias/cfd9097/unit.log.txt), [seed](evidencias/cfd9097/seed.log.txt), [browser](evidencias/cfd9097/browser.log.txt), [checksums](evidencias/cfd9097/SHA256SUMS.txt).

### C07 — fotografias autênticas, com licença e proveniência

O teste `tests/browser/real-photos.browser.ts` executa a ingestão de duas
fotografias reais de cadernos (uma expressão legível e outra com ocultação
por uma caneta) no Chromium, desktop 1440 e mobile 390. O adaptador HTTP
recebe os bytes JPEG originais do fixture, conferidos por hash com o arquivo
persistido privadamente. A resposta de transcrição esperada é manualmente
estabelecida no harness, não inferida por OCR externo. Para a foto parcialmente
oculta, a página e região incertas aparecem no fluxo de revisão; nos dois
casos a avaliação e a evidência só existem depois da confirmação explícita.
As imagens têm atribuição e licença CC BY-SA 3.0 em
`tests/fixtures/photos/README.md`. Resultado local 1/1, com dois uploads e
dois eventos persistidos; [log verificável](evidencias/real-photos/browser.log.txt).
Com os casos de crédito parcial, método alternativo, PDF multipágina,
contestação, revisão versionada e isolamento já executados, **C07 APROVADO**
para a integração local prevista pela V2.2. Não há alegação de acurácia OCR
externa nem de generalização para a população Atlas.

Resultado atualizado: **6/10 (C02, C03, C05, C07, C08, C09)**.
C01, C04, C06 e C10 continuam reprovados.

O SHA 1e1e1ed6f0e871a157d95420a1e875166053798f foi reconstruído do clone
remoto limpo: 32 migrations/replay zero; 31 testes Node passaram, 3 skips
condicionais; seed 1/1; 13/13 testes browser, inclusive Firefox nativo.
[CI 50120207288](https://github.com/vinicius-sx-dev/ATLAS/actions/runs/50120207288)
concluiu success. Logs: [install](evidencias/1e1e1ed/install.log.txt),
[migrations](evidencias/1e1e1ed/migrations.log.txt), [unit](evidencias/1e1e1ed/unit.log.txt),
[seed](evidencias/1e1e1ed/seed.log.txt), [browser](evidencias/1e1e1ed/browser.log.txt),
[SHA256](evidencias/1e1e1ed/SHA256SUMS.txt).

### C04 — proficiência combinada e revisão posterior

A migration 0033 habilita a vinculação de questão discursiva inédita à prova
objetiva de proficiência concluída, apenas para habilidades cuja matriz exige
raciocínio independente. A conclusão objetiva não libera a proficiência nem
as quatro revisões de manutenção até a última correção humana aprovada.
Cada habilidade tem seu próprio estado discursivo; uma reprovação preserva
o histórico, apresenta a correção e exige novo item/família após 24 h.
A agenda oferece a etapa final com duração de 30 min por questão e reserva
somente ao início. A política de 80/100 e 50% mínimos por critério é um gate
de engenharia, não uma certificação psicométrica. Seis questões autorais
adicionais aumentam para 21 abertas (12 de raciocínio independente), todas
rascunho e sem publicação automática.

Teste Chromium: duas avaliações discursivas modulares, duas finais de
famílias distintas; falha bloqueia proficiência, nenhum agendamento de
manutenção antes da aprovação, tentativa precoce recusada, quatro revisões
após correção aprovada. Verificado também planejamento da etapa final,
isolamento, histórico e gate editorial. Seed 1/1 com replay. [Browser
regressão](evidencias/combined-proficiency/browser.log.txt),
[seed e prova combinada](evidencias/combined-proficiency/seed-final.log.txt).
CI [50121306717](https://github.com/vinicius-sx-dev/ATLAS/actions/runs/50121306717)
do SHA a924b43d04522d9b814e27a927ae17a133e9a881 (fotos reais) success.

C04 permanece REPROVADO por simulados institucionais completos e
cobertura pedagógica dos pools. A pontuação permanece 6/10.

### C10 — jornada única auditada

Novo `tests/browser/journey.browser.ts`: uma conta registra-se e confirma
o e-mail por SMTP local, cria objetivo, consulta perfil vazio, realiza
diagnóstico, aplica plano, lê lição, entrega foto real, confirma transcrição,
recebe feedback parcial/formativo, entrega redação, realiza simulado
parcial, passa na proficiência objetiva do fixture, faz recuperação FSRS
e consulta assistente com tool-calling real. A proficiência combinada é
testada separadamente no cenário de matriz com raciocínio obrigatório.
Desktop 1440 e Pixel 7, 12 estados com axe WCAG A/AA sem violações detectadas.
Todos os registros da jornada foram produzidos pelas rotas reais e
conciliados com o banco: 1 diagnóstico, 25 respostas objetivas (24 da
trilha + 1 simulado), uma redação, um exercício aberto e uma recuperação
FSRS. O assistente e o perfil reportaram as mesmas contagens. Exportação
NDJSON continha a foto com bytes idênticos; exclusão removeu a conta,
artefatos, evidências, conversas e simulado, invalidando a sessão móvel.
O primeiro rerun detectou 400 ao pausar cronômetro nunca iniciado.
Corrigido no calendário e reexecutado: jornada e regressão de calendário
2/2. A última execução da jornada (incluindo perfil vazio) passou 1/1,
zero erros JS e requests HTTP inesperados. [Log](evidencias/journey/browser.log.txt);
[hashes das capturas](evidencias/journey/screenshots-SHA256.txt), imagens
produzidas pelo workflow CI e ZIP suplementar.

O restore de registros desta mesma jornada foi integrado ao cenário CI
com cliente PostgreSQL 17.5 do contêiner, comparando ledger, foto, forma
de prova, atividades e migrations em banco isolado. Ainda não executado
localmente por ausência de pg_dump/pg_restore; requer evidência CI deste
SHA. Não declarar sucesso até sua conclusão. C10 permanece reprovado
no momento deste registro; a pontuação permanece **6/10**.

### Expansão editorial e reexecução limpa

Foram acrescentadas 38 questões autorais de estatística descritiva,
separadas por finalidade, dificuldade e família, com opções, chaves e
soluções, além de 18 cartões de recuperação ativa. Os dados numéricos
são conjuntos matemáticos construídos para exercícios, não afirmações
sobre populações reais nem indicadores de produção. O seed passou em
banco vazio e replay: 114 questões objetivas, 21 abertas, 3 lições e 30
cartões em rascunho, zero publicação automática. O gate editorial
continua obrigatório; volume e cobertura ainda insuficientes.
[Seed](evidencias/6dc3ee8/expanded-seed.log.txt).

Clone remoto 6dc3ee854b85cc4311dc71430274694d3b641281: instalação
congelada com 72 pacotes, TypeScript sem erro, 33 migrations e replay
zero, Node 31/34 com três skips condicionais, seed 1/1, navegador
14/15. O único caso falhou por timeout de inscrição nativa Firefox
(15 s, zero canais no broker); não houve falsa aprovação dessa execução.
O teste foi instrumentado para identificar handshake, permissão e
Service Worker em falhas, com prazo de inscrição 30 s. Três reexecuções
isoladas consecutivas registraram inscrição, payload criptografado,
ACK, notificação e revogação (3/3). A CI do SHA anterior 9aca589fb4b9456ad4b4d166a1030d318adbc85a
[50122272488](https://github.com/vinicius-sx-dev/ATLAS/actions/runs/50122272488)
concluiu success. O novo clone ainda necessita reexecução integral.
[Build](evidencias/6dc3ee8/install.log.txt),
[migrations](evidencias/6dc3ee8/migrations.log.txt),
[unit](evidencias/6dc3ee8/unit.log.txt),
[browser com falha](evidencias/6dc3ee8/browser.log.txt),
[reexecuções nativas](evidencias/6dc3ee8/native-recheck.log.txt).

### C10 — reconstrução, navegadores e restauração verificados

O run remoto [50123288210](https://github.com/vinicius-sx-dev/ATLAS/actions/runs/50123288210),
SHA 6dc3ee854b85cc4311dc71430274694d3b641281, concluiu success em checks
154550866097, Compose 154550866144 e PyTorch 154550865408. O log do
job checks confirmou 15/15 browser, native Web Push real e duas
restaurações, inclusive dos dados produzidos pela jornada única:
`{"event":"journey_restore","sha256":"26cbf3738b5714657dcdafb2ab255ea9710c0f7018a738550a89487e59604029","bytes":256389,"reconciled":true,"checks":7}`.
O backup foi isolado e a conta de teste foi excluída após reconciliação.

No SHA posterior 71999034eb516e20a7d5fc8f72097f310dc4831d, clone
remoto novo em `/tmp/atlas-clean-build`, dependências congeladas com store
novo (72 pacotes), 33 migrations e replay zero, TypeScript exit 0, 31
testes Node pass/3 skips condicionais, seed isolado 1/1 e **15/15
fluxos Chromium/Firefox reais**, sem falha. A auditoria de conteúdo
retornou 1 intencionalmente, porque o corpus ainda não atende C06.
[Install](evidencias/7199903/install.log.txt),
[migrations](evidencias/7199903/migrations.log.txt),
[unit](evidencias/7199903/unit.log.txt),
[seed](evidencias/7199903/seed.log.txt),
[browser](evidencias/7199903/browser.log.txt),
[content gate](evidencias/7199903/content.log.txt),
[checksum](evidencias/7199903/SHA256SUMS.txt).
A CI do SHA posterior ainda deve concluir para atribuir aprovação C10
ao SHA atual; o run anterior comprova restore e Compose.

### Formatos objetivos de simulado

Migration 0034: banco objetivo de simulados suporta quatro ou cinco
alternativas, sem mudar a política dos demais pools. Cada blueprint
congela o número de alternativas (padrão anterior quatro), e o seletor
e o trigger de snapshot exigem esse número; uma resposta E não é aceita
por uma questão de quatro alternativas. A duração de blueprint suporta
até seis horas, sem alegar réplica de uma banca. Teste real Chromium
publicou questão com cinco alternativas via CMS, publicou um blueprint
parcial de 330 minutos via API com revisão independente, respondeu E
e entregou com nota correta; quantidade e duração verificadas no banco.
[Log](evidencias/five-option-exam/browser.log.txt). Este é suporte técnico
de formato; a réplica institucional completa mista e templates oficiais
ainda não foram entregues. C04 permanece REPROVADO.


### Proveniência de recursos e correção de concorrência

O run [50124145865](https://github.com/vinicius-sx-dev/ATLAS/actions/runs/50124145865)
do SHA 7199903 e o run [50124841885](https://github.com/vinicius-sx-dev/ATLAS/actions/runs/50124841885)
do SHA d95bab4 concluíram success. Em clone local posterior ao primeiro, um
caso de diagnóstico falhou por resposta concorrente duplicando checkboxes
(14/15). A correção evita aplicar respostas obsoletas, constrói uma
lista única e desabilita envio até carregar habilidades. Três reexecuções
isoladas passaram, com quatro eventos de seleção concorrentes testados.
[Log](evidencias/resource-provenance/diagnostic-race.log.txt).

Migration 0035 cobra autoria, edição, idioma, nível, condições de acesso,
data de verificação, contexto e link de recurso externo para submissão e
publicação, com validação no serviço e banco. Três livros reais OpenStax
foram adicionados como rascunhos, com link para prefácio oficial, sem
reprodução. Auditoria só considera URL distinta com revisão e proveniência
completa, exclui fixtures. O teste de migration/replay, seed, content audit
e CMS real aprovou 4/4. [Log](evidencias/resource-provenance/validation.log.txt).

O catálogo editorial e o banco de questões agora paginam e buscam no
servidor, preservando autorização e ordem estável, sem cortar o acervo
em 100/200 itens; limite máximo de página validado. Testes API de paginação,
limite e browser de busca passaram 2/2.
[Log](evidencias/catalog-pagination/browser.log.txt).

### Clone limpo mais recente — 4aa80d767f52ba756f7d8c40525850c991058d74

Clone remoto em `/tmp/atlas-clean-build`, branch de reconstrução e SHA
idêntico, store de dependências novo e instalação congelada (72 pacotes),
TypeScript com exit 0, PostgreSQL novo com 35 migrations e replay zero.
Node 31/34 aprovados, três skips condicionais (Poppler, backup e seed
isolado); seed executado separadamente 1/1. Navegador real Chromium e
Firefox **15/15**, zero falhas, com PushManager nativo em Firefox, fotos
licenciadas, proficiência combinada, edição/revisão, jornada completa,
exportação e exclusão. Chromium local negou permissão de notificação
nativa, portanto esse subcaso isolado não foi executado em Chromium;
Firefox comprovou a inscrição, envio criptografado, ACK e revogação.
Restore da jornada e Poppler dependem dos binários disponíveis na CI,
com sucesso verificado em runs anteriores. O gate de conteúdo retornou
exit 1 em ambiente de teste: não é aprovação do acervo; nenhum conteúdo
editorial foi publicado pelo seed.

- [SHA](evidencias/4aa80d7/sha.log.txt), [instalação](evidencias/4aa80d7/install.log.txt),
  [migrations](evidencias/4aa80d7/migrations.log.txt), [unit](evidencias/4aa80d7/unit.log.txt),
  [seed](evidencias/4aa80d7/seed.log.txt), [browser](evidencias/4aa80d7/browser.log.txt),
  [gate editorial](evidencias/4aa80d7/content.log.txt), [exit](evidencias/4aa80d7/content-exit.txt),
  [hashes capturas](evidencias/4aa80d7/screenshots-SHA256.txt), [hashes logs](evidencias/4aa80d7/SHA256SUMS.txt).
- CI do SHA 15f279e: [50125930206](https://github.com/vinicius-sx-dev/ATLAS/actions/runs/50125930206), success.
- CI do SHA 4aa80d7: [50126444816](https://github.com/vinicius-sx-dev/ATLAS/actions/runs/50126444816).

**Não há release aprovado.** A exigência de revisão independente não
pode ser atendida por contas de teste nem por autodeclaração. Também
não se deve transferir para uma pessoa a obrigação de criar o corpus
faltante sob o rótulo de "apenas testar": ainda faltam conteúdo,
formatos de provas e cobertura reais. Este registro identifica as
lacunas de implementação e não afirma uma validação científica externa.

### Regressão CI e nova correção da ativação push

O run 50126444816 falhou no passo browser: 14/15 por timeout Firefox
antes de registrar o canal de push (zero canais, handshake hello e
broadcast_subscribe, registro Service Worker presente, controlador
ausente). Compose, PyTorch, Poppler e restore passaram. A restauração
da jornada real reportou SHA
a1f628b36c43b3d538165c4e93484a93fc96895aebcde342c12397105bb1732a,
259410 bytes, sete reconciliações. [Trecho de log remoto](evidencias/4aa80d7/ci-checks-extract.txt).

A interface passou a aguardar a ativação do registro retornado por
register, com prazo finito e erro acionável, em vez de aguardar
indefinidamente navigator.serviceWorker.ready. Service Worker dedicado
assume controle no evento activate; o broker local e o perfil Firefox
de teste compartilham UAID, evitando rotação concorrente no handshake
inicial. Nenhuma assinatura, entrega ou evento de navegador é simulado.
Cinco reexecuções isoladas consecutivas: 5/5, inscrição genuína,
POST criptografado, ACK=100, notificação e revogação.
[Log](evidencias/push-activation/rechecks.log.txt).
A aprovação C10 para o novo código requer CI e clone limpo bem-sucedidos.

### Reexecução da correção — SHA a27e5969ecee45e0dc9c62ce946d62ccb808610c

Novo clone remoto em `/tmp/atlas-clean-build`, store novo, lockfile
congelado (72 pacotes), TypeScript exit 0, PostgreSQL limpo, 35 migrations
e replay zero. Node 31/34 (3 skips condicionais), seed isolado 1/1,
navegador real Chromium e Firefox 15/15, inclusive inscrição nativa de
push, notificação e revogação. Fluxos e evidências de produção local:
fotos autênticas, dados reproduzíveis do ledger e a jornada única com
zero erros de JavaScript/HTTP e zero violações detectadas pelo axe
nas telas verificadas. Nenhuma aprovação da qualidade externa de IA,
entrega externa de SMTP/Push ou calibração empírica Atlas.
Content gate exit 1, intencionalmente bloqueado pelo acervo incompleto.
[SHA](evidencias/a27e596/sha.log.txt),
[instalação](evidencias/a27e596/install.log.txt),
[check](evidencias/a27e596/check.log.txt),
[migration](evidencias/a27e596/migrations.log.txt),
[unit](evidencias/a27e596/unit.log.txt),
[seed](evidencias/a27e596/seed.log.txt),
[browser](evidencias/a27e596/browser.log.txt),
[gate](evidencias/a27e596/content.log.txt),
[checksum](evidencias/a27e596/SHA256SUMS.txt),
[CI](https://github.com/vinicius-sx-dev/ATLAS/actions/runs/50127674335).


O run remoto **50127674335 concluiu success**, jobs checks 154566231121,
Compose 154566231708 e PyTorch 154566231742. Confirmação do log remoto
de checks: 15/15 browser, zero falha; backup isolado e restauração da
jornada com sete verificações, SHA
ff8e8d99c360884a9b8d12ae91b3d554acbb71db6584f6f2a6b6138a13ede4c8,
259429 bytes; inscrição Firefox genuína com ACK 100. O Poppler e o
backup executaram na CI, não no clone local. [Trecho verificável do log
remoto](evidencias/a27e596/ci-checks-extract.txt).

O C10 técnico é confirmado neste SHA. Resultado: **7/10**.
C01, C04 e C06 permanecem reprovados: conteúdo e cobertura editorial,
matrizes oficiais verificadas e revisadas e simulados institucionais
completos ainda não atingem as especificações. O commit seguinte
versiona exclusivamente este relatório e as evidências, sem mudanças
no código funcional testado. Não há release, tag de produção ou
autorização de publicar conteúdo não revisado.

### Novo lote de mídia editorial (17/12/2026)

Migration 0036: catálogo real de diagramas, vídeos e leituras com
metadados de autoria, edição, contexto, localização do objeto, licença
controlada e URL da evidência, revisão independente e retirada. O Atlas
encaminha para o titular; não distribui material de terceiros. O auditor
mede mídia revisada com fonte e prova, sem contar fixtures ou duplicatas
do mesmo ativo/localização. O seed acrescenta seis rascunhos (2 diagramas
Wikimedia Commons, 2 leituras OpenStax, 2 vídeos MIT OCW), com atribuição
e links conferidos em 17/12/2026. Nenhum é publicado automaticamente.
As licenças NC são registradas para navegação por link e não permitem
redistribuição/comercialização do conteúdo licenciado.
Teste PostgreSQL 3/3, incluindo primeira publicação independente em
banco descartável, deduplicação e retirada; navegador Chromium real
1/1, fluxo editorial e exclusão de mídia fixture da contagem.
[DB](evidencias/editorial-media/db.log.txt) ·
[Browser](evidencias/editorial-media/browser.log.txt).
C06 continua REPROVADO por volume, cobertura e revisão real.

### Classificação editorial e lote de dinâmica (17/12/2026)

O commit dd2b520838bf8254c669b18687abe9a544a1edb2 passou no workflow Atlas
[50131253857](https://github.com/vinicius-sx-dev/ATLAS/actions/runs/50131253857).
A migration 0037 acrescenta classificação de nível e justificativa editorial
para questões abertas e objetivas. O auditor exige publicação independente,
fonte elegível, justificativa e consenso dentro da família deduplicada.
Itens anteriores permanecem não classificados, sem crédito retroativo.
O novo lote inclui 38 questões objetivas autorais de dinâmica newtoniana,
duas aulas e quatro questões abertas com rubricas, todas em rascunho.
As classificações são propostas editoriais, não certificações oficiais;
a auditoria não concede crédito pelo simples carregamento do seed.
Total de rascunhos sem publicação automática: 152 questões objetivas,
39 materiais editoriais, 30 cartões e três matrizes.
TypeScript validado localmente; execução de regressão PostgreSQL/navegador
do novo lote delegada ao workflow remoto, ainda sem resultado no momento
deste registro. C01, C04 e C06 não aprovados.

### Formatos institucionais objetivos completos

CI do SHA c2a2c1934a4ad47d9f8b1dedb7ea48c14d7d0241:
[50205567823](https://github.com/vinicius-sx-dev/ATLAS/actions/runs/50205567823),
success. Migration 0038 e CMS permitem os formatos objetivos completos por
edição ITA 2027 (primeira fase) e ENEM 2026 (segundo dia), com quotas
por disciplina/área, cinco alternativas, 300 minutos, fonte oficial,
validação do serviço e do banco, e resultado por área. ITA: média
orientativa sem Inglês, não nota oficial. O auditor separa formatos
completos de parciais e deduplica políticas. Teste com banco
PostgreSQL 17.5 limpo e Chromium 133 real: 6/6, incluindo 48 itens
exclusivamente fixtures, rejeição de quotas incorretas, revisão
independente no CMS, proteção de gabarito, autosave desktop/mobile,
entrega, cálculo e exclusão do inventário editorial. Primeira tentativa
do browser encontrou wrapper Chromium sem binário; repetição com
Chromium real instalado passou. [Log](evidencias/institutional-format/checks.log.txt).
C01, C04 e C06 ainda não aprovados: pool real insuficiente,
revisão editorial e outros formatos necessários.

### Forma autoral completa ITA e candidatos de edição

CI do commit a9afbb0ff78785ef75b7479344812efdd6b9bd91:
[50206916722](https://github.com/vinicius-sx-dev/ATLAS/actions/runs/50206916722),
success. Seed adiciona 48 questões de reserva autorais (total 200
objetivas), 3 matrizes candidatas de edição explícita além das 3
candidatas históricas, e 1 blueprint completo ITA em rascunho. O lote
passou testes PostgreSQL 3/3: 12 itens distintos por disciplina,
carga e replay, zero publicações pelo seed; publicação exclusivamente
no banco de teste descartável e execução real de uma forma de 48
itens, sem exposição de chave ativa; score e contagens reconciliados.
[Log](evidencias/ita-authored/seed-db.log.txt). Não constitui revisão
humana independente nem validação de dificuldade. Não há corpus
suficiente para segunda forma independente, ENEM completo, nem
todas as habilidades. C01/C04/C06 permanecem reprovados.

### Recuperação ativa e decisão editorial vinculada ao conteúdo

CI do SHA c02fec954e1d51be3c483ee3e5647b78ade4bf68:
[50207884915](https://github.com/vinicius-sx-dev/ATLAS/actions/runs/50207884915),
success. Novo lote de 70 cartões autorais de matemática, física e química
(100 no seed) com referências OpenStax e Discrete Mathematics de Oscar Levin.
Não se atribui crédito de publicação aos rascunhos. Migration 0039 substitui
o resultado editorial fixo por gate de metas, proveniência, famílias,
cobertura prioritária e decisão humana append-only por SHA-256 do
inventário publicado (inclui conteúdo, fontes, rubricas, matrizes e quotas).
Mudanças no inventário invalidam uma decisão anterior; não equivale à
aprovação dos dez critérios do aplicativo. A autorização é bloqueada enquanto
a auditoria estiver incompleta, inclusive pelo requisito histórico ainda sem
registro autorizado. Teste PostgreSQL e Chromium 6/6: seed idempotente
dos 100 cartões, gate insuficiente e digest desatualizado rejeitados, zero
decisões registradas, mudança de digest pós-retirada, CMS e prova completa.
[Log](evidencias/corpus-gate/checks.log.txt). Nenhum conteúdo automaticamente
publicado nem aprovação humana fabricada.

### Catálogo de provas anteriores e autorização de uso

Migration 0040: registro estruturado de caderno integral e gabarito oficial,
com edição, duração, número de itens e páginas, proveniência, evidência de
direitos, revisão independente, versão e retirada. Seed idempotente de três
candidatos ITA (2023, 2024, 2025), verificados no
[catálogo oficial](https://www.vestibular.ita.br/provas.htm). Não é reprodução
de prova antiga; os três registros são somente links e não contam como
provas históricas com autorização de reprodução. Não foi verificada licença
de redistribuição. Interface de aluno e CMS responsivos, com controles de
acesso e revisão; publicação apenas após decisão de revisor distinto.
PostgreSQL: 3/3; Chromium real: 1/1, incluindo publicação e retirada em
banco descartável, abertura da listagem, viewport mobile e distinção entre
contagem de links e prova autorizada. [DB](evidencias/historical-catalog/db.log.txt)
· [Browser](evidencias/historical-catalog/browser.log.txt).

CI do commit 3e610568f24c0e7b289ac7ad26ce99f6c84290d6:
[50208750032](https://github.com/vinicius-sx-dev/ATLAS/actions/runs/50208750032):
checks e knowledge-model success; compose-smoke failure no download do
PostgreSQL público (ECR: toomanyrequests, Rate exceeded). Nova política de
retry e fallback ao Docker Hub oficial, sem mudar as versões dos serviços.
Não se atribui sucesso ao run falho.
C01/C04/C06 permanecem reprovados; C10 requer nova confirmação de CI e
clone limpo para o SHA posterior. Não houve aprovação editorial real.

### Curadoria bibliográfica — 30 candidatos externos

27 recursos novos, total de 30 títulos/volumes distintos em rascunho,
cada um com autoria, edição/data, idioma, nível, acesso, URL oficial,
data de consulta e orientação contextual própria. Os prefácios da
[OpenStax](https://openstax.org/) confirmam os metadados; são links, não
cópias dos livros. A licença não comercial e restrições de uso de conteúdo
em IA não são interpretadas como autorização de redistribuição ou ingestão
para treinamento. Obras introdutórias em inglês são complementos, não
substitutos de fontes brasileiras nem de aulas internas; devem passar
por revisão de adequação curricular. Alguns percursos alternativos
sobrepõem assuntos e estão identificados como alternativas.

PostgreSQL limpo 3/3: 30 recursos em rascunho e zero publicados; execução
isolada do workflow de todos os 30 com autores/revisores de teste, auditor
conta 30 links distintos após publicação e volta a zero após retirada.
Reexecução de seed não duplica registros. Chromium real 1/1: workflow
editorial estruturado. [Log DB](evidencias/resource-30/db.log.txt) ·
[Log navegador](evidencias/resource-30/browser.log.txt). A primeira
tentativa após término da sessão PostgreSQL falhou por conexão recusada;
o teste foi reexecutado integralmente com servidor ativo. Nenhuma
publicação de produção ou confirmação humana real foi criada.

### Clone remoto e regressão em 7781f43

Commit `7781f436e308937cccfd3d4bdb62195226d4506d`, reconstruído em
`/tmp/atlas-clean-build` por clone remoto direto; lockfile congelado em
store novo (72 pacotes, zero reutilizados). PostgreSQL 17.5, banco recém
criado, 40 migrations e replay zero. Check TypeScript passou. Testes
Node 33 pass, 3 skips condicionais; seed e auditoria executados
separadamente (seed 1/1). Navegador Chromium 133 real: 16 pass,
1 skip (Firefox nativo, disponível no CI), sem falhas; jornada completa
com desktop/mobile, ledger e privacidade reconciliados. Backup/restore,
Poppler e inscrição nativa Firefox não foram repetidos localmente nesta
rodada; testes correspondentes e PyTorch/Compose passaram no workflow
[50210082860](https://github.com/vinicius-sx-dev/ATLAS/actions/runs/50210082860).
O run anterior [50209530494](https://github.com/vinicius-sx-dev/ATLAS/actions/runs/50209530494)
também foi confirmado success. [Log de clone limpo](evidencias/7781f43/rebuild.log.txt).

### Acervo de diagramas e mídias com documentação

18 diagramas SVG autorais produzidos a partir de equações e hipóteses
explícitas (sem imagens de terceiros), com fonte Python determinística,
legendas, unidades, descrição acessível e [manifesto SHA-256](diagramas/manifesto.json).
Foram inspecionados visualmente em Chromium; este material é candidato
à revisão editorial, não aprovação científica externa. Um caso de
título acessível concatenado com descrição foi identificado no teste,
corrigido via aria-describedby e reexecutado. Todos renderizam nos
viewports 1440 e 320 px. Acrescentadas 8 leituras OpenStax por seção
e 8 vídeos MIT OCW com autoria, localizador e direitos verificados em
17/12/2026. Total de 20 diagramas, 10 vídeos, 10 leituras, 30 recursos
externos em rascunho. O teste PostgreSQL confirma os metadados e o
workflow descartável de publicação/retirada (19 diagramas simultâneos
após retirada prévia de um diagrama no teste de duplicação, 10 vídeos,
10 leituras); não substitui revisão independente real. Evidências:
[DB](evidencias/media-inventory/db.log.txt) ·
[renderização e hashes](evidencias/media-inventory/diagrams.log.txt).

C01/C04/C06 mantêm REPROVADO por cobertura das habilidades, escassez
de lições e questões, formatos mistos, matrizes e revisão independente.
C02/C03/C05/C07/C08/C09/C10 possuem validação técnica nos SHAs acima;
não é release. O SHA de execução mais recente deve ser revalidado.

## Autoavaliação atualizada — implementação 89f2d96 (não release)

SHA de código: `89f2d96269d70a2bf7ad0387ff385c9d645b59eb`.
Clone novamente em `/tmp/atlas-clean-build`, a partir do remoto, 72
dependências instaladas com lockfile congelado em store novo, TypeScript
sem erro, banco novo com 40 migrations, replay zero. Testes Node: 37,
34 pass, 0 fail, 3 skips condicionais (seed, backup e Poppler); seed
reexecutado explicitamente, 1/1. Chromium real: 18, 17 pass, 0 fail,
1 skip de Firefox nativo; jornada real desktop/mobile, zero erros de
console e requisições inesperadas nos casos instrumentados. Direito de
reprodução das provas históricas não inferido. CI da implementação:
[50210980347](https://github.com/vinicius-sx-dev/ATLAS/actions/runs/50210980347) confirmado success nos três jobs: checks 154855147587, Compose 154855147699, PyTorch 154855147285. No CI: Chromium/Firefox 18/18, zero skips, restore autenticado e Poppler confirmados. [Extrato do log remoto](evidencias/89f2d96/ci-checks-excerpt.log.txt).

| Critério | Estado | Evidência e limitação atual |
|---|---|---|
| C01 | REPROVADO | Seed real idempotente, seis candidatos de matriz ENEM/ITA, API/DB de escopo; faltam revisão real, retificações, profundidade e cobertura integral. |
| C02 | APROVADO | SMTP loopback, tokens, scheduler e push nativo no CI deste SHA; credenciais externas não são necessárias para aceite local. |
| C03 | APROVADO | BKT/FSRS e PyTorch DKT/AKT testados, priors e cold start documentados; não calibrado para população Atlas. |
| C04 | REPROVADO | DAG, gate, pools, reforço, prova inédita, retenção/opt-out e formatos completos objetivamente verificados; faltam composição mista/discursiva e cobertura suficiente. |
| C05 | APROVADO | Calendário persistente e responsivo, PC/toque/teclado, estados; navegador real e API. |
| C06 | REPROVADO | CMS, revisão, direitos, catálogo e gate vinculados ao digest; metas pedagógicas e revisão humana independente não concluídas. |
| C07 | APROVADO | Rubrica parcial, fotos reais autorizadas, PDF/texto/fórmula, confirmação e isolamento; harness local. |
| C08 | APROVADO | Rubricas e reescrita longitudinal, adaptador HTTP local; sem validação de qualidade de provedor externo. |
| C09 | APROVADO | Tools reais, escopo, confronto com ledger, planejamento determinístico, FSRS e lacunas. |
| C10 | APROVADO | Clone 89f2d96, replay/seed, testes Chromium; restauração, Poppler, Firefox e Compose no CI vinculados ao SHA, todos success. |

**7/10 aprovados no escopo técnico comprovado, 3 reprovados.** Não
significa que resta somente um teste humano. O volume mínimo ainda não
foi atingido: 200 objetivas + 25 abertas autorais (225 candidatos, não
800 grupos publicados), cinco lições (meta 100); seis rascunhos de
matrizes em dois processos (meta 20), um blueprint candidato (meta 12);
100 cartões, 30 obras externas, 20 diagramas, 10 vídeos e 10 leituras
em rascunho; três links de provas antigas sem autorização de reprodução.
Nenhuma publicação de produção criada por seed. A execução separada
do seed limpo duas vezes retornou criação de zero na segunda passagem.
`content:validate` encerrou com código 1, todos os mínimos de conteúdo
publicado ainda em zero e cobertura central bloqueada. O gate está
corretamente fechado; não forjar decisão humana nem permissão autoral.

Evidências: [rebuild](evidencias/89f2d96/rebuild.log.txt),
[seeds e gate](evidencias/89f2d96/seed-and-gate.log.txt),
[JSON do gate](evidencias/89f2d96/content-gate.json),
[hashes](evidencias/89f2d96/SHA256SUMS.txt). As capturas locais são de
bancos efêmeros com fixtures: apenas evidência de funcionamento do
software, não qualidade do acervo de produção.

### Expansão — forma objetiva ENEM segundo dia

90 novas objetivas autorais, com solução e referências científicas,
dois setores e cinco alternativas. Total: 290 objetivas + 25 abertas
(315 candidatos), dois blueprints candidatos, sem publicação automática.
Teste de integração em PostgreSQL 17.5 real: 1/1; Chromium 133
desktop/mobile: 1/1, 90 itens, dois respondidos de dispositivos
diferentes, 88 em branco, zero erros de página, sem TRI. Ambos usam banco
isolado e identidades de engenharia, não aprovação humana.
[Seed](evidencias/enem-day2/seed.log.txt),
[navegador](evidencias/enem-day2/browser.log.txt).
C01/C04/C06 continuam reprovados; nem o volume, nem cobertura integral,
nem as formas discursivas institucionais foram concluídos. 7/10 é a
última avaliação global comprovada, sujeita a nova regressão integral
deste código.

### Expansão de cobertura — ENEM H28

Adicionadas 38 objetivas originais para diagnóstico, prática, checks,
proficiência, retenção e simulação; duas lições e quatro discursivas
com rubricas analíticas. Inventário de rascunhos: 328 objetivas, 29
abertas (357 candidatos), sete lições. PostgreSQL 17.5 em DB limpo:
seed idempotente e transições de publicação/retirada das seis peças
editoriais em banco isolado; [log](evidencias/probability-bank/seed.log.txt).
Não equivale a aprovação independente. Ainda faltam 443 candidatos
para a meta numérica de 800 mesmo antes de deduplicação e revisão e 93
lições para a meta de 100; lacunas de escopo e formatos permanecem.

### Política de domínio ITA segunda fase

Conferido edital 2027, implementada composição das quatro sessões
e correção independente com limiares de terceiro avaliador e junta,
sem converter correção pendente em zero. [4/4 testes de domínio](evidencias/ita-written-policy/domain.log.txt).
Não é integração de simulado discursivo: persistência, corpus,
interface, revisão e E2E continuam por implementar. C04 não aprovado.

### Reconstrução limpa 5e469cc e endurecimento do gate v3

SHA testado no clone remoto em `/tmp/atlas-clean-build`:
`5e469ccd2f604a517bf1f3202fe05c636e449d8b`. Instalação congelada
de 72 pacotes, TypeScript aprovado, PostgreSQL 17.5 novo: 40 migrations,
replay 0. Suite Node: 41, 38 pass, 0 fail, 3 skips condicionais
(backup/seed/Poppler), seed explicitamente reexecutado 1/1. Chromium
desktop/mobile 19 casos, 18 pass, 0 fail, 1 skip (Firefox nativo).
Backup/restore não executado com sucesso localmente neste ambiente
porque a distribuição PostgreSQL embutida não inclui pg_dump/pg_restore;
não se confunde execução local com o CI. A execução anterior
[CI 50217020305](https://github.com/vinicius-sx-dev/ATLAS/actions/runs/50217020305)
do código 4954419 concluiu success. 
[Evidências locais](evidencias/5e469cc/).

Gate v3: requer uma matriz ENEM completa e as duas fases ITA de mesma
edição completas, não apenas uma fase. Habilidades marcadas para
raciocínio precisam de duas famílias discursivas independentes
verificadas para módulo e proficiência; o painel apresenta ambas as
contagens, sem confundir prática formativa com avaliação inédita.
Revisões previamente vinculadas ao digest v2 não são reutilizadas.
Teste de banco com publicação e retirada exclusivamente descartáveis
comprova que H28 deixa de ter cobertura discursiva ao retirar as
quatro questões; teste de política verifica fase ou edição faltante.
[Integração](evidencias/coverage-v3/tests.log.txt) e [editorial em
Chromium](evidencias/coverage-v3/browser.log.txt).
C01, C04 e C06 continuam reprovados.

### Clone 0dabc24 e retirada de objetivas

Clone remoto de `0dabc243ff2745d733ceb4eff2225e824953c2e9`
em diretório limpo, 72 dependências fixadas, TypeScript aprovado,
40 migrations/replay zero, Node 38/41 pass (3 condicionais), seed
1/1 separado, Chromium 18/19 pass (Firefox nativo condicional).
[Logs](evidencias/0dabc24/). O CI de
[5e469cc](https://github.com/vinicius-sx-dev/ATLAS/actions/runs/50217415791)
concluiu success incluindo os recursos de ambiente ausentes localmente.

A migration seguinte 0041 implementa retirada imutável de questão
objetiva pelo CMS e API, bloqueando seleção futura sem destruir
histórico nem mutar o item publicado. O teste com o banco novo de
90 questões verifica retirada por revisor, estudante recusado,
prova ativa preservada, nova prova impedida quando a cota perde
uma questão e gate recalculado. [Seed](evidencias/objective-retirement/seed.log.txt)
e [navegador](evidencias/objective-retirement/browser.log.txt).
Ainda não é conclusão de C06 nem revisão independente do acervo real.

## Autoavaliação — implementação 7d3f3e1 (não release)

SHA de implementação `7d3f3e12dbf2c12f84b403995b3587c8e35d343c`.
Clonado do GitHub para `/tmp/atlas-clean-build`, instalação congelada
72 dependências, TypeScript OK, DB PostgreSQL 17.5 novo com 41
migrations e replay zero. Node local 38/41, sem falhas, três skips
condicionais; integração do seed 1/1 separadamente; Chromium real
18/19, sem falhas, um skip Firefox. Segundo banco limpo seed CLI
duas vezes: 6 matrizes, 106 materiais, 328 objetivas, 100 cartões,
2 blueprints e 3 registros históricos; zero criações no replay
e zero publicações. Gate v3 retorna 1 e releaseApproved=false.

CI remoto do SHA, [50218378422](https://github.com/vinicius-sx-dev/ATLAS/actions/runs/50218378422):
três jobs success (checks 154879630699, Compose 154879630779,
PyTorch 154879630387), incluindo restore criptografado, Poppler
e navegador Chromium/Firefox 19/19 sem skips. 
[Logs](evidencias/7d3f3e1/), [CI](evidencias/7d3f3e1/ci-checks-excerpt.log.txt).

| ID | Resultado | Evidência/limitação |
|---|---|---|
| C01 | REPROVADO | Matriz estrita e seeds idempotentes; corpus, matrizes e cobertura editorial incompletos. |
| C02 | APROVADO | Verificação SMTP local, expiração e worker; push Firefox nativo e jornada do CI. |
| C03 | APROVADO | BKT/FSRS e pipeline PyTorch no CI, cold start documentado; não calibrado na população Atlas. |
| C04 | REPROVADO | DAG e gate reais; forma objetiva ENEM e ITA; política de correção segunda fase implementada somente no domínio; falta fluxo institucional discursivo/misto, banco e cobertura de retentativas. |
| C05 | APROVADO | Calendário persistente, mouse/toque/teclado, status e API no navegador. |
| C06 | REPROVADO | CMS versionado, retirada objetiva auditável, acervo inicial e gate v3; insuficiência quantitativa, cobertura, direitos e revisão independente. |
| C07 | APROVADO | Fotos reais, PDF e pipeline multimodal com confirmação, parcial e isolamento no CI; harness local. |
| C08 | APROVADO | Rubricas de redação, reescrita e integração HTTP local; sem alegar calibração externa. |
| C09 | APROVADO | Tool-calling, replanejamento e ledger reais no teste integrado. |
| C10 | APROVADO | Clone remoto, migrations/replay, testes Node, seed, navegador e CI 19/19 com restore; nenhum mock de produção. |

**7/10. ENTREGA INCOMPLETA.** Existem 357 candidatos de questões
(328 objetivas + 29 discursivas), 7 lições, 6 rascunhos de matrizes
em dois processos, 2 formas objetivas, 100 cartões e os demais
rascunhos de mídia/recursos. A revisão pedagógica independente real
não pode ser substituída por fixtures; ainda restam também
implementações técnicas e elaboração de acervo. Não publicar release
ou afirmar que resta apenas teste humano.

## Sessões discursivas ITA — implementação em andamento
Commit de infraestrutura `079116730c97005012581deb1bfb68a83cd67864`,
[CI 50284027504](https://github.com/vinicius-sx-dev/ATLAS/actions/runs/50284027504),
conclusão success. Migration 42 em PostgreSQL 17.5; teste real Chromium
desktop e emulação móvel Pixel 7 com dois envios, correção cega por três
identidades de teste, nota orientativa 1,7/10, oito brancos, duas
observações persistidas; segunda sessão expirada com dez brancos; verificação
de isolamento de usuário, conflito de revisão, bloqueio de concorrência e
remoção LGPD em banco descartável. Não houve publicação ou correção externa.

O acervo fonte passa a conter 136 materiais, 59 questões abertas (30
institucionais inéditas, 20 de raciocínio independente, 9 formativas),
328 objetivas, total de 387 questões candidatas. Seed replay zero,
três blueprints de dez itens cada em rascunho. Testes de engenharia
publicaram as três sessões **somente no banco descartável**; auditoria v4
contou três sessões e voltou a duas após retirada, sem alterar a contagem
de provas completas. Não se trata de autorização editorial independente.

**Aceite permanece incompleto, 7/10 anteriores, C01/C04/C06 pendentes.**
Ainda faltam quantitativos e cobertura curricular integral, sessão mista
ITA Português/redação, demais formatos institucionais, licenças de provas
históricas para reprodução, revisão humana independente do acervo completo
e a decisão vinculada ao hash. Não foram inventados pareceres, métricas de
aprendizagem nem calibração científica.

### Reconstrução remota e reforço de segurança
Clone limpo em `/tmp/atlas-clean-build` do SHA
`a8ab7e928b1b47ac6f350a848479efbf83620814`: instalação frozen pnpm 11.25.0
(72 entradas), TypeScript aprovado, 42 migrations aplicadas e zero no replay.
Primeira execução/replay dos seeds: 6/0 matrizes, 136/0 materiais,
328/0 objetivas, 100/0 cartões, 3/0 registros históricos, 2/0 provas
objetivas e 3/0 provas discursivas, todas com `publishedBySeed:0`.
Quatro testes locais (auditoria, seed real e navegador) aprovados, zero
falhas. [CI desse commit](https://github.com/vinicius-sx-dev/ATLAS/actions/runs/50285068555).

Reforços posteriores: o revisor acessa a revisão exata vinculada ao blueprint,
não apenas a versão mais nova. Rubrica resolvida e fontes aparecem ao aluno
apenas após resolução ou entrega em branco; jamais durante a avaliação.
Diagnóstico não inicia enquanto a sessão discursiva está ativa; a seleção
de raciocínio independente exclui famílias institucionais. O teste de
navegador verifica acesso negado ao material reservado, versão fixada
para o revisor, diagnóstico concorrente, nota e evidências. O axe-core
abrange as três telas novas em 1440 e 320 px: execução local aprovada,
sem violação automatizada nem overflow detectado. Isso não equivale a
auditoria humana integral de acessibilidade.

Clone limpo repetido do SHA `a6cea8f2b47b76e0e82eebfbbe1686141442da25`.
Dependências frozen, TypeScript aprovado, banco isolado com 42 migrations
e replay zero, sete seeds com replay idempotente (zero publicações).
Cinco testes direcionados passaram, zero falhas e zero skips, incluindo
navegador real desktop/mobile e WCAG automatizado. Logs e hashes:
[`docs/evidencias/a6cea8f/`](evidencias/a6cea8f/). A execução ampla do
[CI 50285068555](https://github.com/vinicius-sx-dev/ATLAS/actions/runs/50285068555)
do commit anterior terminou com sucesso; a automação
[50285619359](https://github.com/vinicius-sx-dev/ATLAS/actions/runs/50285619359)
corresponde ao SHA deste clone. O aceite do projeto não foi declarado.

## Continuação de 18/12/2026 — ITA Português/redação e ampliação pedagógica

- `3990400796df84bdbdf623bd1eb920a719948d98`: migration 43, sessão
  mista de 15 questões de cinco alternativas e redação, 240 minutos,
  duas correções cegas, terceira por divergência de critério, decisão
  colegiada fundamentada e unanimidade, rejeição de versões, persistência,
  separação de pools e ledger. [CI 50288647262](https://github.com/vinicius-sx-dev/ATLAS/actions/runs/50288647262): success.
- `2feb95cb1bd4a70bee471be382293ae3ea69bfae`: 15 questões e redação
  autorais reservadas, quarto blueprint em rascunho, auditoria v5 com
  indicador separado para sessão mista, cálculo orientativo da primeira
  e segunda fases por tentativas persistidas. [CI 50289525627](https://github.com/vinicius-sx-dev/ATLAS/actions/runs/50289525627): success.
- `e6b577ad3201168d457a5ab99067631f796fc04b`: teste real Chromium
  do painel de revisão e resumo por fases. [CI 50289735629](https://github.com/vinicius-sx-dev/ATLAS/actions/runs/50289735629): success.
  Clone remoto limpo, frozen lockfile, TypeScript, 43 migrations e replay
  zero; 38 testes Node pass, 3 skips locais; seed isolado pass. A suíte
  Chromium local sobre o banco **já semeado** teve 19 pass, uma falha
  no seletor ambíguo do teste de diagnóstico (50 rascunhos visíveis)
  e um skip de Firefox. A falha foi preservada no log, corrigida
  mediante busca da família específica e reexecutada com sucesso no
  banco semeado, não ocultada. [Logs](evidencias/e6b577a/).
- `7469ab4a7d4a0c488ad2122b24396c2b3fe3cd6b`: nove lições de
  Português/Redação e 18 questões abertas de raciocínio independente,
  revisão em banco de engenharia comprovando uma lição e duas famílias
  discursivas em cada uma das nove skills. Correção do seletor de
  diagnóstico. [CI 50290677982](https://github.com/vinicius-sx-dev/ATLAS/actions/runs/50290677982).

Inventário candidato após a última seed: 164 materiais (16 lições, 78
questões abertas, 20 diagramas, 10 leituras, 10 vídeos, 30 recursos),
343 objetivas e 100 cartões; 421 questões no total **antes do gate
independente**. 4 blueprints da segunda fase do ITA (46 itens incluindo
redação) e 2 formas objetivas institucionais. Nenhuma publicação automática.
Os exemplos hipotéticos são enunciados pedagógicos, não registros
inventados de alunos, avaliações ou experimentos reais.

### Reconstrução remota verificada — 7469ab4

- Clone novo em `/tmp/atlas-clean-build`, da branch remota, SHA exato
  `7469ab4a7d4a0c488ad2122b24396c2b3fe3cd6b`.
- Instalação pnpm 11.25.0 frozen em store novo (72 pacotes), TypeScript
  sem erros, PostgreSQL 17.5 com banco novo, 43 migrations e replay zero.
- CLI dos sete seeds executados duas vezes: 6/0 matrizes, 164/0 materiais,
  343/0 objetivas, 100/0 cartões, 2/0 provas objetivas, 3/0 históricos,
  4/0 sessões ITA segunda fase. Zero publicações por seed.
- Suite Node: 38 passaram, 0 falhas, 3 skips condicionais; seed
  integrado reexecutado isoladamente: 1/1 aprovado, incluindo as nove
  skills de Português/Redação. Backup e Poppler ficam para CI.
- Suite de navegador real Chromium sobre banco semeado: 20 passaram,
  0 falhas, 1 skip local Firefox; caso de restauração criptografada da
  jornada e push nativo não executados localmente. O fluxo de redação
  mista testou proposta e voto no navegador desktop, resposta mobile,
  seis objetivas corretas, nota de redação 6/10, média 5/10 e sete
  evidências reais persistidas, com identidades exclusivamente de teste.
  Resumo por fases mostrou estado pendente quando primeira fase ausente.
  Axe automatizado sem violações detectadas nas rotas testadas.
- `content:validate` retornou 1: gate bloqueado corretamente por falta de
  corpus publicado e revisão humana independente. Sem liberação.
- [Logs e checksums](evidencias/7469ab4/). CI do SHA anterior e dos dois
  commits de implementação da forma mista: success. CI do SHA 7469ab4
  [50290677982](https://github.com/vinicius-sx-dev/ATLAS/actions/runs/50290677982):
  conclusão success confirmada pelo GitHub após a execução local.

**Autoavaliação cumulativa permanece 7/10: C01, C04 e C06 REPROVADOS.**
A segunda fase ITA tem os quatro formatos de sessão e resultado orientativo,
mas ainda falta o acervo pedagógico abrangente e seus pools operacionais
por skill (421/800 questões candidatas, 16/100 lições candidatas), outros
processos e formatos completos (2/12 templates objetivos completos,
apenas ENEM/ITA entre as 20 famílias exigidas), classificação dos níveis
e revisão das licenças de provas históricas (0 cópias autorizadas; 3 links).
Esses bloqueios não são exclusivamente testes humanos. A revisão real é
obrigatória e não pode ser substituída por log de publicação fixture.
Sem release aprovado, sem nota científica calibrada fictícia.

## Continuação — bancos operacionais ITA, 2282a10

Commits remotos, em ordem, com árvores verificadas localmente:
- `ee45fe5d83d9e8a43216fdc520b802f56de4f044`: 114 questões das três primeiras habilidades de Português; auditoria v6 compartilha a política de dificuldade e dimensão com o seletor. [CI](https://github.com/vinicius-sx-dev/ATLAS/actions/runs/50294071066) success.
- `002dd7034e38b818e01f18bcb1e99fa42c986c24`: outras 114 questões, seis habilidades de Português. [CI](https://github.com/vinicius-sx-dev/ATLAS/actions/runs/50295204022) success.
- `ed4dcb894561b96cf9a5b6db31f50d5d8ef1a5da`: navegador real na jornada de Português, 32 famílias objetivas e duas escritas inéditas em desktop/mobile com conteúdo autoral. [CI](https://github.com/vinicius-sx-dev/ATLAS/actions/runs/50295512382) success.
- `7fc9f181ecbc8d652a469d1445f0eb4c21cd3e4f`: 114 microtarefas de Redação (não substituem redação discursiva). Nove habilidades com 288 slots reais de prática/avaliações inicializados sem reutilizar famílias. [CI](https://github.com/vinicius-sx-dev/ATLAS/actions/runs/50296662762) success.
- `2282a107c826e5258388bae222287ec3c1107bc8`: 38 questões, duas lições aprofundadas e quatro problemas de raciocínio independente para ITA-MAT-01. Teste de integração passou sem déficits de pool inicial dessa habilidade. [CI](https://github.com/vinicius-sx-dev/ATLAS/actions/runs/50297593043).

O inventário soma 805 candidatos brutos (723 objetivos + 82 abertos, incluindo a proposta de redação), 18 lições, 100 cartões, 20 diagramas, 10 leituras, 10 vídeos e 30 recursos catalogados. Não se afirma que 805 candidatos equivalham a 800 famílias revisadas e publicadas; nenhuma publicação de produção foi realizada. Os 380 novos itens objetivos e os quatro novos abertos desta continuação foram elaborados individualmente e não são lotes gerados por substituição numérica. Os níveis são classificações editoriais propostas.

Permanece **7/10**. C01/C04/C06 ainda exigem cobertura curricular integral,
82 lições adicionais no mínimo, pools iniciais nas demais habilidades,
quantidades/níveis de questões exigidas, 20 processos, 12 simulados
institucionais completos, licenças de provas históricas e revisão humana
independente. Os testes em banco descartável não são aprovação humana real,
nem atestam calibração científica. Não há release.

### Rebuild remoto 2282a10 (18/12/2026)

Clone efetivo em `/tmp/atlas-clean-build`, SHA `2282a107c826e5258388bae222287ec3c1107bc8`.
Instalação congelada pnpm 11.25.0 com store novo e TypeScript aprovado.
PostgreSQL limpo: 43 migrations e replay zero; sete seeds executados
duas vezes (segundas execuções criam zero registros). Nenhuma publicação
pelos seeds. Testes Node: 39 pass, zero fail, 3 skips locais (Poppler,
backup/restauração por falta de binários, seed reexecutado separadamente
com 1/1 aprovado). Chromium real: 21 pass, zero fail, 1 skip Firefox
nativo, desktop e mobile; o subcaso de restauração criptografada da
jornada não foi executado localmente. As quatro CIs anteriores deste
lote terminaram success; a CI deste SHA também concluiu success,
confirmado por consulta ao GitHub após a coleta local.

Auditoria complementar somente dos registros candidatos do autor
fixture no banco reconstruído: 805 grupos distintos pelo algoritmo
de família/prompt normalizado, zero duplicata exata, zero candidato
a variante numérica pelo filtro atual e zero grupo cross-pool.
Isso não elimina a possibilidade de semelhanças semânticas nem prova
correção, adequação de nível ou revisão independente. Há 77 grupos
classificados como militar avançado, nenhum superior ou concurso
classificado; classificações ainda não revisadas. O gate real
`content:validate` retornou 1 corretamente (nenhum corpus publicado).
O mínimo bruto de 800 é alcançado em candidatos, não em produção.

[Evidências e SHA256](evidencias/2282a10/). Nenhuma aprovação adicional
da matriz é reivindicada.

## Continuação — graduação, concurso e cobertura no onboarding (18/12/2026)

Commits enviados e verificados por igualdade das árvores Git e fetch remoto:

- `33425d13f384165d9119937e8270f5ad11012e19`: 76 objetivas e oito
  discursivas originais, quatro lições, habilidades ITA-MAT-02 e
  ITA-MAT-05, 64 slots selecionados sem reutilização. O teste passa a
  auditar todos os candidatos por família/prompt, incluindo quantidade
  de questões militares avançadas. [CI 50367517566](https://github.com/vinicius-sx-dev/ATLAS/actions/runs/50367517566): success.
- `41ea4b2ceda67ac4add8ca67a755953a4219d856`: matriz candidata de
  13 habilidades, curso histórico de graduação MIT 18.01SC Fall 2010,
  e pack de limites/derivação (38 objetivas, quatro abertas, três
  lições). Migration 0044 valida nível também na inserção de revisão.
  [CI 50368668272](https://github.com/vinicius-sx-dev/ATLAS/actions/runs/50368668272): success.
- `e56197fdbac6979256e977dd280202492d49caf3`: CPNU Bloco 8, edital
  08/2024 retificado em novembro de 2024, 49 habilidades candidatas,
  pack numérico (38 objetivas, quatro discursivas, duas lições).
  Trata-se de preparação histórica e não de concurso vigente.
  [CI 50369850217](https://github.com/vinicius-sx-dev/ATLAS/actions/runs/50369850217): success.
- `56c3e42dc20323136d75a418aa96d9f140133174`: onboarding mostra
  cobertura publicada, incluindo lacunas por habilidade. Computação
  compartilhada com auditoria editorial, sem material reservado na
  resposta da API. Navegador desktop/mobile comprovou 1/55 habilidades
  com cobertura mínima; após aposentar um item de retenção, 0/55.
  [CI 50370584385](https://github.com/vinicius-sx-dev/ATLAS/actions/runs/50370584385): failure; a regressão local reproduziu colisão de nome acessível no seletor Matriz.
- `b6df06794030b87677f325f635800090377df6e0`: correção da regressão, mantendo descrição do acervo associada via aria-describedby sem contaminar o nome do checkbox. Teste de diagnóstico isolado 1/1 aprovado. [CI 50371193648](https://github.com/vinicius-sx-dev/ATLAS/actions/runs/50371193648).

Inventário de candidatos: 875 objetivas, 98 abertas, 27 lições (973
grupos de questões no filtro atual; classificações propostas: 103
militares avançadas, 42 de nível superior e 42 de concurso), 100
cartões, 20 diagramas, 10 vídeos, 10 leituras e 30 recursos. O teste
PostgreSQL confirma zero duplicata exata, zero candidato a variante
numérica pela heurística atual e zero grupo cross-pool. Não é prova
de ausência de similaridade semântica ou revisão pedagógica. Nenhum
registro publicado automaticamente, nenhuma identidade fictícia de
produção. As duas matrizes recém-incluídas têm só uma habilidade cada
com cobertura operacional, restantes 12 e 48 explicitamente descobertas.
A composição de prova CPNU não foi implementada como simulado integral.

Autoavaliação cumulativa: 7/10, C01/C04/C06 reprovados. O mínimo bruto
de candidatos e de classificação militar avançada existe, mas não
publicado/revisado. Faltam pelo menos 73 lições, 58 questões de nível
superior e 58 de concurso, cobertura ENEM/ITA, outros processos
(4/20 famílias candidatas), formatos institucionais (2/12 templates
objetivos integrais), direitos e revisão editorial real. As demais
aprovações anteriores não equivalem a certificação geral ou eficácia
científica empiricamente calibrada.

### Reconstruções limpas e regressão de acessibilidade

A reconstrução de `56c3e42` obteve 44 migrations/replay zero, sete
seeds/replay zero, 39 testes Node aprovados e 3 skips condicionais;
o teste de seed separado passou. A primeira suite Chromium teve uma
falha: a descrição textual das lacunas integrou o nome acessível do
checkbox, fazendo o seletor da matriz coincidir com três controles.
A falha está preservada em [evidências 56c3e42](evidencias/56c3e42/),
e foi reproduzida em banco isolado. O commit corretivo `b6df067`
separa nome e descrição, mantendo a informação disponível ao leitor
de tela. O teste de diagnóstico isolado então passou.

A reconstrução limpa do remoto `b6df06794030b87677f325f635800090377df6e0`
em `/tmp/atlas-clean-build` usou dependências congeladas, PostgreSQL
novo, 44 migrations com replay zero, sete seeds executados duas vezes,
39 testes Node aprovados (3 skips condicionais), teste de seed 1/1,
Chromium real 21/22 (zero falhas, 1 skip Firefox). As jornadas desktop
e mobile e o teste de diagnóstico anteriormente falho passaram.
A exibição nativa Web Push foi explicitamente NOT RUN nesse Chromium;
o caso Firefox e a restauração não foram executados nesta rodada local.
Não se presume validação externa de SMTP, IA ou visão. O gate editorial
`content:validate` retornou código 1, como esperado para conteúdo ainda
não publicado. [Logs e checksums](evidencias/b6df067/).
[CI do commit corretivo](https://github.com/vinicius-sx-dev/ATLAS/actions/runs/50371193648)
concluído com sucesso após a coleta: jobs `checks`, `knowledge-model` e `compose-smoke` aprovados.

### Continuação — expansão de dois módulos (19/12/2026)

A branch foi retomada do HEAD remoto `a5c3cd136bba617d09ab4615dece0ff6c9c86234`,
sem reconstruir ou substituir o código. Lote original Atlas, ainda rascunho:
- MIT 18.01SC histórico, unidade 1B: derivação implícita, inversas e diferenciação logarítmica.
- CPNU Bloco 8 histórico, Anexo IV Matemática item 2: unidades de comprimento, área, volume, massa e tempo.
- Cada skill recebeu 38 questões objetivas (3 diagnóstico, 8 prática, 8 verificação de módulo,
  8 proficiência, 8 retenção, 3 simulado parcial) e 4 questões abertas independentes com rubricas
  analíticas, além de 2 lições com teoria, exemplos, contraexemplos e referências.
- Referências reconferidas: MIT OCW unidade 1B e edital CPNU retificado de 01/10/2024, p.43.
  Conferência de todas as retificações, revisão pedagógica e de direitos ainda obrigatórias.

Inventário candidato medido no PostgreSQL descartável: 1057 grupos distintos (951 objetivos e
106 abertos), 31 lições, 84 questões superiores, 84 de concurso e 103 militares avançadas.
Zero duplicatas exatas, zero variantes numéricas sinalizadas pela heurística, zero grupos
cross-pool; isso não certifica diversidade semântica. Nenhum seed publicou conteúdo.
No teste isolado de workflow editorial, cobertura mínima de graduação passou de 1/13 para 2/13,
e CPNU de 1/49 para 2/49. Os respectivos módulos dispõem de pools separados; não representam
simulados institucionais completos. Ainda faltam pelo menos 69 lições, 16 questões superiores,
16 de concurso, ampla cobertura ENEM/ITA, outras famílias, blueprints e revisão real.

Validação: Node 24.24.0, pnpm 11.25.0, install congelado, typecheck aprovado, PostgreSQL real
17.5 isolado (binários distribuídos por @embedded-postgres/linux-x64@17.5.0-beta.15, sem alteração
de dependências do Atlas). 44 migrations/replay zero, seed integration 1/1 passou, suite Node
com DB: 43 testes, 40 aprovados, zero falhas, 3 skips condicionais (backup, seed separado
e Poppler). Na primeira execução do teste de seed, a expectativa antiga de déficit do mínimo de
800 questões deixou de ser verdadeira no banco de teste após publicação de fixtures. A asserção
foi atualizada para confirmar o mínimo de questões atingido e exigir bloqueio pelos déficits reais
de lições, níveis e blueprints; o gate de produção não foi alterado.
Uma tentativa de suite de DB sem migration prévia foi interrompida; a execução após migrations
é a que está registrada como válida. Navegador/Compose/restore e CI desta revisão não foram
validados localmente. Logs e checksums: [lote 01](evidencias/continuacao-2026-12-19-lote01/).

C01, C04 e C06 continuam REPROVADOS. O status cumulativo anterior de 7/10 não constitui
nova execução integral da matriz, nem autorização de release.

### Continuação — diagnóstico editorial de rascunhos (lote 02)

O lote 01 foi enviado sem force por objetos GitHub, com árvore local/remota idêntica
(`52237a77cf846aaee949b6fdb85e535068b72beb`), commit remoto
`77eb1ed5d4efca70534ca202644a83d4ac9055bf`. CI desse commit concluída com sucesso:
https://github.com/vinicius-sx-dev/ATLAS/actions/runs/50546720847.

Implementada função `draftCoverage` e comando `pnpm --filter @atlas/db content:drafts`:
inventário de candidatos ativos, com a última revisão, agrupamento independente,
proveniência estrutural, lacunas por habilidade e contagem por matriz/edição/fase.
O comando recusa combinar `--drafts` e `--validate`. A API administrativa e o CMS
mostram a mesma informação, sem devolver enunciados, respostas ou rubricas pelo relatório.
A cobertura de rascunhos não integra a elegibilidade do aluno, nem altera o hash de release,
nem substitui a auditoria publicada. Acesso de estudante continua 403.

Inventário de candidato novo: ENEM 4/120; ITA primeira fase 4/49 e segunda 13/55;
MIT 2/13; CPNU 2/49. Estes números são estruturais (mínimo de lição e pools), não
aprovação editorial, completude semântica, retake ilimitado ou revisão independente.
A seed integration comprova hash de release inalterado pelo diagnóstico de rascunhos e
zero publicações antes do exercício de workflow no DB descartável.

Typecheck aprovado; Node com PostgreSQL real 40/43, zero falhas, três skips condicionais;
seed integration 1/1. Chromium real 158.0.8127.0 isolado via binário npm (executável
alternativo porque o Chromium do sistema está ausente e o CDN oficial Playwright retornou
403); teste editorial real 1/1, incluindo cadastro de matriz rascunho, abertura das lacunas,
controle RBAC e viewport 390 e 320. Na primeira execução móvel detectou-se overflow
horizontal por IDs/hash longos; correção CSS de quebra de linha e nova execução aprovadas.
Não foi executada aqui a suíte de navegador integral nem o restore/Compose; CI remota
deve validar novamente o workflow completo. Evidências:
[evidencias/continuacao-2026-12-19-lote02/](evidencias/continuacao-2026-12-19-lote02/).

Autoavaliação: C01, C04, C06 continuam reprovados por conteúdo, cobertura, formatos e revisão.
Os sete critérios anteriormente demonstrados não equivalem a uma nova certificação integral
do sistema. Zero conteúdo promovido automaticamente.

### Verificação do remoto após lote 02

Repositório remoto conferido na branch `feat/atlas-mvp-rebuild`:
`09be70cc59bb0c30121a119f0a01c101d623b105`, árvore
`3f36749de92227286d9d3c8fafa067185141dbea` idêntica à árvore local.
Clone novo em /tmp/atlas-clean-build, pnpm install --frozen-lockfile e pnpm check aprovados.
PostgreSQL 17.5 com banco novo: 44 migrations/replay 0, seed integration 1/1,
Node com DB e Poppler 41/43 (0 falhas; backup e teste seed separado condicionais);
Chromium real 21/22 (0 falhas; Firefox nativo condicional não executado).
A jornada integral de um aluno passou com zero erros inesperados e ledger conciliado.
Acessibilidade automatizada desktop/mobile passou. Restore da jornada e exibição positiva
de Web Push nativo ficaram NOT RUN nesta rodada local; não confundir com aprovação.
O ambiente alternativo Chromium 158 não suporta a notificação nativa nesse contexto.
CI do SHA: https://github.com/vinicius-sx-dev/ATLAS/actions/runs/50547217837
(estado em andamento na consulta). Logs sanitizados e hashes:
[evidencias/09be70c/](evidencias/09be70c/). Trabalho técnico/editorial ainda pendente;
não há release 10/10.

### Continuação — lote 03 (19/12/2026)

Novos packs MIT1801-CALC-03 e CPNU8-MT-03: aproximação linear/análise
de curvas e proporções/porcentagens/juros. Inventário candidato isolado:
1141 famílias por heurística (1027 objetivas, 114 abertas), 35 lições,
126 questões superiores e 126 de concurso; mínimos brutos desses dois
níveis alcançados, não aprovação editorial. Os testes usam aprovação
simulada somente em fixtures isoladas e verificam a permanência dos
bloqueios de lições e blueprints. Nenhum item publicado automaticamente.
PostgreSQL 17.5: 44 migrations, replay 0; seed 1/1; suíte Node 41/43,
zero falhas, dois condicionais tratados separadamente ou não executados.
pnpm check aprovado. Evidências:
[evidencias/continuacao-2026-12-19-lote03/](evidencias/continuacao-2026-12-19-lote03/).
C01, C04 e C06 continuam pendentes de cobertura integral e revisão real;
não há certificação 10/10.

### Continuação — lote 04 (19/12/2026)

Lote anterior confirmado no remoto em `8ebe2e3013e4a6b5f7848f36664e1d92dabaaf9c`,
árvore idêntica à local (CI 50550954452 em andamento na consulta).
ITA-MAT-03 recebe 38 questões objetivas, quatro abertas independentes e
duas lições aprofundadas sobre funções, equações e desigualdades. Inventário
candidato: 1183 grupos (1065 objetivos e 118 abertos), 37 lições; ITA primeira
fase 5/49 e segunda fase 14/55 habilidades com mínimo candidato. A aprovação
em fixture isolada verifica zero déficit de pool inicial para ITA-MAT-03;
não é revisão independente de produção. As questões novas não foram
classificadas automaticamente como nível militar avançado.
PostgreSQL 17.5: integração de seed 1/1, Node 41/43 (zero falhas,
dois condicionais), pnpm check e teste de distribuição/deduplicação aprovados.
Na primeira rodada a consulta de teste incluía dois diagramas; corrigido o
filtro para verificar apenas lições e questões abertas, e reexecutado.
[evidências](evidencias/continuacao-2026-12-19-lote04/).
C01/C04/C06 permanecem pendentes; nenhuma publicação de produção.

### Continuação — lote 05 (19/12/2026)

Lote 04 confirmado no remoto em `d23c14ade26526a97afdcb2844c1096391db6775`,
árvore idêntica à local. CI lote 03 (50550954452) concluído com success.
ENEM-MT-21 recebe 38 objetivas, quatro abertas e duas lições de modelagem
algébrica. Inventário candidato: 1225 grupos distintos (1103 objetivas,
122 abertas), 39 lições, ENEM 5/120 habilidades com mínimo candidato,
ITA 5/49 e 14/55, MIT 3/13 e CPNU 3/49. Auditoria verifica zero duplicatas
exatas, variantes numéricas detectadas ou grupos cruzados pela heurística
atual; isto não garante ausência de similaridade semântica. ENEM-MT-21
tem pool inicial completo na fixture editorial; a trilha depende ainda
dos demais pré-requisitos curriculares e da publicação independente.
PostgreSQL 17.5, seed integração 1/1, Node 41/43, zero falhas,
dois condicionais, pnpm check e teste de pools aprovados.
[evidências](evidencias/continuacao-2026-12-19-lote05/).
A avaliação histórica de 7/10 não mudou: C01, C04 e C06 permanecem
reprovados. Ainda faltam pelo menos 61 lições candidatas, cobertura por
habilidade, famílias de processos, formatos institucionais e revisão
independente efetiva. Nenhuma publicação de produção foi efetuada.

### Continuação — lote 06 (19/12/2026)

A auditoria candidata v2 calcula o fechamento transitivo dos pré-requisitos
por versão de matriz em um único snapshot de leitura. Distingue cobertura
local da continuidade planejável, lista pré-requisitos com lacunas e falha
fechada em grafos inválidos. Não interfere na auditoria de publicação,
proficiência ou seleção de itens. ENEM-MT-21, apesar do pool mínimo local,
é bloqueada por ENEM-MT-20 na fixture de acervo candidato; testes unitários
verificam cadeias, diamantes, ciclos e membro externo.
TypeScript aprovado; PostgreSQL 17.5 em cluster novo UTF-8, 44 migrações,
replay zero, seed 1/1; Node 43/45, zero falhas, dois condicionais;
Chromium real 158.0.8127.0 teste editorial 1/1 (incluindo 390 e 320 px).
[evidências](evidencias/continuacao-2026-12-19-lote06/).
C01/C04/C06 continuam reprovados: cobertura integral e revisão real pendentes.

### Continuação — lote 07 (19/12/2026)

Lote 06 confirmado no remoto em `715f26a3ba6c8a8e514da512aeb582f92729a50d`,
árvore idêntica à local. ENEM-MT-20 (leitura de gráficos cartesianos) recebe
38 objetivas, quatro abertas e duas lições com duas figuras vetoriais
originais, acessíveis por descrição textual e link versionado. As questões
descrevem coordenadas e escalas em texto; não há novo renderizador de
gráficos interativos no ambiente de avaliação. O total candidato passa a
1267 grupos (1141 objetivos, 126 abertos), 41 lições. ENEM 6/120 com mínimo
candidato. ENEM-MT-21 perde o bloqueio de pré-requisito candidato; em fixture
a troca temporária de um item de retenção para simulação reduz em duas
unidades a continuidade candidata e recoloca o bloqueio, revertido no fim.
PostgreSQL 17.5: seed 1/1, Node 43/45 (zero falhas, dois condicionais);
check TypeScript e teste adicional das figuras 2/2 em execução separada.
[evidências](evidencias/continuacao-2026-12-19-lote07/).
Não houve publicação real; C01/C04/C06 e teste editorial independente
continuam pendentes.

### Continuação — lote 08 (19/12/2026)

Lote 07 confirmado em `35244cc48d20d0ecc8899f1263b77d2a22fc4d57`,
árvore local igual à remota. CI lote 06 (50556596603) success.
Banco objetivo ganha filtros combináveis por código exato da habilidade,
finalidade e estado editorial, paginação e acesso contextual a partir
das lacunas do painel. Filtros parametrizados no backend, inválidos
retornam 400 e estudante recebe 403; autoria e revisão individual
preservadas (sem publicação em lote). Rascunhos e retirados continuam
distintos. PostgreSQL 17.5: Node 44/46 (zero falhas, dois condicionais);
TypeScript aprovado. Chromium real 3/3: diagnóstico editorial, CMS
editorial e acessibilidade automatizada WCAG desktop/320 px, sem
overflow/violações detectadas nas rotas testadas. Esses testes não
substituem revisão de mérito por humanos.
[evidências](evidencias/continuacao-2026-12-19-lote08/).
Aceite histórico permanece 7/10, C01/C04/C06 pendentes de cobertura
e revisão independentes. Nenhum conteúdo de produção publicado.

### Continuação — lote 09 (20/12/2026)

CPNU Bloco 8, edição 2024: sessão objetiva vespertina autoral de
45 questões, três disciplinas de 15 itens, cinco alternativas e
180 minutos. Não equivale à prova completa, não inclui redação nem
classificação oficial. Regra explícita por edição no domínio e na
migração 0045. Total candidato 1312 grupos (1186 objetivos, 126 abertos),
41 lições; três blueprints objetivos candidatos. Nenhuma publicação
real; revisão de mérito, inclusive jurídica, continua obrigatória.
PostgreSQL 17.5: 45 migrações/replay zero, seed 1/1, Node 46/48
(dois condicionais); Chromium 158, simulado CPNU 1/1.
CI lote 08 (50557252933) falhou por seletor ambíguo de Finalidade.
A suíte local inicialmente reproduziu falha (21/23, uma falha, um
skip); seletor corrigido no formulário de criação; reexecução
focalizada de exams.browser.ts 1/1. Suíte integral não certificada
neste checkpoint. [Evidências](evidencias/continuacao-2026-12-20-lote09/).
C01/C04/C06 continuam pendentes, assim como revisão independente
e cobertura integral. Não se declara reaceite dos demais critérios.

### Continuação — lote 10 (20/12/2026)

Lote 09 confirmado em `a137ee0dba406de99b3b346ff76c266219db0186`.
ITA-MAT-04 (trigonometria): 38 objetivas, duas lições e quatro questões
abertas independentes em rascunho, com rubricas e fontes. Total
1354 grupos candidatos (1224 objetivos, 130 abertos), 43 lições.
ITA primeira fase 6/49 e segunda fase 15/55 com mínimo candidato.
ITA-MAT-05 deixa de estar bloqueada por ITA-MAT-04; retirada temporária
de um item de retenção na fixture volta a bloquear ambas. No banco
descartável, publicação simulada exclusivamente por identidades de
teste e auditoria real do pool, sem déficit local.
TypeScript aprovado; PostgreSQL 17.5, 45 migrações, replay zero, seed
1/1; Node 46/48 (dois condicionais). A repetição anterior da suíte
Chromium sobre banco reutilizado encontrou HTTP 429 (rate limit
persistente); com banco recém-criado, suíte integral 22/23, zero
falhas, somente Firefox condicional não executado e restore na jornada
não habilitado localmente. Não se alteraram as proteções de rate limit.
[evidências](evidencias/continuacao-2026-12-20-lote10/).
C01/C04/C06 pendentes de cobertura e revisão editorial humana real;
nenhuma publicação de produção.

### Continuação — lote 11 (20/12/2026)

Lote 10 confirmado em `15e86e30d03d736ce09adbf67224c4119d3f4785`,
árvore idêntica à local. CI lote 09 (50633397899) concluído com sucesso.
ITA-MAT-06 (polinômios e equações algébricas): 38 objetivas,
quatro abertas e duas lições candidatas. Inventário candidato
1396 grupos (1262 objetivos, 134 abertos), 45 lições; ITA primeira
fase 7/49 e segunda fase 16/55 com mínimo candidato. A cadeia
ITA-MAT-04→05→06 é verificada e a perda temporária do pool de
retenção em 04 bloqueia as três unidades. PostgreSQL 17.5:
45 migrações, replay zero, seed 1/1, Node 46/48, zero falhas,
dois condicionais; TypeScript aprovado. A validação local de
navegador do lote 10 permanece registrada, mas não foi repetida
neste lote de conteúdo. [Evidências](evidencias/continuacao-2026-12-20-lote11/).
Não há equivalência entre candidatos e acervo aprovado. Aceite
histórico 7/10; C01/C04/C06 ainda pendentes de cobertura e revisão
independente real. Nenhuma publicação de produção.

### Continuação — lote 12 (20/12/2026)

Lote 11 confirmado em `692801053c627a62d1049009a5a9990dc2b6050c`;
CI remoto 50634002729 concluído com sucesso.
ENEM-MT-15 (dependência entre grandezas): 38 questões objetivas,
quatro abertas e duas lições autorais. Ao completar o mínimo local
candidato, elimina o bloqueio de pré-requisito de ENEM-MT-16.
Teste de remoção temporária de uma questão de retenção volta a
bloquear as duas habilidades. Total 1438 grupos candidatos
(1300 objetivos, 138 abertos), 47 lições; ENEM 7/120 com mínimo.
PostgreSQL 17.5, schema atualizado e replay zero, seed 1/1; Node
46/48, zero falhas e dois condicionais; TypeScript aprovado.
[evidências](evidencias/continuacao-2026-12-20-lote12/).
Não houve publicação produtiva nem nova aprovação dos critérios
C01/C04/C06. O gate exige revisão real e cobertura integral.

### Continuação — lote 13 (20/12/2026)

Lote 12 confirmado em `15943506a1c02cd3181e67439e662e41d3368140`,
árvore idêntica à local. MIT1801-CALC-04, otimização, taxas relacionadas
e Newton: 38 objetivas, quatro abertas e duas lições originais.
Fonte histórica de graduação consultada: [MIT 18.01SC, unidade 2B](https://ocw.mit.edu/courses/18-01sc-single-variable-calculus-fall-2010/pages/unit-2-applications-of-differentiation/part-b-optimization-related-rates-and-newtons-method/).
Total 1480 grupos candidatos (1338 objetivos, 142 abertos),
49 lições; graduação 168 questões candidatas, quatro de 13 habilidades
com mínimo e cadeia completos na auditoria de rascunhos. A retirada
temporária de item de retenção de CALC-03 bloqueia CALC-03 e CALC-04.
PostgreSQL 17.5, 45 migrações/replay zero, seed 1/1; Node 46/48,
zero falhas, dois condicionais; TypeScript aprovado.
[evidências](evidencias/continuacao-2026-12-20-lote13/).
Nenhuma publicação produtiva. C01/C04/C06 não aprovados:
cobertura, formatos e revisão independente permanecem pendentes.

### Continuação — lote 14 (20/12/2026)

Lote 13 confirmado em `0fcc236ff825fef3eab3710c030313b4b29db67e`.
Planejamento editorial ganhou prioridade determinística por ganho
marginal da cadeia: se todas as lacunas locais de uma habilidade
fossem preenchidas, mantendo as demais inalteradas, quantas
habilidades alcançariam mínimo candidato com pré-requisitos.
Também informa dependentes impactados, sem somar ganhos ou declarar
domínio/publicação. Grafo inválido não produz prioridades. Teste
unitário compara a estimativa de cada opção com recálculo integral,
incluindo múltiplos bloqueios e ordenação determinística.
Fixture PostgreSQL: ENEM-MT-15 e MIT1801-CALC-03 retornam dois
novos mínimos cada quando seus pools são restabelecidos. TypeScript
aprovado, PostgreSQL 17.5 45 migrações/replay zero e seed 1/1;
Node 47/49 (dois condicionais); Chromium 158.0.8127.0 22/23,
zero falhas, Firefox condicional não executado; restore da jornada
não habilitado localmente. Testes do CMS e WCAG automatizada
aprovados nos cenários desktop e mobile. Não se alterou elegibilidade
real, aprovação editorial ou seleção de itens.
[evidências](evidencias/continuacao-2026-12-20-lote14/).

### Continuação — lote 15 (20/12/2026)

Lote 14 confirmado em `22c0f46ea791fe26e7a3ce31233085a6cdc5c542`,
árvore idêntica à local. CI lotes 12 (50645223374) e 13
(50645432186) concluídos com sucesso.
ITA-MAT-07, contagem e probabilidade: 38 objetivas, quatro abertas e
duas lições candidatas, 1522 grupos no inventário (1376 objetivos,
146 abertos) e 51 lições. ITA primeira fase 8/49 e segunda fase
17/55 com mínimo candidato. Teste da auditoria real em banco
descartável confirmou pools por finalidade e quatro famílias
discursivas independentes. Sem publicação de produção.
PostgreSQL 17.5: 45 migrações, replay zero, seed 1/1; Node 47/49,
zero falhas, dois condicionais; TypeScript aprovado. Última suíte
integral Chromium em lote 14, sem nova execução neste lote de acervo.
[evidências](evidencias/continuacao-2026-12-20-lote15/).
Aceite histórico 7/10; C01/C04/C06 ainda sem aprovação. O volume
candidato não é acervo publicado e continuam faltando cobertura,
formatos institucionais e revisão independente real.

### Continuação — lote 16 (20/12/2026)

Lote 15 confirmado em `609860a515acf37f7ef3590513a77b66c992e179`,
CI 50646073740 concluído com sucesso. Nova família candidata FUVEST 2027:
matriz 81 agrupamentos autorais em 12 componentes, 80 questões originais
com solução, política versionada de 80 itens / 300 minutos / cinco
alternativas, quotas exclusivamente editoriais Atlas. Fonte oficial,
limites de escopo e pendências de retificações/leituras em
[simulados](simulados.md). Nove matrizes candidatas, cinco famílias,
quatro formas objetivas candidatas e quatro sessões ITA escritas/mistas.
Pré-auditoria do inventário: 1602 grupos, 51 lições; zero duplicatas exatas,
variantes numéricas sinalizadas e colisões de pools; 103 candidatos
militares avançados, 168 graduação e 171 concurso. Não é revisão
semântica ou publicação. FUVEST 0/81 com mínimo candidato, ainda sem
lições/pools operacionais.

TypeScript aprovado; PostgreSQL 17.5: 46 migrações, replay zero; seed
integrado 1/1, Node 49/51 (dois testes condicionais), Chromium 1/1 na
nova forma com retomada desktop/mobile, 78 em branco e resultado em
12 disciplinas. A publicação sem itens revisados falhou; duração e
opções erradas rejeitadas pelo banco; todas as publicações ocorreram
somente no banco de testes descartável. Sem nova execução integral do
browser neste lote. [Evidências](evidencias/continuacao-2026-12-20-lote16/).

Aceite permanece 7/10; C01, C04 e C06 não aprovados. A cobertura,
formatos institucionais e revisão humana independente continuam
pendentes. Nenhum release ou conteúdo foi publicado em produção.

### Continuação — lotes 21–25 (20/12/2026)

Cobertura mínima candidata de Matemática do ENEM avançou de 8 para
12 habilidades em 120. Lotes H18 (decisões por variação), H22
(argumentação algébrica e geométrica), H23 (decisões algébricas e
geométricas) e H24 (inferência a partir de dados) somam 140 novas
questões objetivas em cinco bancos por finalidade, 16 problemas
discursivos com rubricas e oito lições. A auditoria carrega 1836
grupos e 63 lições em rascunho, sem duplicatas exatas, colisões de
finalidade ou publicação automática. As metas e as versões originais
das matrizes foram preservadas.

O CMS oferece filtros por código de habilidade e estado editorial,
com links para lições, abertas e objetivas a partir da auditoria.
Fórmulas e figuras continuam disponíveis na composição de lições.
Podem ser omitidas quando a lição contém explicação, exemplo e
referência, permitindo revisar rascunhos que já usam esse formato.
Teste real em Chromium verificou edição, revisão independente,
manutenção da revisão pública anterior e retirada no ambiente de teste.

TypeScript e fixture de seed em PostgreSQL passaram. Na execução
Node integrada, 50/51 passaram. O teste de restauração não iniciou
`pg_dump`, ausente neste ambiente. Nenhuma publicação de produção.
C01, C04 e C06 permanecem pendentes.

### Continuação — lotes 27–31 (20/12/2026)

A cobertura mínima candidata do ENEM avançou de 12 a 14 de 120
habilidades com H25 e H26. Inventário de 1914 grupos candidatos e
67 lições. A integração exercitou 192 vagas distintas no seletor
para seis habilidades, em banco descartável. Não houve publicação de
produção.

Questões objetivas não publicadas podem ser revistas pelo autor.
Publicar ou devolver exige a revisão que o revisor abriu. Uma
devolução conserva a justificativa no histórico e impede a publicação
até o reenvio de uma versão corrigida. O teste de navegador comprovou
o conflito com a versão antiga, o bloqueio da versão devolvida e a
publicação após reenvio no banco de teste. As migrações foram
testadas com PostgreSQL e o TypeScript passou.

IME CFG/Ativa 2026/2027: décima matriz candidata, com 63 agrupamentos
(14 de Matemática, 17 de Física, 32 de Química), todos com localizador
no Anexo C do [edital publicado](https://www.ime.eb.mil.br/images/arquivos/admissao/cfg/2026-2027/CFG%20ATIVA%202026.pdf).
O cabeçalho informa 2026/2027 e o preâmbulo menciona 2025/2026.
O mapeamento adota o cabeçalho, marcado para revisão de retificações
e confirmação independente no [portal institucional](https://inscricoes.ime.eb.br/cfg/).
Escopo da primeira fase; sem simulado do IME ou cobertura suficiente
para habilitar uma trilha. Aceite geral permanece 7/10.

### Continuação — lotes 32–37 (20/12/2026)

ENEM H29/H30 e ITA-MAT-09/10/11 ganharam 175 questões objetivas,
20 discursivas e 10 lições em rascunho. O ENEM chegou a 16/120 com
mínimo candidato, incluindo H27–H30. O ITA chegou a 12/49 na fase
objetiva e 21/55 na fase seguinte. A pré-auditoria registrou
2149 famílias distintas e 77 lições. São métricas de rascunho.

O IME CFG/Ativa 2026/2027 ganhou uma forma autoral de 40 itens em
300 minutos, com as cotas de 15 Matemática, 15 Física e 10 Química
do edital. As cinco alternativas são a configuração Atlas da forma.
O caderno da edição e as retificações ainda exigem confirmação
editorial. O fluxo exercitado não estima nota ou aprovação oficial.
Há cinco formas objetivas candidatas no acervo e nenhuma nova
publicação de produção.

TypeScript, seed idempotente e integração do IME passaram em
PostgreSQL. Chromium confirmou início da forma, retomada desktop/mobile,
gabarito oculto durante a prova e resultado por disciplina. Na última
execução integral de navegador anterior à forma IME, 23 passaram e
o cenário Firefox ficou condicional. Na suíte Node, a restauração
local ficou bloqueada pela ausência de `pg_dump`. Aceite 7/10.

### Continuação — lotes 38–43 (20/12/2026)

As cinco habilidades H1–H5 de Números e Operações passaram a atingir
os mínimos de rascunho. O ENEM tem 21/120 habilidades nesse nível,
com 2344 grupos de questões no inventário geral, sem duplicatas
exatas ou sobreposição entre finalidades detectadas na integração.
O manifesto editorial exporta evidências de curadoria sem enunciados,
respostas ou identidades. TypeScript e seed idempotente passaram no
PostgreSQL descartável. Nenhuma publicação foi feita pelo seed.
C01, C04 e C06 seguem pendentes. Aceite geral 7/10.

### Continuação (21/12/2026)

A sessão matutina autoral do CPNU 2024 Bloco 8 combina 15 objetivas de
Língua Portuguesa e redação em 150 minutos, com correção humana do texto.
Desktop e mobile foram exercitados em PostgreSQL e Chromium, com os
resultados objetivos separados da redação 0–100. Os fluxos ITA escritos e
mistos foram reexecutados. Simulados objetivos passaram a buscar uma
composição alternativa quando a primeira seleção ultrapassa o tempo.

O lote H6 de Matemática do ENEM elevou a cobertura mínima candidata
a 22/120. O seed idempotente registrou 2399 famílias distintas e 89
lições. O seed e os testes não publicaram conteúdo de produção.
Aceite geral 7/10, com C01, C04 e C06 pendentes.

A devolução de matrizes agora tem justificativa preservada e permite
preencher uma nova versão a partir da anterior. O teste do CMS conferiu
a rejeição da publicação da versão devolvida e o fluxo independente de
publicação da correção. O lote H7 levou o ENEM a 23/120 habilidades com
mínimo candidato, com 2438 famílias no inventário e 91 lições.

UFPR e Unicamp passam a ter propostas de matriz 2027 com localizadores no
programa. A UFPR tem 88 agrupamentos da sessão geral, incluindo CPT e o
recorte em Inglês. A Unicamp tem 81 agrupamentos de primeira fase, incluindo
os recortes das leituras e canções indicadas pela Comvest. As demais línguas
da UFPR, modalidades específicas, a segunda fase da Unicamp e a revisão do
mapeamento e das retificações dessas matrizes seguem pendentes.
[Programa UFPR](https://servicos.nc.ufpr.br/PortalNC/obterDocumento?pub=9161) e
[portal de retificações](https://servicos.nc.ufpr.br/PortalNC/Concurso?concurso=PS2027).
[Programa Comvest](https://www.comvest.unicamp.br/wp-content/uploads/2026/07/Manual-Programa_provas_VU2027.pdf) e
[portal da edição](https://www.comvest.unicamp.br/ingresso-2027/vestibular-2027/).

Na última suíte integral executada com a sessão mista CPNU, os 54 testes
Node passaram, incluindo backup e restauração. Chromium executou 24
cenários, e a inscrição nativa em Firefox ficou condicional no ambiente local.

A forma autoral da primeira fase Unicamp 2027 ganhou 72 itens com quatro
alternativas e 300 minutos, conforme o formato conferido na Comvest.
A separação interna das áreas interdisciplinárias é uma decisão
editorial Atlas. O PostgreSQL exige a cota da forma e o Chromium conferiu
retomada em celular, entrega definitiva e acertos por disciplina.
São seis formas objetivas candidatas e 2510 famílias de questões no
inventário. A revisão humana continua necessária para publicar.

O PAS/UnB ganhou uma matriz candidata da primeira etapa de conhecimentos
do subprograma 2026/2028, com recorte de Inglês. Os 75 agrupamentos remetem
aos objetivos numerados de Humanidades, Linguagens, Matemática e Ciências
da Natureza. A fonte de dezembro de 2022 declara aplicabilidade a partir
do subprograma 2023, e está vinculada à edição tratada no portal. Redação,
idiomas alternativos, obras e etapas seguintes permanecem fora desse recorte.
[Portal da etapa](https://www.cebraspe.org.br/pas/subprogramas/2026_2028/1),
[matriz](https://cdn.cebraspe.org.br/pas/arquivos/05D3C40304B6A01CC99FA0D61E19F28CF67B10CE0E18C243CA39CAB1F4335219.pdf),
[edital retificado](https://cdn.cebraspe.org.br/pas/arquivos/6325B7A7E5D1CE881BD2C3AD509D2DC7EA23C1031D0D5880E3C85DA9B48ED3A7.pdf) e
[lista de obras](https://cdn.cebraspe.org.br/wp-content/uploads/2026/01/Obras-PAS-1-2026-2028.pdf).

O lote H8 elevou o ENEM a 24/120 habilidades com mínimo candidato. O
inventário tem 2549 famílias e 93 lições. A integração verificou o
pré-requisito H7 em cadeia. A auditoria de simulados passou a conferir
a composição com famílias distintas e duração viável. Retirar a matriz
preserva o histórico e impede novas tentativas dos simulados associados.
O seed idempotente passou sem publicar em produção.

Os lotes H9–H14 levaram as 30 habilidades de Matemática do ENEM ao
mínimo estrutural candidato, com os pré-requisitos satisfeitos no
inventário. O total da matriz continua em 30/120, pois as outras áreas
ainda não atingiram o mínimo. O inventário de todos os objetivos passou
a 2783 famílias distintas e 105 lições candidatas. A publicação simulada
com papéis separados, em banco descartável, conferiu a cobertura
disponível de Matemática para 30/30 habilidades. Esse ensaio não publica
o acervo nem atesta qualidade editorial independente.

A atualização do PostgreSQL da versão de schema 49 para a 52 manteve
as respostas salvas de tentativas ITA objetiva e mista iniciadas antes
da migração. Reexecutar a migração aplicou zero alterações, e os seeds
novos integraram os rascunhos sem modificar as tentativas existentes.

### Continuação — propriedades e tecnologia (21/12/2026)

A habilidade ENEM-CN-18 recebeu 35 questões objetivas, quatro
questões abertas com rubricas e duas lições autorais em rascunho.
A [matriz do INEP](https://download.inep.gov.br/enem/outros_documentos/enem_matriz_referencia.pdf#page=12)
orientou o recorte de propriedades e finalidades de tecnologias. A
pré-auditoria encontrou 2.978 grupos distintos e 115 lições candidatas;
35 das 120 habilidades do ENEM atingem o mínimo estrutural de rascunho.
A integração em PostgreSQL descartável confirmou o seed idempotente,
separação de famílias, rubricas e o fluxo de publicação por papéis
independentes apenas no banco de teste. Não houve publicação de produção
nem revisão humana real. C01, C04 e C06 seguem sem aceite; 7/10.

O tempo de estudo consultado pelo assistente inclui intervalos verificados
de materiais, além de sessões planejadas, usando a união dos intervalos
para evitar contagem dupla. O teste em PostgreSQL e Chromium verificou
sobreposição, data civil, leitura sem sessão, intervalo vazio e isolamento
entre alunos. Tempo histórico sem data continua separado.

A fila de questões objetivas preserva a página durante publicação,
devolução ou retirada e recua quando a última página fica vazia. O
Chromium exercitou publicação e devolução em uma fila de 52 itens,
com os registros restritos a um banco de teste descartável.

A habilidade ENEM-CN-19 ganhou 35 questões objetivas, quatro abertas
com rubricas e duas lições originais em rascunho, voltadas à avaliação
de métodos e intervenções. A pré-auditoria contabilizou 3.017 grupos
distintos e 117 lições candidatas; 36/120 habilidades da matriz ENEM
atingem o mínimo estrutural candidato. O seed e sua repetição passaram
em PostgreSQL descartável; a seleção após revisão simulada por papéis
separados cobriu as seis habilidades de Ciências da Natureza incluídas.
Isso não substitui revisão editorial real nem publica conteúdos em
produção. C01, C04 e C06 continuam pendentes; aceite histórico 7/10.
O teste de navegação editorial passou a acompanhar a contagem efetiva
em vez de fixá-la no tamanho de um lote anterior; a regressão foi
reexecutada em Chromium e PostgreSQL após a ampliação do acervo.

### Continuação — paginação dos comentários (21/12/2026)

A lista de comentários bloqueia pedidos simultâneos da próxima página
e descarta respostas antigas após uma atualização. Chromium e PostgreSQL
confirmaram que três cliques rápidos geram um único pedido e exibem
36 comentários distintos, sem repetir registros nem saltar uma página.
O fluxo de perfil, avatar, foto, Top 30 e conclusão de material também
passou no mesmo cenário. O aceite cumulativo permanece 7/10.
