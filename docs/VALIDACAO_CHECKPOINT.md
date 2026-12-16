# Atlas V2.2 — validação do checkpoint inicial

Entrega incompleta. A fase F0 foi iniciada. O checkpoint documental foi publicado na branch privada `feat/atlas-mvp-rebuild`, commit `51f02a6b6f7806e21e9adf27961b33f25784f39e`. A árvore remota foi confirmada pela comparação da branch com o commit inicial de `main`.

## Evidências executadas

- `sha256sum -c MANIFESTO_SHA256.txt` confirmou os oito arquivos listados no manifesto do pacote.
- A API do GitHub confirmou a permissão de escrita, a atualização da referência e um commit novo na branch de reconstrução.
- O clone com o certificado do ambiente, a partir do remoto autorizado e com prompts desativados, falhou antes do checkout. Saída: `fatal: could not read Username for 'https://github.com': terminal prompts disabled`. O acesso pelo conector permite publicar pelo GitHub, mas não fornece autenticação para o comando Git local. O clone obrigatório em `/tmp/atlas-clean-build` continua pendente.

## Matriz de aceite V2.2

| Critério | Resultado | Casos de aceite executados | Evidência pendente |
|---|---|---|---|
| C01 — currículo e seed | REPROVADO | 0/3 | Seed, fontes, regras no banco e rejeições da API |
| C02 — SMTP e agendamento | REPROVADO | 0/3 | SMTP local, tokens, worker e notificações |
| C03 — knowledge tracing | REPROVADO | 0/3 | BKT, DKT/AKT, FSRS, diagnóstico e avaliação técnica |
| C04 — proficiência | REPROVADO | 0/3 | Grafo, provas, remediação e manutenção |
| C05 — calendário | REPROVADO | 0/3 | Persistência, estados e interação em navegador |
| C06 — CMS e curadoria | REPROVADO | 0/3 | Fluxo editorial, CRUD e acervo revisado |
| C07 — avaliação multimodal | REPROVADO | 0/3 | Rubricas, ingestão, confirmação e isolamento |
| C08 — redação | REPROVADO | 0/2 | Rubricas por banca, anotações e reescrita |
| C09 — assistente e replanejamento | REPROVADO | 0/3 | Ferramentas, autorização e plano determinístico |
| C10 — reprodutibilidade | REPROVADO | 0/4 | Clone, instalação, backup/restore, testes e navegador |

A implementação funcional está pendente. Os resultados acima decorrem da ausência de execução dos casos de aceite, conforme a matriz. O ZIP é um checkpoint documental.
