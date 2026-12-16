# Matriz de aceite — Atlas V2.2 — reconstrução do zero

**Regra de release:** exatamente os dez critérios de aprovação do usuário, cumulativos, mais a obrigação de entrega e recuperação GitHub. Cada critério tem testes subordinados; qualquer teste obrigatório falho, bloqueado ou não executado mantém o critério REPROVADO para fins de entrega. `BLOCKED` e `NOT RUN` são causas, não terceiro estado de aprovação. Não atribuir pontuação parcial ao critério. Não aceitar screenshots de protótipo, mocks de produção, logs inventados nem teste unitário em substituição a E2E. Harnesses SMTP e HTTP de IA isolados são expressamente aceitos para validação plug-and-play local; não demonstram qualidade/entrega externa. Ver anexo V22_INTEGRACOES_E_COLD_START.md. A seção 17 do WORK detalha casos adicionais. O repositório final deverá conter `docs/VALIDACAO_FINAL.md` com evidências por caso e SHA remoto.

| ID | Critério | APROVADO (Pass) | REPROVADO (Fail) |
|---|---|---|---|
| C01 | Validação curricular estrita no backend e seed real | API rejeita 400/422 fora da matriz no serviço/banco; ITA rejeita Biologia e ENEM Computação. Banco novo populado por seed idempotente com matrizes oficiais reais, lições aprofundadas e questões reais, zero Lorem Ipsum. | HTTP 200 incompatível, filtro só visual, banco vazio ou conteúdo genérico fictício. |
| C02 | Infraestrutura SMTP plug-and-play e agendador real | Nodemailer TLS/SSL e workers/crons completos por .env documentado; E2E com servidor SMTP local de captura, verificação/expiração e alertas revisionários. | Mocks hardcoded, configuração não lida ou falha de envio/token/worker local. |
| C03 | Motor científico de Knowledge Tracing (cold start + literatura) | BKT + DKT/AKT PyTorch + FSRS implementados, referências e priors fundamentados em /docs/arquitetura-ia.md; diagnóstico adaptativo ~20 min, desconhecidos como Não avaliado, telemetria para fine-tuning; modelo neural não calibrado não decide. | Heurísticas ad-hoc, pesos aleatórios usados como modelo calibrado, treino do zero em 20 min ou notas inventadas. |
| C04 | Grafo de pré-requisitos e proficiência | Agrupamento e ordenação topológica, desbloqueio somente por domínio, prova inédita, reforço se reprovado, manutenção e provas revisionárias opcionais. | Blocos fixos, avanço por leitura/clique, ausência de fluxo bloqueante. |
| C05 | Calendário dinâmico e status cromático | Home com post-its livres, drag/drop, troca/exclusão persistentes; perdido, futuro, parcial e 100% concluído distinguíveis. | Lista estática, alterações não persistentes ou status indistintos. |
| C06 | CMS educacional e curadoria | CRUD web estruturado e persistente de lições aprofundadas, questões, matrizes e obras externas contextuais, separadas de aulas internas. | JSON bruto obrigatório, CRUD incompleto ou recomendações genéricas misturadas à trilha. |
| C07 | Pipeline multimodal de raciocínio plug-and-play | Rubricas analíticas e pontuação parcial; texto, editor matemático, PDF, foto e parser multimodal por .env integrados; baixa legibilidade pede confirmação. Fluxo local via harness. | Só objetivas/numéricas, erro final zera raciocínio, ausência de ingestão/confirmacão ou integração. |
| C08 | Redação longitudinal por banca plug-and-play | Cinco competências INEP e rubricas de outras bancas, marcação inline, justificativa, exercícios por lacuna, reescrita e gráfico real; adaptador configurável por .env. | Nota global genérica, sem critérios, anotações, integração ou reescrita. |
| C09 | Assistente com tool-calling real e replanejamento determinístico | Chat por .env com tools conectadas ao banco real: horas, lições, questões, navegação, contexto; motor determinístico rebalanceia novos conteúdos, FSRS e lacunas. | Jobs isolados, sem contexto/dados reais, IA livre substitui regras. |
| C10 | Reprodutibilidade em diretório limpo, zero dados fictícios e navegador real | Pushes progressivos ao repo privado autorizado, clone em /tmp/atlas-clean-build, reconstrução do zero, testes automatizados, navegador desktop/mobile, gráficos sem fake data. | Sem pushes, build limpo falha, painéis hardcoded ou falhas no navegador. |

## Roteiro de evidência mínima por critério

