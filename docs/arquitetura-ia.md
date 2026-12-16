# Arquitetura de IA — checkpoint

O módulo BKT implementa uma habilidade, com estado latente binário e uma transição de aprendizagem após cada observação. A probabilidade anterior vem da estimativa da habilidade ou de um prior explícito. A observação usa as probabilidades de acerto casual e deslize. A atualização por Bayes precede a transição de aprendizagem. A função recebe uma observação binária elegível. A filtragem de eventos, a persistência e o reprocessamento devem ser integrados antes de usar o cálculo em decisões.

A implementação segue a formulação de Corbett e Anderson (1994), *Knowledge tracing: Modeling the acquisition of procedural knowledge*, DOI 10.1007/BF01099821. As constantes dos testes são entradas escolhidas para verificar a aritmética e os limites. Os parâmetros operacionais precisam de proveniência por grupo de habilidades. São necessários dados para estimar parâmetros, avaliar transferibilidade e medir calibração.

A seleção adaptativa, o FSRS, o treinamento e a inferência DKT/AKT, o registro de modelos e a governança ainda estão pendentes.
