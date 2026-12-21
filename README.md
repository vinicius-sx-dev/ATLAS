# Atlas MVP

Reconstrução V2.2 do zero. **Em desenvolvimento; release ainda não aprovada.**

[Ordem de leitura](docs/especificacao/LEIA_PRIMEIRO.md) · [Matriz V2.2](docs/especificacao/MATRIZ_ACEITE.md) · [Checkpoints](docs/CHECKPOINTS.md) · [Arquitetura de IA](docs/arquitetura-ia.md) · [Recuperação](docs/recuperacao.md)

## Execução local

Requisitos: Node 24.24.0, pnpm 11.25.0, PostgreSQL 17, ferramentas Poppler para anexos PDF. Copie `.env.example` para `.env`, preencha os valores locais, inclusive URL do banco vazio e chave de e-mail aleatória (32 bytes hexadecimais). Não use dados ou credenciais de produção para desenvolvimento.

```sh
pnpm install --frozen-lockfile
node --env-file=.env packages/db/migrate.ts
node --env-file=.env apps/api/main.ts
# Em outro terminal:
node --env-file=.env apps/worker/main.ts
```

Para carregar os rascunhos curriculares reais iniciais, consulte [acervo inicial](docs/acervo-inicial.md). O seed não publica automaticamente e exige autor editorial verificado.

O login e serviços educacionais estão disponíveis no endereço configurado por `APP_PUBLIC_URL`. As APIs de registro e verificação utilizam SMTP real; para desenvolvimento, configure um servidor SMTP de captura local. IA e visão permanecem desativadas até configuração explícita do adaptador via ambiente. Os testes incluem harnesses locais, sem dependência de provedores pagos.

## Compose

Com Docker Engine e Compose v2, preencha `.env`, gere uma senha para `POSTGRES_PASSWORD` e configure `DATABASE_URL` com o mesmo segredo e host `postgres` na porta 5432. O banco criado é `atlas`, usuário `atlas`. Se o SMTP de captura roda no host Docker, configure `SMTP_HOST=host.docker.internal` e permita acesso da rede do contêiner, sem expor o SMTP à rede pública.

```sh
docker compose build migrate
docker compose up -d --no-build
docker compose ps
docker compose logs migrate
curl --fail http://localhost:3000/health
```

O endpoint de prontidão confirma conexão ao banco. Migrations precisam finalizar antes de iniciar API e worker. O PostgreSQL fica na rede interna do Compose; a API publica apenas em loopback. Não use esta composição de desenvolvimento como configuração final de produção: TLS público, política de segredos, observabilidade, retenção, backups privados e controles operacionais são responsabilidade do operador. Nunca use `docker compose down -v` para parar uma base que precisa ser preservada.

## Testes

```sh
pnpm check
pnpm test
# Em ambiente descartável com banco novo migrado:
ATLAS_TEST_DATABASE_URL="$DATABASE_URL" pnpm test
pnpm exec playwright-core install chromium --only-shell
ATLAS_TEST_DATABASE_URL="$DATABASE_URL" pnpm test:browser
```

Para explorar a interface com um banco isolado, use `pnpm demo` com um PostgreSQL local. O [roteiro da interface](docs/ROTEIRO_INTERFACE_PARTICIPACAO.md) mostra como iniciar a demonstração e descreve os critérios de verificação e as regras de pontuação. Para o piloto presencial, consulte o [roteiro de teste humano inicial](docs/TESTE_HUMANO_INICIAL.md).

Para validar Poppler, use `ATLAS_TEST_POPPLER=1`. Para validar a recuperação em dois bancos descartáveis, consulte a documentação de recuperação. DKT e AKT têm dependências Python fixadas em `apps/knowledge-model/requirements.lock`; instale com o índice PyTorch CPU e execute `python -m unittest -v` no diretório do modelo. Testes de engenharia não demonstram calibração pedagógica.

### Web Push (opcional)

Para habilitar, gere um par VAPID local com
`pnpm --filter @atlas/worker exec web-push generate-vapid-keys`
e configure as quatro variáveis WEB_PUSH_* de .env.example (subject é um e-mail de contato no formato mailto:). Mantenha a chave privada somente no worker; trocar a chave requer reinscrição. Em HTTPS (ou localhost), o aluno concede permissão e inscreve explicitamente o navegador em /avisos. Até dez dispositivos por conta; revogação individual ou global. O worker envia apenas aviso genérico de revisão opcional, sem dados pessoais no conteúdo da notificação. A inscrição é restrita aos provedores Web Push conhecidos e o transporte exige TLS válido. Respostas 404/410 removem inscrições expiradas; entregas transitórias são reprogramadas. Aceite do provedor não comprova visualização da notificação. O harness local valida protocolo TLS/VAPID/AES128GCM real; CDP Chromium injeta evento de teste no service worker sem depender de provedor externo. Nenhuma entrega por push externo é alegada.

### Auditoria do acervo

`pnpm --filter @atlas/db content:coverage` lê o catálogo real em transação somente leitura e emite JSON com metas, contagens distintas por família/enunciado, duplicatas exatas, potenciais variações numéricas, pools por skill e matrizes publicadas. `pnpm --filter @atlas/db content:validate` retorna código não zero enquanto existirem lacunas ou revisão independente pendente. O painel editorial mostra a mesma auditoria. Métricas sem proveniência/classificação necessárias são nulas (“Não verificável”), não zero inventado. A deduplicação exata e a detecção de variantes numéricas não substituem avaliação de significado, profundidade, licença e revisão humana independente.

### Primeiro lote didático autoral (rascunhos)

Após `seed:curriculum`, configure ATLAS_SEED_AUTHOR_EMAIL com um editor real e verificado e execute `pnpm --filter @atlas/db seed:content`. O lote inicial inclui três lições de matemática (proporcionalidade, função afim e estatística descritiva) e nove questões abertas originais com rubricas de 100 pontos, vinculadas a ENEM-MT-16, ENEM-MT-19 e ENEM-MT-27. Referências conceituais: OpenStax Elementary Algebra 2e §8.9, College Algebra 2e §4.2 e Introductory Statistics 2e revisão do cap. 2, verificadas em 16/12/2026. Imagens são somente links para a fonte, não arquivos redistribuídos. O importador usa identificadores determinísticos, não sobrescreve versões ou retira correções editoriais, e não publica. A revisão deve verificar também a adequação das habilidades à matriz, não apenas a matemática. Este pequeno lote não satisfaz o mínimo de 100 lições/800 questões.

Para os lotes editoriais adicionais, execute `pnpm --filter @atlas/db seed:flashcards` e `pnpm --filter @atlas/db seed:objectives` com o mesmo autor verificado. As 76 questões objetivas iniciais incluem solução comentada (ver [banco objetivo](docs/banco-objetivo.md)); o seed de conteúdo inclui também seis questões discursivas reservadas à avaliação independente (ver [gate discursivo](docs/raciocinio-independente.md)). Nenhum desses comandos publica conteúdo.

O acervo editorial expandido inclui 30 referências bibliográficas, 10 vídeos,
10 leituras e 20 diagramas candidatos (18 autorais e 2 por link licenciado).
Os diagramas originais podem ser regenerados com
`python3 docs/diagramas/gerar.py`; o manifesto registra SHA-256. O seed não
publica automaticamente. `pnpm --filter @atlas/db seed:historical` cria
três registros candidatos de cadernos e gabaritos oficiais ITA, somente por
link — não equivale a autorização de reprodução. Após importar, conferir
proveniência, conteúdo e versões no CMS, com revisor verdadeiro e distinto
do autor. O gate não aprova um acervo incompleto.
