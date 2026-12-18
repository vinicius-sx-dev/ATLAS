# Banco objetivo — proporcionalidade e função afim

O seed `pnpm --filter @atlas/db seed:objectives` requer `DATABASE_URL` e `ATLAS_SEED_AUTHOR_EMAIL` (conta editorial verificada), após seed curricular. Produz 76 questões autorais: 38 de proporcionalidade direta/inversa (ENEM-MT-16) e 38 de função afim (ENEM-MT-19), com quatro alternativas, solução comentada, família própria e referência conceitual OpenStax Elementary Algebra 2e, seção 8.9, e College Algebra 2e seção 4.2 (LINK_ONLY). Não são questões oficiais, não representam medições reais e não estimam dificuldade psicométrica.

| Pool | Quantidade de candidatos por habilidade |
|---|---:|
| Diagnóstico | 3 |
| Prática | 8 |
| Check de módulo | 8 |
| Proficiência | 8 |
| Retenção | 8 |
| Simulado | 3 |

Os níveis de dificuldade são juízos editoriais iniciais; aplicação e transferência são categorizadas explicitamente. Todos entram como rascunho. O teste de seed verifica replay, autoria e zero publicação. O CMS exige solução de pelo menos 20 caracteres para novas publicações. O aluno vê a solução apenas na revisão de prática já encerrada ou após encerrar o simulado, quando o snapshot congelado é servido. Não há gabarito de prova ativa no payload.

Este banco cobre duas habilidades e não oferece reserva suficiente para retentativas completas nem o volume mínimo da matriz. Expansão por habilidades, revisão científica/pedagógica independente e publicação por revisor autorizado continuam obrigatórias. Nenhum seed substitui revisão humana.

## ENEM 2026 — segundo dia, forma autoral Atlas

O mesmo seed inclui 90 itens originais adicionais, distribuídos em 45 de
Matemática (30 habilidades) e 45 de Ciências da Natureza (15 Física, 15
Química, 15 Biologia), com cinco alternativas e solução comentada. As
cotas do blueprint de 300 minutos correspondem à estrutura de segundo
dia descrita pelo INEP, não a uma reprodução de caderno. Referências
conceituais: OpenStax Precalculus 2e, Introductory Statistics 2e, College
Physics 2e, Chemistry 2e e Biology 2e (links em cada item). O banco usa
situações hipotéticas explicitamente autorais; não introduz estatísticas
observacionais inventadas, TRI, equivalência psicométrica ou notas de
admissão. Dificuldade é classificação editorial provisória. Uma forma
não garante uma segunda tentativa inédita. Total do seed: 290 objetivas.

A integração com banco novo verifica os 90 itens, replay, publicação
exclusivamente em banco descartável, ocultação de gabaritos e contagem
por área. A regressão Chromium desktop/mobile comprova retomada do
mesmo simulado, entrega e 88 itens em branco quando dois foram
respondidos. Não é revisão pedagógica independente. Evidências:
[evidencias/enem-day2/seed.log.txt](evidencias/enem-day2/seed.log.txt) e
[evidencias/enem-day2/browser.log.txt](evidencias/enem-day2/browser.log.txt).

## Chance e probabilidade — ENEM H28

38 questões de quatro opções, famílias distintas e soluções, em seis
pools separados (3 diagnóstico, 8 prática, 8 check, 8 proficiência, 8
retenção e 3 simulado); duas lições com exemplos, fórmulas, limites do
modelo, atividades visuais e referência OpenStax Introductory Statistics
2e capítulo 3; quatro questões discursivas independentes, cada uma com
rubrica de 100 pontos. Todas as situações numéricas são experimentos
matemáticos explicitamente hipotéticos. Não há alegação de calibração.
O seed não publica nenhum item. Teste PostgreSQL em banco descartável:
[seed e transições editoriais](evidencias/probability-bank/seed.log.txt).

Revisão de sobreposição: o item de complemento com três lançamentos de
moeda no pool de prática foi substituído por uma questão de amostragem
sem reposição, porque o primeiro contexto também aparecia na forma
ENEM. O seed permite apenas reparar a versão anterior exata, ainda
não publicada e do próprio autor; não sobrescreve correções editoriais
ou publicações. A regressão simula a versão anterior e comprova que
o replay preserva ID, corrige o rascunho e continua sem publicar.
[Log](evidencias/probability-bank/seed-correction.log.txt).
