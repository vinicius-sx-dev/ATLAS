import type {SeedBlock, SeedMaterial} from "./matematica-inicial.ts";
import type {ObjectiveRow} from "./objetivas-proporcao.ts";

export const statisticalArgumentSource="https://download.inep.gov.br/download/enem/matriz_referencia.pdf";
const skill="ENEM-MT-29";
const reference:SeedBlock={
 kind:"reference",body:"INEP, Matriz de Referência do ENEM, Matemática, habilidade H29. Desenvolvimento original Atlas.",
 url:statisticalArgumentSource,rights:"LINK_ONLY — referência curricular, sem reprodução de questões."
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

export const statisticalArgumentContent=[
 lesson("enem-statarg-summary","Escolher e defender um resumo estatístico",[
  {kind:"theory",body:"Objetivos: escolher média, mediana, proporção ou uma medida de dispersão conforme a pergunta, mostrar limites da medida e justificar comparações. Pré-requisitos: frequência, porcentagem, média e leitura de dados. A média aritmética divide a soma pelo número de observações e responde a perguntas que redistribuem um total. A mediana ordena os valores e divide a distribuição em duas metades; em quantidade par, é a média dos dois valores centrais. A mediana pode representar bem um valor típico quando poucos resultados extremos deslocam a média. Nenhuma das duas medidas informa sozinha a regularidade ou o maior valor."},
  {kind:"example",body:"Uma oficina registrou tempos de 6, 7, 7, 8 e 22 min. A média é 50/5=10 min, e a mediana é 7 min. Para estimar a duração típica dessas cinco passagens, a mediana descreve melhor o conjunto central; quatro observações não passam de 8 min. Para distribuir 50 min entre cinco tarefas hipoteticamente iguais, a média de 10 min é a resposta. Se o compromisso for atender cada pessoa em até 15 min, ambas as medidas ocultam o caso de 22 min; use o máximo ou a proporção acima do limite."},
  {kind:"theory",body:"A amplitude mede a diferença entre maior e menor. A variância é a média dos quadrados dos desvios em relação à média, quando se descreve todo o conjunto observado. O desvio padrão é a raiz da variância e tem a mesma unidade dos dados. Um mesmo centro admite larguras diferentes. Quando os registros têm unidades ou escalas diferentes, converter as unidades é parte da justificativa. Fixar o recorte e o critério antes de comparar reduz a chance de escolher a medida apenas porque ela favorece uma conclusão."},
  {kind:"example",body:"A=(4,6,8) e B=(1,6,11) têm média 6. Para A, a média dos quadrados dos desvios é (4+0+4)/3=8/3. Para B é (25+0+25)/3=50/3. O desvio padrão de A é menor, pois a raiz quadrada é crescente para valores não negativos. Isso sustenta maior regularidade no recorte observado. Se a pergunta fosse apenas qual conjunto tem maior média, a conclusão seria empate."},
  {kind:"example",body:"Prática resolvida: uma central chama de 'atraso' qualquer espera acima de 8 min. Antes houve esperas 5, 5, 5, 9 e 11; depois 6, 6, 7, 8 e 8. A média é 7 min nos dois períodos. A taxa de atrasos cai de 2/5 para 0/5, então o critério escolhido melhora apesar da média constante. Síntese: determine qual propriedade está em jogo, escolha a medida correspondente, faça a conta e diga até onde os dados sustentam a conclusão."}
 ]),
 lesson("enem-statarg-chance","Sustentar argumentos sobre chance",[
  {kind:"theory",body:"Objetivos: explicitar o modelo de probabilidade, comparar eventos e reconhecer limites de previsões individuais. Pré-requisitos: frações, eventos, contagem e leitura de tabelas. Uma probabilidade teórica precisa de um modelo de resultados possíveis, com hipóteses sobre equiprobabilidade ou pesos. Uma proporção observada descreve o histórico e pode estimar um padrão se as condições forem semelhantes. Probabilidade baixa permite que o evento aconteça; probabilidade alta permite que não aconteça. O resultado de uma única repetição não refuta, por si só, uma previsão probabilística."},
  {kind:"example",body:"Um saco tem 5 fichas azuis e 3 verdes, indistinguíveis ao toque. Uma retirada uniforme dá chance 3/8 de verde. Se a primeira sair verde e não for reposta, a próxima chance de verde muda para 2/7. Com reposição e nova mistura, ela permanece 3/8. Uma previsão do segundo resultado deve dizer qual mecanismo se aplica; assumir independência sem reposição distorce a justificativa."},
  {kind:"theory",body:"Para comparar probabilidades condicionais em tabelas, selecione primeiro o denominador que corresponde à condição. Se a pergunta for a chance de falha dado que a linha de produção é A, o total é o número de itens da linha A, não o total de falhas em todas as linhas. Inverter a condição troca o grupo de referência. Uma estratégia repetida pode ter frequência média esperada alta sem garantir sucesso em cada tentativa. Quando se comparam apostas ou sorteios didáticos sem dinheiro real, chance de ganhar e quantidade média de pontos são critérios diferentes."},
  {kind:"example",body:"Uma feira científica distribui fichas de simulação. Na mesa A, 12 de 120 tentativas alcançaram a pontuação máxima; na B, 10 de 50. A tem mais sucessos em número absoluto, mas B tem frequência de sucesso maior, 20% contra 10%. Entre as 22 tentativas bem-sucedidas, a fração que veio de A é 12/22. Esse valor não é chance de sucesso na mesa A; é a distribuição da origem condicionada a já haver sucesso."},
  {kind:"example",body:"Prática resolvida: um jogo didático A dá 2 pontos com chance 3/4 e 0 nos demais casos. B dá 5 com chance 1/3 e 0 nos demais casos. Para maximizar a chance de pontuar na próxima rodada, A é preferível. Para maximizar pontos médios sob repetição do mesmo modelo, B tem 5/3 ponto, acima dos 3/2 de A. O valor esperado não é um resultado possível de uma rodada. Síntese: declare o evento, a condição e o critério de comparação e não transforme chance em garantia."}
 ]),
 exercise("enem-statarg-open-center","Resumo de uma distribuição assimétrica","Os tempos, em minutos, são 8, 8, 9, 9, 10 e 28. Calcule média e mediana. Defenda uma medida para representar o atendimento típico e escolha outra informação para verificar se todos os atendimentos ficaram até 15 min.",[
  ["Calcular a média 12 e a mediana 9.",35],
  ["Justificar a mediana pela concentração de cinco registros entre 8 e 10 e pela influência do extremo na média.",35],
  ["Usar 28 como máximo ou apontar 1 de 6 acima de 15, concluindo que nem todos atenderam ao limite.",30]
 ]),
 exercise("enem-statarg-open-reliability","Centro igual e regularidade diferente","Um equipamento tem saídas medidas de 8, 10, 10 e 12; outro de 6, 10, 10 e 14. A regra exige que a saída de cada rodada fique de 8 a 12, inclusive. Compare média, taxa de conformidade e amplitude. Use os resultados para avaliar a frase 'ambos têm a mesma regularidade porque suas médias são iguais'.",[
  ["Calcular média 10 para os dois.",25],
  ["Obter conformidade de 4/4 e 2/4 e amplitudes 4 e 8.",45],
  ["Explicar por que a frase não acompanha a dispersão nem a conformidade.",30]
 ]),
 exercise("enem-statarg-open-conditional","Duas perguntas a partir da mesma tabela","Um teste simulado registrou na linha A 10 defeitos entre 40 peças e na B 12 entre 120. Qual linha teve maior taxa de defeitos? Entre todas as peças defeituosas, qual linha teve maior participação? Justifique a eventual diferença entre as respostas.",[
  ["Calcular 25% em A e 10% em B.",35],
  ["Calcular 10/22 para A e 12/22 para B entre as defeituosas.",35],
  ["Explicar que as perguntas condicionam, respectivamente, à linha e ao defeito.",30]
 ]),
 exercise("enem-statarg-open-draw","Modelo de retirada e justificativa probabilística","Uma urna tem 4 fichas claras e 5 escuras. A primeira ficha sorteada uniformemente foi clara. Compare a probabilidade de a segunda ser clara com e sem reposição. Em cada caso, a probabilidade obtida permite garantir a cor da segunda ficha? Explique.",[
  ["Com reposição, calcular 4/9 sob nova mistura uniforme.",30],
  ["Sem reposição, calcular 3/8 e associar a mudança à composição.",40],
  ["Explicar que ambas estão entre 0 e 1 e nenhuma das cores fica garantida.",30]
 ])
] satisfies SeedMaterial[];

type Question=[slug:string,prompt:string,answer:string,distractors:[string,string,string],solution:string];
function pool(purpose:ObjectiveRow["purpose"],questions:Question[]):ObjectiveRow[]{
 const diagnostic=purpose==="diagnostic";
 const bands=diagnostic?[1,2,3] as const:[1,1,2,2,3,3,2,3] as const;
 if(questions.length!==bands.length)throw new Error("ENEM statistical argument pool size mismatch");
 return questions.map(([slug,prompt,answer,distractors,solution],index)=>({
  purpose,slug,prompt,answer,distractors,solution,difficulty:bands[index],
  dimension:index>=(diagnostic?2:6)?"transfer":"application"
 }));
}
export const objectiveStatisticalArgument=[
 ...pool("diagnostic",[
  ["middle","Em 2, 7, 9, 11 e 15, qual valor divide os dados já ordenados em duas partes com o mesmo número de observações?","9",["7","11","15"],"A mediana ocupa a posição central, com dois registros de cada lado."],
  ["largest","Uma fila deve manter toda espera em até 10 min. Qual resumo é suficiente para verificar o critério?","O máximo observado.",["Somente a média.","Somente a moda.","Somente o número de esperas."],"O maior tempo é suficiente para saber se alguma espera ultrapassou 10."],
  ["improbable","Um evento tem chance prevista de 2% em cada tentativa. Ele acontece uma vez na primeira tentativa. Qual conclusão é defensável?","Um resultado raro é possível e uma ocorrência isolada não invalida o modelo.",["A probabilidade verdadeira tem de ser 100%.","O valor previsto era zero.","Como ocorreu uma vez, ocorrerá sempre."],"Probabilidade de 2% admite sucesso. Um caso único oferece evidência limitada sobre a chance."]
 ]),
 ...pool("practice",[
  ["mean-fill","Uma equipe quer repartir 51 min observados em três atendimentos em durações iguais fictícias, preservando o total. Qual resumo fornece a duração?","Média de 17 min.",["Mediana de 17 min, qualquer que seja a lista.","Amplitude de 48 min.","Moda de 51 min."],"A média é o total dividido pelo número de observações: 51/3=17."],
  ["random-one","Um saquinho tem uma ficha vermelha e três azuis. Em uma retirada uniforme, qual chance de vermelho é defensável?","1/4",["1/3","3/4","1/2"],"Há uma ficha favorável entre quatro igualmente prováveis."],
  ["robust-center","Em 5, 6, 7, 8 e 49, qual resumo melhor descreve a posição central robusta ao 49?","Mediana 7.",["Média 15.","Amplitude 44.","Máximo 49."],"A mediana ocupa a posição central; o extremo afeta a média mais diretamente."],
  ["regularity","A=(5,6,7) e B=(2,6,10) têm média 6. Qual argumento favorece A se a prioridade é amplitude menor?","A tem amplitude 2 e B tem amplitude 8.",["As amplitudes são iguais pela média igual.","B tem amplitude 4 e A tem 5.","A tem maior máximo."],"Subtraia mínimo de máximo: 7−5=2 e 10−2=8."],
  ["variance","Compare A=(2,4,6) e B=(0,4,8). Qual justificativa sobre variância populacional vale?","A variância de B é quatro vezes a de A.",["B tem o dobro da variância de A.","Variâncias iguais, pois as médias são 4.","A variância de A é maior."],"Em B, cada desvio da mesma média dobra; os desvios quadráticos são multiplicados por quatro."],
  ["conditional-selection","De 40 participantes de manhã, 10 completam a tarefa; de 20 à tarde, 8 completam. Se a pessoa escolhida veio à tarde, qual frequência de conclusão sustenta uma estimativa para o grupo?","40%",["25%","30%","8/18"],"A condição é vir à tarde. Use 8/20 e não o total de concluintes."],
  ["outlier","Uma lista de sete valores tem mediana na quarta posição. A maior observação aumenta e continua sendo a maior. O que se conclui?","A mediana se mantém e a média aumenta.",["Média e mediana se mantêm.","A mediana aumenta e a média cai.","Somente a mediana aumenta."],"A posição central não mudou. Como a soma dos registros cresceu, a média cresce."],
  ["replacement","Uma caixa tem quatro cartões verdes e seis brancos. Por que 0,4² não calcula a chance de dois verdes em retiradas sem reposição?","A segunda chance condicionada ao primeiro verde é 3/9, não 0,4.",["A primeira chance é 6/10.","As retiradas sem reposição são sempre independentes.","O produto teria de somar 1."],"Após um verde sair restam três verdes em nove cartões, alterando a probabilidade do segundo evento."]
 ]),
 ...pool("module_check",[
  ["even-center","Os tempos ordenados são 5, 9, 11 e 16 min. Qual é a mediana?","10 min",["9 min","11 min","10,25 min"],"Com quatro registros, a mediana é a média dos centrais: (9+11)/2."],
  ["certainty","Um evento tem probabilidade 1 no modelo declarado. Qual interpretação vale para os resultados previstos pelo modelo?","O evento é certo nesse modelo finito.",["O evento é impossível.","O evento tem chance de 1%.","O evento ocorre só uma vez em dez."],"Probabilidade um corresponde à certeza no modelo finito considerado."],
  ["rare-vs-never","Uma operação produziu 2 erros em 200 casos. Qual frase descreve a frequência observada?","Houve taxa de 1%, sem ausência total de erros.",["Ocorreu taxa de 0,1%.","Foram 2% de erros.","Não houve erros porque a taxa foi baixa."],"Dois em duzentos equivale a um em cem."],
  ["unit-spread","Um desvio padrão de 0,4 m é expresso em centímetros. Qual número preserva a mesma dispersão?","40 cm",["4 cm","0,004 cm","4000 cm"],"Multiplique a unidade linear por 100; a raiz da variância volta à unidade original."],
  ["metric-choice","Dois grupos têm média 15. A tem máximo 19; B tem máximo 26. O requisito é nenhum valor acima de 22. Qual argumento verifica a conformidade?","A cumpre e B não, pelos máximos 19 e 26.",["Ambos cumprem, pois a média é 15.","B cumpre porque tem máximo maior.","Nenhum cumpre porque o limite é acima da média."],"O limite é individual. Basta um valor 26 para B falhar; máximo 19 garante todos em A."],
  ["without","De 12 cartões, 5 são azuis. Dois são sorteados sem reposição. Qual expressão justifica a chance de ambos não azuis?","7/12 × 6/11",["7/12 × 7/12","5/12 × 4/11","7/12 + 6/11"],"Há sete não azuis primeiro. Condicionado a um não azul sair, restam seis em onze."],
  ["expectation","Um jogo didático oferece 4 pontos com chance 1/2 e 0 caso contrário. Qual argumento interpreta corretamente a média teórica de 2?","A média em muitas rodadas tende a 2 sob repetições independentes do modelo.",["Cada rodada entrega exatamente 2 pontos.","O primeiro resultado precisa ser 2.","É obrigatório alternar 0 e 4."],"O valor esperado pondera resultados pela chance. Uma rodada só pode render zero ou quatro."],
  ["order-and-meaning","Uma pesquisa exibe 18 acertos em 100 tentativas de A e 12 em 40 de B. Para defender maior chance empírica em B, qual evidência serve?","B tem taxa 30%, acima dos 18% de A.",["B tem apenas 12 acertos, logo vence.","A tem mais acertos e por isso B vence.","O total combinado 30/140 é a chance de B."],"Compare proporções dentro dos grupos para respeitar a condição de pertencer a B ou a A."]
 ]),
 ...pool("proficiency",[
  ["mode-context","Em 2, 3, 3, 4 e 6 ocorrências por dia, qual medida informa a contagem que mais se repetiu?","Moda, igual a 3.",["Média, igual a 3.","Mediana, igual a 4.","Amplitude, igual a 6."],"A moda é o valor de maior frequência, aqui três, observado duas vezes."],
  ["whole-event","Uma roleta uniforme tem 10 setores, dos quais 3 verdes. Qual a chance do complementar de verde?","7/10",["3/10","7/3","3/7"],"Há sete setores de outras cores. Logo 1−3/10=7/10."],
  ["transform","Para converter todos os dados de metros a centímetros, qual operação descreve a passagem da variância em m² para a mesma variância em cm²?","Multiplicar por 10000.",["Multiplicar por 100.","Dividir por 10000.","Manter o valor numérico."],"Cada desvio é multiplicado por 100, então seu quadrado é multiplicado por 100²."],
  ["stability","Tempos de A são 10, 10, 10 min e de B, 8, 10, 12 min. Para defender regularidade absoluta em A nesse recorte, qual medida basta?","A amplitude de A é zero.",["A média de A é 10.","A mediana de B é 10.","O gráfico tem três dias."],"Uma amplitude zero demonstra que todos os valores observados são iguais."],
  ["union","Entre 50 estudantes, 16 leem ficção, 14 leem poesia e 6 leem ambos. Para justificar a chance empírica de escolher alguém que lê pelo menos um desses gêneros, qual numerador usar?","24",["30","36","6"],"Some 16+14 e subtraia seis, que pertencem aos dois conjuntos e seriam contados em dobro."],
  ["points-rule","Um cenário A dá 9 pontos com chance 1/4. B dá 4 com chance 2/3. O restante dá zero. Qual favorece maior pontuação esperada?","B, pois 8/3 supera 9/4.",["A, pois 9 supera 4.","A, pois a chance 1/4 é maior.","Empate de 13 pontos."],"Compare as médias ponderadas: A=9/4 e B=8/3. Multiplicar ambas por 12 dá 27 e 32."],
  ["compare-percentiles","A mediana de espera de uma fila caiu. Por que isso é insuficiente para defender que o pior atendimento melhorou?","O maior valor pode aumentar mesmo quando o valor central cai.",["A mediana sempre é o máximo.","O pior caso é necessariamente o valor central.","Uma mediana menor implica empate no máximo."],"A mediana depende dos valores centrais ordenados. Outros pontos podem variar em direções diferentes."],
  ["sample-v-model","Em 20 lançamentos de uma moeda declarada justa, saíram 13 caras. Qual frase é compatível com o modelo?","13/20 é frequência observada; a previsão de 1/2 não exige equilíbrio exato em 20 jogadas.",["A probabilidade futura mudou automaticamente para 13/20.","Uma moeda justa produz dez caras obrigatoriamente.","A chance de cara acabou após a 13ª ocorrência."],"Frequência finita flutua. Um resultado desigual é possível sob lançamentos independentes e moeda justa."]
 ]),
 ...pool("retention",[
  ["quartet","Uma série é 4, 6, 6 e 10. Qual média descreve a soma redistribuída igualmente?","6,5",["6","7","26"],"A soma 26, dividida por quatro, dá 6,5."],
  ["fraction","Em uma escolha uniforme entre oito cartões, dois trazem uma estrela. Qual a chance de selecionar uma estrela?","1/4",["1/8","1/2","3/4"],"Divida as duas ocorrências favoráveis pelos oito cartões."],
  ["shift","Some 5 a todas as observações de um conjunto. O que acontece com a amplitude?","Permanece igual.",["Aumenta 5.","Multiplica por 5.","Diminui 5."],"A diferença entre máximo e mínimo é conservada quando os dois recebem o mesmo acréscimo."],
  ["independent","Duas retiradas independentes dão, cada uma, chance 2/3 de sucesso. Qual chance de sucesso em ambas?","4/9",["2/3","1/3","8/9"],"Multiplique as chances independentes: (2/3)²=4/9."],
  ["dispersion-target","Em A=(1,4,7) e B=(3,4,5), qual argumento suporta usar B se a queda e a alta em relação a 4 devem ser no máximo 2?","Nenhum valor de B se afasta mais de 1; A tem afastamentos de 3.",["As médias empatam, logo ambos atendem.","A atende, pois seu intervalo de valores é maior.","B falha porque seus valores não são todos iguais."],"Os desvios absolutos máximos são 1 e 3. Só B satisfaz o limite de 2."],
  ["condition-inverse","De 90 itens, 30 vêm do fornecedor C, dos quais 6 são falhos. No total, 12 itens são falhos. Qual chance empírica de origem C dado que um item falhou?","1/2",["1/5","1/3","1/15"],"A condição é falha, portanto selecione entre 12 falhos, dos quais seis vêm de C."],
  ["equal-means","O orçamento por visita baseia-se na soma total, e duas turmas têm média igual mas tamanhos diferentes. Qual argumento sobre gastos totais é válido?","Se a média for positiva, a turma maior custa mais no total.",["As turmas custam sempre o mesmo.","A média só pode ser usada se as turmas tiverem seis pessoas.","A turma menor sempre custa mais."],"O total é média multiplicada pelo número de visitas. A média positiva comum não cancela tamanhos diferentes."],
  ["at-least-model","Um alarme didático tem probabilidade independente de falhar de 1/5 em cada um de dois testes. Um argumento diz que a chance de ao menos uma falha é 2/5. Como corrigi-lo?","Subtrair a chance de falhar nos dois: 2/5−1/25=9/25.",["Usar 1/25 porque só uma falha é possível.","Usar 4/5, complementar de uma falha.","Somar 1/25 a 2/5."],"A soma simples conta duas vezes o caso em que ambos falham; a interseção tem chance (1/5)²."]
 ])
];
