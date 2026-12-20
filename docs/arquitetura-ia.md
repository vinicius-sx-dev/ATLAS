# Arquitetura de IA — checkpoint

O módulo BKT implementa uma habilidade, com estado latente binário e uma transição de aprendizagem após cada observação. A probabilidade anterior vem da estimativa da habilidade ou de um prior explícito. A observação usa as probabilidades de acerto casual e deslize. A atualização por Bayes precede a transição de aprendizagem. A função recebe uma observação binária elegível. A filtragem de eventos, a persistência e o reprocessamento devem ser integrados antes de usar o cálculo em decisões.

A implementação segue a formulação de Corbett e Anderson (1994), *Knowledge tracing: Modeling the acquisition of procedural knowledge*, DOI 10.1007/BF01099821. As constantes dos testes são entradas escolhidas para verificar a aritmética e os limites. Os parâmetros operacionais precisam de proveniência por grupo de habilidades. São necessários dados para estimar parâmetros, avaliar transferibilidade e medir calibração.

## FSRS

A política inicial `fsrs6-ts5.4.2-atlas1` usa a implementação MIT `ts-fsrs@5.4.2`, fixada no lockfile com integridade do pacote. O vetor `default_w` da distribuição tem 21 parâmetros.

```text
0.212 1.2931 2.3065 8.2956 6.4133 0.8334 3.0194 0.001 1.8722 0.1666 0.796
1.4835 0.0614 0.2629 1.6483 0.6014 1.8729 0.5425 0.0912 0.0658 0.1542
```

A retenção padrão é 0,90, configurável entre 0,70 e 0,97 na função. O intervalo máximo é de 36.500 dias. A política inicial desabilita perturbações aleatórias e etapas curtas para obter reprocessamento determinístico com o mesmo histórico. O vetor público será usado como prior de memória por item. A validação técnica atual cobre vetores de referência e reprocessamento. A transferibilidade para o acervo Atlas e a calibração por aluno ainda não foram avaliadas. A equipe Atlas é responsável pela política, pelo versionamento e por futuras substituições. Estabilidade e dificuldade de memória são dados separados do domínio curricular.

