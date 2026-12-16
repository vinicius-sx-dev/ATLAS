# Recuperação PostgreSQL

O GitHub não armazena dados pessoais. Os anexos privados ficam no PostgreSQL e são capturados pelo dump, assim como os eventos, versões e migrations. Use cliente PostgreSQL 17 compatível com o servidor. A rotina não envia arquivos para nenhum serviço externo.

## Operação

- Configure `DATABASE_URL` com URL PostgreSQL do banco de origem. Crie `ATLAS_BACKUP_KEY` com 32 bytes aleatórios em hexadecimal e guarde-a em um gerenciador privado separado, com acesso restrito.
- Gere o arquivo em volume privado: `pnpm --filter @atlas/db backup /caminho/privado/atlas-2026-12-16.enc`. O comando retorna tamanho e SHA-256. Não sobrescreve um arquivo existente.
- Confirme autenticidade e estrutura do arquivo: `pnpm --filter @atlas/db restore /caminho/privado/atlas-2026-12-16.enc --dry-run`.
- Configure `ATLAS_RESTORE_DATABASE_URL` para um banco novo e isolado, previamente criado. Execute `pnpm --filter @atlas/db restore /caminho/privado/atlas-2026-12-16.enc`. A rotina exige banco vazio e usa restauração transacional; não usa `--clean`, não substitui o banco ativo e não restaura roles/grants.
- Reconcilie contagens, hashes de anexos, migrations, permissões e amostras de operações autenticadas; só então planeje troca de conexão em janela controlada, após autorização.

Aceitam-se URLs PostgreSQL explícitas com usuário, host, base, porta opcional e parâmetros TLS/timeout documentados pelo cliente. Não se imprimem URLs, chaves ou stderr de ferramentas de dump. A mesma política TLS precisa ser configurada no ambiente de aplicação e no cliente PostgreSQL.

## Formato e segurança

Formato ATLASDB1: identificador, nonce aleatório de 12 bytes, arquivo custom do pg_dump criptografado em streaming por AES-256-GCM e tag de autenticação de 16 bytes. O cabeçalho é associado à autenticação. A descriptografia é inteiramente autenticada antes de invocar pg_restore. O arquivo temporário de restore tem permissões restritas e é removido ao encerrar. Utilize volume temporário privado e criptografado também na máquina de restore (isso é especialmente importante em SSDs, backups, memória virtual ou encerramento abrupto). A chave não está no arquivo. Proteja o histórico de chaves e teste a recuperação regularmente. Rotação requer guardar as chaves de arquivos ainda retidos.

## Validação

`ATLAS_BACKUP_TEST_DATABASE_URL` deve apontar a uma instância descartável com permissão de criar dois bancos. `node --test packages/db/backup.test.ts` usa dados exclusivamente de engenharia, verifica arquivo autenticado, recusa adulteração e chave errada, recupera um artefato, reconcilia identidade e ledger de migrations, verifica replay e recusa restaurar sobre banco preenchido.

A automação de retenção, armazenamento externo privado e agendamento operacional dependem do destino autorizado pelo operador. Não há declaração de RPO/RTO de produção; o teste mede tempo local do fixture, não tempo de recuperação de uma base real.
