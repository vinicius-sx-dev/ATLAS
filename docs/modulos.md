# Módulos curriculares versionados

A matriz editorial pode atribuir um rótulo de módulo às habilidades. A identidade do
grupo é disciplina + rótulo; habilidades sem rótulo preservam a granularidade
anterior. O contrato do grafo é validado na publicação: um DAG de habilidades
pode gerar um ciclo quando contraído em módulos, operação explicitamente rejeitada.
As dependências e os rótulos integram a versão imutável publicada.

A trilha apresenta os módulos e a progressão por habilidade, com ordem topológica.
Um módulo dependente só se abre quando todas as habilidades selecionadas dos
módulos dos quais depende tiverem alcançado maestria pelos critérios individuais.
O planejador considera os mesmos bloqueios, não inventando proficiência. Não há
uma prova combinada adicional de módulo: o estado deriva dos checks inéditos
individuais. A semântica de retenção e da manutenção continua separada.

Os agrupamentos propostos das matrizes iniciais são editoriais do Atlas, não
divisões oficiais declaradas do INEP/ITA. Permanecem rascunhos sujeitos à revisão.
Matrizes pré-existentes não são alteradas automaticamente; a nova organização
requer nova versão por fluxo editorial.

Testes: currículo unitário (contração e ciclos), modules.test.ts (PostgreSQL,
publicação, imutabilidade, dois checks reais em habilidades distintas e desbloqueio
apenas após ambos), learning.browser.ts (estados e título de grupo), seed-curriculum,
editorial, planner e exams (regressão).