| Caso | Procedimento real | Evidência e asserção |
|---|---|---|
| C01-a | Executar seed real ENEM/ITA em DB vazio duas vezes; conferir fontes, conteúdo e cobertura; editar matriz via admin, selecionar objetivo e tópicos, interceptar/alterar payload. | Seed idempotente, conteúdo verificável; response 400/422 `OUTSIDE_MATRIX`, mensagem acionável, zero gravação de plano, mesmos testes por API direta. |
| C01-b | Enviar matriz/edição alheia, tópico desativado, relação de pré-requisito externa e blueprint inválido. | Falha atômica; sem item incompatível, checar FK/constraint, query de cobertura e elegibilidade. |
| C01-c | Trocar objetivo, editar matriz publicada com versão nova; restaurar objetivo anterior. | Histórico ligado à versão original; novo escopo correto, sem inclusão silenciosa. |
| C02-a | Cadastrar conta de teste no ambiente local; worker Nodemailer envia ao SMTP de captura; abrir e-mail recebido, confirmar e fazer login. | Metadados SMTP redigidos + confirmação de recebimento, token único/expirável, login antes bloqueado e depois permitido. |
| C02-b | Reenviar, expirar, consumir duas vezes, resetar senha, testar auth/TLS inválido. | Proteções verificadas, sem revelar tokens/PII, outbox e retry persistidos. |
| C02-c | Aprovar proficiência, simular relógio até revisão/prova; worker real entrega e-mail ao SMTP local de captura e push opt-in em navegador real. | Job due, retry/dedupe, mensagem capturada e desativação por preferências, notificação vinculada ao calendário. |
| C03-a | Duas sessões com mesmo objetivo e respostas divergentes. | Sequências diferentes justificadas, aproximadamente 20 min de tempo ativo, budget/resume, seleção sem repetição indevida. |
| C03-b | Encerrar com habilidades não avaliadas; corrigir/reprocessar resposta. | `estimatedMastery=null`, UI Não avaliado, ledger e projeção idempotente, evidência por skill. |
| C03-c | Documentar priors e fontes; executar treino/avaliação DKT/AKT com corpus permitido disponível ou smoke isolado, split por aluno/tempo, comparação BKT, inferência, registry e fallback. | Manifesto, hashes, métricas e calibração, model registry e resultado de promoção/rollback. Teste sintético apenas de engenharia, não validade real. Sem corpus adequado não promover modelo nem alegar validade Atlas; C03 avalia cold start BKT/FSRS e pipeline neural funcional, não eficácia futura. |
| C04-a | Configurar DAG com ciclo/incompatibilidade, plano com pré-requisitos ausentes. | Ciclo recusado, topo válido, módulos e agenda viáveis, capacidade respeitada. |
| C04-b | Marcar teoria lida, tentar abrir prova; produzir evidências suficientes independentes; executar prova. | Bloqueio até gate real, itens/famílias inéditas, aprovação por escopo/dimensão; resultado persistente. |
| C04-c | Reprovar e depois aprovar; pular revisão opcional e aceitar outra. | Plano de reforço, revisões futuras e alertas persistidos; opt-out não apaga domínio. |
| C05-a | Criar post-it, mover e trocar sessões, editar hora e cancelar dia; recarregar/logar em outro contexto. | Persistência DB, versões, undo, conflitos e IDs; post-it não vira evidência pedagógica. |
| C05-b | Produzir quatro estados com relógio controlado, além de descanso/cancelado. | Legenda/cor/ícone/texto, critérios de parcial e 100% claros, passado não concluído perdido. |
| C05-c | Operar mouse, toque e teclado em 1440, 768, 390 e 320px. | Capturas reais, nenhuma ação inacessível ou overflow horizontal indevido. |
| C06-a | Editor cria lição com fórmula, figura licenciada, exemplos, referência; revisor publica, aluno estuda, editor revisa e retira. | CRUD e workflow persistidos; versões de tentativas não mudam, sem JSON manual, RBAC/ownership. |
| C06-b | Administrar questão aberta, matriz e recomendação vinculada a cálculo/química. | Campos estruturados; livro externo relevante, lições internas não aparecem na mesma lista. |
| C06-c | Executar gate editorial, contagem por família, distribuição e fontes. | ≥800 questões distintas verificadas e metas do acervo; nenhum conteúdo sem autorização/revisão; cobertura/lacunas exibidas. |
| C07-a | Resolver problema por método correto com erro aritmético final e por método alternativo correto. | Rubrica por etapa, pontuação parcial coerente, evidência por skill e feedback. |
| C07-b | Enviar texto, fórmula, PDF multipágina, foto de caderno legível e ilegível. | Artefato privado, adaptador multimodal HTTP real conectado ao harness local, regiões anotadas; dúvida exige confirmação antes da nota definitiva; erro de leitura não vira erro cognitivo. |
| C07-c | Reavaliar/contestar, testar upload malicioso e acesso de outra conta. | Correção versionada, evidência anterior substituída sem dupla contagem, 403/404, arquivo seguro. |
| C08-a | Redação de teste autoral ENEM e ITA/outra banca com rubrica verificada, via adaptador HTTP local. | Competências/níveis corretos, trechos referenciados, feedback e nota estimada (não oficial). |
| C08-b | Reescrever, fazer exercício de competência fraca, novo tema independente. | Histórico de versões, comparação, evidência separada de treino assistido e transferência. |
| C09-a | Chat pergunta horas reais ontem, lacuna atual, resumo de aula, como navegar. | Tool invocations reais, dados conciliados com API, fontes e links/guia/vídeo real. |
| C09-b | Solicitar mudança de horário e tentar comando fora da matriz ou acesso de outro usuário. | Prévia/diff, confirmação, schema/RBAC/ownership, motor determinístico e registro; recusa ação proibida. |
| C09-c | Errar skill, acertar outra e executar revisão FSRS; reabrir plano. | Repriorização explicável, preserva revisão, respeita agenda, histórico e limites. |
| C10-a | Clone remoto em /tmp/atlas-clean-build, compose, install frozen, migrations, seed, build, unit, integration, E2E, browser. | Todos os comandos reais, CI verde e SHA idêntico; nenhum arquivo local extra necessário. |
| C10-b | DB novo, migrations e seed real duas vezes; backup/restore isolado de registros criados por E2E. | Hashes/contagens/FKs reconciliados, sem duplicata. Nenhum legado obrigatório. |
| C10-c | Conta vazia e conta com ações reais; conferir gráficos com consulta DB/API, excluir/exportar e isolar. | Estado vazio honesto, métricas reconciliadas, sem série fabricada; segurança/privacidade. |
| C10-d | E2E completo cadastro→diagnóstico→planejamento→conteúdo→questão manuscrita→redação→simulado→proficiência→revisão→assistente. | Logs, imagens/vídeo, sem console error/uncaught, sem requests inesperados falhos, axe e layout. |

