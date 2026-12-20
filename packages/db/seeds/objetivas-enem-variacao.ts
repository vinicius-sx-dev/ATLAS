import type {ObjectiveRow} from "./objetivas-proporcao.ts";

type Question = [slug: string, prompt: string, answer: string, distractors: [string,string,string], solution: string];

function pool(purpose: ObjectiveRow["purpose"], questions: Question[], diagnostic = false): ObjectiveRow[] {
 const bands = diagnostic ? [1,2,3] as const : [1,1,2,2,3,3,2,3] as const;
 if (questions.length !== bands.length) throw new Error("ENEM variation question pool size mismatch");
 return questions.map(([slug,prompt,answer,distractors,solution], i) => ({
  purpose, slug, prompt, answer, distractors, solution, difficulty: bands[i],
  dimension: i >= (diagnostic ? 2 : 6) ? "transfer" : "application"
 }));
}

export const objectiveVariation = [
 ...pool("diagnostic", [
  ["collection","Uma campanha recolheu 75 kg em março e 93 kg em abril. Qual foi a variação absoluta?","18 kg",["24 kg","18%","93 kg"],"A diferença na unidade original é 93−75=18 kg."],
  ["participation","A adesão a uma oficina passa de 32% para 40%. Quantos pontos percentuais foram ganhos?","8",["25","40","72"],"A diferença direta entre participações é 40−32=8 pontos percentuais."],
  ["baseline","O número de chamados passa de zero a cinco. Qual comparação é válida?","Houve cinco chamados a mais, com variação percentual indefinida.",["Houve aumento de 500%.","Houve aumento de 5%.","A mudança absoluta é indefinida."],"A diferença é 5−0. Dividir pelo valor inicial zero impede calcular a taxa relativa."]
 ], true),
 ...pool("practice", [
  ["returns","De 60 embalagens distribuídas, 15 voltaram para reuso. Qual foi a fração percentual devolvida?","25%",["15%","45%","75%"],"A base é o total distribuído; 15/60=0,25."],
  ["interval","Um tanque ganhou 84 L em 7 minutos. Qual foi a taxa média de ganho?","12 L/min",["7 L/min","84 L/min","588 L/min"],"Divida a mudança líquida pelo tempo: 84/7=12."],
  ["sales","Um bazar passa de 180 para 216 vendas. Qual é a variação relativa?","20%",["36%","16,7%","120%"],"A diferença de 36 representa 36/180=20% do total inicial."],
  ["crowd","Eventos A e B ganharam 40 pessoas cada. Antes, A tinha 200 e B tinha 100. Qual cresceu mais proporcionalmente?","B, com 40% ante 20% de A.",["A, porque sua base é maior.","Ambos 40%.","Ambos 20%."],"Dividir o mesmo acréscimo pelas bases 100 e 200 produz taxas diferentes."],
  ["travel","Uma viagem percorre 24 km em meia hora e 36 km nas duas horas seguintes. Qual é a velocidade média total?","24 km/h",["33 km/h","30 km/h","60 km/h"],"Divida os 60 km totais pelas 2,5 horas de viagem."],
  ["successive","Uma tarifa de R$ 150 sobe 40% e cai 25% sobre o preço reajustado. Qual é a mudança líquida?","Aumento de 5%",["Aumento de 15%","Queda de 5%","Queda de 25%"],"Os fatores são 1,40 e 0,75; o produto 1,05 indica alta de 5%."],
  ["sign","A taxa média do nível de um lago foi negativa. Qual afirmação decorre disso?","O nível final foi menor que o inicial.",["O nível caiu em cada minuto.","O nível nunca subiu.","O nível final foi negativo."],"Com duração positiva, o sinal da taxa é o da diferença entre as duas medições."],
  ["counterexample","Uma equipe mediu qualidade de 30 em t=0 e 42 em t=4. Qual leitura em t=2 refutaria crescimento a taxa constante?","40",["36","30+6","A média entre 30 e 42"],"O ponto médio do tempo deve ter valor médio 36 sob taxa constante. A leitura 40 refutaria essa hipótese."]
 ]),
 ...pool("module_check", [
  ["usage","O consumo de 250 kWh cai 10%. Qual o novo consumo?","225 kWh",["240 kWh","235 kWh","275 kWh"],"Multiplique 250 pelo fator remanescente 0,90."],
  ["label","Uma pista usa a unidade km/h. O que precisa ser dividido pelo tempo para obter sua velocidade média?","A distância percorrida.",["O tempo em horas.","A aceleração.","A velocidade máxima."],"Velocidade média escalar de percurso é distância total dividida pela duração."],
  ["recovery","Um índice cai de 100 para 80. Qual alta percentual sobre 80 recupera 100?","25%",["20%","80%","125%"],"O ganho de 20 se mede sobre a base reduzida de 80: 20/80=25%."],
  ["projects","Um projeto abre 12 de 60 vagas a distância. Outro abre 18 de 120. Qual oferece maior participação remota?","O primeiro, com 20% contra 15%.",["O segundo, pois 18>12.","O segundo, com 18%.","Os dois têm 15%."],"As participações comparam cada quantidade com o respectivo total."],
  ["down-and-up","Um indicador parte de 500, aumenta 10%, depois cai para 495. Qual foi a porcentagem da segunda mudança?","Queda de 10%",["Queda de 11%","Queda de 1%","Queda de 5%"],"O pico é 550 e a queda é 55; 55/550 vale 10%."],
  ["attendance","Um centro registrou participação de 30% de 300 convidados e depois 24% de 500 convidados. Qual conclusão é correta?","A taxa caiu, e o número de participantes aumentou em 30.",["A taxa e o número de participantes caíram.","O número de participantes subiu em 6.","A taxa cresceu em 6 pontos percentuais."],"As contagens são 90 e 120, enquanto a taxa diminui 6 pontos percentuais."],
  ["denominator","Um relatório compara atrasos em minutos com atrasos em porcentagem da duração de cada serviço. Quando faz sentido usar a porcentagem?","Quando interessa a fração da duração de cada serviço comprometida pelo atraso.",["Quando interessa diretamente o total de minutos perdidos.","Quando os tempos de serviço são desconhecidos.","Quando a base de comparação é zero."],"A porcentagem normaliza o atraso pela duração de referência de cada serviço."],
  ["data","Uma planilha marca 8, 11 e 14 casos nas três primeiras semanas. Qual justificativa é adequada para prever 17 na quarta?","17 é uma previsão se os incrementos de três persistirem.",["17 está garantido pelas três observações.","17 segue de razão constante entre os totais.","17 exige que cada total dobre."],"As duas diferenças observadas valem três. Usá-las fora da amostra requer assumir que o padrão continua."]
 ]),
 ...pool("proficiency", [
  ["markup","Um ingresso de R$ 80 ganha taxa de 12,5% sobre o preço original. Quanto se paga?","R$ 90",["R$ 92,50","R$ 70","R$ 100"],"12,5% equivale a um oitavo; 80+10=90."],
  ["rain","A precipitação registrada em dois dias foi de 5 e 37 mm. Qual a diferença entre os registros?","32 mm",["42 mm","7,4 mm","32 mm/dia²"],"O contraste absoluto entre as lâminas registradas é 37−5=32 mm."],
  ["points","Uma proporção de 56% perde 14 pontos percentuais. Qual foi a queda relativa?","25%",["14%","42%","75%"],"A diferença de 14 pontos, dividida pelo patamar inicial 56, dá 25%."],
  ["rate-rank","Duas bombas transferem, respectivamente, 45 L em 9 min e 42 L em 6 min. Qual tem maior vazão média?","A segunda, 7 L/min contra 5 L/min.",["A primeira, pois transferiu 45 L.","A primeira, 9 L/min contra 6 L/min.","Ambas 6 L/min."],"Compare volume por minuto: 45/9=5 e 42/6=7."],
  ["shares","Uma feira aumenta o número de estandes em 20%, mas mantém o mesmo número de estandes de artesanato. A participação original era 36%. Qual é a nova participação?","30%",["16%","28,8%","43,2%"],"A contagem de artesanato é constante e o total multiplica por 1,2. Logo 36%/1,2=30%."],
  ["weighted-rates","Uma equipe embala 18 caixas/h em 1 hora e 10 caixas/h nas 3 horas seguintes. Qual é a taxa média do período todo?","12 caixas/h",["14 caixas/h","16 caixas/h","48 caixas/h"],"O total é 18+30=48 caixas em 4 horas."],
  ["aggregate","Um relatório informa que a fração de produtos devolvidos caiu. Qual informação adicional é essencial para julgar se o número absoluto de devoluções também caiu?","O total de produtos em cada período.",["A cor das embalagens.","A ordem alfabética dos produtos.","O número de dias do mês, por si só."],"A contagem é fração multiplicada pelo total. Uma fração menor pode incidir sobre uma base maior."],
  ["plateau","Uma assinatura custa R$ 30 até 10 usos, e R$ 3 por uso além disso. Uma análise conclui que dobrar o uso sempre dobra a cobrança. Qual par refuta a conclusão?","5 e 10 usos, ambos a R$ 30.",["10 e 20 usos, com valores de R$ 30 e R$ 60.","12 e 24 usos, com valores de R$ 36 e R$ 72.","13 e 26 usos, com valores de R$ 39 e R$ 78."],"Na faixa coberta pela assinatura, o preço fica fixo. A duplicação de 5 para 10 usos conserva R$ 30."]
 ]),
 ...pool("retention", [
  ["passengers","Uma linha passa de 410 a 370 passageiros diários. Qual foi a mudança absoluta com sinal?","−40 passageiros/dia",["40 passageiros/dia","−10 passageiros/dia","−780 passageiros/dia"],"Subtrair o valor inicial do final dá 370−410=−40."],
  ["minutes","Em 12 minutos uma caixa esvazia 48 L. Qual é a magnitude da taxa média de perda?","4 L/min",["12 L/min","0,25 L/min","60 L/min"],"A magnitude da perda média vale 48/12=4."],
  ["double-share","Uma taxa de 9% dobra. Quantos pontos percentuais acrescenta?","9",["18","100","2"],"O valor final é 18%; a diferença de 18% para 9% é 9 pontos percentuais."],
  ["rebate","Um preço de R$ 200 recebe dois descontos sucessivos de 10%. Qual o desconto efetivo?","19%",["20%","21%","10%"],"O fator final é 0,9²=0,81, restando 81% do valor original."],
  ["unit-cost","Duas entregas custam R$ 42 para 6 kg e R$ 54 para 10 kg. Qual argumento refuta uma tarifa diretamente proporcional à massa?","Os custos por kg são R$ 7 e R$ 5,40.",["As duas entregas têm massas diferentes.","A segunda custa R$ 12 a mais.","As duas tarifas são positivas."],"A proporcionalidade direta exigiria o mesmo quociente custo/massa em ambas."],
  ["time-weights","Uma trilha de 18 km leva 2 h, e um retorno de 12 km leva 3 h. Qual escolha recupera corretamente a média total?","Calcular (2·9+3·4)/5=6 km/h.",["Calcular (9+4)/2=6,5 km/h.","Calcular (18+12)/2=15 km/h.","Calcular 18/3=6 km/h como taxa de ida."],"As velocidades médias de 9 e 4 são ponderadas pelos tempos de 2 h e 3 h."],
  ["interval-limits","Um armazém teve estoque final igual ao inicial. Que informação a taxa média de variação comunica?","A mudança líquida é zero, embora entradas e saídas possam ter ocorrido.",["Não houve movimentação de estoque.","Houve apenas entradas.","O estoque foi zero em todo o intervalo."],"O cálculo usa apenas os dois extremos; entradas podem ter compensado saídas."],
  ["causality","Depois de uma mudança de horário, o fluxo de ônibus cresceu. Qual evidência reforçaria a atribuição causal ao horário?","Comparar com linhas semelhantes sem mudança, considerando tendências sazonais.",["Usar apenas o registro final.","Expressar o mesmo crescimento em outra unidade.","Excluir a contagem anterior."],"Um grupo comparável e o controle de sazonalidade ajudam a separar o efeito da alteração de outros fatores."]
 ])
];
