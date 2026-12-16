# Exportação e exclusão de conta de aluno

A página /privacidade exige sessão de aluno verificada. A API de exportação entrega arquivo NDJSON com manifesto, registros por seção e marcador final `{"complete":true}`. Ausência do marcador indica exportação interrompida. A leitura usa snapshot PostgreSQL consistente e cursor com lotes limitados; anexos privados são incluídos em base64 e têm SHA-256 original. Guarde o arquivo em ambiente privado.

O endpoint não aceita ID de titular fornecido pelo cliente. A lista de tabelas é explícita, não inclui senhas, digests de tokens, payloads de e-mail nem ID de avaliador humano. A exportação é limitada por conta e IP. A recuperação de conta e os serviços de IA não são chamados nessa operação.

A exclusão exige sessão ativa, autenticação pela senha atual, confirmação textual EXCLUIR, origem legítima e limite de tentativas. Em uma transação, remove a conta de aluno e registros dependentes pelo FK, incluindo tokens, sessões, notas, objetivos, calendário, respostas, anexos, redações e conversas. Não altera material publicado nem dados de outros alunos. Contas editoriais exigem tratamento administrativo para preservar responsabilidade editorial.

A exclusão trata o banco ativo, não mensagens já enviadas, arquivos baixados, cópias criptografadas anteriores ou retenção de provedores externos. Antes de operar produção é necessário definir prazo de retenção, política de expurgo de backups, tratamento de eventual restauração e procedimentos de privacidade para contas editoriais e provedores. Não é declaração de conformidade jurídica integral.

Validação: `tests/browser/exercise.browser.ts` efetua download real em Chromium mobile, confere registros e anexos persistidos de um aluno, rejeita exportação editorial, origem alheia e senha errada, exclui a conta e confirma invalidação da sessão e remoção de artefatos/tentativas no PostgreSQL, enquanto o segundo aluno e seus registros continuam ativos.