**Premissa V2.2:** zero legado; não há requisito de importação de dados antigos. C10 exige migrations do schema novo, seed real, clone remoto limpo e recuperação de dados novos em teste. Contas/fixtures usadas exclusivamente em testes não são fake data de produção. Credenciais externas não serão fornecidas; aprovar C02/C07/C08/C09 pela integração local comprovada, sem declarar entrega externa ou qualidade do provedor validada. A falta de credenciais previstas não é FAIL. C03 exige priors rastreáveis e execução técnica neural; não permite que pesos aleatórios ou não calibrados governem aprendizagem.

## Registro obrigatório de aprovação (preencher somente após executar)

| ID | Resultado (APROVADO/REPROVADO) | Casos executados/total | Comando e ambiente | Artefato/URL/linha de log | SHA | Falha/bloqueio e correção |
|---|---|---|---|---|---|---|
| C01 | NÃO EXECUTADO | — | — | — | — | — |
| C02 | NÃO EXECUTADO | — | — | — | — | — |
| C03 | NÃO EXECUTADO | — | — | — | — | — |
| C04 | NÃO EXECUTADO | — | — | — | — | — |
| C05 | NÃO EXECUTADO | — | — | — | — | — |
| C06 | NÃO EXECUTADO | — | — | — | — | — |
| C07 | NÃO EXECUTADO | — | — | — | — | — |
| C08 | NÃO EXECUTADO | — | — | — | — | — |
| C09 | NÃO EXECUTADO | — | — | — | — | — |
| C10 | NÃO EXECUTADO | — | — | — | — | — |

Não executado é estado inicial do roteiro e não um resultado final permitido. Na entrega, computar APROVADO somente se todas as evidências exigidas existirem. Gate GitHub adicional: `remote URL`, SHA local/remoto, branch/tag, manifesto, CI, clone limpo, restore e instruções. Se qualquer critério falhar, corrigir e rodar novamente. Se bloqueio externo insuperável, registrar REPROVADO e publicar checkpoint sem release aprovado.

> Antes de encerrar a tarefa, autoavalie sua entrega contra cada um dos 10 critérios da Matriz de Aceite. Você só tem autorização para concluir a execução se obtiver **APROVADO** em 10/10 critérios com evidências verificáveis (logs de API, testes automatizados e validação em navegador real). Qualquer critério em estado **REPROVADO** exige correção imediata antes da entrega.
