# Simulados objetivos versionados — extensão do MVP

Rotas:
- `/editorial/simulados`: criar uma versão por matriz publicada e quotas por habilidade/dificuldade, duração, título, fonte, direitos e descrição de escopo; revisão independente por revisor/admin; publicar versão posterior retira a anterior sem afetar tentativas.
- `/editorial/diagnostico`: pool separado `simulation`. Questões publicadas são imutáveis e não podem ser reutilizadas nos pools de diagnóstico, prática, avaliação de módulo, proficiência e retenção pelo mesmo aluno.
- `/simulados`: catálogo pelo objetivo, tentativa com duração de servidor e marcação, salvamento idempotente, voltar a questões anteriores, resposta em branco, recarregar e retomar, entrega definitiva e resultado bruto por habilidade.

A composição exige quotas exatas e famílias distintas por caminho aumentante no
grafo de compatibilidade. A ausência de itens ou duração suficiente impede
iniciar, sem preencher lacunas por conteúdo incompatível. Escolhas equivalentes
são ordenadas com entropia do servidor; o formulário efetivo (incluindo chave e
fonte) é persistido, seu SHA-256 é registrado e somente apresentado após
encerramento. A versão e o snapshot permanecem imutáveis. Se a primeira composição exceder a duração, o servidor busca a de menor
tempo estimado com as mesmas quotas e famílias independentes. Recusa por
duração somente se nem essa composição couber.

Cada resposta usa revisão otimista e UUID idempotente. O relógio é consultado
após adquirir lock por usuário. O worker encerra tentativas devidas mesmo com
o navegador fechado. Respostas em branco não viram erro cognitivo; o resultado
da prova inclui acertos, erros e brancos, sem TRI ou nota institucional
inventada. A evidência independente é materializada uma vez ao encerrar
(submit/expiry), mantendo a data de resposta e rastreabilidade de fonte.
Retificações posteriores afetam o ledger, não sobrescrevem o score original do
simulado. A exportação individual não expõe gabarito de prova ativa. O assistente
Atlas bloqueia novas solicitações durante uma tentativa ativa; isso não equivale
a proctoring, nem impede software externo ou consulta fora do Atlas.

## Limites e próximos passos

Esta implementação atende **simulados personalizados objetivos** e **treinos
institucionais parciais objetivos**, não réplicas completas de ENEM, ITA, FUVEST
ou outras instituições. Nenhum blueprint de produção é publicado por seed.
Não há neste módulo questões discursivas integradas à prova, redação com
temporizador conjunto, seções com regras próprias de penalidade/optativas,
prova histórica autorizada, acomodação individual, nem correção versionada do
score agregado. A auditoria separa o inventário parcial, que não conta como
template institucional completo verificado. A revisão humana independente e
os direitos reais de cada publicação permanecem mandatórios.

Teste real `tests/browser/exams.browser.ts`: PostgreSQL isolado com migrations,
CMS revisado, invalidação de payload fora de matriz, acesso de outra conta,
snapshot imutável, ausência de gabarito ativo, salvamento em desktop e retomada
em mobile, retries/revisão, expiração pelo worker, famílias não repetidas e
conciliação de ledger. Contas/conteúdos são exclusivamente fixtures de teste
em banco efêmero, não acervo Atlas.

## Formatos objetivos completos por edição (migration 0038)

O CMS agora oferece a categoria `institutional_full_objective` e as políticas
`ita-2027-phase1` e `enem-2026-day2`, vinculadas à matriz exata revisada
(ITA 2027 / Primeira fase; ENEM 2026 / Prova objetiva — matriz de referência).
A primeira exige 12 questões de cada uma das quatro disciplinas, a segunda
45 de cada uma das duas áreas; ambas exigem cinco alternativas e 300 minutos.
O banco rejeita uma publicação com composição incorreta, inclusive por SQL
direto; a API valida antes de gravar, e verifica novamente na publicação.
A seleção reserva famílias, ordena por área e apresenta resultado por
disciplina. No ITA, a média orientativa usa apenas os acertos das três
disciplinas exatas, multiplicados por 10/36; Inglês é relatado em separado.
Nenhuma classificação, equivalência psicométrica ou TRI oficial é inferida.

