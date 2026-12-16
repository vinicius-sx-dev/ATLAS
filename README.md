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

Para validar Poppler, use `ATLAS_TEST_POPPLER=1`. Para validar a recuperação em dois bancos descartáveis, consulte a documentação de recuperação. DKT e AKT têm dependências Python fixadas em `apps/knowledge-model/requirements.lock`; instale com o índice PyTorch CPU e execute `python -m unittest -v` no diretório do modelo. Testes de engenharia não demonstram calibração pedagógica.
