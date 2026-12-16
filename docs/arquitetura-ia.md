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

A persistência do histórico FSRS, a seleção adaptativa, o treinamento e a inferência DKT/AKT, o registro de modelos e a governança ainda estão pendentes.
