# V2.2 — Integrações plug-and-play e fundamentação científica do cold start

Normativo em conjunto com MATRIZ_ACEITE.md; substitui qualquer condição anterior de envio SMTP externo, credenciais de produção, importação de legado ou promoção neural sem dados. O Work deve criar os arquivos e executar as verificações aqui descritos. O pacote não contém código implementado nem dados de alunos.

## 1. Configuração e isolamento de ambientes

Criar `.env.example` sem segredos, validação tipada no startup, documentação Windows/Linux/Docker, `compose.yaml` e perfil `test` com DB/Redis/storage/SMTP/HTTP harness isolados. Não pedir chaves de produção. As variáveis a seguir são contratos mínimos; alinhar nomes com o código e validar tipos, URLs, limites e combinações. Nenhum segredo com prefixo NEXT_PUBLIC. O frontend conhece capacidades/status, não chaves.

```dotenv
APP_PUBLIC_URL=http://localhost:3000
DATABASE_URL=postgresql://atlas:atlas-local@postgres:5432/atlas
REDIS_URL=redis://redis:6379
MAIL_MODE=mailpit
SMTP_HOST=mailpit
SMTP_PORT=1025
SMTP_SECURE=false
SMTP_REQUIRE_TLS=false
SMTP_USER=
SMTP_PASS=
MAIL_FROM_ADDRESS=atlas@example.test
AI_ENABLED=false
AI_PROVIDER=openai-compatible
AI_BASE_URL=
AI_API_KEY=
AI_CHAT_MODEL=
AI_VISION_MODEL=
AI_EMBEDDING_MODEL=
AI_TIMEOUT_MS=30000
AI_MAX_RETRIES=2
KT_NEURAL_MODE=shadow
KT_MODEL_PATH=
KT_MODEL_SHA256=
FSRS_POLICY_VERSION=initial
```

Valores de DB ilustrativos somente para desenvolvimento; produção exige credenciais próprias. `AI_ENABLED=true` requer configuração completa das capacidades habilitadas. Documentar perfis de API (Responses/Chat Completions ou outro contrato real suportado), formatos de multimodal, tool-call, embeddings e streaming; não presumir compatibilidade universal. `AI_BASE_URL` controlado por operador, não aluno. TLS validado externamente; HTTP apenas no endpoint interno explícito de teste. Em teste usar `AI_BASE_URL=http://ai-harness:...` e chave não secreta de teste; o adaptador envia o protocolo efetivo, sem caminho alternativo que contorne parsing, autorização, fila, storage ou persistência. Bloquear hostname do harness e credenciais de teste em produção. Produção sem chave: exibir indisponibilidade, permitir entrada manual, preservar rascunho/submissão, enfileirar ou solicitar retry conforme política; não preencher notas, resumo ou métricas fictícios. Ativação por `.env` e reinício documentado, sem alterar código. Status de configuração não equivale a garantia de disponibilidade do fornecedor.

## 2. SMTP: protocolo real e prova local

Nodemailer real com `host`, `port`, `secure`, `requireTLS`, `auth`, `tls.rejectUnauthorized`, timeout, `verify`. Mailpit recebe SMTP de fato, e sua API de captura é consultada exclusivamente pela suíte de teste. Complementar com servidor SMTP local autenticado e TLS/STARTTLS, CA de teste confiável (não desativar verificação global), para verificar autenticação correta/incorreta, negociação e erro de certificado. Testar 465/TLS implícito ou 587/STARTTLS conforme configuração; os ports locais podem ser mapeados. Worker e scheduler reais por BullMQ/Redis; relógio controlável apenas no teste, avançar prazo para revisar sem esperar dias. Testes de cadastro, token hash e expiração, link scanner, reenvio, consumo concorrente, reset, login pré/pós verificação, aprovação de proficiência, alerta de revisão e prova, opt-out, retry, DLQ e restart. Mensagens recebidas no harness, IDs dos jobs, estado DB, assertions e resultados HTTP redigidos são a evidência de C02. Não afirmar entrega a Gmail/outro provedor. Checklist pós-credenciais: remetente verificado, DNS SPF/DKIM/DMARC quando aplicável, `verify`, envio e recepção autorizados; não executar durante este Work.

## 3. IA/visão: contrato, sem substituir o produto por mocks

Implementar interfaces `ChatProvider`, `VisionProvider`, `EmbeddingProvider`, `StructuredOutputProvider` e adaptador HTTP de fornecedor real. Usar schemas versionados, validação rigorosa de saída, timeout, retry limitado, circuit breaker, métricas, custo limitado e logs redigidos. Harness HTTP local é um servidor de teste de protocolo: responde a requisições reais do adaptador com casos fixos/reprodutíveis, registra tipo de mídia e contrato recebido, simula streaming, tool-call, erros 429/5xx, timeout, schema inválido e conteúdo inseguro. Fixtures são respostas esperadas do fornecedor exclusivamente para teste, nunca dados seed/produção nem mecanismo de correção final. Não declarar que a qualidade cognitiva de um LLM foi testada. Nenhuma chamada externa de IA/visão é necessária ao aceite V2.2.

