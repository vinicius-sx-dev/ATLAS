import type {SeedBlock, SeedMaterial} from "./matematica-inicial.ts";
import type {ObjectiveRow} from "./objetivas-proporcao.ts";

export const statisticalDecisionSource="https://download.inep.gov.br/download/enem/matriz_referencia.pdf";
const skill="ENEM-MT-30";
const reference:SeedBlock={
 kind:"reference",body:"INEP, Matriz de Referência do ENEM, Matemática, habilidade H30. Desenvolvimento original Atlas.",
 url:statisticalDecisionSource,rights:"LINK_ONLY — referência curricular, sem reprodução de questões."
};
function lesson(slug:string,title:string,blocks:SeedBlock[]):SeedMaterial{
 return {slug,skill,title,kind:"lesson",blocks:[...blocks,reference]};
}
function exercise(slug:string,title:string,prompt:string,criteria:[string,number][]):SeedMaterial{
 return {
  slug,skill,title,kind:"open_question",purpose:"independent_reasoning",family:slug,
  blocks:[{kind:"prompt",body:prompt},...criteria.map(([body,points])=>({kind:"rubric",body,points})),reference],
 };
}

export const statisticalDecisionContent=[
 lesson("enem-statdec-proposal","Avaliar propostas com critérios estatísticos",[
  {kind:"theory",body:"Objetivos: expressar uma intervenção em critérios mensuráveis, avaliar amostras e considerar a estabilidade da decisão. Pré-requisitos: médias, proporções, amplitude e leitura de tabela. Separe restrições obrigatórias de preferências. Uma proposta pode exigir, por exemplo, espera de até 12 min em todas as observações recentes e média tão pequena quanto possível entre as alternativas que passam. A média decide apenas entre opções elegíveis; um máximo acima de 12 já viola a restrição. Registre o recorte de dados para não confundir desempenho observado com garantia futura."},
  {kind:"example",body:"Duas escalas de uma oficina produziram atrasos em minutos. A: 3, 4, 4 e 13; B: 4, 5, 6 e 9. A média de ambas é 6. Se o critério é atender todos os quatro registros em até 10 min, aprovamos B e reprovamos A. Se o critério for pelo menos três atendimentos até 5 min, A atende e B não. A mudança da recomendação vem da mudança de regra, não de uma nova conta com os mesmos objetivos."},
  {kind:"theory",body:"Quando uma intervenção é avaliada por comparação temporal, examine indicadores de um grupo comparável no mesmo período. Se a meta é melhorar em pelo menos certo número de pontos percentuais, trabalhe com diferenças de porcentagens. Se a taxa inicial é 50% e passa a 60%, ela aumenta 10 pontos percentuais ou 20% relativamente. O controle de uma tendência comum pode sustentar ou enfraquecer a proposta, mas ainda depende de grupos comparáveis e condições semelhantes."},
  {kind:"example",body:"Um piloto elevou a aprovação de 62% para 70%, enquanto em unidade comparável sem mudança houve alta de 60% para 65%. A alta bruta é 8 pontos percentuais e a diferença entre os avanços observados é 8−5=3. Uma regra que exige ganho de pelo menos 4 pontos acima do comparável não seria cumprida. Com um limite de 2 pontos, seria. Em ambos os casos, relatamos o recorte e evitamos interpretar a diferença como prova causal automática."},
  {kind:"example",body:"Prática resolvida: dois planos têm taxas observadas de conformidade 19/20 e 189/200. O primeiro corresponde a 95% e o segundo, 94,5%. Para uma regra administrativa de pelo menos 95% nos registros, somente o primeiro passa. Para afirmar que ele terá necessariamente melhor resultado em novas amostras, os dados não bastam: são frequências amostrais e as bases diferem. Síntese: calcule o indicador definido, trate fronteiras e explique se a decisão é sobre um recorte observado ou sobre o futuro."}
 ]),
 lesson("enem-statdec-probability","Decisões com chance, custo e sensibilidade",[
  {kind:"theory",body:"Objetivos: comparar chance de êxito, pior caso e média esperada em propostas com incerteza. Pré-requisitos: soma ponderada, eventos e complementos. O valor esperado é a soma do produto de cada resultado por sua probabilidade. Ele permite comparar consequências médias quando as regras e probabilidades são assumidas. Estar abaixo do limite em média é diferente de garantir o limite em todos os resultados com probabilidade positiva. Uma decisão precisa explicitar se minimiza média, chance de ultrapassar um limite ou o pior caso."},
  {kind:"example",body:"Em pontos de um cenário didático, o plano A perde 1 ponto com chance 90% e 21 com chance 10%. B perde 4 sempre. A perda esperada de A é 0,9·1+0,1·21=3, e a de B é 4. Quem minimiza a média escolhe A. Se a condição for nunca perder mais de 8 pontos, B é a única proposta admissível. Se o objetivo for evitar perdas acima de 8 com pelo menos 95% de chance, A também falha, pois satisfaz o limite com chance 90%."},
  {kind:"theory",body:"Uma análise de sensibilidade calcula em que condições mudaria a decisão. Se uma alternativa custa 7 pontos fixos e outra custa 2 no evento favorável e 22 no evento adverso de chance p, o custo esperado da segunda é 2(1−p)+22p=2+20p. Ela tem vantagem em média quando 2+20p<7, isto é, p<0,25. Assim um relatório pode informar o limiar e explicar como a estimativa de p afeta a recomendação."},
  {kind:"example",body:"Para reduzir interrupções de um serviço, a proposta A deixa chance de 1/10 para cada uma de duas falhas independentes. A chance de pelo menos uma é 1−(9/10)²=19%. A proposta B deixa risco conjunto de 16%. Se até 18% é obrigatório, escolhemos B sob o modelo. Se as falhas em A compartilham uma causa e a independência não vale, é preciso recalcular usando a chance conjunta das duas falhas."},
  {kind:"example",body:"Prática resolvida: um arranjo consegue concluir uma tarefa em 6 min em 75% dos casos, e demora 14 min nos demais. A média é 8 min. Para um prazo de 10 min com probabilidade mínima de 80%, a proposta falha, pois atende com 75%. A média sozinha sugeriria rapidez, mas o critério se refere à chance de cumprir o prazo, não ao tempo médio. Síntese: avalie as probabilidades sob hipóteses explícitas, aplique o critério correto e confira se o resultado muda quando a chance estimada varia."}
 ]),
 exercise("enem-statdec-open-time","Escolha sob restrições e preferências","Avaliam-se dois postos. A tem tempos observados 2, 3, 3 e 16 min; B tem 5, 5, 5 e 9 min. O regulamento exige que nenhum tempo observado supere 12 min e, entre postos admissíveis, prefere menor média. Se a regra passar a exigir somente mediana até 4 min, qual decisão resulta em cada regra?",[
  ["Calcular média 6 para ambos e máximos 16 e 9.",30],
  ["Selecionar apenas B pela regra original, independentemente do empate de médias.",35],
  ["Calcular medianas 3 e 5 e selecionar apenas A pela regra alternativa.",35]
 ]),
 exercise("enem-statdec-open-pilot","Piloto comparado a outra unidade","Um programa quer aumentar a adesão em pelo menos 3 pontos percentuais além da melhora de uma unidade comparável. A taxa no piloto sobe de 46% para 57%; a do comparável sobe de 53% para 62%. Julgue a meta e explique uma restrição da conclusão.",[
  ["Calcular ganhos de 11 e 9 pontos percentuais.",35],
  ["Obter diferença de 2 pontos e rejeitar o cumprimento da meta de 3.",35],
  ["Explicar que diferenças de método, composição ou contexto limitam a interpretação causal.",30]
 ]),
 exercise("enem-statdec-open-threshold","Limiar de mudança da escolha","Em um cenário didático, A perde 8 pontos certamente; B perde 2 quando o cenário é favorável e 32 quando é adverso. Escreva a perda esperada de B em função da chance p do cenário adverso. Determine quando B é preferível pelo critério de menor perda esperada e quando B pode garantir perda de até 20.",[
  ["Obter 2+30p.",30],
  ["Resolver 2+30p<8, logo p<0,2, com empate em p=0,2.",35],
  ["Explicar que B garante o limite apenas se p=0; A sempre satisfaz o limite.",35]
 ]),
 exercise("enem-statdec-open-components","Meta de funcionamento com falhas independentes","Uma proposta A exige que dois módulos funcionem. As chances de falha são 5% e 10%, independentes. Outra B tem chance de funcionamento de 87%. Se a meta é pelo menos 86%, determine qual atende e explique por que não basta comparar as chances isoladas de cada módulo.",[
  ["Calcular probabilidade conjunta de funcionamento de A: 0,95·0,90=0,855.",40],
  ["Concluir que só B supera a meta de 86%.",30],
  ["Explicar que A depende do funcionamento conjunto dos módulos e que o produto usa a hipótese de independência.",30]
 ])
] satisfies SeedMaterial[];

