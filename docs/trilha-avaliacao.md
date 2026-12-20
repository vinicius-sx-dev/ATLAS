# Trilha objetiva interna — política piloto

Em /trilha, um objetivo publicado gera uma sequência topológica das habilidades selecionadas. Dependências obrigatórias precisam de avaliações objetivas aprovadas. O estado de leitura, tempo ou presença não desbloqueia a habilidade. A matriz admite agrupamentos editoriais versionados; consulte [módulos](modulos.md). O gate de uma dependência entre módulos exige todos os checks individuais das habilidades selecionadas do módulo anterior.

O banco editorial /editorial/diagnostico agora permite separar diagnóstico, prática independente, avaliação de habilidade, proficiência e retenção. Cada item registra dimensão (aplicação ou transferência), dificuldade editorial, fonte, direitos, autor e revisor independente. O item publicado é imutável na migration 0017. O aluno recebe apenas enunciado e alternativas da questão corrente. Formas são reservadas por família em transação com lock por aluno; famílias reservadas/expostas não reaparecem nas avaliações, nem no diagnóstico posterior. Famílias de questões abertas do CMS ficam excluídas da seleção objetiva. Ausência de pool suficiente retorna 409 sem criar forma parcial. A gestão de retirada/retificação de itens e a verificação de similaridade semântica ainda precisam ser implementadas.

## Critérios de avanço

Política versionada `objective-skill-gate-v1`, uma hipótese pedagógica de engenharia (não calibrada):

- A prática independente requer 8 famílias, sendo 6 de aplicação (2 por nível de dificuldade editorial) e 2 de transferência (ao menos uma avançada).
- Exige 80% ou mais em **cada dimensão**, com todas as respostas registradas. Em função da discretização, isso equivale a no mínimo 5/6 em aplicação e 2/2 em transferência.
- Uma nova forma inédita, reservada exclusivamente para avaliação de habilidade, exige prática aprovada e pré-requisitos. O aluno que não aprovar precisa de prática adicional e intervalo mínimo de 24 h antes de nova avaliação.
- A prova de proficiência interna objetiva exige todas as habilidades aprovadas; reserva 8 questões por habilidade em pool separado e exige os mesmos mínimos por dimensão. Falhas específicas solicitam revalidação das habilidades que não satisfizeram os critérios, sem apagar histórico anterior.
- Formas persistem após recarga. Prazo é a soma dos tempos editoriais dos itens; o relógio é do servidor. Posições e revisão impedem envio fora de ordem e dupla pontuação. Itens sem resposta são exibidos separadamente da contagem de acertos. A reprovação por prazo/abandono é da forma, não evidência de erro cognitivo em cada item.
- Após aprovação final, propõe retenção em 7, 30, 60 e 90 dias. Aceitar, recusar e adiar são ações persistidas; prova de retenção usa pool inédito, sem invalidar retroativamente a aprovação.
- A exportação de dados do aluno inclui avaliações/respostas e manutenção sem gabaritos.

Não equivale à nota oficial ou certificação de proficiência ampla; é uma aprovação interna objetiva, insuficiente para provar raciocínio discursivo. Após falha, o plano de reforço mostra as dimensões observadas abaixo do limiar, distinguindo respostas de questões disponíveis, e liga até três lições e três questões abertas publicadas por habilidade, sem exposição de respostas ou rubricas. Exibe explicitamente lacuna se não houver acervo. O planejador agenda releitura, prática independente e check inédito, respeitando capacidade; avisos revisionários são separados. Faltam remediação didática mais granular e validação editorial, integração das rubricas discursivas ao gate e avaliação combinada de módulo. A grade de 8 itens e 80% ainda não tem calibração psicométrica Atlas, validade externa ou parâmetros por módulo.

Teste Chromium em `tests/browser/learning.browser.ts`: 2 habilidades dependentes, bloqueios de pré-requisito e de prova, reprovação e prática de reforço, espera controlada de 24 h, aprovação, forma final, duas decisões de manutenção e prova de retenção. 80 famílias de fixture reservadas sem repetição, isolamento de contas, retomada mobile, DB persistente. Fixtures são exclusivamente testes, não acervo.