Fonte: [Implementação e releases do ts-fsrs](https://github.com/open-spaced-repetition/ts-fsrs/releases).

## DKT e AKT

O DKT codifica cada par habilidade–resultado e usa uma LSTM unidirecional. A perda binária seleciona a previsão da próxima habilidade usando somente as interações anteriores. Sequências vazias retornam estado não avaliado. O AKT inclui codificação contextual de questões e respostas, dificuldade por item e decaimento de atenção por distância contextual. A recuperação usa máscara estritamente causal para impedir que a resposta corrente participe da própria previsão. A implementação AKT deste checkpoint usa uma camada por estágio e uma regularização quadrática da dificuldade por item. A equipe Atlas deverá registrar o esquema de features e a configuração exata de cada treinamento.

Os testes CPU executam otimização em dados sintéticos de engenharia e verificam que a alteração de respostas futuras ou correntes não vaza para previsões anteriores. O código PyTorch ainda está isolado dos fluxos do aluno. Sem corpus autorizado e validação empírica, a eficácia, a calibração e a transferibilidade seguem indeterminadas.

Referências: [Piech et al., Deep Knowledge Tracing, NeurIPS 2015](https://proceedings.neurips.cc/paper_files/paper/2015/hash/bac9162b47c56fc8a4d2a519803d51b3-Abstract.html) e [Ghosh, Heffernan e Lan, Context-Aware Attentive Knowledge Tracing, 2020](https://arxiv.org/abs/2007.12324).

As revisões FSRS têm trilha persistida por aluno, cartão e chave idempotente. A seleção adaptativa, o pipeline de dados, a avaliação fora da amostra, o registro e a governança de modelos estão pendentes.

## Sondagem objetiva persistida (políticas bkt-diagnostic-v1 e v2)

O diagnóstico usa BKT com prior inicial 0,50, deslize 0,10, adivinhação 0,25 (quatro alternativas) e transição de aprendizagem zero durante a sondagem, pois não há ensino ou gabarito. São hipóteses de engenharia, não estimativas de Corbett e Anderson nem parâmetros ajustados ao Atlas. A avaliação apresenta apenas habilidades com observações; para as outras, a estimativa é nula. Uma probabilidade isolada não desbloqueia domínio. O critério de seleção prioriza incerteza, cobertura, impacto em pré-requisitos e compatibilidade de dificuldade e tempo, com desempate estável. A política v1 usava a variância normalizada como aproximação de incerteza. A v2 calcula o ganho esperado de informação de Shannon em bits: H(p) − P(acerto) H(p|acerto) − P(erro) H(p|erro), com P(acerto)=p(1−slip)+(1−p)guess. Combina essa informação (peso 0,30), cobertura de skill desconhecida (0,25), impacto curricular (0,15), adequação à dificuldade editorial (0,15), poucas observações por skill (0,10) e equilíbrio por disciplina (0,05), divididos pelo tempo previsto em minutos (piso 0,5). Os pesos de seleção são parâmetros transparentes de engenharia; não são IRT, nem aprendizagem de pesos. A versão da seleção é persistida por sessão e a v1 continua disponível para sessões preexistentes. A família já exposta ao aluno não volta a aparecer, inclusive em outro objetivo. Itens precisam ser aprovados por revisor diferente do autor; o gabarito não é enviado ao cliente.

A sessão guarda respostas binárias, itens pulados, orçamento, consumo e versão. O relógio do servidor conta o tempo decorrido enquanto a sessão está ativa, inclusive com a página fechada; o aluno pode pausar explicitamente e solicitar orçamento ampliado. A expiração é aplicada na operação seguinte. Sem itens elegíveis, encerra e mostra habilidades sem evidência. O motor usa apenas respostas aceitas e compatíveis com o escopo, nunca preenchimento artificial nem rede neural não calibrada.

Limitações: o conjunto de itens objetivos ainda não substitui o blueprint completo de transferência/justificativas abertas; ainda faltam sondagens incrementais, justificativas abertas integradas ao diagnóstico, calibração empírica e parâmetros por disciplina. Retificação, ledger e planejamento observacional foram implementados nas etapas subsequentes deste documento.

## Experimento offline, comparação e registro de candidatos

`apps/knowledge-model/pipeline.py` recebe um corpus JSON com proveniência, direitos de uso, indicador booleano de dados sintéticos e observações pseudonimizadas. Cada observação contém somente learner, skill, item, at (segundos UTC) e correct (0/1). Não deve conter nomes, e-mails, texto da resposta ou avaliações automáticas de redação. A extração opcional e autorizada do ledger Atlas é descrita abaixo. O uso de dados públicos requer verificação da licença e adequação ao domínio.

Exemplo de comando (arquivo e diretório privados, fora do Git):
```sh
cd apps/knowledge-model
python pipeline.py /caminho/privado/corpus.json /caminho/privado/experimento-dkt \
  --model dkt --validation-start 1704067200 --test-start 1735689600 --epochs 3
```

Os cortes são explícitos e os alunos disjuntos: uma sequência que cruza uma fronteira é excluída, não repartida entre treino e avaliação. A ordem temporal dentro do aluno é validada; a primeira resposta não é alvo. O vocabulário é construído exclusivamente no treino. Habilidades/itens não vistos causam truncamento da sequência no primeiro desconhecido, com contagem de alvos omitidos para não esconder limitações de cobertura. DKT e AKT são comparados ao BKT com os mesmos alvos e contexto elegível. São reportados log loss, Brier, ECE em dez faixas e curva de confiabilidade tabular, sem imputação de rótulos. O treino CPU usa seed 21, Adam, LR 0,001 e clipping de gradiente 5, pesos e hiperparâmetros da arquitetura implementada. Não é tuning automático; o conjunto de teste não deve orientar escolhas de modelo.

Cada experimento cria um diretório novo com pesos, manifesto com SHA-256 do corpus, do código e dos pesos, configuração, vocabulário, contagens, perdas e métricas. O carregamento offline verifica hash e usa `weights_only=True`. Não há endpoint para carregar pesos arbitrários. A promoção está deliberadamente bloqueada para experimentos sintéticos, e para dados reais exige avaliação científica independente, calibração, análise de cobertura e vieses, política de thresholds aprovada e registro de autorização. Nenhuma rede é usada para decisões do aluno; manter BKT é o fallback vigente. O registro de candidatos e rollback offline são descritos abaixo. Nenhum resultado de eficácia Atlas é alegado.


## Ledger e perfil observacional (migração 0020)

As fontes são respostas diagnósticas, respostas objetivas da trilha, versões de avaliação formativa aberta/redação e revisões FSRS. Triggers deferidos integram as observações na mesma transação de origem. A chave (aluno, tipo, identificador, versão) impede duplicações; a projeção atual mantém apenas a última versão da avaliação formativa. O histórico não é sobrescrito; a exclusão do aluno remove seus eventos por cascata. O backfill copia exclusivamente dados persistidos. FSRS tem rating próprio, nunca convertido em acerto objetivo. A nota formativa global por habilidade não representa domínio nem substitui evidência granular por critério.

O perfil por objetivo apresenta contagens persistidas e estima BKT somente para observações binárias objetivas e famílias distintas, em ordem temporal; as demais habilidades mantêm estado Não avaliado. O mesmo prior conservador do diagnóstico é utilizado, sem transição de aprendizagem inferida, sem ajuste empírico e sem efeito sobre os gates de proficiência. É uma projeção observacional, não certificação nem previsão validada do desempenho. Repetições de família não aumentam a força da evidência. O perfil jamais mistura as escalas de memória e pontuação formativa. A retificação de respostas objetivas permanece pendente.

## Telemetria consentida e governança offline (0021)

O aluno pode ativar ou retirar uma preferência de pesquisa em /privacidade, sem alteração de sua trilha. A preferência sozinha não autoriza exportação. O operador registra uma autorização adicional verificada, inclusive a do responsável quando aplicável, com referência não identificável e prazo, por `pnpm --filter @atlas/db research:authorize`. O comando pressupõe uma política de pesquisa aprovada de forma independente; não valida documentação externa nem substitui avaliação ética. O banco não armazena documentos de identidade. Revogação remove a autorização ativa; reativação exige nova verificação externa.

`pnpm --filter @atlas/db research:export` exige as variáveis documentadas em .env.example, escreve uma única vez um JSON 0600 em local privado, sem enviar dados a terceiros. O snapshot inclui somente observações binárias inéditas posteriores às duas permissões e anteriores ao instante da exportação; exclusões, expirações e revogações impedem novas extrações. Learner/skill/item são HMAC SHA-256 com domínios separados; item identifica família, não a resposta individual. Eventos com ordenação ambígua ao segundo são descartados com contagem de alunos omitidos. Não há notas de IA, fotos, resposta textual, nomes, e-mails ou IDs brutos. Pseudonimização não equivale a anonimização; mantenha chave, corpus, pesos e registro em armazenamento restrito fora do repositório. A retirada de consentimento não desfaz treino passado: operador deve suspender experimentos afetados, rastrear a autorização do corpus, eliminar ou reconstruir artefatos conforme política vigente. Nenhum corpus Atlas real foi exportado ou treinado neste trabalho.

`registry.py` registra manifestos por SHA-256 e verifica integridade de pesos a cada uso. O diretório do registro deve ser privado; as atestações são arquivos controlados pelo operador, não prova criptográfica de identidade. A ativação **somente em shadow offline** exige dados não sintéticos, revisão independente (revisor diferente do responsável pelo corpus), autorização, revisão de vieses/calibração e limiares explícitos. O piso de engenharia conservador exige 100 alunos por coorte, ECE até 0,10 e perdas/coverage não piores que a política de comparação declarada; não é limiar cientificamente calibrado para Atlas. O revisor pode impor critérios mais rigorosos. A ativação grava hash da revisão e histórico; rollback retira o candidato e registra motivo. Não há promoção automática para decisões educacionais.

Comandos, em `apps/knowledge-model`:
```bash
python registry.py /caminho/privado/registry register /caminho/privado/experimento-dkt
python registry.py /caminho/privado/registry activate-shadow SHA_MANIFESTO /caminho/privado/revisao.json
python registry.py /caminho/privado/registry rollback "Motivo documentado"
```

Teste sintético verifica registro idempotente, rejeição de promoção, adulteração de manifesto e registro de fallback. Não demonstra aprovação de modelo real nem calibração de eficácia. O serviço API usa BKT/FSRS e gates explícitos independentemente do estado do registro.

### Retificação de observação objetiva (migração 0023)

A API autenticada `POST /api/v1/editorial/evidence-correction` aceita formulário
`event` (UUID opaco da versão corrente da evidência, não o ID sequencial interno), `request` (UUID
idempotente), `score` (0, 1 ou `void`) e `reason` (justificativa independente,
20–2000 caracteres). Apenas revisor/administrador verificado pode retificar;
não há busca pública por identificador. O aluno obtém identificadores das suas
próprias observações no perfil, ou em `GET /api/v1/evidence?goal=...` (campo
`objectiveEvents`) e pode fornecê-los ao responsável pela revisão. A
transação serializa as mudanças pela identidade do aluno, recusa versões
obsoletas, mantém a resposta original e acrescenta a nova versão ao ledger
com auditoria da autoria e justificativa. Repetir a mesma chave com o mesmo
payload não gera observação adicional; reutilizá-la com conteúdo diferente
gera conflito. A exclusão do aluno remove também sua trilha de correções.

BKT, diagnóstico, planejamento e exportação de pesquisa usam a observação
corrente, mantendo o instante do evento original; a invalidação não é erro
cognitivo. Não se alteram retroativamente notas ou certificados já emitidos:
essa retificação corrige a projeção observacional, não é uma retificação
administrativa da prova. A análise de impacto de certificados exige fluxo
administrativo específico. O teste PostgreSQL de engenharia demonstra
correção, invalidação, replay, autorização e ausência de dupla contagem;
não é evidência de calibração ou revisão pedagógica de produção.
