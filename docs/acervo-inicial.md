# Matrizes candidatas iniciais

O comando `node --env-file=.env packages/db/seed-curriculum.ts` carrega três rascunhos reais e rastreáveis. Requer `ATLAS_SEED_AUTHOR_EMAIL` de conta editorial existente, verificada; não cria contas nem aprova conteúdo. A segunda execução confere escopo, rótulos e arestas, sem duplicar ou sobrescrever dados. Alterações exigem nova versão editorial.

- **ENEM:** 120 rótulos sintéticos autorais para localizar as 30 habilidades de cada uma das quatro áreas da matriz histórica do [INEP](https://download.inep.gov.br/download/enem/matriz_referencia.pdf). A [página institucional de 2026](https://www.gov.br/inep/pt-br/centrais-de-conteudo/acervo-linha-editorial/publicacoes-institucionais/avaliacoes-e-exames-da-educacao-basica/matrizes-de-referencia-enem) confirma a estrutura, mas o download direto do documento atualizado não foi obtido no executor. Revisar edição, objetos de conhecimento, língua optativa, redação e mapeamentos antes de publicar.
- **ITA:** rótulos de tópicos da matemática, física, química, inglês, português e escrita vinculados ao Anexo D do [edital 2027](https://www.vestibular.ita.br/instrucoes/edital_2027.pdf). SHA-256 do PDF consultado: `60b6108e227ef4307156afd1ff08849c015f72506d368db21891b5907d645cbc`. A seção 4.1 diferencia as fases, porém o cabeçalho do programa interno diz 2026. O rascunho mantém essa discrepância visível e requer confirmação do edital/retificações. Bioquímica consta em Química; Biologia não é uma disciplina do concurso.
- As arestas são propostas pedagógicas do Atlas, não relações estabelecidas pelas bancas. Não equivalem a módulos, lições ou banco de questões verificado. A tela editorial mostra as fontes, locatores e pré-requisitos para revisão.

Consulta: 16/12/2026. O seed não contém transcrições de provas, cópia de documentos, fake data, conteúdo de livro, usuários, gabaritos ou aprovação automática. **Não cumpre o gate de acervo publicado** até verificação independente, expansão editorial e validação de cobertura.

## Forma autoral ITA (2027, primeira fase)

Além dos três rascunhos históricos preservados, o seed curricular cria
três candidatos de edição explícita (ENEM 2026, ITA 2027 fases 1 e 2).
O catálogo atual do INEP (18/09/2026) continua a apontar a matriz de
referência; no ITA, os itens numerados de Matemática, Física e Química
do Anexo D foram confrontados com os códigos Atlas. O cabeçalho
divergente do Anexo D e as retificações continuam sinalizados para
revisão independente. Não são seis processos seletivos: são duas
famílias, com três escopos por versão candidata.

O lote `objetivas-ita-fase1.ts` tem 48 itens originais, 12 de cada
disciplina, cinco alternativas, soluções e justificativas. Os textos
em inglês são autorais sobre tópicos apoiados em NASA, USGS e NOAA;
não são excertos de cadernos oficiais. OpenStax é referenciado por
link conceitual; não há redistribuição do texto dos livros.
A dificuldade e o nível são propostas, não equivalência comprovada
à seleção real. O lote é suficiente para uma primeira forma de
48 itens, não para uma segunda tentativa inédita nem para toda a
cobertura pedagógica.

Após `seed:curriculum` e `seed:objectives`, execute
`pnpm --filter @atlas/db seed:exams` com o editor real configurado.
Isso cria **um rascunho** de blueprint com 48 quotas agregadas por
skill e dificuldade (soma 48), sem publicar nada. O revisor humano
precisa publicar a matriz exata, aprovar as questões e publicar o
blueprint. O banco e o serviço rejeitam publicação incompleta.
A seed é idempotente e não sobrescreve correções publicadas.

## Segunda fase do ITA 2027 — sessões discursivas
Após `seed:curriculum`, `seed:content` e `seed:objectives`, execute
`pnpm --filter @atlas/db seed:written-exams` com `ATLAS_SEED_AUTHOR_EMAIL`
de um editor real e verificado. São 30 enunciados autorais (dez por
Matemática, Física e Química), cada qual com rubrica resolvida de 100 pontos
e referência conceitual OpenStax. Os três blueprints fixam ordem e revisão;
nenhum seed publica questões ou provas, nem cria identidades de revisor.

Fluxo: publicar a matriz da segunda fase, revisar individualmente cada
questão de finalidade `institutional_written` no editorial, e publicar o
blueprint em `/editorial/simulados-discursivos` por outra identidade.
O aluno inicia em `/simulados/discursivos` e os corretores trabalham em
`/editorial/correcao-discursiva`. Cada sessão tem dez itens e prazo de
quatro horas, conforme a política de referência ITA 2027. O resultado
orientativo fica nulo enquanto houver correção pendente: duas notas
independentes por item, terceira quando a diferença superar dois pontos,
com média das duas maiores nesse caso. Respostas em branco recebem zero
sem observação no ledger; respostas corrigidas geram evidência humana
independente ancorada na rubrica, sem revelar autores de correções.
As quatro sessões têm agora implementação de composição e correção; não
há validação psicométrica ou equivalência de dificuldade. As classificações
propostas exigem revisão independente. A auditoria v5 separa três sessões
discursivas e uma mista das 12 provas objetivas completas e vincula os
slots e revisões publicados ao hash do acervo.

### ITA Português e redação na mesma sessão
Na tela de blueprints da segunda fase, Português seleciona 15 objetivas
com finalidade reservada `institutional_mixed` (cinco alternativas) e
uma questão aberta de Redação reservada `institutional_written`, com
cinco critérios de 20 pontos internos. Os dois componentes compartilham
os 240 minutos, revisão otimista, idempotência e entrega definitiva.
Gabaritos e explicações só aparecem após o fechamento. Cada resposta
objetiva efetivamente dada entra uma vez no ledger após o fechamento;
a redação só entra quando a correção independente está resolvida.

Os §§4.6.6.3–4.6.6.4 do edital ITA 2027 fundamentam as médias e a
terceira correção. Divergência residual nas duas maiores somas abre
painel: um administrador verificado que não seja autor nem corretor
original atua como coordenador de treino, propõe os cinco critérios e
fundamenta a decisão; os três corretores originais devem aprová-la.
Rejeição encerra aquela versão; nova versão exige nova aprovação
unânime. Notas e identidade dos demais não são visíveis na fase cega.
Não é banca oficial. Digitação não reproduz a contagem física de
25–35 linhas manuscritas; não é permitido inferir motivo de nota zero
por extensão a partir do texto digital; avaliadores podem fundamentar
fuga de tema, gênero ou cópia, sem decisão automática de eliminação.


O lote `ita-portugues.ts` contém 15 questões inéditas de Português (cinco
alternativas, três respostas corretas por posição) e um tema de redação
com estímulos explicitamente hipotéticos e cinco rubricas. Referências
conceituais: edital de 2027, Manual de Redação da Presidência, catálogos
da Academia Brasileira de Letras e Biblioteca Nacional. Não contém
transcrição de provas históricas. Os itens e a forma mista são rascunhos,
sujeitos à publicação independente, sem alegação de dificuldade oficial.
O catálogo do estudante agrega a tentativa mais recente por disciplina
do objetivo da segunda fase e a última tentativa ITA 2027 da primeira
fase da mesma conta. Uma tentativa ativa ou correção pendente não é
substituída por uma anterior nem tratada como zero. A média só existe
quando as quatro sessões e a primeira fase estiverem resolvidas.

### Teoria e raciocínio independente de Português e Redação
`portugues-licoes.ts` acrescenta 9 lições autorais — uma por habilidade
ITA-POR-01–06 e ITA-RED-01–03 — e 18 problemas abertos (duas famílias
inéditas por habilidade), separados do simulado institucional. Incluem
objetivos, pré-requisitos, explicações, exemplos, recuperação e rubricas de
100 pontos, com fonte oficial curricular e referências bibliográficas
complementares. O acervo não reproduz questões de provas ou livros.
A publicação em banco descartável verifica a estrutura e a cobertura
destes dois tipos; não equivale à revisão pedagógica independente.
Ainda faltam pools objetivos operacionais por habilidade.

### Banco operacional Português ITA: seis habilidades

`objetivas-portugues.ts` acrescenta 228 itens distintos (38 por skill,
ITA-POR-01 a 06); cada um tem enunciado e quatro alternativas originais,
justificativa, finalidade, dimensão e dificuldade proposta. Por skill:
3 diagnósticos, 8 práticas, 8 avaliações de módulo, 8 de proficiência,
8 de retenção e 3 simulados parciais. Os 15 itens da prova mista ITA
permanecem em famílias distintas e não entram nesses pools. A referência
curricular é o Anexo D do edital ITA 2027, não uma reprodução de provas.
Os itens sobre obras nomeadas registram links bibliográficos da ABL e da Biblioteca Nacional. O teste PostgreSQL publica somente em banco descartável, valida os
192 slots reais de quatro formulários, sem famílias reutilizadas,
e verifica ausência de duplicatas/cross-pool no inventário publicado.
A auditoria v6 aplica a mesma política de distribuição de dificuldade
e dimensão do seletor real de avaliações. Oito itens quaisquer não
bastam: seis de aplicação (dois de cada dificuldade) e dois de transferência,
com pelo menos um avançado. Isso comprova uma forma inicial,
não quantidade suficiente para retentativas ilimitadas.

### Banco operacional Redação ITA

`objetivas-redacao.ts` acrescenta 114 tarefas objetivas de microcompetências,
38 por cada uma de ITA-RED-01 a 03 (argumentação, coesão/coerência,
adequação à norma padrão). Têm os mesmos seis pools da trajetória de
Português, com 8+8+8+8 itens de avaliação independentes por habilidade;
não constituem uma nota de redação nem substituem produção e correção
independente de textos. Em conjunto, os 342 itens operacionais das nove
habilidades de Português/Redação foram selecionados e verificados em
banco descartável com 288 slots de avaliação (quatro fases × 9 × 8),
sem reutilizar famílias. A sessão institucional permanece isolada.
O navegador real validou o percurso integral de ITA-POR-02 com os itens
e rubricas do acervo, em desktop/mobile, com 32 famílias objetivas e duas
discursivas, incluindo retenção. Notas e revisões são fixtures de
engenharia, não aprovação editorial de produção.

### Aritmética discreta e conjuntos ITA

`objetivas-aritmetica.ts` acrescenta 38 questões originais da habilidade
ITA-MAT-01 (conjuntos, divisibilidade, congruências, indução), em seis
pools distintos, com soluções justificadas e classificação editorial
de nível. `aritmetica-ita.ts` acrescenta duas lições e quatro problemas
de raciocínio independente, com rubricas analíticas e referência ao
*Book of Proof*, de Richard Hammack. Os exemplos e problemas são autorais.
As classificações de dificuldade são propostas, não medidas empíricas.
Com este lote, o inventário de sementes contém 723 itens objetivos,
82 abertos e 18 lições. A publicação continua condicionada à revisão
independente; contagem de candidatos não equivale ao mínimo de 800
questões publicadas e diversificadas exigido pela matriz.

### Sequências e números complexos ITA

Os arquivos `objetivas-sequencias.ts`, `objetivas-complexos.ts` e
`sequencias-complexos.ts` acrescentam 76 questões objetivas, quatro
lições e oito questões abertas com rubricas de 100 pontos, para
ITA-MAT-02 e ITA-MAT-05. Cada habilidade tem seis pools distintos
(diagnóstico, prática, módulo, proficiência, retenção, simulado parcial).
Os capítulos aprofundam recorrências, convergência, plano complexo,
lugares geométricos, forma polar e raízes. São referenciados os capítulos
11 e 8.5 de OpenStax Precalculus 2e, consultados em 18/12/2026;
os enunciados, exemplos e soluções são autoria Atlas.

O teste integrado avalia o inventário candidato completo por
família/prompt normalizado, confirma o mínimo bruto de 800 e a
existência de pelo menos 100 candidatos de nível militar avançado,
classificados editorialmente. Não é revisão científica, não elimina
semelhança semântica e não significa publicação real. As duas habilidades
novas são publicadas somente em banco descartável e testadas pelo seletor
real em quatro propósitos independentes (64 slots em total).

### Graduação: Cálculo de uma variável — MIT 18.01SC Fall 2010

A matriz candidata de 13 habilidades é baseada na divisão de partes do
curso histórico de graduação 18.01SC no catálogo oficial MIT OpenCourseWare,
consultado em 18/12/2026. Não se trata de uma matriz universal da graduação,
credencial MIT nem réplica da avaliação institucional; as dependências
e rótulos em português são propostas Atlas. A unidade 1, parte A, possui
três capítulos originais (limites/continuidade, derivada por definição e
regras), 38 questões objetivas e quatro problemas discursivos, com
justificativas de nível superior associadas às questões, não às lições.
As outras 12 habilidades permanecem explicitamente sem acervo operacional.
A publicação continua sujeita à revisão independente. O teste descartável
valida a primeira habilidade e confirma que as outras 12 não são
indevidamente declaradas cobertas. A migration 0044 estende ao INSERT o
bloqueio de classificação acadêmica em material que não é questão.

### Concurso: CPNU 2024, Bloco 8

A matriz candidata do bloco de nível intermediário tem 49 habilidades
derivadas do Anexo IV e da seção 7.1.2.6 do edital 08/2024, versão
consolidada após as retificações de 09/10 e 21/11/2024, consultada no
portal oficial MGI em 18/12/2026. A matriz é específica da edição
histórica, não de um concurso vigente; os rótulos e dependências são
propostas pedagógicas. Não há promessa de validade atual das normas
jurídicas listadas — a revisão de cada legislação e retificação é
indispensável antes de publicar o acervo de Direito.

O primeiro pack (CPNU8-MT-01) inclui duas lições, 38 questões objetivas
de quatro opções para fins operacionais internos e quatro discursivas
com rubrica. Todas as questões foram classificadas como candidatas de
concurso. A forma institucional histórica exige 60 questões de cinco
alternativas (15 por disciplina), redação e dois turnos com regras
próprias; não é replicada por este pack e não entra na contagem de
templates completos. O teste em banco descartável confirma que só
uma das 49 habilidades está coberta com os pools mínimos, não declara
a matriz inteira operacional. O edital é referenciado por link e não
há reprodução de itens oficiais.

### Cobertura publicada no onboarding

O endpoint autenticado `GET /api/v1/curriculum/skills?matrix=<uuid>`
retorna apenas metadados e contagens de cobertura da matriz ativa.
A leitura usa um snapshot em PostgreSQL e a mesma política de
proveniência, deduplicação, distribuição e reserva usada na auditoria
editorial; não calcula hash de todo o corpus nem envia enunciados,
alternativas, famílias ou gabaritos. Uma lição e os pools mínimos
(incluindo discursivo quando exigido) são necessários para o indicador
positivo. Matrizes não verificáveis recebem indicação explícita; rascunhos
não são retornados. O aluno pode registrar um objetivo com lacunas, sem
promessa de acervo inexistente. O navegador verifica 1/55 habilidades
cobertas na fixture ITA e a queda para 0/55 após retirada de um item de
retenção, mantendo as evidências históricas. O indicador não garante
retentativas ilimitadas, revisão humana real ou proficiência.

## Continuação — dois packs operacionais (19/12/2026)

Adicionados `MIT1801-CALC-02` (derivação implícita/inversas) e `CPNU8-MT-02` (sistemas de
medidas). Cada um tem 38 objetivas, 4 abertas independentes e 2 lições no seed de rascunhos.
O inventário PostgreSQL isolado contém 1057 famílias distintas pela heurística atual, 31 lições,
84 questões superiores e 84 de concurso. Não houve publicação automática nem revisão humana.
Lacunas restantes estão no relatório de validação.

## Continuação — lote 03 (19/12/2026)

`MIT1801-CALC-03` e `CPNU8-MT-03`: 38 objetivas, 4 abertas e 2 lições
autorais em cada pack, em estado de rascunho. Total candidato 1141 famílias
e 35 lições. Ensino superior e concurso têm 126 questões candidatas cada;
a cobertura publicada permanece condicionada à revisão independente.

## Continuação — lote 04 (19/12/2026)

`ITA-MAT-03` (funções, equações e desigualdades): duas lições, 38
objetivas e quatro abertas autorais. Inventário candidato 1183 grupos,
37 lições. Revisão independente e cobertura integral continuam pendentes.

## Continuação — lote 05 (19/12/2026)

`ENEM-MT-21` (modelagem algébrica): 38 objetivas, quatro abertas e duas
lições autorais. Inventário candidato 1225 grupos e 39 lições.
Pool inicial completo em fixture; pré-requisitos restantes e acervo real
dependem de expansão e revisão independente.

### Auditoria de continuidade candidata

O painel editorial diferencia acervo mínimo local e acervo mínimo em
toda a cadeia de pré-requisitos da mesma versão. Um grafo inválido não
recebe estimativa positiva de continuidade. O painel não mede domínio
do aluno, nem publica rascunhos ou certifica equivalência pedagógica.

## Continuação — lote 07 (19/12/2026)

`ENEM-MT-20` — gráficos cartesianos: 38 objetivas, quatro abertas,
duas lições e duas figuras originais vinculadas. Completa o mínimo
candidato local que faltava à cadeia de ENEM-MT-21. Total 1267 grupos
e 41 lições candidatas; revisão independente obrigatória.

## Continuação — lote 09 (20/12/2026)

45 questões originais de simulação CPNU Bloco 8/2024 (sessão objetiva
vespertina), reservadas à finalidade simulation, com fonte e solução.
Distribuição 15/15/15 em Noções de Direito, Matemática e Realidade
Brasileira; revisão jurídica e editorial independente ainda necessária.
Total candidato 1312 grupos e 41 lições; sem publicações automáticas.

## Continuação — lote 10 (20/12/2026)

ITA-MAT-04, trigonometria: 38 objetivas, duas lições e quatro abertas
autorais. Fecha o mínimo candidato local e a cadeia de ITA-MAT-05.
Total 1354 grupos e 43 lições candidatas; sem publicação de produção.

## Continuação — lote 11 (20/12/2026)

ITA-MAT-06, polinômios e equações algébricas: 38 objetivas, duas
lições e quatro abertas autorais, com rubricas e referência. Total
1396 grupos e 45 lições candidatas; nenhuma publicação real.

## Continuação — lote 12 (20/12/2026)

ENEM-MT-15 — dependência de grandezas: 38 objetivas, quatro abertas,
duas lições. Completa a cadeia candidata de ENEM-MT-16.
1438 grupos e 47 lições candidatas, sem publicação produtiva.

## Continuação — lote 13 (20/12/2026)

MIT1801-CALC-04 — otimização, taxas relacionadas e Newton:
38 objetivas, quatro abertas, duas lições; 168 questões de graduação
candidatas no total, quatro habilidades com mínimo candidato.
1480 grupos e 49 lições candidatas; sem publicação de produção.

## Continuação — lote 14 (20/12/2026)

A auditoria candidata v3 ordena lacunas por ganho marginal de
continuidade, depois dependentes impactados, quantidade de tipos
de lacuna e código. Não é estimativa de horas, nem indica que
um conjunto de reparos tenha ganho igual à soma dos individuais.
A cobertura publicada e a aprovação humana continuam separadas.

## Continuação — lote 15 (20/12/2026)

ITA-MAT-07 — contagem e probabilidade: 38 objetivas, quatro abertas
e duas lições autorais, com referência curricular.
1522 grupos e 51 lições candidatas, sem publicação de produção.

## Continuação — lote 16 (20/12/2026)

FUVEST 2027: matriz candidata de primeira fase com 81 agrupamentos Atlas
em 12 componentes, não códigos oficiais; 80 itens originais destinados
exclusivamente ao pool de simulação, com solução e cinco alternativas.
A forma autoral emprega o total e tempo da edição (80/300 min), não
reproduz questões oficiais, e a distribuição interna não é quota
institucional. Não há ainda habilidades FUVEST com mínimo de lição e
pools operacionais; leituras obrigatórias, segunda fase, retificações e
revisão semântica independente permanecem pendentes.
Inventário de 1602 grupos (1456 objetivos e 146 abertos), 51 lições,
nove matrizes e cinco famílias candidatas; quatro políticas objetivas
e quatro sessões ITA escritas/mistas candidatas. Zero publicação de
produção pelos seeds. Ver [simulados](simulados.md) e
[evidências](evidencias/continuacao-2026-12-20-lote16/).
