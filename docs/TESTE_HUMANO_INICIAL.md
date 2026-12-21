# Atlas — primeira sessão de uso observado

Teste a compreensão da interface antes de ampliar a publicação do acervo. Não é avaliação do aluno, nem validação de proficiência. Use dados fictícios, sem fotos ou documentos pessoais de participantes.

## Preparação

Requisitos: Node 24.24.0, pnpm 11.25.0, PostgreSQL 17 local com permissão de criar bancos.

```sh
git checkout feat/atlas-mvp-rebuild
pnpm install --frozen-lockfile
ATLAS_DEMO_ADMIN_URL=postgresql://usuario:senha@127.0.0.1:5432/postgres pnpm demo
```

Substitua as credenciais pelas do seu PostgreSQL de teste (não as publique). No PowerShell, defina a variável com `$env:ATLAS_DEMO_ADMIN_URL = 'postgresql://usuario:senha@127.0.0.1:5432/postgres'` antes de executar `pnpm demo`.

Abra http://127.0.0.1:4174 e use o e-mail e a senha temporária impressos no terminal. O ambiente escuta somente em loopback: execute no computador do participante ou em um computador de teste presencial. Encerre com Ctrl+C; o banco criado pelo script é descartável. Reinicie para cada participante, garantindo o mesmo ponto de partida.

O acervo local é exclusivamente de demonstração, com uma habilidade, diagnóstico, lição, prática, simulado e cartão. Não demonstra a cobertura real de vestibulares, proficiência, retenção, entrega de e-mails ou serviços externos. Esses fluxos exigem ambiente e conteúdo próprios; não contorne os bloqueios pedagógicos para simular um aceite.

## Observação

Comece com 3 a 5 participantes, distribuídos entre desktop e celular. Reserve 25–35 minutos por pessoa. Peça para pensar em voz alta, sem ensinar onde clicar e sem interromper erros recuperáveis. Para uma rodada em celular real, prepare ambiente de homologação separado com TLS e contas fictícias; o servidor local não é compartilhável pela rede.

| Tarefa a propor | Evidência de sucesso |
| --- | --- |
| Entrar e descobrir o que precisa estudar | Encontra calendário e trilha sem ajuda. |
| Criar um lembrete, trocar sua cor, editar, mover e remover | As operações persistem após recarregar. |
| Ver objetivo atual e iniciar diagnóstico; responder, pausar, recarregar e retomar | O objetivo não muda; resposta e tempo permanecem coerentes; pergunta está visível. |
| Consultar mapa de habilidades e abrir planejamento | Entende o que foi e não foi avaliado; seleciona o objetivo correto. |
| Encontrar a lição, estudar, concluir e comentar | Localiza a leitura e o comentário; entende como a conclusão afeta os pontos. |
| Iniciar prática e responder questões | A questão recebe foco; consegue explicar o resultado e o feedback. |
| Abrir simulado, selecionar alternativa, recarregar e entregar | Alternativas persistem e resultado aparece. |
| Configurar apelido, escolher um mascote e personalizá-lo | Prévia e perfil coincidem após recarregar. |
| Encontrar o Top 30, optar por aparecer e voltar à privacidade inicial | Identidade aparece apenas de acordo com as escolhas; sem dados privados. |
| Usar somente teclado, zoom de 200% e tela estreita | Ações alcançáveis, foco reconhecível e sem perda de conteúdo. |

Não force tarefas de aprovação de módulo, proficiência ou duas semanas de consistência nesta demonstração limitada.

## Registro e decisão

Registre para cada tarefa: concluída sem ajuda / com ajuda / bloqueada; tempo aproximado; onde clicou primeiro; erro observado; recuperação; dispositivo e largura; versão/commit; resultado esperado e observado. Não registre senhas, dados pessoais ou imagens sem consentimento.

Ao final, pergunte: O que fazer em seguida estava claro? Onde ficou inseguro? A identidade visual parece acolhedora ou cansativa? O que mudaria? Conseguiu distinguir elementos clicáveis, estados e mensagens?

Priorize bloqueios, perda de dados e exposição indevida; depois erros recuperáveis; por último preferências visuais. Meta proposta para a rodada seguinte: zero bloqueio/perda de dados; ao menos 80% das tarefas essenciais concluídas sem ajuda; nenhuma informação privada divulgada sem escolha. Repita com participantes diferentes após correções.

Os testes automatizados confirmam comportamento sob condições controladas. Não substituem observação humana, avaliação didática independente ou validação de todo o acervo.
