# Avaliação discursiva independente

A migration 0029 acrescenta uma finalidade imutável à questão aberta:
`formative` ou `independent_reasoning`. Uma avaliação independente publicada
não aparece no catálogo do aluno, nas ferramentas de busca do tutor, nos
temas de redação nem no reforço formativo. O CMS permite selecioná-la no
rascunho inicial; publicação continua condicionada a revisão editorial
independente. O seed acrescenta seis problemas matemáticos originais com
rubricas e fontes já consultadas, todos em rascunho. Não reutiliza as nove
questões formativas existentes.

O editor de matriz permite exigir raciocínio por habilidade. Nas três matrizes
candidatas em uma instalação nova, o seed exige essa avaliação; versões
previamente criadas não são alteradas silenciosamente. A etapa decorre de
check objetivo aprovado, com todos os pré-requisitos. A reserva gera uma
questão inédita por família, dentro do escopo, fixa revisão, prazo de 30 minutos
e identidade da tentativa. O aluno envia texto ou anexo pelo fluxo real de
artefatos; se necessário, transcreve via adaptador ou confirma manualmente.
O original é acessível apenas a revisor autorizado enquanto a resposta
estiver pronta para avaliação. Uma vez enviada, a submissão não pode ser
substituída. Uma reprovação permite reservar outra família inédita.

A página /editorial/raciocinio permite ao revisor (não autor do enunciado nem
titular da resposta) consultar questão, rubrica, transcrição e original privado,
registrar pontuação e evidência por critério. A nota não vem do LLM;
`operateAttempt("grade")` rejeita a avaliação reservada. A política de
engenharia exige 80/100 e no mínimo metade em cada critério — não é escala
calibrada. O gate consulta a avaliação humana mais recente da última reserva
ligada ao check atual. Contestação e retificação preservam as versões.
A proficiência disponível exige aprovação de todos os gates objetivos e
discursivos obrigatórios antes da prova final objetiva. Quando uma reprovação
final invalida um check, a nova aprovação requer nova discursiva. A evidência
discursiva aparece no perfil separadamente e não entra no BKT binário.

A avaliação não certifica ausência de ajuda externa ou validade psicométrica.
O tutor Atlas fica indisponível durante formas ativas; nenhuma proctoring
externa é presumida. O planejamento reserva 30 minutos para a discursiva elegível, respeitando
a capacidade semanal e os compromissos existentes. Não expõe nem reserva o
enunciado na prévia. A atividade é vinculada atomicamente à reserva inédita
ao iniciar da trilha pelo calendário, marcada concluída na entrega (não na
aprovação), e protegida contra cancelamento/troca após início. Enquanto a
correção humana estiver pendente não agenda outra tentativa.
A prova final continua objetiva e não contém uma nova seção discursiva
integrada. Instituições com formatos oficiais distintos exigem blueprints
separados. Os seed e testes não publicam acervo real.

Teste `tests/browser/reasoning.browser.ts`: PostgreSQL novo, fluxo real desktop
de revisão e mobile do aluno, publicação com papéis distintos, recusa de
acesso direto às questões reservadas e de acesso cruzado; bloqueio de avanço
após aprovação objetiva; primeira questão reprovada, segunda família
aprovada, desbloqueio, ledger humano independente, BKT sem mistura e
recarregamento da resposta, prévia e confirmação do planejamento, vínculo
com a sessão e conclusão persistida após entrega. A validação automatizada do papel revisor usa
exclusivamente fixtures isoladas, não revisão humana de conteúdo produtivo.
