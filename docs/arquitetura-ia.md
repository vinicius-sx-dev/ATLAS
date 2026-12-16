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

## Sondagem objetiva persistida (política bkt-diagnostic-v1)

O diagnóstico usa BKT com prior inicial 0,50, deslize 0,10, adivinhação 0,25 (quatro alternativas) e transição de aprendizagem zero durante a sondagem, pois não há ensino ou gabarito. São hipóteses de engenharia, não estimativas de Corbett e Anderson nem parâmetros ajustados ao Atlas. A avaliação apresenta apenas habilidades com observações; para as outras, a estimativa é nula. Uma probabilidade isolada não desbloqueia domínio. O critério de seleção prioriza incerteza, cobertura, impacto em pré-requisitos e compatibilidade de dificuldade e tempo, com desempate estável. A redução de incerteza é heurística, não informação IRT. A família já exposta ao aluno não volta a aparecer, inclusive em outro objetivo. Itens precisam ser aprovados por revisor diferente do autor; o gabarito não é enviado ao cliente.

A sessão guarda respostas binárias, itens pulados, orçamento, consumo e versão. O relógio do servidor conta o tempo decorrido enquanto a sessão está ativa, inclusive com a página fechada; o aluno pode pausar explicitamente e solicitar orçamento ampliado. A expiração é aplicada na operação seguinte. Sem itens elegíveis, encerra e mostra habilidades sem evidência. O motor usa apenas respostas aceitas e compatíveis com o escopo, nunca preenchimento artificial nem rede neural não calibrada.

Limitações: o conjunto de itens objetivos ainda não substitui o blueprint completo de transferência/justificativas abertas; faltam políticas de retificação, sondagens incrementais, ledger unificado com avaliações abertas, calibração empírica, parâmetros por disciplina e integração do diagnóstico ao plano.
