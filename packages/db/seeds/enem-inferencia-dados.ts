import type {SeedBlock,SeedMaterial} from "./matematica-inicial.ts";
import type {ObjectiveRow} from "./objetivas-proporcao.ts";

export const dataInferenceSource="https://download.inep.gov.br/download/enem/matriz_referencia.pdf";
const reference:SeedBlock={
 kind:"reference",body:"INEP, Matriz de Referência do ENEM, Matemática, habilidade H24. Material original Atlas.",
 url:dataInferenceSource,rights:"LINK_ONLY — referência curricular, sem reprodução de questões."
};
function lesson(slug:string,title:string,blocks:SeedBlock[]):SeedMaterial{
 return {slug,skill:"ENEM-MT-24",title,kind:"lesson",blocks:[...blocks,reference]};
}
function exercise(slug:string,title:string,prompt:string,criteria:[string,number][]):SeedMaterial{
 return {
  slug,skill:"ENEM-MT-24",title,kind:"open_question",purpose:"independent_reasoning",family:slug,
  blocks:[{kind:"prompt",body:prompt},...criteria.map(([body,points])=>({kind:"rubric",body,points})),reference]
 };
}

export const dataInferenceContent=[
 lesson("enem-datainf-reading","Tabelas e gráficos como evidência",[
  {kind:"theory",body:"Objetivos: inferir padrões em registros, comparar taxas entre grupos de tamanhos diferentes e identificar que informação a visualização pode sustentar. Pré-requisitos: razão, porcentagem, leitura de eixos e unidades. Antes de inferir, leia título, população, período, unidade e escala. Uma variação na altura das barras depende da origem do eixo; uma diferença entre contagens de grupos depende do tamanho desses grupos. Interpretação rigorosa usa os valores e bases, além da aparência."},
  {kind:"example",body:"Um bairro registrou 72 usuários de bicicleta entre 360 entrevistados; outro registrou 48 entre 160. O primeiro tem maior número de ciclistas na amostra. O segundo tem maior proporção: 30% contra 20%. O gráfico de contagens serviria à primeira pergunta. Para avaliar prevalência na amostra, é necessário normalizar pelo denominador. A proporção combinada é (72+48)/(360+160)=120/520, cerca de 23,1%, e não a média simples 25%, pois os grupos têm tamanhos diferentes."},
  {kind:"theory",body:"Em gráfico de linhas, pontos indicam observações nos instantes marcados. Um segmento que une dois pontos pode representar uma interpolação, sem fornecer observações reais no intervalo. Variações acumuladas devem ser distinguidas de variações por período. Quando o eixo apresenta percentuais, a diferença direta dá pontos percentuais; para mudança relativa, divida a diferença pela base inicial. Uma categoria agregada pode ocultar direções diferentes em subgrupos."},
  {kind:"example",body:"Um gráfico mostra a presença em oficinas de 64% em março e 68% em abril. O eixo vertical vai de 60% a 70%. As alturas acima da base gráfica são 4 e 8 pontos, visualmente o dobro, mas a taxa de presença não dobrou. Ela cresceu 4 pontos percentuais, ou 4/64=6,25% em termos relativos. Leia a escala antes de traduzir a imagem em uma afirmação quantitativa."},
  {kind:"example",body:"Prática resolvida: uma tabela lista atendimentos mensais 35, 49 e 44. O total trimestral é 128. Há alta de 14 do primeiro para o segundo mês, seguida de queda de 5. O último mês fica 9 acima do primeiro. A observação sustenta aumento no saldo entre extremos e rejeita crescimento mês a mês. Síntese: diga quais linhas ou pontos sustentam a conclusão, confira a escala e preserve diferenças de interpretação como total versus taxa."}
 ]),
 lesson("enem-datainf-limits","Limites de inferência e comparações entre grupos",[
  {kind:"theory",body:"Objetivos: separar observação de generalização, reconhecer mudança de composição e examinar hipóteses alternativas para uma associação. Pré-requisitos: frequências, razão, média ponderada e taxas. Um resultado amostral descreve quem foi observado. Generalizar requer saber como a amostra foi selecionada e a qual população ela se refere. Associação indica que variáveis variam juntas nos dados; a direção causal exige evidências adicionais sobre fatores concorrentes, seleção e sequência temporal."},
  {kind:"example",body:"Entre 80 frequentadores de uma biblioteca, 60 dizem ler semanalmente. Isso descreve 75% dos entrevistados, mas entrevistar somente frequentadores favorece pessoas ligadas à leitura. Para estimar a participação em toda a cidade, convém selecionar moradores também fora da biblioteca, de modo que diferentes regiões e perfis possam ser representados. Recolher mais respostas apenas no mesmo lugar reduz a incerteza dentro daquele recorte, sem corrigir necessariamente a seleção."},
  {kind:"theory",body:"As taxas agregadas são médias ponderadas. Se a composição da população muda, a taxa total pode ir em direção diferente da taxa de cada grupo. Compare grupos pareados e calcule denominadores antes de atribuir o resultado a uma melhora ou piora. Uma associação com um resultado também pode depender de uma terceira variável, como período, intensidade de uso ou condição inicial."},
  {kind:"example",body:"Duas turmas têm avaliações de níveis distintos. Na turma A, passam 90 de 100 no nível introdutório e 4 de 10 no avançado. Na B, passam 19 de 20 no introdutório e 45 de 100 no avançado. B registra proporções superiores em ambos os níveis (95% contra 90% e 45% contra 40%). No total, A tem 94/110≈85,5% e B tem 64/120≈53,3%. A avalia mais gente no nível introdutório; a composição explica por que o ranking agregado se inverte."},
  {kind:"example",body:"Prática resolvida: um bairro instala sinais e os atrasos médios diminuem de 12 para 9 minutos. No mesmo período, um bairro comparável sem novos sinais cai de 13 para 10. A redução de 3 minutos nos dois casos é compatível com uma tendência comum e enfraquece a atribuição automática ao sinal. Outros fatores ainda podem diferir entre bairros. Síntese: declare o recorte, compare unidades e composição semelhantes e indique o que seria necessário para generalizar."}
 ]),
 exercise("enem-datainf-open-frequency","Contagem e proporção respondem a perguntas diferentes","Um levantamento registra 84 participantes entre 280 moradores do setor A e 54 entre 120 do setor B. Compare a contagem, a proporção em cada setor e a proporção conjunta. Julgue a afirmação de que a média das proporções dos setores é igual à proporção conjunta.",[
  ["Comparar contagens e calcular 30% em A e 45% em B.",40],
  ["Obter 138/400=34,5% para o conjunto.",30],
  ["Comparar com 37,5% e justificar o efeito de denominadores distintos.",30]
 ]),
 exercise("enem-datainf-open-axis","Conferência de eixo truncado","Uma escala de um gráfico parte de 90. Duas barras terminam em 94 e 98. Um comentarista diz que o indicador dobrou. Avalie a afirmação e calcule a variação relativa, sabendo que os valores são índices e que 94 é a base original.",[
  ["Explicar que as alturas a partir de 90 são 4 e 8.",30],
  ["Usar mudança real de 4 unidades do índice e base 94.",40],
  ["Obter cerca de 4,26% e rejeitar a conclusão de duplicação.",30]
 ]),
 exercise("enem-datainf-open-sample","Inferência com amostra de conveniência","Uma escola perguntou aos 48 alunos que estavam no clube de robótica se gostariam de uma nova oficina. 36 concordaram. Escreva uma conclusão válida sobre os entrevistados e proponha uma forma de estimar o interesse de toda a escola, explicando uma limitação da coleta original.",[
  ["Relatar 36/48=75% dentro do grupo entrevistado.",35],
  ["Identificar seleção de alunos com possível interesse prévio em robótica.",35],
  ["Propor coleta distribuída por turmas ou seleção aleatória entre todos os estudantes, com denominador explícito.",30]
 ]),
 exercise("enem-datainf-open-composition","Mudança de composição em duas unidades","No primeiro mês, uma clínica atendeu 80 casos simples com 72 altas e 20 complexos com 8 altas. No segundo, atendeu 40 simples com 38 altas e 60 complexos com 27 altas. Compare as taxas dos dois tipos e as totais. Justifique a aparente contradição.",[
  ["Calcular altas de 90% para 95% nos simples e de 40% para 45% nos complexos.",40],
  ["Calcular queda da taxa total de 80% para 65%.",30],
  ["Explicar que os complexos, de menor taxa, passaram a representar a maior parcela.",30]
 ])
] satisfies SeedMaterial[];