Fontes consultadas em 17/12/2026:
- ITA: [edital 2027, §§ 4.1.2, 4.2.1, 4.6.5](https://www.vestibular.ita.br/instrucoes/edital_2027.pdf), [gabarito definitivo](https://vestibular.ita.br/provas/gabarito_2027.pdf), [comunicados oficiais](https://www.vestibular.ita.br/principal.htm). O caderno 2027 não abriu na consulta; o gabarito mostra alternativa E, e a composição e o tempo constam do edital e das estatísticas. A matriz candidata ainda requer revisão integral do Anexo D.
- INEP: [FAQ atualizado em 22/05/2026](https://www.gov.br/inep/pt-br/acesso-a-informacao/perguntas-frequentes/exame-nacional-do-ensino-medio-enem/no-dia-do-exame-orientacoes/em-que-horario-serao-aplicadas), [aplicação regular do segundo dia em 15/11/2026, conferida em 21/12/2026](https://www.gov.br/inep/pt-br/centrais-de-conteudo/noticias/enem/resultados-do-enem-serao-divulgados-em-18-de-janeiro/).
A política versionada não é autorização de reproduzir prova histórica.

A auditoria conta políticas completas com blueprint publicado, matriz e
fonte elegíveis, sem multiplicar a mesma edição/formato por versões.
Famílias de processos são objetivos distintos das matrizes publicadas.
Continuam pendentes os formatos com discursivas/redação, a curadoria
independente do banco autoral suficiente e os outros templates.

## Política de correção — segunda fase ITA 2027 (camada de domínio)

Verificação do edital publicado em
https://www.vestibular.ita.br/instrucoes/edital_2027.pdf, §§4.1.3,
4.2.1, 4.6.6 e 4.7, em 18/12/2026. Quatro sessões distintas de quatro
horas: Matemática, Química e Física com dez questões abertas cada, e
Português com quinze objetivas mais redação. A unidade de correção por
questão aberta é 0–10, com dois corretores independentes; divergência
superior a 2 exige terceiro avaliador, média das duas maiores notas.
Para redação, cinco critérios com máximo 2 pontos cada; divergência
total superior a 2 ou por critério de pelo menos 1 exige terceira
correção. Se as duas maiores somas ainda divergirem mais de 2, a
decisão fica pendente de avaliação conjunta. A média de Português
combina em partes iguais objetiva e redação. A média orientativa
global somente é calculada quando todas as notas das duas fases estão
disponíveis. Ausência de correção não se confunde com nota zero.

`packages/domain/ita-written-format.ts` implementa essas regras puras
com estados pendentes explícitos e testes de limites, divergências,
identidades repetidas e notas inválidas. Não emite classificação ou
nota oficial. A regra de zero por extensão, tema, gênero ou cópia
exige decisão humana, não inferência de linha digitada. Ainda não
conectado a tentativa institucional com quatro sessões, banco dedicado
de itens e persistência das avaliações e junta; não está disponível
como simulado institucional completo e não conta como blueprint aceito.
[Log unitário](evidencias/ita-written-policy/domain.log.txt).

## CPNU Bloco 8 — sessão objetiva vespertina de 2024

Blueprint autoral limitado à distribuição histórica vespertina:
45 questões em 180 minutos, com 15 por disciplina (Noções de Direito,
Matemática e Realidade Brasileira) e cinco alternativas. Não simula
a sessão matutina, a redação, os pesos de cargo, a classificação ou
nota oficial do concurso. Fonte institucional:
[edital retificado](https://www.gov.br/gestao/pt-br/concursonacional/editais/edital_bloco8_versaoretificada-21nov2024.pdf),
itens 7.1.1.1, 8.1.2 e Anexo IV;
[gabaritos vespertinos oficiais](https://www.gov.br/gestao/pt-br/concursonacional/gabaritos-finais/cpnu2024_gabaritosoficiais_todos-os-blocos-tarde.pdf).
O banco é original e não reproduz questões oficiais. A política de
formato por edição é verificada no domínio e no banco (migração 0045).
Publicação exige revisão independente do blueprint e dos itens;
a correção é por disciplina e acertos, sem nota oficial.

## FUVEST 2027 — primeira fase autoral (migração 0046)

A política `fuvest-2027-phase1-atlas` exige 80 itens com cinco alternativas
em 300 minutos, vinculados à matriz candidata de conhecimentos gerais.
A edição de 2027 não deve ser confundida com o formato de 90 questões
de edições anteriores. A composição Atlas é editorial, e não uma quota
oficial de disciplinas: Matemática e Português 12 cada, Inglês 6,
Artes e Educação Física 2 cada, Física, Química, Biologia, Geografia e
História 8 cada, Filosofia e Sociologia 3 cada. A distribuição é validada
no servidor e no banco; as posições das respostas são balanceadas
entre as cinco alternativas (16 de cada). O resultado explicita que
não há nota oficial, equivalência de dificuldade ou previsão de aprovação.
As questões são originais e a forma não assegura a cobertura de leituras
obrigatórias, interdisciplinaridade plena ou segunda fase por carreira.

Referências institucionais consultadas em 20/12/2026:
[Resolução CoG 9008, artigos 4 e 11 e Anexo II](https://fuvest.br/arquivos/vestibular/fuvest2027-resolucao-DOE.pdf);
[programa 2027](https://www.fuvest.br/wp-content/uploads/fuvest2027-programa-vestibular.pdf);
[confirmação da aplicação e gabaritos](https://www.fuvest.br/fuvest-2027-gabaritos-e-cadernos-de-provas-da-1a-fase-da-fuvest-ja-estao-disponiveis-para-consulta/).
As retificações listadas no [portal oficial](https://www.fuvest.br/vestibular-da-usp/),
as leituras obrigatórias e o mapeamento original ainda exigem conferência
editorial independente. Seeds não publicam matriz, itens nem template.

## CPNU 2024 — sessão matutina autoral do Bloco 8 (migração 0050)

Quinze questões de Língua Portuguesa com cinco alternativas e uma redação
compartilham o temporizador de 150 minutos. A forma é vinculada à matriz do
Bloco 8 de 2024. Requer revisão independente de matriz, questões, rubrica e
forma, com famílias inéditas para o estudante. Trocar de dispositivo mantém
as respostas salvas e o prazo de servidor.

A rubrica autoral cobre os cinco aspectos do edital. Após a entrega, o Atlas
mostra os acertos da parte objetiva e a redação na escala pedagógica 0–100.
A redação passa pelo mesmo fluxo de correção humana independente e moderação
das redações ITA. A nota da redação permanece pendente até a conclusão da
correção. A interface não soma os turnos nem aplica pesos por cargo, ranking
ou corte do CPNU. As duas sessões são formas de treino independentes. Nenhum
dado de produção é publicado pelo seed.

[Edital retificado 08/2024, itens 7.1.1.1, 7.1.2.4–8, 8.1.1 e Anexo IV](https://www.gov.br/gestao/pt-br/concursonacional/editais/edital_bloco8_versaoretificada-21nov2024.pdf).

## Unicamp 2027 — primeira fase autoral (migração 0052)

A política `unicamp-2027-phase1-atlas` usa 72 questões com quatro
alternativas e 300 minutos. A composição exige as quantidades do programa
nas áreas de Matemática (12), Língua Portuguesa e Literaturas (12),
Inglês (7), Ciências da Natureza (21) e Ciências Humanas (20).
O Atlas divide as últimas áreas em três disciplinas de 7 e quatro
disciplinas com 6, 6, 4 e 4. A composição interna é editorial. O resultado
informa acertos brutos, sem classificação ou previsão de nota. A forma
não replica o caderno, a segunda fase ou a cobertura integral de leituras
e questões interdisciplinares.

A migração registrou as políticas objetivas já existentes e a da Unicamp
em uma tabela versionada. O PostgreSQL continua exigindo correspondência
de matriz, duração, fonte, alternativas, quotas e revisão independente.
Retirar um blueprint não altera as tentativas existentes.

[Programa das Provas 2027, p. 1](https://www.comvest.unicamp.br/wp-content/uploads/2026/07/Manual-Programa_provas_VU2027.pdf) e
[caderno Q/Y, instruções](https://www.comvest.unicamp.br/vest2027/F1/F1_2027_Q_Y.pdf).

A auditoria verifica se as cotas de uma forma publicada podem ser
preenchidas com questões de origem elegível, sem repetição de famílias e
dentro do tempo. Enunciados idênticos com identificadores distintos
ocupam uma única vaga de família nessa verificação. A retirada da matriz
remove a forma do catálogo de novas tentativas. O histórico e as
tentativas já registradas permanecem disponíveis.
