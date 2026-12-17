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
encerramento. A versão e o snapshot permanecem imutáveis. O algoritmo não é um
otimizador global de duração: pode recusar uma composição cujo matching
encontrado excedeu o tempo, mesmo que outra seleção fosse viável.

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