| Fluxo | Asserção E2E obrigatória |
|---|---|
| Foto/PDF | Upload real, hash, MIME, arquivo privado, render de páginas, request multimodal real ao harness, parsing de transcrição e âncoras. |
| Ilegibilidade | Harness retorna incerteza/trecho ilegível; DB marca NEEDS_TRANSCRIPTION_CONFIRMATION, UI pede confirmação/reenvio, sem nota nem evidência antes de resolver. |
| Rubrica | Resposta parcial e método alternativo, schema por etapa e âncora existente, validação de soma, CAS seguro quando pertinente, nota persistida e evento de habilidade idempotente. |
| Redação | Tema real, cinco competências INEP ou outra rubrica versionada; anotação ancorada em offsets, feedback, exercício corretivo e nova versão; gráfico calculado do DB. |
| Chat | Tool-call vindo do harness passa por schema e RBAC, consulta horas/skill/agenda/roteiro reais e devolve resultado ao modelo; segunda chamada fecha o ciclo; proposta de mudança exige validação determinística e confirmação quando pertinente. |
| Falhas | Erros de rede/schema, injection, acesso cross-user, tools desconhecidas, gabarito protegido, arquivo ilegível e falta de chave; nenhuma resposta fabricada em produção. |

Testar em desktop e mobile com entradas criadas para teste (foto manuscrita real da equipe, PDF, texto, fórmulas, redações autorais). A fonte da nota fixture permanece explicitamente identificada no ambiente isolado; não gerar aluno fictício no seed. Provas abertas com correção não validada externamente permanecem estimativas formativas ou revisão humana conforme política; proficiência não pode depender só de pontuação incerta. Validar gate com itens independentes determinísticos e rubricas verificadas. Checklist pós-credencial: smoke de cada modalidade com provedor real, segurança, concordância com avaliadores de referência e avaliação de qualidade, latência e custo. Registrar NÃO TESTADO externamente; não é condição para C07/C08/C09 nesta versão.

## 4. Base científica e parâmetros iniciais

Criar `/docs/arquitetura-ia.md` no repositório, com referências, equações, hipóteses, limites, tabela de parâmetros e evidência. Referências primárias verificadas para orientar a implementação:

- Corbett, A. T.; Anderson, J. R. (1994). Knowledge tracing: Modeling the acquisition of procedural knowledge. User Modeling and User-Adapted Interaction 4, 253–278. DOI https://doi.org/10.1007/BF01099821 — BKT e parâmetros de aprendizagem, slip, guess e estado inicial.
- Baker, R. S. J.; Corbett, A. T.; Aleven, V. (2008). More accurate student modeling through contextual estimation of slip and guess probabilities in Bayesian knowledge tracing. DOI https://doi.org/10.1007/978-3-540-69132-7_44 — parâmetros dependem do contexto; evitar constantes universais.
- Piech et al. (2015). Deep Knowledge Tracing. NeurIPS 28. https://proceedings.neurips.cc/paper/2015/hash/bac9162b47c56fc8a4d2a519803d51b3-Abstract.html — redes recorrentes treinadas em sequências reais.
- Ghosh, Heffernan, Lan (2020). Context-Aware Attentive Knowledge Tracing. KDD. https://arxiv.org/abs/2007.12324 — alternativa AKT, atenção contextual e componentes psicométricos.
- FSRS: documentação do projeto https://github.com/open-spaced-repetition/awesome-fsrs/wiki/ABC-of-FSRS e implementação https://github.com/open-spaced-repetition/py-fsrs ; benchmark https://github.com/open-spaced-repetition/srs-benchmark . Fixar release, parâmetros padrão publicados, versão, hash, licença e golden vectors; citar trabalhos científicos associados após verificar fonte primária. Benchmark aberto não equivale a ensaio pedagógico no Atlas.

Não existe conjunto de priors BKT universalmente validado para todas as matérias/bancas do Atlas. O agente deve extrair valores empíricos ou estimá-los a partir de corpus público autorizado já disponível no ambiente, com referência precisa (tabela/página/commit, população, tipo de skill, instrumento, sample size e método), verificar transferibilidade e registrar limitações. Se um valor empírico não for transferível, usar prior fraco/regularizado, rotulado explicitamente como hipótese não calibrada; não atribuir score sem observação. Para FSRS usar defaults oficiais da versão fixada, sem inventar coeficientes ou afirmar retenção comprovada. Não usar pesos aleatórios da rede para decisões. Se houver checkpoint licenciado e vocabulário compatível, verificar hash e avaliar antes de promoção. Não transferir IDs arbitrariamente entre ASSISTments e ENEM/ITA. Se nenhum corpus/peso legítimo estiver disponível, executar treino/inferência smoke com dados sintéticos separados e manter neural em `shadow`/`unavailable`; não declarar modelo validado. Documentar exatamente quais priors têm evidência e quais continuam hipóteses. Este fallback é condição de segurança, não autorização para omitir pipeline neural nem pesquisa de priors.

