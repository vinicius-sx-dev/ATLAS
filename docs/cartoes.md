# Cartões de recuperação e FSRS

`/editorial/cartoes` permite que editor/admin crie um cartão com habilidade,
pergunta, resposta, fonte HTTPS, título, instituição, edição e direitos. Um
revisor/admin diferente do autor publica ou retira a versão. O conteúdo
publicado é imutável; a substituição cria uma nova versão e retira a anterior
atomicamente. O histórico FSRS permanece associado à versão estudada; não
é transferido sem evidência. Sessões históricas preservam o cartão original;
sessões pendentes com cartão retirado devem ser canceladas ou replanejadas.
 
A primeira recuperação entra no planejamento com prioridade inferior à de
lições e revisões devidas, somente após leitura registrada ou maestria,
e quando os pré-requisitos estão satisfeitos. Não cria estado de memória
antes da primeira avaliação de recuperação real. As revisões subsequentes
usam a política FSRS existente. A regra atual limita a seleção de cartões
novos a 50 candidatos por proposta; não constitui parâmetro calibrado.

Depois do seed curricular, `pnpm --filter @atlas/db seed:flashcards` requer
DATABASE_URL e ATLAS_SEED_AUTHOR_EMAIL (conta editorial existente e verificada).
Carrega 12 cartões autorais de proporção, funções afins e estatística,
referenciando as páginas OpenStax já consultadas no acervo inicial.
Não há publicação automática, nem identidade de revisor inventada.
O audit conta prompts normalizados distintos de versões ativas com revisão
independente registrada e metadados de fonte sem marcadores de teste;
não certifica a correção pedagógica nem a autenticidade da revisão humana.
 
Evidências: cards.browser.ts executa formulário editorial em Chromium,
revisão independente (incluindo recusa de autopublicação), plano sem cartão
antes do estudo, primeira recuperação no plano aplicado, calendário mobile,
registro FSRS pela API, imutabilidade, substituição e preservação de memória,
bloqueio de cartão retirado e exclusão de fixture do audit. Banco isolado.
seed-curriculum.test.ts comprova seed e replay sem publicação.

O seed contém 100 cartões candidatos a revisão, sendo 30 de matemática
ENEM e 70 de matemática, física e química ITA. Cada pergunta é autoral e
independente, com fonte bibliográfica legítima e explicação de recuperação
ativa. O total de rascunhos não conta para a meta de cartões publicados.