type Question=[slug:string,prompt:string,answer:string,distractors:[string,string,string],solution:string];
function pool(purpose:ObjectiveRow["purpose"],questions:Question[]):ObjectiveRow[]{
 const diagnostic=purpose==="diagnostic";
 const bands=diagnostic?[1,2,3] as const:[1,1,2,2,3,3,2,3] as const;
 if(questions.length!==bands.length)throw new Error("ENEM data inference pool size mismatch");
 return questions.map(([slug,prompt,answer,distractors,solution],index)=>({
  purpose,slug,prompt,answer,distractors,solution,difficulty:bands[index],
  dimension:index>=(diagnostic?2:6)?"transfer":"application"
 }));
}

export const objectiveDataInference=[
 ...pool("diagnostic",[
  ["peak","Uma tabela registra entregas de 58, 73 e 64 na segunda, terça e quarta, respectivamente. Quando foi o pico observado?","Terça-feira",["Segunda-feira","Quarta-feira","Os três dias"],"O maior valor entre as três observações é 73, na terça."],
  ["missing-period","Uma tabela registra medidas somente em maio e agosto. Qual conclusão sobre junho é justificável a partir dessa tabela?","Junho não tem medição observada.",["Junho vale a média das duas medidas.","Junho é igual a maio.","Junho tem valor zero."],"Sem observação para junho, o mês não tem valor conhecido nos dados."],
  ["coverage","Uma pesquisa sobre recreação foi enviada somente aos membros de um clube esportivo. Qual recorte os resultados descrevem diretamente?","Os membros que responderam.",["Todos os moradores da cidade.","Todos os clubes esportivos do estado.","Quem nunca pratica esporte."],"As respostas observadas são de membros respondentes. Outros grupos ficaram fora da coleta."]
 ]),
 ...pool("practice",[
  ["total-count","Uma tabela apresenta 14, 20 e 11 consertos nas três primeiras semanas, sem sobreposição. Quantos consertos foram registrados no total?","45",["34","31","35"],"Somar as três contagens dá 14+20+11=45."],
  ["monotonic","Uma série mensal tem valores 7, 9, 8 e 11. Qual afirmação vale?","O último valor supera o primeiro, com uma queda intermediária.",["Houve crescimento em todos os intervalos.","O último é igual ao primeiro.","A maior medida foi 9."],"Do segundo para o terceiro mês houve queda de 9 a 8; de 7 a 11 houve crescimento líquido."],
  ["base","Uma cooperativa A reaproveita 24 de 80 caixas e B reaproveita 32 de 160. Qual tem maior proporção?","A, com 30% contra 20%.",["B, pois 32 supera 24.","Ambas 25%.","A, com 24% contra 16%."],"Compare 24/80=30% e 32/160=20%, usando os totais correspondentes."],
  ["pictogram","Cada símbolo cheio em um pictograma representa 8 bicicletas, e meio símbolo representa 4. Se uma categoria exibe 3 símbolos cheios e meio, qual é a contagem?","28",["24","32","35"],"Os símbolos inteiros dão 24 e o meio fornece mais 4."],
  ["weighted","Um turno tem 12 respostas positivas em 20 e outro, 9 em 30. Qual percentual conjunto é correto?","42%",["45%","21%","70%"],"Há 21 respostas positivas em 50, resultando em 42%."],
  ["accumulation","Um gráfico de produção acumulada indica 36 ao fim do primeiro dia, 72 no segundo e 95 no terceiro. Quantas unidades foram produzidas no terceiro dia?","23",["95","59","36"],"A diferença de totais acumulados de dias consecutivos fornece o valor do terceiro dia: 95−72=23."],
  ["scale","Duas barras começam na marca 70 e terminam em 75 e 85. O que a segunda altura, três vezes maior no desenho, informa sobre o valor representado?","Os valores registrados são 75 e 85, sem triplicação da medida.",["O segundo valor é 225.","O primeiro valor é 5.","O segundo valor supera o primeiro em 200%."],"As alturas são medidas sobre base gráfica 70; a leitura correta usa as extremidades."],
  ["missing-data","Uma planilha usa traço para indicar bairros sem resposta. Por que substituir o traço por zero pode alterar a conclusão?","Zero é uma contagem observada e muda a média como se houvesse registro.",["O traço sempre representa exatamente uma ocorrência.","A substituição preserva todas as médias.","Zero aumenta necessariamente a maior frequência."],"Falta de resposta não equivale a ausência do fenômeno. Incluir zero aumenta o denominador da média sem evidência."]
 ]),
 ...pool("module_check",[
  ["units","Um gráfico indica vendas em milhares. Uma barra atinge 2,4. Quantas unidades ela representa?","2.400",["24","240","24.000"],"Cada unidade do eixo corresponde a mil vendas; 2,4·1000=2400."],
  ["delta","As medidas de nível foram 12, 20 e 17. Em quanto caiu do segundo para o terceiro registro?","3 unidades",["5 unidades","8 unidades","17 unidades"],"Comparar somente essas duas observações dá 20−17=3."],
  ["quick-rate","Uma linha sai de 14 unidades em t=2 e chega a 26 em t=6. Qual é a taxa média no trecho?","3 unidades por intervalo de tempo",["12 unidades por intervalo de tempo","2 unidades por intervalo de tempo","6 unidades por intervalo de tempo"],"O valor varia em 12 e o tempo em 4; divida 12 por 4."],
  ["percentage-points","A frequência de um evento passou de 18% a 21%. Qual variação em pontos percentuais está fundamentada?","3",["16,7","21","39"],"A subtração direta entre porcentagens produz 3 pontos percentuais."],
  ["weighted-after","Em um serviço, 18 de 30 solicitações internas e 14 de 70 externas foram resolvidas. A equipe espera dobrar o número de solicitações internas e manter as taxas e as externas. Qual a taxa total prevista?","50/130, aproximadamente 38,5%",["32/100, exatamente 32%","(60%+20%)/2, exatamente 40%","64/130, aproximadamente 49,2%"],"Com o dobro das internas, espera-se 36 resolvidas em 60, além das 14 externas em 70. O total previsto é 50/130."],
  ["ratio-change","Em uma estação, houve 20 falhas em 100 ciclos e depois 24 em 150. Qual conclusão preserva as duas medidas?","A contagem aumentou e a proporção caiu de 20% para 16%.",["Ambas aumentaram.","Ambas caíram.","A proporção subiu 4 pontos percentuais."],"A contagem sobe de 20 a 24. Dividir pelos totais dá 20% e 16%."],
  ["association","Uma tabela mostra que os chamados aumentaram durante dias chuvosos. Qual conclusão é sustentada somente por isso?","Houve associação no recorte; fatores concorrentes ainda precisam ser examinados.",["A chuva causou exclusivamente todos os chamados.","Chuva e chamados nunca se relacionam.","A causa inversa está demonstrada."],"Uma tabela comparativa demonstra a associação observada, mas não resolve por si só seleção e fatores concorrentes."],
  ["grouping","O total avaliado é maior, embora cada setor tenha menos casos que antes segundo tabelas separadas. Que questão deve aparecer primeiro na verificação?","Se as tabelas cobrem os mesmos setores e as mesmas unidades de contagem.",["Se todas as células estão centralizadas.","Se os dados foram impressos em papel.","Se todas as linhas têm a mesma cor."],"Uma divergência desse tipo exige conferir escopo e unidade antes de somar ou comparar."]
 ]),
 ...pool("proficiency",[
  ["range","Registros de espera são 6, 9, 12 e 16 minutos. Qual a amplitude observada?","10 min",["6 min","16 min","22 min"],"A amplitude é o maior menos o menor valor: 16−6=10."],
  ["time-categories","Um gráfico ordena as categorias A, B e C pelo nome. A linha sobe de A para C. O que isso descreve?","Os valores das categorias crescem na ordem apresentada.",["O indicador cresceu com o tempo.","Há uma velocidade de aumento entre os meses.","O resultado é necessariamente uma previsão."],"O eixo categórico é uma ordem de nomes, não uma cronologia."],
  ["prop-count","Em uma amostra, 27 de 45 serviços foram concluídos. Se 10 concluídos adicionais forem inseridos, aumentando também o total de serviços na amostra, qual a nova proporção?","37/55",["37/45","27/55","27/45"],"Ao acrescentar dez serviços concluídos, aumentam tanto o numerador quanto o denominador."],
  ["change-base","Uma tabela indexa um preço em 100 no ano inicial e 117 no segundo. Qual variação relativa está registrada?","17%",["117%","0,17%","1,17%"],"O índice é medido em uma base 100; a alta relativa é (117−100)/100."],
  ["group-rate","Na turma A, há 40 de 50 acertos em uma atividade; na B, 75 de 100. Se forem retirados 5 erros de A por duplicação confirmada, qual a nova taxa de A?","40/45, cerca de 88,9%",["35/45, cerca de 77,8%","40/50, exatamente 80%","45/50, exatamente 90%"],"A correção remove cinco tentativas erradas e preserva todos os acertos."],
  ["combine","Dos 200 respondentes, 80 usam ônibus. A pesquisa recebe mais 50 respostas, entre as quais 35 usuários de ônibus. Qual é a taxa final?","46%",["40%","55%","57,5%"],"Somam-se 115 usuários em 250 respondentes; 115/250=46%."],
  ["mismatch","Um painel mostra alta de 12 para 18 ocorrências. O primeiro número representa uma semana e o segundo, duas. Qual comparação normalizada é adequada?","12 por semana contra 9 por semana.",["12 por semana contra 18 por semana.","6 por semana contra 18 por semana.","30 ocorrências por semana nos dois períodos."],"A medida do segundo período deve ser dividida por dois para obter a mesma unidade."],
  ["change-in-mix","As taxas de sucesso são 90% em casos simples e 50% em complexos, em ambos os meses. A fração de casos complexos aumenta. O que acontece com a taxa total?","Diminui, pois cresce o peso do grupo de menor sucesso.",["Aumenta pela mesma quantidade.","Não muda, pois as duas taxas estão fixas.","Fica necessariamente abaixo de 50%."],"A taxa agregada é média ponderada. Reforçar o peso de 50% reduz a média sem mudar as taxas internas."]
 ]),
 ...pool("retention",[
  ["count-three","Uma tabela mostra zero, 3 e 7 interrupções em três datas. Quantas interrupções ocorreram nesses registros?","10",["7","3","13"],"As contagens somam 0+3+7=10."],
  ["reading-mode","Os valores de quatro barras são 8, 4, 10 e 6, nessa ordem. Qual barra mostra o menor valor?","A segunda.",["A primeira.","A terceira.","A quarta."],"O menor valor é 4 e aparece na segunda barra."],
  ["compare-exposure","Uma rota tem 9 defeitos em 30 km; outra, 12 em 60 km. Qual tem maior concentração por km?","A primeira, com 0,30 contra 0,20.",["A segunda, com 0,30 contra 0,20.","As duas, com 0,25.","A primeira, com 9 contra 12 defeitos por km."],"Normalize pelo comprimento. Os valores são 9/30 e 12/60."],
  ["trend","O número de inscrições em três edições foi 55, 60 e 66. Qual crescimento relativo da primeira à última?","20%",["11%","16,7%","120%"],"O acréscimo de 11 representa 11/55=20% da edição inicial."],
  ["net-month","Um relatório de saldo acumulado em relação ao início marca +14 no primeiro mês, +9 no segundo e +20 no terceiro. O que aconteceu no segundo mês isoladamente?","Houve perda líquida de 5.",["Houve ganho líquido de 9.","Houve perda líquida de 9.","Houve ganho líquido de 23."],"O saldo acumulado desceu de +14 para +9; a contribuição isolada é −5."],
  ["relative-base","Uma avaliação tem 45 acertos em 75 respostas. Outra possui 54 acertos. Quantas respostas totais a segunda precisaria ter para empatar em percentual?","90",["81","75","108"],"A primeira tem 60% de acertos. Impor 54/t=0,60 dá t=90."],
  ["self-selection","Pessoas voluntárias em uma pesquisa de aplicativo relatam satisfação alta. Qual condição reforça a generalização para todos os usuários?","Uma amostra que também represente usuários que não se voluntariaram.",["Uma campanha para divulgar os mesmos resultados.","Remover as respostas de menor nota.","Aumentar apenas o número de voluntários entre fãs do aplicativo."],"A autoseleção pode favorecer respostas de certos perfis. Representar usuários ausentes reduz esse viés potencial."],
  ["control","Uma escola viu aumento de notas após trocar o horário de estudo; no mesmo período, uma escola similar sem mudança teve o mesmo aumento. Que inferência é mais rigorosa?","O aumento isolado oferece evidência insuficiente para atribuí-lo ao novo horário.",["A troca causou toda a melhora.","Uma influência comum é impossível.","O novo horário piorou necessariamente as notas."],"A melhora também ocorreu sem a troca, de modo que uma tendência comum é uma explicação alternativa."]
 ])
];