Tabela obrigatória de parâmetros em `docs/arquitetura-ia.md`: `modelVersion`, `parameter`, `value/distribution`, `source`, `population`, `skillGroup`, `transferability`, `uncertainty`, `calibrationStatus`, `validationDate`, `owner`. BKT: P(L0), P(T), P(S), P(G); FSRS: vetor de pesos padrão por versão e retenção alvo configurável; neural: arquitetura, feature schema, checkpoint, normalização, vocabulário, licença, splits e métricas. Reportar parâmetros efetivamente aplicados, não só lista bibliográfica. Nunca transformar prior interno em nota exibida: `estimatedMastery=null` se nenhuma evidência. Se falta fundamentação suficiente para afirmar prior validado pela literatura, C03 não pode ser declarado cientificamente validado; registrar a distinção e fundamentar a escolha conservadora.

## 5. Fluxo de cold start e governança neural

1. Inicializar habilidades elegíveis no estado SEM_EVIDENCIA; prior interno por grupo; estimativa exibida nula.
2. Selecionar itens reais por cobertura, informação esperada (redução de entropia do estado BKT), tempo, equilíbrio de disciplinas e pré-requisitos. Sem parâmetros IRT calibrados, não simular TRI oficial; dificuldade editorial é estimativa. Adaptar conforme respostas, respeitar 1.200 s ativos e oferecer acessibilidade.
3. Atualizar BKT com evidências binárias confiáveis; rubricas fracionárias ficam em estimador separado ou extensão formal validada. Ausência, leitura, pista, erro OCR e tempo não viram erro de domínio. FSRS estima memória de itens revisados, não proficiência global.
4. Gerar plano determinístico e explicável, cobrindo desconhecidos, lacunas e revisões. Cada evento versionado e deduplicado; retificações provocam replay. A API nunca libera proficiência pela previsão neural sozinha.
5. PyTorch: implementar ao menos DKT GRU/LSTM ou AKT real, treino/evaluate/inferência/registry; arquitetura e benchmark CPU reproduzíveis. Testar máscara, OOV, causalidade, splits por estudante/tempo, ausência de vazamento e fallback. Usar dataset licenciado disponível somente com manifesto e hash; smoke sintético não conta como validade científica. Modo shadow apenas com modelo válido para inferência técnica e sem impacto em planejamento; sem checkpoint apropriado, marcar neural indisponível. Proibir promoção de pesos aleatórios/de smoke. Comparar Brier/log-loss/calibração, AUC quando pertinente, custo e estratos; definir gate antes de testar. Dados do Atlas coletados somente com finalidade, minimização e autorização aplicável; telemetria para fine-tuning offline, não aprendizagem de pesos a cada usuário. Validar resultados em alunos reais posteriormente antes de alegar eficácia.

C03 Pass V2.2 exige cold start BKT/FSRS demonstrável, priors com fundamentação e limites, diagnóstico adaptativo, estado desconhecido, código neural completo com treino/inferência técnica executados, coleta de telemetria e governança real. Se a exigência de priors empiricamente validados não puder ser sustentada pelas fontes disponíveis, registrar a lacuna e não fabricar validação. A promoção neural específica do Atlas e o fine-tuning longitudinal são gates posteriores, não metas de precisão fictícias do primeiro dia.

## 6. Relatório final e evidência de ambiente limpo

`docs/VALIDACAO_FINAL.md`: por C01–C10, comando real, resultado binário, SHA, versão, logs, assertions, screenshots reais, ambiente e escopo. Separar `validação local V2.2` de `verificação externa pós-configuração` e `validação científica em população Atlas`. A ausência prevista de chave não reprova C02/C07/C08/C09; a ausência de código, integração ou harness funcional reprova. Testes locais não provam qualidade do provedor. Seed contém apenas dados editoriais reais, não contas/histórico de demonstração; testes usam DB e storage isolados. Gráficos vazios para aluno novo, preenchidos apenas por ações reais persistidas.

Depois dos pushes progressivos, criar `/tmp/atlas-clean-build` sem reutilizar arquivos/caches/DB do desenvolvimento; se já existir, verificar propriedade e usar diretório/volume isolado, sem apagar dados alheios. Clonar o remoto no caminho solicitado, verificar SHA e manifesto, instalar lockfiles, iniciar serviços, executar migrations e seed, rodar lint/typecheck/unit/integration/E2E/build/Playwright desktop e mobile. Guardar logs e evidências sanitizados vinculados ao SHA, sem segredos. GitHub é obrigatório; não declarar PASS sem confirmação remota. Não publicar release aprovado se qualquer critério permanecer FAIL.
