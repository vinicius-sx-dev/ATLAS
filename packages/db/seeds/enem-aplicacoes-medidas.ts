import type {SeedBlock,SeedMaterial} from "./matematica-inicial.ts";
import type {ObjectiveRow} from "./objetivas-proporcao.ts";

export const measurementProblemsSource="https://download.inep.gov.br/download/enem/matriz_referencia.pdf";
const skill="ENEM-MT-12";
const reference:SeedBlock={
 kind:"reference",body:"INEP, Matriz de Referência do ENEM, Matemática, habilidade H12. Desenvolvimento original Atlas.",
 url:measurementProblemsSource,rights:"LINK_ONLY — referência curricular, sem reprodução de questões.",
};
function lesson(slug:string,title:string,blocks:SeedBlock[]):SeedMaterial{
 return {slug,skill,title,kind:"lesson",blocks:[...blocks,reference]};
}
function exercise(slug:string,title:string,prompt:string,criteria:[string,number][]):SeedMaterial{
 return {slug,skill,title,kind:"open_question",purpose:"independent_reasoning",family:slug,
  blocks:[{kind:"prompt",body:prompt},...criteria.map(([body,points])=>({kind:"rubric",body,points})),reference]};
}

export const measurementProblemsContent=[
 lesson("enem-measure-instrument-reading","Resolver problemas com registros de duração, massa e consumo",[
  {kind:"theory",body:"Objetivos: distinguir medidas acumuladas de medidas instantâneas, obter variações pela leitura de instrumentos e combinar intervalos e unidades coerentemente. Pré-requisitos: conversão de unidades e operações com números reais. Um medidor acumulativo registra o total desde uma origem, enquanto um relógio marca instantes. Para obter consumo ou duração de um intervalo, subtraia leituras com referência comum. Uma medição composta pode exigir retirar a tara do recipiente ou guardar separadas as etapas de um processo."},
  {kind:"example",body:"Um medidor de água lê 018,540 m³ às 8h e 019,115 m³ às 14h. Se não reiniciou, o consumo do período é 0,575 m³, ou 575 L. A vazão média nessas seis horas é 575/6 L/h, ou cerca de 1,60 L/min. Essa média permite comparar períodos, mas não informa o pico de vazão."},
  {kind:"theory",body:"Leituras de horários exigem uma unidade coerente antes de somar, multiplicar ou dividir. Numa travessia da meia-noite, a duração inclui o tempo até o fim do primeiro dia e o do início do dia seguinte até o término. Quando existe uma parada e a pergunta pede tempo efetivo em operação, registre a duração total e desconte o intervalo parado. Para obter a velocidade média do percurso inteiro, divida distância total pelo tempo total especificado, não faça média aritmética de velocidades de etapas com durações diferentes."},
  {kind:"example",body:"Uma oficina inicia às 22h40 e termina no dia seguinte às 1h25, incluindo uma pausa de 35 min. O intervalo total é 80+85=165 min. O tempo efetivo é 130 min ou 2h10. Se produz 65 peças, a produção média durante operação é 65/130=0,5 peça/min, equivalente a 30 peças por hora."},
  {kind:"example",body:"Prática resolvida: uma balança indica 580 g para a tigela vazia e 1,34 kg com o conteúdo. A massa líquida é 1340−580=760 g. Dividida em oito porções de massa igual e sem perda, cada porção pesa 95 g. Dividir a massa bruta produziria porções incompatíveis com a quantidade medida."}
 ]),
 lesson("enem-measure-model","Estimar quantidades a partir de taxas e medições parciais",[
  {kind:"theory",body:"Objetivos: aplicar relações entre grandezas medidas e distinguir as hipóteses usadas para projetar um total. Pré-requisitos: unidades, proporcionalidade e interpretação de tabela. Em um modelo de taxa constante, o total é taxa vezes duração, distância, área ou outra medida da base. Se o processo varia por etapa, calcule a contribuição de cada condição e some. Quando só parte é medida, registre o que foi assumido sobre as partes não medidas."},
  {kind:"example",body:"Uma amostra de solo de volume 5 L tem massa de 6,5 kg. Se ela representa um lote homogêneo de solo com volume de 80 L, a estimativa de massa é (6,5/5)·80=104 kg. Se outra parte do lote estiver muito mais úmida ou compactada, a mesma densidade pode falhar, e não se deve apresentar 104 kg como observação direta."},
  {kind:"theory",body:"Uma combinação de taxas exige bases coerentes. Se dois aparelhos funcionam com potências constantes diferentes, obtenha a energia de cada um em kWh convertendo as durações para horas. Para um piso vendido em caixas, calcule a quantidade contínua exigida e arredonde para cima somente no final, se as caixas forem indivisíveis. Um arredondamento antecipado pode alterar a decisão."},
  {kind:"example",body:"Uma lâmpada de 80 W é ligada por 2h30 e outra de 120 W por 1h15. Seus consumos são 0,08·2,5=0,20 kWh e 0,12·1,25=0,15 kWh. O consumo total é 0,35 kWh. A unidade já incorpora um intervalo: 0,35 kWh não é uma indicação de potência em W."},
  {kind:"example",body:"Prática resolvida: um marceneiro mediu três trechos de acabamento de 2,35 m, 1,42 m e 1,58 m. Com 8 cm de sobra por trecho, o consumo estimado de fita é 2,35+1,42+1,58+0,24=5,59 m. Se existe um rolo de 6 m e os trechos podem ser cortados do mesmo rolo, sobram 0,41 m, sob as hipóteses de corte previstas."}
 ]),
 exercise("enem-measure-open-meter","Obter consumo e vazão média de um reservatório","Um medidor acumulativo marca 3,240 m³ às 9h e 3,795 m³ às 10h30. Não houve reinício. Calcule o consumo em litros e a vazão média em litros por minuto. Explique se a média permite inferir o maior consumo em um minuto.",[
  ["Obter 0,555 m³, equivalentes a 555 L.",35],
  ["Usar 90 min e obter 555/90=37/6 L/min, aproximadamente 6,17 L/min.",40],
  ["Distinguir média de pico e reconhecer que seriam necessárias leituras por minuto para o pico.",25]
 ]),
 exercise("enem-measure-open-shift","Calcular produtividade efetiva na mudança de dia","Uma estação começa a funcionar às 23h15, encerra às 2h05 do dia seguinte, e ficou parada 25 min. Processou 290 amostras. Qual a duração de operação efetiva e a produtividade média por minuto de operação?",[
  ["Obter 45+125=170 min de duração total.",30],
  ["Descontar 25 min e indicar 145 min em operação.",30],
  ["Dividir 290 por 145 e obter 2 amostras/min.",40]
 ]),
 exercise("enem-measure-open-pot","Separar massa bruta, tara e porções","Uma balança indica 0,68 kg para o recipiente cheio e 232 g quando vazio. O conteúdo é distribuído igualmente em sete potes, excluindo a massa de cada pote. Qual é a massa do conteúdo em cada um?",[
  ["Converter 0,68 kg em 680 g.",25],
  ["Subtrair a tara e obter 448 g líquidos.",35],
  ["Dividir por sete e obter 64 g por pote.",40]
 ]),
 exercise("enem-measure-open-energy","Comparar energia de dois equipamentos","Um aparelho A de 90 W funciona por 3h20. Um aparelho B de 160 W funciona por 1h45. Estime o consumo de cada um em kWh, o consumo combinado e a diferença entre eles. Admita potência constante.",[
  ["Converter as durações para 10/3 h e 1,75 h e as potências para 0,09 kW e 0,16 kW.",30],
  ["Obter 0,30 kWh para A e 0,28 kWh para B.",40],
  ["Obter consumo combinado de 0,58 kWh e diferença de 0,02 kWh, com A maior.",30]
 ])
] satisfies SeedMaterial[];

