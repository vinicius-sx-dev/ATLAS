# Atlas · interface e participação

| Critério | Condição de aceite |
| --- | --- |
| I1 · Entrada | Cadastro, entrada, recuperação e retorno à página pedida são acessíveis pela interface. O ambiente de demonstração tem dados sintéticos em banco próprio. |
| I2 · Navegação | Calendário, trilha, materiais, simulados, perfil e classificação têm caminhos diretos, indicador da seção e acesso a teclado. As rotas existentes continuam disponíveis. |
| I3 · Interface | Paleta de papel, tinta e argila, títulos serifados, sombras localizadas e texto funcional. As ações cabem a partir de 320 px e mantêm foco visível. |
| I4 · Calendário | O quadro semanal preserva post-its coloridos, edição, arraste, teclado, toque e ações de estudo. O estado de hoje e as ações da semana ficam claros. |
| I5 · Pontos | Leitura ou vídeo concluído, respostas, etapas de trilha e tempo verificado produzem pontos com limites, deduplicação e evidências do servidor. A pontuação é privada por padrão. |
| I6 · Consistência | Duas semanas civis consecutivas com três dias planejados e todas as sessões concluídas no dia previsto rendem bônus. Descanso previsto pode ocorrer entre os dias de estudo. |
| I7 · Classificação | Exibe até 30 estudantes participantes, em ordem de pontos, com avatar, apelido e foto quando escolhida para exibição. O retorno público não contém totais, e-mail, documentos ou dados de atividade. |
| I8 · Identidade | O estudante escolhe entre 30 mascotes 3D originais ou cria um personagem combinando corpo, olhos, boca, chapéu, cores e degradê, define apelido único e pode carregar, remover ou ocultar a foto de perfil. |
| I9 · Comentários | Lições e vídeos publicados aceitam comentários em texto pelo apelido escolhido. O autor pode excluir o próprio comentário. Rascunhos e itens retirados não expõem discussões. |
| I10 · Verificação | Migração e replay, testes de concorrência, privacidade e pontuação, jornada real em navegador, auditoria de acessibilidade e checagem visual em larguras de celular e desktop. |

## Ordem de implementação

1. Revisar entrada, navegação e interfaces existentes. Aplicar o layout comum e organizar a semana.
2. Ligar identidade e comentários aos alunos e ao catálogo publicado.
3. Calcular pontos sobre atividades verificadas e integrar perfil e classificação.
4. Exercitar os fluxos com PostgreSQL e browser. Revisar espaços, estados vazios, teclado, toque e limites da API.

## Demonstração local

Com as dependências instaladas e um PostgreSQL local que permita criar bancos, execute:

```sh
ATLAS_DEMO_ADMIN_URL=postgresql://usuario@127.0.0.1:5432/postgres pnpm demo
```

A URL e as credenciais temporárias são mostradas no terminal. A conta já tem objetivo, lição, questões, simulado, cartão de revisão e post-its. Há também um comentário e uma identidade de exemplo no Top 30. Ao encerrar o servidor, o banco descartável é removido.

## Política implementada

Atividades somam até 60 pontos por dia. As questões objetivas valem 2, 3 ou 5 por dificuldade e mais 1 pelo acerto. Conta a primeira resposta por família, com a correção editorial mais recente aplicada à observação original. Questões abertas e redações com avaliação valem 6 ou 10 conforme o tipo de correção. Lição, leitura e vídeo valem 4, 3 e 5, com teto combinado de 12 por dia. Revisões válidas de cartões somam até 8 por dia. A primeira aprovação de módulo, proficiência e retenção por escopo vale 10, 24 e 16.

Cada cinco minutos registrados pelo cronômetro ou por atividade em primeiro plano rendem 1 ponto, até 12 por dia. Intervalos sobrepostos contam uma vez. A conclusão de um material exige 20 segundos observados para lições e leituras, ou 30 para vídeos, além da confirmação do aluno. Para vídeos hospedados fora do Atlas, o sistema registra uso da página de estudo e a confirmação do aluno. O Atlas não recebe dados de reprodução do provedor externo.

O bônus de 60 pontos usa pares sem sobreposição de semanas civis fechadas no horário de São Paulo. Cada semana deve incluir pelo menos três dias de um planejamento aplicado. Todas as atividades previstas devem ser concluídas no dia correspondente. Uma sessão cancelada ou remarcada depois de começar não apaga o compromisso original.

O Top 30 usa saldo positivo e participação explícita. Em empate, ordena pelo apelido. A foto tem um controle de visibilidade próprio e é reduzida a 96 × 96 pixels. O perfil, a foto, os comentários e os registros de estudo entram na exportação da conta e são eliminados junto dela.

Perfis que usavam o criador de retratos mantêm um avatar equivalente. A seleção anterior de formato e cores é convertida para o corpo e a paleta mais próximos no criador de mascotes.
