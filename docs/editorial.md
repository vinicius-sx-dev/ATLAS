# Operação editorial

Com o PostgreSQL migrado, o operador pode provisionar perfis iniciais por `pnpm --filter @atlas/api provision:staff`. Defina `DATABASE_URL`, `ATLAS_STAFF_EMAIL`, `ATLAS_STAFF_PASSWORD` e `ATLAS_STAFF_ROLE` no ambiente do processo. A função aceita editor, reviewer ou admin. A verificação do titular da conta interna é responsabilidade do operador. O comando recusa e-mails existentes e preserva seus perfis e credenciais.

Use perfis diferentes para autoria e revisão. O editor cria um material vinculado a uma habilidade existente e fornece os blocos estruturados da lição, questão ou obra externa. A revisão ocorre em `/editorial`. A publicação só pode ser aprovada por um revisor ou administrador diferente do autor e do proprietário do registro. Crie uma nova revisão para modificar um material publicado. A edição pendente preserva a revisão em circulação até a nova publicação. A retirada preserva o histórico e impede a consulta pública do material.

Em `/materiais`, a área autenticada distingue lições internas, questões abertas e obras externas. Rubricas detalhadas ficam restritas aos perfis editoriais. Os formulários registram URL e crédito/licença das fontes. A figura atualmente é aberta na fonte pelo leitor. O editor e o revisor devem conferir a autorização de uso.

A seção de cobertura consulta apenas revisões publicadas de registros ativos e mostra totais, famílias, fontes registradas e distribuição por disciplina. Os dados do teste de navegador ficam no banco isolado e são excluídos no encerramento. A operação de matrizes pelo CMS e o acervo editorial de lançamento ainda estão pendentes.