type Question=[slug:string,prompt:string,answer:string,distractors:[string,string,string],solution:string];
function pool(purpose:ObjectiveRow["purpose"],questions:Question[]):ObjectiveRow[]{
 const diagnostic=purpose==="diagnostic";
 const bands=diagnostic?[1,2,3] as const:[1,1,2,2,3,3,2,3] as const;
 if(questions.length!==bands.length)throw new Error("ENEM measurement problems pool size mismatch");
 return questions.map(([slug,prompt,answer,distractors,solution],index)=>({
  purpose,slug,prompt,answer,distractors,solution,difficulty:bands[index],
  dimension:index>=(diagnostic?2:6)?"transfer":"application"
 }));
}
export const objectiveMeasurementProblems=[
 ...pool("diagnostic",[
  ["mile-meter","O odômetro marca 83 910 km na partida e 84 135 km na chegada. Qual a distância do percurso, se o instrumento acumulou normalmente?","225 km",["215 km","235 km","445 km"],"A distância do percurso é a diferença entre leituras acumuladas: 84 135−83 910=225."],
  ["bowl-net","Uma balança registra 412 g com a tigela vazia e 966 g com frutas na tigela. Qual a massa das frutas?","554 g",["412 g","966 g","1378 g"],"A massa das frutas é a massa bruta menos a tara: 966−412=554 g."],
  ["stages-average","Um pedestre anda 600 m em 5 min e fica parado 2 min antes de finalizar a atividade. Qual é a velocidade média do início ao fim da atividade, incluindo a parada?","600/7 m/min",["120 m/min","300 m/min","600/3 m/min"],"Use a distância total e os sete minutos totais. O repouso aumenta o denominador sem acrescentar distância."]
 ]),
 ...pool("practice",[
  ["meter-register","Um medidor elétrico registra 132,8 kWh no fim da semana, ante 119,4 kWh na leitura anterior. Quanto foi consumido entre as duas leituras?","13,4 kWh",["12,4 kWh","14,6 kWh","252,2 kWh"],"Subtraia a leitura inicial da final: 132,8−119,4=13,4 kWh."],
  ["clock-gap","Uma atividade começou às 13h45 e terminou às 15h05 no mesmo dia. Quanto durou?","1h20min",["1h05min","1h40min","2h20min"],"Das 13h45 às 14h45 passa uma hora; restam 20 minutos até 15h05."],
  ["transit-emission","Um ônibus fictício usa 12 L de combustível por 100 km em um teste. Mantida essa taxa em 250 km, quanto usa?","30 L",["12 L","24 L","36 L"],"O percurso equivale a 2,5 trechos de 100 km. Multiplicando 12 por 2,5, resultam 30 L."],
  ["work-burst","Uma bicicleta de academia registra 13,5 km em 30 min de atividade. Qual é a velocidade média correspondente em km/h?","27 km/h",["6,75 km/h","13,5 km/h","45 km/h"],"Trinta minutos são 0,5 h. A média é 13,5/0,5=27 km/h."],
  ["water-level","O medidor de água marca 145,20 m³ em um dia e 145,91 m³ no dia seguinte. Qual o consumo em litros?","710 L",["71 L","709 L","145 910 L"],"A diferença é 0,71 m³; convertendo com 1000 L/m³, obtêm-se 710 L."],
  ["electric-kettle","Um aparelho de 600 W fica ligado 12 min em potência constante. Qual energia foi consumida?","0,12 kWh",["0,072 kWh","0,20 kWh","7,2 kWh"],"A potência é 0,6 kW e 12 min são 0,2 h. A energia é 0,6·0,2=0,12 kWh."],
  ["fuel-ledger","Um motorista abasteceu 30 L antes de sair e retornou com 12 L no tanque, sabendo que já havia 5 L antes do abastecimento. Qual foi o consumo do trajeto?","23 L",["18 L","25 L","35 L"],"O volume inicial após abastecer era 35 L. Subtraia os 12 L restantes para obter 23 L."],
  ["stack-weight","Uma caixa com 6 frascos iguais pesa 2,9 kg. A caixa vazia pesa 620 g. Qual é a massa de cada frasco?","380 g",["360 g","483 g","600 g"],"Retire 620 g dos 2900 g totais e divida os 2280 g líquidos por seis."]
 ]),
 ...pool("module_check",[
  ["parking-hours","Um carro entra às 8h10 e sai às 9h35 no mesmo dia. Qual tempo permaneceu?","85 min",["75 min","90 min","95 min"],"O intervalo vai de 8h10 a 9h10, mais 25 min. Soma 85 min."],
  ["work-measure","Quatro caixas pesam juntas 12,8 kg, cada uma delas com mesma massa. Qual é a massa de uma?","3,2 kg",["2,8 kg","4,2 kg","8,8 kg"],"Dividir a massa total por quatro dá 3,2 kg."],
  ["speed-two-stops","Um ônibus percorreu 18 km em 30 min, com espera posterior de 15 min antes do fim da viagem. Incluindo a espera, qual foi a velocidade média?","24 km/h",["12 km/h","27 km/h","36 km/h"],"São 45 min ou 0,75 h de viagem. A média é 18/0,75=24 km/h."],
  ["thread-roll","Um artesão mede pedaços de linha de 40, 52 e 67 cm. Quer sobras de 3 cm por pedaço. Qual o comprimento mínimo total a cortar do rolo?","168 cm",["159 cm","162 cm","171 cm"],"As medidas somam 159 cm. Três sobras de 3 adicionam 9 cm, totalizando 168."],
  ["pump-intervals","Uma bomba libera 8 L/min em um primeiro intervalo de 9 min e 5 L/min em outro de 6 min. Qual volume total passou?","102 L",["90 L","105 L","117 L"],"A primeira etapa fornece 72 L e a segunda 30 L, dando 102 L."],
  ["night-storage","Um serviço começa às 21h52 e termina às 0h18 do dia seguinte. Descontando uma parada de 21 min, quanto tempo funciona de fato?","125 min",["107 min","128 min","146 min"],"Até meia-noite passam 128 min e depois 18. Subtraindo 21 de 146, ficam 125 min."],
  ["compare-rates","Dois tanques liberam água a taxas constantes de 0,12 m³/h e 1,5 L/min. Qual taxa é maior, em L/min?","A primeira, com 2 L/min.",["A segunda, pois a primeira é 0,12 L/min.","A segunda, pois a primeira é 1,2 L/min.","Ambas têm 1,5 L/min."],"Converta 0,12 m³/h para 120 L/h. Dividir por 60 minutos dá 2 L/min."],
  ["blend-time","Um equipamento de 0,18 kW opera 1h20, e outro de 0,25 kW opera 48 min. Qual a energia total?","0,44 kWh",["0,36 kWh","0,43 kWh","0,54 kWh"],"As energias são 0,18·(4/3)=0,24 kWh e 0,25·0,8=0,20 kWh."]
 ]),
 ...pool("proficiency",[
  ["subtract-reading","Um aluno marcava intervalos dividindo uma fita que começa no ponto de 12 cm. A marca final está em 73 cm na mesma fita. Qual é o comprimento entre as marcas?","61 cm",["49 cm","73 cm","85 cm"],"O comprimento é a diferença 73−12. A marca inicial não coincide com o zero."],
  ["clock-break","Um treino vai das 16h48 às 18h03, com 12 min de pausa. Qual é a duração efetiva?","63 min",["57 min","68 min","75 min"],"O intervalo total mede 75 min. Tirar os 12 min da pausa deixa 63 min."],
  ["food-serving","Uma panela vazia pesa 0,9 kg e cheia, 2,26 kg. Sem perdas, o conteúdo rende oito porções iguais. Qual a massa de cada porção?","170 g",["136 g","175 g","282,5 g"],"A massa líquida é 2,26−0,9=1,36 kg, ou 1360 g. Dividir por oito dá 170 g."],
  ["generator-rate","Um aparelho de 125 W fica ligado 2h24. Qual seu consumo em potência constante?","0,30 kWh",["0,24 kWh","0,288 kWh","0,50 kWh"],"2h24 equivalem a 2,4 h. Multiplique 0,125 kW por 2,4 h para obter 0,30 kWh."],
  ["stop-and-start","Um barqueiro percorre 3 km em 12 min, para 8 min e depois percorre mais 6 km em 20 min. Qual a velocidade média de ponta a ponta, incluindo a parada?","13,5 km/h",["15 km/h","16,875 km/h","22,5 km/h"],"O percurso mede 9 km e dura 40 min ou 2/3 h. A razão vale 9/(2/3)=13,5 km/h."],
  ["meter-flow-three","Um medidor soma 242,34 m³ às 6h40 e 242,70 m³ às 8h10. Qual o consumo médio em L/min?","4 L/min",["0,4 L/min","3,6 L/min","6 L/min"],"O total é 0,36 m³, ou 360 L, distribuídos em 90 minutos. A taxa é 360/90."],
  ["kit-cutting","Cada cortina exige 2,1 m de tecido acabado e 12 cm de sobra. Quantos metros serão necessários para quatro cortinas iguais, sem outras perdas?","8,88 m",["8,4 m","8,52 m","9,24 m"],"Cada corte precisa de 2,1+0,12=2,22 m. Multiplique por quatro para obter 8,88 m."],
  ["volmeasured-scaling","Uma amostra representativa de 0,75 L de um líquido pesa 900 g. Qual massa se estima para 3,5 L do mesmo líquido, à mesma densidade?","4,2 kg",["2,625 kg","3,15 kg","4,8 kg"],"A densidade estimada é 0,9/0,75=1,2 kg/L. Multiplicar por 3,5 L dá 4,2 kg."]
 ]),
 ...pool("retention",[
  ["public-meter","A leitura acumulada de um gerador passa de 509,6 para 523,1 kWh. Quanto ele gerou nesse intervalo?","13,5 kWh",["12,5 kWh","13,6 kWh","32,7 kWh"],"A diferença entre as duas leituras é 523,1−509,6=13,5 kWh."],
  ["between-clock","Uma inspeção começa às 7h55 e termina às 8h20. Qual é seu tempo total?","25 min",["15 min","20 min","35 min"],"São cinco minutos até as 8h e outros vinte até as 8h20."],
  ["mass-labels","Uma embalagem de massa total 1,05 kg contém um pote de massa 360 g. Qual é a massa do que está dentro do pote, ignorando outras partes?","690 g",["590 g","720 g","1410 g"],"A massa total é 1050 g. Retirar 360 g deixa 690 g."],
  ["glass-minute","Uma fonte enche 0,3 L em 12 s com vazão constante. Quanto enche em 1 min?","1,5 L",["0,36 L","0,6 L","3,6 L"],"Um minuto contém cinco intervalos de 12 s. O volume é 5·0,3=1,5 L."],
  ["printer-cycles","Um relógio marca 25 min para um ciclo completo, e o operador realiza três ciclos com duas pausas de 7 min entre eles. Qual é a duração total transcorrida?","89 min",["75 min","82 min","96 min"],"São 75 min de ciclos e 14 min de pausas, totalizando 89 min."],
  ["move-volume-cost","Um líquido é vendido a R$ 6,40/L. Um recipiente marcado contém 750 mL. Quanto custa essa quantidade se o preço é diretamente proporcional ao volume?","R$ 4,80",["R$ 3,20","R$ 5,60","R$ 8,53"],"750 mL=0,75 L. O custo é 6,40·0,75=R$ 4,80."],
  ["temporary-reverse","Numa leitura acumulativa sem reinício, a diferença de 27 a 45 unidades ocorreu em 15 min. Se a taxa média fosse mantida por outros 10 min, qual seria a leitura projetada?","57",["45","48","63"],"A taxa média anterior vale (45−27)/15=1,2 unidade/min. Acrescentam-se 12 unidades a 45."],
  ["slots-capacity-rounding","Um líquido deve ser guardado em frascos de 350 mL. Há 2,6 L, e nenhum frasco pode exceder sua capacidade. Qual é o mínimo de frascos?","8",["6","7","9"],"Sete frascos recebem 2450 mL, menos que os 2600. Oito recebem até 2800 mL."]
 ])
];
