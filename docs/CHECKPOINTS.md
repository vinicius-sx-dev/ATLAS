# Checkpoints da reconstrução

| Fase | Commit | Verificação |
|---|---|---|
| F0 | `51f02a6b6f7806e21e9adf27961b33f25784f39e` | Especificação V2.2 publicada. O manifesto foi verificado no clone público após a mudança de visibilidade. |
| F0 e trabalho inicial de F2/F3 | `b86b0822a5cc5e4bc5d126282349bfecdf824ea2` | Instalação congelada, checagem de tipos e seis testes passaram no clone remoto. |
| F1 | `185b1c5ba67e35d86890471d1e44c3240562b14a` | [CI aprovada](https://github.com/vinicius-sx-dev/ATLAS/actions/runs/49823064175) com servidor SMTP local. Harness HTTP, cadastro, reset, agendamento e consumidor da fila continuam pendentes. |
| F1 | `940414fee8c1ea1c6ae0f18121e19b7e34e76ba6` | Dez testes e checagem de tipos passaram. PostgreSQL 17.5 aplicou uma migration no banco vazio. O replay aplicou zero migrations. |

## Autoavaliação deste checkpoint

| ID | Resultado | Evidência ou lacuna determinante |
|---|---|---|
| C01 | REPROVADO | Grafo unitário implementado. Seed oficial e rejeições por API ainda pendentes. |
| C02 | REPROVADO | SMTP real local comprovado. Cadastro, token, fila, reset e lembretes ainda pendentes. |
| C03 | REPROVADO | Atualização BKT unitária. Diagnóstico, parâmetros operacionais, FSRS e DKT/AKT ainda pendentes. |
| C04 | REPROVADO | Ordenação e rejeição de ciclos testadas. Provas, domínio e remediação ainda pendentes. |
| C05 | REPROVADO | Calendário e testes de interação ainda pendentes. |
| C06 | REPROVADO | CMS e revisão do acervo ainda pendentes. |
| C07 | REPROVADO | Ingestão, rubrica e harness multimodal ainda pendentes. |
| C08 | REPROVADO | Rubricas, marcações e reescrita ainda pendentes. |
| C09 | REPROVADO | Ferramentas, assistente e replanejamento ainda pendentes. |
| C10 | REPROVADO | Clone e checagem de checkpoints parciais comprovados. Reconstrução integral, restore e navegador ainda pendentes. |

## Evidências adicionais

- Recuperação de conta testada por HTTP com PostgreSQL. O cooldown evitou um segundo token, o reenvio invalidou o anterior e a troca de senha revogou sessões existentes. Commit `e0c2f0eaa5cac1d43fc7136c5d26441b14de2343`.
- FSRS-6 com política versionada, vetores de referência e replay determinístico. Commit `2fd0d13438b4fd14243b8502c278745f633499eb`.
- DKT e AKT em PyTorch CPU, com quatro testes técnicos, incluindo otimização em fixture de engenharia e ausência de vazamento temporal. Commit `517482c61986d11a2bba5e1c4fe7200cca622ec8`. Não houve avaliação de calibração com dados Atlas.
- Matrizes e objetivos persistidos, com rejeição de habilidades de outra matriz em teste PostgreSQL e inclusão ordenada dos pré-requisitos. Commit `3d5cabf683e4fb17dad6eea759a4876d2e2d10a6`.
- `pnpm test:browser` executado localmente em Chromium 143, com perfis Desktop Chrome e Pixel 7, PostgreSQL 17.5 e um servidor SMTP real de captura. O link foi aberto e submetido no navegador, a conta foi verificada e o login criou uma sessão válida. O teste também verificou ausência de erros JavaScript e overflow horizontal na confirmação.

Os testes de navegador cobrem a confirmação de conta. As entregas revisionárias, o acervo com revisão editorial, o pipeline de avaliação científica e os demais fluxos integrais ainda carecem de evidências obrigatórias. A classificação permanece em 0/10 critérios de aceite completos.
- Revisões FSRS persistidas com escopo por aluno, versão de política, idempotência e recusa de reutilização de chave com outro conteúdo. Commit `f81297573a82cbf2b77acfa9835e5b8dfe077ea7`.
- Adaptador HTTP de IA/visão com harness local para protocolo, retentativa e parsing. Os fluxos educacionais ainda precisam integrar o adaptador. Commit `c7a188f46ecbbd6147914cb34ebeef7899a2f70d`.
- No clone remoto limpo de `c7a188f46ecbbd6147914cb34ebeef7899a2f70d`, a instalação congelada e os tipos passaram. PostgreSQL vazio aplicou quatro migrations e o replay aplicou zero. Passaram 17 testes Node, a confirmação em Chromium desktop/mobile e quatro testes PyTorch CPU. A execução PyTorch usou o ambiente CPU preparado separadamente com as dependências fixadas.
- A API de post-its persiste criação, movimento, exclusão e restauração, com teste concorrente de versão e autorização de sessão. A interface integrada de calendário segue pendente. Nenhum critério completo foi aprovado.
- Interface semanal de post-its com login, edição por teclado/data, arraste com mouse, toque para exclusão e desfazer. Teste em Chromium 143 com quatro viewports (1440, 768, 390 e 320 px), sem overflow horizontal ou erros de página. A persistência foi verificada em quatro contextos autenticados independentes. C05 segue pendente de sessões de estudo, troca de horários, cancelamento e estados derivados de progresso.
- Sessões de revisão ligadas a cartões publicados e objetivos persistidos. O progresso usa revisões FSRS registradas; há prévia revalidada de edição e troca, detecção de sobreposição, cancelamento de dia e reversão auditada. Verificados 18 testes Node e dois fluxos Chromium em PostgreSQL vazio com seis migrations. O fluxo de calendário cobre criação, arraste, cancelamento em lote, reversão, progresso em outro contexto, teclado e toque em 1440, 768, 390 e 320 px. A CI arquiva as quatro capturas geradas pelo teste. Continuam pendentes a agenda completa de atividades, dependências pedagógicas e o cronômetro autenticado, além das demais entregas da matriz.
- Cronômetro autenticado de revisão com início, pausa, retomada, heartbeat versionado, expiração por ociosidade e exclusividade por aluno. O servidor contabiliza apenas intervalos verificados; o total não conclui atividades. Validação local com sete migrations em PostgreSQL novo, 18 testes Node e dois fluxos Chromium. O fluxo de calendário passou também por início e pausa via navegador.
- CMS inicial com formulários restritos por perfil, lições, questões abertas e obras externas em catálogos separados, rubricas por etapa, fontes, revisão independente, versionamento, retirada e cobertura a partir do banco. O fluxo de lição passa por três contas em Chromium, preserva a publicação anterior durante a edição e bloqueia o editor ao tentar publicar. Matriz pelo CMS, renderização de figuras e acervo editorial exigido seguem pendentes.
- Matrizes versionadas com fonte, habilidades e pré-requisitos selecionados em formulário. Publicação independente, catálogo filtrado por estado e retirada auditável pelo histórico de versões. O fluxo de navegador passou por lição, questão aberta, obra externa e matriz, com perfis separados. Em banco vazio, nove migrations, 18 testes Node e três fluxos Chromium passaram. A matriz de aceite integral continua incompleta.
- Avaliação aberta formativa com texto, entrada de símbolos, foto, PDF, confirmação de transcrição, nota parcial validada por rubrica, anexos privados, contestação e revisão versionada. PostgreSQL novo aplicou dez migrations. Passaram 20 testes Node e quatro fluxos Chromium. O harness HTTP recebeu foto e duas páginas rasterizadas de PDF. A revisão humana substituiu o ponteiro de evidência sem duplicar a tentativa; o teste também cobriu acesso cruzado e upload com conteúdo incompatível. A calibração do corretor e a integração ao domínio completo seguem pendentes.
- Redação ENEM com cinco competências e faixas validadas, tema inscrito por revisor, destaques por offsets, exercícios por competência, histórico real, distinção entre tema independente e reescrita e feedback estimado. O teste Chromium exercitou tema, correção HTTP e reescrita vinculada em banco limpo com onze migrations. Permanecem pendentes bancas adicionais, avaliação de qualidade e o acervo de lançamento.
- Assistente autenticado conecta ferramentas de leitura ao PostgreSQL e devolve resultados ao provedor pelo protocolo HTTP. Verificação Chromium com dois alunos mediu 3.600.000 ms da sessão do titular, rejeitou um argumento de usuário alheio e verificou isolamento de histórico, auditoria e link válido para o calendário. Banco novo aplicou doze migrations; passaram 20 testes Node e cinco fluxos Chromium. O replanejamento determinístico e a confirmação de ações continuam pendentes.
- Propostas de mudança de horário pelo assistente com comparação de horários, confirmação explícita, expiração, validação determinística de revisão e conflito e auditoria. O teste em Chromium verificou prévia sem alterar a sessão, recusa de outro aluno, confirmação do titular e repetição idempotente. O replanejamento automático de blocos permanece pendente.
- Sondagem objetiva com banco editorial independente, escopo do objetivo, escolha adaptativa por BKT, prevenção de reexposição por família, pausa/retomada e orçamento padrão de 1200 segundos. O teste Chromium desktop/mobile criou um item via editor e revisor, verificou trajetórias distintas após acerto/erro, persistência após reload, isolamento entre alunos, expiração com relógio injetado e habilidade sem item como Não avaliado. Banco novo PostgreSQL 17.5 aplicou 14 migrations (replay 0); 21 testes Node e seis fluxos Chromium passaram, incluindo Poppler. A execução concorrente dos testes Node contra o mesmo banco interferiu na fila SMTP; o comando padrão passou a executar serialmente, como já fazia o fluxo de integração da CI. Não há calibração Atlas, blueprint completo, aquisição de acervo ou integração ao plano confirmada; C03 permanece REPROVADO.
