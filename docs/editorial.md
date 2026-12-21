# Operação editorial

Com o PostgreSQL migrado, o operador pode provisionar perfis iniciais por `pnpm --filter @atlas/api provision:staff`. Defina `DATABASE_URL`, `ATLAS_STAFF_EMAIL`, `ATLAS_STAFF_PASSWORD` e `ATLAS_STAFF_ROLE` no ambiente do processo. A função aceita editor, reviewer ou admin. A verificação do titular da conta interna é responsabilidade do operador. O comando recusa e-mails existentes e preserva seus perfis e credenciais.

Use perfis diferentes para autoria e revisão. O editor cria um material vinculado a uma habilidade existente e fornece os blocos estruturados da lição, questão ou obra externa. A revisão ocorre em `/editorial`. A publicação só pode ser aprovada por um revisor ou administrador diferente do autor e do proprietário do registro. Crie uma nova revisão para modificar um material publicado. A edição pendente preserva a revisão em circulação até a nova publicação. A retirada preserva o histórico e impede a consulta pública do material.

Em `/materiais`, a área autenticada distingue lições internas, questões abertas e obras externas. Rubricas detalhadas ficam restritas aos perfis editoriais. Os formulários registram URL e crédito/licença das fontes. A figura atualmente é aberta na fonte pelo leitor. O editor e o revisor devem conferir a autorização de uso.

A seção de cobertura consulta apenas revisões publicadas de registros ativos e mostra totais, famílias, fontes registradas e distribuição por disciplina. Os dados do teste de navegador ficam no banco isolado e são excluídos no encerramento. O acervo editorial de lançamento ainda está pendente.

Em `/matrizes`, o editor cria uma versão associada à edição e à fase do exame. Para cada habilidade já registrada no catálogo, informe o local da fonte e seus pré-requisitos. O servidor rejeita habilidades repetidas, pré-requisitos externos e ciclos. Um revisor independente publica a nova versão. A publicação retira versões anteriores do mesmo escopo do catálogo para novos objetivos e preserva as referências dos alunos às versões históricas.

## Retirada de questão objetiva publicada

Em `/editorial/diagnostico`, editor proprietário, revisor ou
administrador autorizado pode retirar um item de futuras seleções,
informando motivo de 20 a 1000 caracteres. A migration 0041 cria
registro de retirada append-only; não altera nenhum enunciado,
alternativa, gabarito, autor ou revisão já publicados. O banco
recusa nova seleção em diagnóstico, check, proficiência, retenção,
prática e simulado, inclusive inserção direta; tentativas anteriores
continuam com o conteúdo original. A auditoria deixa de contar a
questão e não conta blueprint cujo pool mínimo de uma cota ficou
inviável. Substituição exige novo item editorial independente; não
reutilizar a versão retirada em novo pool. Retirada não invalida
automaticamente evidência histórica: o fluxo de retificação
versionada de evidência é separado.

O teste Chromium real usa o simulado ENEM de 90 questões autorais em
banco descartável: retira um item através do CMS em prova ativa,
verifica proibição para estudante, imutabilidade, recusa de segunda
retirada, queda de contador do blueprint e impossibilidade de
iniciar nova prova incompleta; a prova anterior termina com 88
respostas em branco após dois dispositivos responderem. 
[Log](evidencias/objective-retirement/browser.log.txt).

### Diagnóstico de candidatos (planejamento, não gate)

`pnpm --filter @atlas/db content:drafts` lê rascunhos, itens publicados ativos e a versão
mais recente de cada entrada, sem os contar como publicações ou mudar o hash de release.
A lista de matrizes no CMS permite abrir as lacunas de lição/pools por habilidade.
O relatório é estrutural: URLs e direitos registrados não são uma verificação humana da fonte.
Não expõe enunciados ou chaves. `content:validate` continua exclusivamente sobre o corpus
publicado e revisado; a opção de rascunhos é incompatível com validação de release.

### Revisão objetiva dirigida por habilidade

Em Banco de avaliação, filtre código exato da habilidade, estado e finalidade
em conjunto com a busca textual. O painel de lacunas aponta para a fila
pendente dessa habilidade. A página é paginada, e publicar ou retirar um
item recarrega a fila. Não existe aprovação em lote: cada questão exige
decisão de uma conta revisora distinta da autora. Os filtros não alteram
a seleção de itens dos alunos ou a auditoria de release.

### Manifesto da revisão do acervo

Execute `pnpm --filter @atlas/db content:manifest` com a conexão do banco
de auditoria para produzir JSON com IDs, versões, escopos, referências
e o SHA-256 do mesmo snapshot publicado usado pelo gate. A saída não
inclui enunciados, alternativas, gabaritos, soluções, rubricas,
identidades de pessoas ou dados de estudantes. Os links descartam
parâmetros de consulta e mantêm apenas fragmentos de página.
O manifesto é um índice para conferir os registros no CMS. Não
concede aprovação e não substitui `content:validate`.

## Revisão de matrizes curriculares

A página `/matrizes` permite devolver uma versão submetida com justificativa.
O registro da devolução integra o histórico e a versão devolvida fica
encerrada. Quem escreveu a matriz pode iniciar uma versão revisada com
as habilidades, pré-requisitos, módulos e metadados da fonte preenchidos.
O vínculo identifica a versão de origem. Uma revisão mantém objetivo,
edição e fase, recebe seu próprio número e precisa passar por submissão
e revisão independente. Uma versão publicada continua disponível até que
seja retirada ou substituída pela revisão publicada.

A pré-auditoria identifica o número e o estado de cada versão. A cobertura
dos rascunhos continua sendo informação para curadoria.

Na pré-auditoria, a fila de curadoria mostra as habilidades que atingiram
o mínimo estrutural candidato, incluindo seus pré-requisitos. Cada linha
mostra os estados das questões e lições ativas e abre o filtro correspondente.
A fila orienta correções e revisão individual das fontes e dos itens.


Lições e questões abertas devolvidas aparecem no filtro **Devolvidos para ajustes**. O motivo permanece disponível durante a edição do rascunho. Ao reenviar o material, ele sai desse filtro e entra em revisão. A fila de cobertura mostra tanto os conjuntos com mínimo candidato como as habilidades com lacunas que já têm trabalho editorial, incluindo as devoluções.