type Question=[slug:string,prompt:string,answer:string,distractors:[string,string,string],solution:string];
function pool(purpose:ObjectiveRow["purpose"],questions:Question[]):ObjectiveRow[]{
 const diagnostic=purpose==="diagnostic";
 const bands=diagnostic?[1,2,3] as const:[1,1,2,2,3,3,2,3] as const;
 if(questions.length!==bands.length)throw new Error("ENEM statistical decision pool size mismatch");
 return questions.map(([slug,prompt,answer,distractors,solution],index)=>({
  purpose,slug,prompt,answer,distractors,solution,difficulty:bands[index],
  dimension:index>=(diagnostic?2:6)?"transfer":"application"
 }));
}

export const objectiveStatisticalDecision=[
 ...pool("diagnostic",[
  ["cap","Um posto quer ter, em cada dia, atraso de até 5 min. Uma tabela indica 2, 5 e 6 min. Quantos dias atendem?","Dois dias.",["Um dia.","Três dias.","Nenhum dia."],"Os valores 2 e 5 respeitam o teto inclusivo, mas 6 o excede."],
  ["observed-risk","Um plano registrou 4 falhas em 80 ensaios. A regra aceita taxa observada de até 6%. Qual decisão passa pela regra?","Aceitar, porque 4/80=5%.",["Rejeitar, porque ocorreram quatro falhas.","Rejeitar, porque 4/80=8%.","Aceitar, porque não houve falhas."],"A fração observada é 0,05, inferior ao limite 0,06."],
  ["deadline","Uma proposta atende o prazo em 8 de 10 cenários equiprováveis. A meta exige chance mínima de 85%. Qual conclusão vale?","A proposta falha pelo critério de chance, mesmo tendo maioria de cenários favoráveis.",["A proposta passa porque 8 é maior que 5.","A proposta passa porque a chance é 90%.","O critério é impossível com dez cenários."],"Oito entre dez cenários dão 80%, que não chega ao mínimo de 85%."]
 ]),
 ...pool("practice",[
  ["best-average","Cinco observações totalizam 45 min no plano A e 55 min em B. Qual tem menor espera média?","A, com 9 min.",["B, com 9 min.","Empatam em 10 min.","A, com 45 min."],"As médias são 45/5=9 e 55/5=11 min."],
  ["reliability","Entre 60 registros de entrega, 54 foram no prazo. A regra aceita pelo menos 90% no prazo. Qual veredito?","Aceitar: atinge o mínimo de 90%.",["Rejeitar: atende só 54%.","Rejeitar: 90% é insuficiente para um mínimo inclusivo.","Aceitar: 100% entregues no prazo."],"Divida 54 por 60 e compare com o mínimo inclusivo."],
  ["cost-expected","Um protótipo gasta 4 unidades em metade dos testes e 12 na outra metade. Qual gasto médio previsto?","8 unidades",["6 unidades","12 unidades","16 unidades"],"As duas possibilidades têm mesmo peso: (4+12)/2=8."],
  ["equal-risk","Duas oficinas têm frequências de falha 3/40 e 6/80. Um critério minimiza a taxa observada. Como decide?","Empate, porque as frações são iguais.",["A primeira vence porque teve menos falhas absolutas.","A segunda vence porque testou mais.","A segunda teve o dobro da taxa."],"Simplificar 6/80 por dois resulta em 3/40. A taxa compara proporções."],
  ["trend-adjusted","O ganho observado de um piloto é de 12 pontos percentuais e o de um grupo comparável, de 7. A política exige ganho adicional de pelo menos 6. Qual veredito?","Falha: o ganho adicional é 5 pontos.",["Passa: o ganho adicional é 7 pontos.","Passa: 12 é maior que 6.","Falha: o piloto piorou 5 pontos."],"Subtraia o avanço comparável, obtendo 12−7=5 pontos adicionais."],
  ["robust","A tem tempos 3, 3, 5 e 13; B tem 5, 6, 6 e 7. Para escolher menor variação por amplitude, qual avaliação é correta?","B, com amplitude 2 contra 10 de A.",["A, com amplitude 13.","Empatam porque ambos têm média 6.","A, porque começa em 3."],"A amplitude de A é 13−3=10 e a de B, 7−5=2."],
  ["prob-limit","Um plano prevê custo de 8 em 90% dos casos e de 29 em 10%. Qual informação decide se pode garantir custo de até 20?","O cenário de custo 29 tem chance positiva e ultrapassa 20.",["A média abaixo de 20 garante o teto.","O custo mais frequente é 8, então o maior nunca acontece.","O custo mais alto só importa se sua chance superar 50%."],"Uma garantia de teto precisa valer em todo cenário possível com probabilidade positiva."],
  ["sample-gap","Dois testes de tamanhos 20 e 200 mostram 95% de aprovação em ambos. Qual decisão é defensável sob uma regra que considera apenas a taxa observada?","Empate na taxa; preferência por evidência mais precisa requer outro critério.",["O primeiro tem taxa maior porque a amostra é menor.","O segundo tem taxa maior porque teve mais aprovados absolutos.","A taxa verdadeira de ambos está comprovada como 95% exatos."],"O tamanho da amostra afeta a informação disponível, mas os valores observados dos indicadores são iguais."]
 ]),
 ...pool("module_check",[
  ["percent-reject","Uma alternativa tem 12 casos desfavoráveis em 100. A regra exige no máximo 10%. Qual veredito?","Rejeitar.",["Aceitar.","Empate de critérios.","Indeterminável sem mudar a unidade."],"A taxa 12% é superior ao teto de 10%."],
  ["quantity","Uma organização quer que pelo menos 30 de 40 kits estejam completos. Houve 28. Quantos completos a mais fariam cumprir o requisito?","2",["10","12","30"],"A diferença até o limiar é 30−28=2."],
  ["weighted-simple","Uma escolha gera 6 pontos em 25% dos cenários e 2 nos demais. Qual é o resultado médio?","3 pontos",["4 pontos","4,5 pontos","2,5 pontos"],"Pondere os valores pelas probabilidades: 6·0,25+2·0,75=3."],
  ["test-window","Um projeto é escolhido por maior mediana de satisfação. A tem notas 2, 8 e 9; B tem 6, 7 e 9. Que escolha o critério produz?","A, com mediana 8 contra 7.",["B, porque tem média maior.","Empate, porque têm mesmo máximo.","B, porque tem mínimo maior."],"O critério considera o valor central ordenado: 8 em A e 7 em B."],
  ["two-stage","Um processo fornece resultado útil somente se duas etapas independentes derem certo, cada uma com probabilidade 90%. A regra exige pelo menos 85% de chance de resultado útil. Qual decisão?","Rejeitar, pois a chance conjunta é 81%.",["Aceitar, pois cada etapa tem 90%.","Aceitar, pois somam 180%.","Rejeitar, pois sucesso conjunto é 10%."],"Multiplique 0,9 por 0,9 e compare 0,81 com o mínimo."],
  ["duplicate-report","Uma intervenção parece ter 36 sucessos em 40. Quatro registros de sucesso são cópias e devem ser excluídos. A meta é pelo menos 90%. Qual o veredito após correção?","Não atinge: 32/36 é cerca de 88,9%.",["Atinge: continua 36/40.","Atinge: 36/36=100%.","Não atinge: 32/40=80%."],"Remova quatro tanto do numerador quanto do denominador; restam 32 sucessos em 36 observações."],
  ["reliability-conditional","Em uma tabela de testes, resultados após manutenção são 29 de 30 no prazo; antes eram 48 de 60. A exigência para manter a revisão é aumentar pelo menos 10 pontos percentuais. Qual avaliação vale no recorte?","Atende: passa de 80% a cerca de 96,7%.",["Falha: 29 é menor que 48.","Atende: a taxa sobe só 1 ponto.","Falha: não se pode calcular proporções com totais diferentes."],"As proporções são 48/60 e 29/30. A diferença é aproximadamente 16,7 pontos."],
  ["decrease-design","A regra de um piloto é observar melhora de pelo menos 5 pontos a mais que a observada num grupo comparável. Antes de tirar conclusão causal, qual evidência adicional ajuda?","Verificar critérios de seleção, mudanças comuns e tendência anterior dos grupos.",["Recolorir as barras comparativas.","Somar os grupos para ocultar a comparação.","Reduzir o número de casas até obter empate."],"Uma diferença entre mudanças depende da comparabilidade dos grupos e dos fatores que afetam períodos e resultados."]
 ]),
 ...pool("proficiency",[
  ["proportion-min","Uma equipe precisa de taxa mínima observada de 75%. Conclui 18 de 25. Qual conclusão?","A taxa é 72% e a meta não foi atingida.",["A taxa é 75% e houve empate no mínimo.","A taxa é 80% e passa.","A taxa é 18% e falha."],"Divida 18 por 25: 0,72 está abaixo de 0,75."],
  ["unit-normalize","Um plano divulga atraso em segundos, outro em minutos. A regra exige menos de 3 min. Se a primeira medição é de 165 s, qual conclusão vale?","Atende, pois 165 s=2,75 min.",["Não atende, pois 165 é maior que 3.","Empata exatamente em 3 min.","Não existe conversão possível."],"Um minuto tem 60 segundos; 165/60=2,75."],
  ["max-filter","A tem custos observados 5, 6 e 13; B, 7, 8 e 9. O teto obrigatório é 10, seguido da preferência por menor média. Qual escolhe?","B, única a respeitar o teto.",["A, porque sua média é inferior.","Empate, porque têm médias iguais.","Nenhuma atinge o teto."],"A tem um registro 13. B tem máximo 9 e permanece viável."],
  ["discrete-count","Um grupo exigia pelo menos 85% de conformidade em exatamente 24 registros. Qual menor número inteiro de registros conformes?","21",["20","19","22"],"0,85·24=20,4; o menor inteiro suficiente é 21."],
  ["random-bound","A proposta A mantém a chance de atraso em 15%; B em 22%. A meta exige pelo menos 80% de chance de pontualidade. Quais passam?","Somente A.",["Somente B.","As duas.","Nenhuma."],"As chances complementares de pontualidade são 85% e 78%."],
  ["min-expected","Uma intervenção deixa perda de 5 pontos com chance 80% e 25 com chance 20%. Outra deixa perda certa de 10. Pela menor perda média, qual vence?","A primeira, com média 9.",["A segunda, pois 10<25.","Empate, ambas têm média 10.","A primeira, com média 5."],"Pondere 5·0,8+25·0,2=4+5=9; compare com 10."],
  ["model-revision","Uma proposta assume independência de duas interrupções. Descobre-se que ambas compartilham uma fonte elétrica. O que fazer antes de aprovar?","Estimar a relação entre as interrupções e recalcular o risco conjunto.",["Manter o produto porque há duas interrupções.","Passar a considerar as interrupções impossíveis.","Usar a soma das chances como garantia exata."],"Uma causa compartilhada pode gerar dependência. O produto das marginais não é automaticamente válido."],
  ["threshold-change","Um plano perde 6 pontos certos. O outro perde 2 se não houver problema e 18 quando há problema. Com que chance do problema o segundo tem perda esperada estritamente menor?","p menor que 25%.",["p igual a 25% somente.","p maior que 25%.","Qualquer p entre 0 e 1."],"A perda esperada é 2+16p. Para ser inferior a 6, é necessário p<4/16."]
 ]),
 ...pool("retention",[
  ["percentage","Um relatório exige 8 aprovações em 10. A taxa é de 70%. Quantas aprovações faltaram?","Uma.",["Duas.","Três.","Nenhuma."],"70% de 10 são sete aprovações, uma a menos que a meta de oito."],
  ["compare-days","A meta semanal exige que o volume de descarte diminua. Havia 30 kg e depois 24 kg. Qual redução absoluta apoia a avaliação?","6 kg",["6%","24 kg","54 kg"],"Compare em quilogramas: 30−24=6."],
  ["small-prob","Chance de cobertura é 91%. Para aprovar, o risco de falhar precisa ser no máximo 8%. Qual a decisão?","Rejeitar, pois o risco complementar é 9%.",["Aceitar, pois 91 é maior que 8.","Aceitar, pois o risco é 1%.","Rejeitar, pois o risco é 91%."],"O evento de falha é complementar à cobertura. Sua chance é 100%−91%=9%."],
  ["weighted-groups","Em dois turnos, há 27 de 30 e 42 de 70 atendimentos completos. A meta é 70% no conjunto. Qual avaliação?","Falha por 1 ponto percentual.",["Passa por 5 pontos percentuais.","Empata em 70%.","Falha por 10 pontos percentuais."],"Soma-se 27+42=69 em 100, que fica um ponto abaixo de 70%."],
  ["sparsity","Uma equipe registrou 0 falhas em cinco operações. A regra de triagem usa taxa observada ≤2%. Qual afirmação é correta?","A triagem é satisfeita, mas a taxa real de falha pode ser positiva.",["A triagem falha porque foram só cinco.","A taxa real foi provada igual a zero.","O modelo garante que a próxima operação não falhará."],"A frequência observada é 0/5. Uma amostra sem falhas é compatível com uma chance real não nula."],
  ["max-min","O plano A tem sucesso em 98 de 100 testes, com maior perda de 29. B tem sucesso em 94 de 100, com maior perda de 10. A regra exige sucesso mínimo de 93% e perda máxima observada de 15. Qual passa?","Somente B.",["Somente A.","Ambos passam.","Nenhum passa."],"Ambos atendem à taxa mínima. A perda de A ultrapassa 15; B satisfaz as duas condições."],
  ["mean-switch","A mediana após um piloto diminui, mas a fração de casos acima do limite aumenta. O objetivo formal é reduzir essa fração. Que decisão a evidência sustenta?","A meta não foi alcançada, embora a medida central tenha melhorado.",["A intervenção cumpre a meta pela mediana menor.","As duas mudanças se anulam sempre.","A fração acima do limite não informa a meta."],"A métrica alvo é a fração acima do limite; ela variou no sentido contrário ao exigido."],
  ["no-future-guarantee","Uma proposta custa menos na média sob chance de adversidade de 15%. A análise mostra que ela só vence se a chance for menor que 20%. A chance real pode variar de 10% a 30%. Qual recomendação é sustentada?","Explicitar que a preferência depende de p e não é garantida em toda a faixa.",["Escolher a proposta em qualquer cenário, pois 15% foi calculado.","Descartar a possibilidade de p menor que 20%.","Considerar a faixa inteira favorável à proposta."],"A faixa cruza o limiar: há valores que sustentam a escolha e valores que a invertem."]
 ])
];
