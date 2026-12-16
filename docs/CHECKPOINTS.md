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
