import type {SeedBlock,SeedMaterial} from "./matematica-inicial.ts";
import type {ObjectiveRow} from "./objetivas-proporcao.ts";

export const numericOperationsSource="https://download.inep.gov.br/download/enem/matriz_referencia.pdf";
const skill="ENEM-MT-03";
const reference:SeedBlock={
 kind:"reference",body:"INEP, Matriz de Referência do ENEM, Matemática, habilidade H3. Material original Atlas.",
 url:numericOperationsSource,rights:"LINK_ONLY — referência curricular, sem reprodução de questões.",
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

export const numericOperationsContent=[
 lesson("enem-numoper-model","Operações com números em situações práticas",[
  {kind:"theory",body:"Objetivos: escolher operações a partir dos dados, manter sinais em balanços e distinguir duas interpretações da divisão. Pré-requisitos: representações numéricas, frações, inteiros e conversão de unidades. Em um balanço, escreva saldo inicial mais entradas menos saídas; as quantidades precisam estar na mesma unidade. Uma taxa unitária multiplicada pelo número de unidades produz um total. Divisão pode repartir um total em grupos iguais ou perguntar quantos grupos de tamanho dado cabem no total. O significado da sobra depende da pergunta."},
  {kind:"example",body:"Uma associação recebeu 7 caixas com 18 materiais cada. Separou 25 para reserva e recebeu mais 14 unidades avulsas. Disponível para distribuição: 7·18−25+14=115. Para formar kits completos de 9 unidades, obtém-se 12 kits e sobram 7. Para acondicionar todos, incluindo sobras, são necessárias 13 embalagens de capacidade 9. A mesma divisão inteira 115=12·9+7 admite respostas diferentes porque uma situação exige kits completos e a outra exige acomodar a sobra."},
  {kind:"theory",body:"Frações de uma quantidade operam por multiplicação. Para somar ou subtrair quantidades fracionárias na mesma unidade, obtenha denominadores comuns. Se as frações usam referências distintas, converta cada fração no valor absoluto antes de juntar os resultados. Uma razão numérica como 2/3 pode representar uma parte do total ou duas quantidades em comparação; identifique o que serve de denominador."},
  {kind:"example",body:"Duas despensas têm 36 kg e 40 kg. A primeira doa 1/3 do estoque; a segunda doa 1/4. As doações são 12 e 10 kg. Em conjunto, a fração doada é 22/76=11/38, cerca de 28,9%. Somar 1/3 e 1/4 daria 7/12 e ignoraria as referências diferentes. Para saber a massa que resta, subtraia 22 de 76, resultando em 54 kg."},
  {kind:"example",body:"Prática resolvida: um reservatório tinha 58 L. Retiraram-se 16,5 L e depois acrescentaram-se 7,25 L. O saldo é 48,75 L. Se cada recipiente comporta exatamente 3,5 L, cabem 13 porções completas, pois 13·3,5=45,5 e 14·3,5=49 supera o disponível. Sobram 3,25 L. Síntese: anote unidades, diga qual operação expressa a situação e interprete o resultado e a sobra."}
 ]),
 lesson("enem-numoper-multiples","Divisibilidade, agrupamentos e ciclos",[
  {kind:"theory",body:"Objetivos: formular agrupamentos uniformes, encontrar coincidências de eventos periódicos e testar resultados usando divisibilidade. Pré-requisitos: multiplicação e divisão com resto. Um divisor de n deixa resto zero. O máximo divisor comum é o maior valor inteiro que divide simultaneamente duas quantidades. O mínimo múltiplo comum é a menor quantidade inteira positiva que é múltipla de ambas. No contexto, pergunte se procura um tamanho compartilhado que caiba exatamente nas quantidades ou um instante futuro que complete ciclos diferentes."},
  {kind:"example",body:"Um almoxarifado tem rolos de 84 e 126 m. Para obter tiras iguais sem sobras e tão longas quanto possível, calcule MDC(84,126)=42. Cada tira mede 42 m, com duas no primeiro rolo e três no segundo. Já dois procedimentos de 84 e 126 segundos iniciados juntos coincidem depois de MMC(84,126)=252 s. No segundo caso, 42 não chega a concluir nem um ciclo de 84 segundos."},
  {kind:"theory",body:"A divisão euclidiana escreve n=dq+r, com 0≤r<d para divisor positivo d. Para um estado que se repete a cada d passos, conte o deslocamento inicial e use o resto para localizar a posição no ciclo. Se o primeiro dia do padrão corresponde à posição 1, para localizar o dia n use (n−1) módulo d e some 1. Quando dois eventos começam em instantes deslocados, é necessário resolver cada condição completa; o MMC informa a repetição após uma coincidência, sem garantir que exista a primeira."},
  {kind:"example",body:"Um painel repete quatro cores Vermelho, Azul, Verde e Branco a partir do dia 1. No dia 30, o deslocamento é 29, que deixa resto 1 por 4; a cor é Azul. Um segundo evento ocorre em dias pares. O painel fica Vermelho nos dias 1, 5, 9, todos ímpares. Apesar de MMC(4,2)=4, não existe dia que reúna as duas condições; os restos são incompatíveis."},
  {kind:"example",body:"Prática resolvida: há 96 cadernos e 72 lápis para preparar o maior número de kits idênticos e usar tudo. O número de kits precisa dividir 96 e 72, logo no máximo MDC(96,72)=24. Cada kit leva quatro cadernos e três lápis. Se a exigência fosse somente obter o menor número de unidades de uma compra que possa ser empacotada em caixas de 96 ou de 72 sem resto, o MMC 288 resolveria outra pergunta. Síntese: identifique o papel da variável e confira que o resultado satisfaz a restrição inteira."}
 ]),
 exercise("enem-numoper-open-kit","Montagem de kits com estoque e reserva","Um projeto recebe 8 caixas de 14 peças, reserva 17 peças e ganha mais 9 avulsas. Cada kit exige 6 peças. Determine os kits completos, a sobra e o menor número de caixas de capacidade 6 necessário se todas as peças disponíveis precisarem ser armazenadas.",[
  ["Calcular 112−17+9=104 peças disponíveis.",35],
  ["Fazer a divisão 104=6·17+2 e obter 17 kits e 2 sobras.",35],
  ["Justificar 18 caixas para armazenar tudo, pela sobra positiva.",30]
 ]),
 exercise("enem-numoper-open-donation","Somar frações com bases diferentes","Duas turmas juntaram 45 e 60 livros. A primeira doa 2/5 do seu total, a segunda doa 1/4 do seu total. Quantos são doados e qual é a fração conjunta doada? Explique por que a soma direta de 2/5 e 1/4 não responde a essa pergunta.",[
  ["Calcular doações de 18 e 15 livros.",35],
  ["Obter fração conjunta 33/105=11/35.",40],
  ["Explicar que os denominadores de origem representam bases diferentes e que a proporção conjunta usa 105 livros.",25]
 ]),
 exercise("enem-numoper-open-cycles","Tempos periódicos com origem deslocada","Uma rotina A acontece nos minutos 0, 6, 12 e seguintes. B acontece nos minutos 3, 12, 21 e seguintes. Determine a primeira coincidência e o tempo até a próxima. Justifique sem supor que começaram juntas.",[
  ["Comparar as primeiras ocorrências e identificar 12 como primeira coincidência.",35],
  ["Calcular MMC(6,9)=18, a diferença mínima comum positiva.",40],
  ["Obter minuto 30 como ocorrência seguinte e verificar em ambas as progressões.",25]
 ]),
 exercise("enem-numoper-open-warehouse","Embalar com grupos iguais e com limite","Há 54 sacos de arroz e 72 de feijão. Cada cesta deve conter a mesma quantidade por tipo e não pode sobrar estoque. Encontre o máximo de cestas. Verifique se pode usar a mesma regra quando cada cesta precisa levar pelo menos quatro sacos de arroz e obtenha o novo máximo.",[
  ["Calcular MDC(54,72)=18 e obter três de arroz e quatro de feijão por cesta.",35],
  ["Reconhecer que o limite de arroz exige no máximo 54/4, de modo que 18 não é viável.",30],
  ["Identificar 9 como maior divisor comum admissível, dando 6 sacos de arroz e 8 de feijão por cesta.",35]
 ])
] satisfies SeedMaterial[];

type Question=[slug:string,prompt:string,answer:string,distractors:[string,string,string],solution:string];
function pool(purpose:ObjectiveRow["purpose"],questions:Question[]):ObjectiveRow[]{
 const diagnostic=purpose==="diagnostic";
 const bands=diagnostic?[1,2,3] as const:[1,1,2,2,3,3,2,3] as const;
 if(questions.length!==bands.length)throw new Error("ENEM numeric operation pool size mismatch");
 return questions.map(([slug,prompt,answer,distractors,solution],index)=>({
  purpose,slug,prompt,answer,distractors,solution,difficulty:bands[index],
  dimension:index>=(diagnostic?2:6)?"transfer":"application"
 }));
}
export const objectiveNumericOperations=[
 ...pool("diagnostic",[
  ["shelves","Há cinco prateleiras, com sete livros em cada uma. Quantos livros ficam nessas prateleiras?","35",["12","25","40"],"Multiplique o número de prateleiras pela quantidade em cada uma."],
  ["packet-gap","Uma caixa comporta 6 garrafas. Para guardar 32 garrafas, quantas caixas inteiras são necessárias no mínimo?","6",["5","4","7"],"Cinco caixas guardam 30, ainda sobram duas garrafas; use mais uma caixa."],
  ["portions","Um tanque à metade perde 1/4 da capacidade total. Como interpretar a nova ocupação?","1/4 da capacidade total.",["3/8 da capacidade total.","1/8 da capacidade total.","3/4 da capacidade total."],"As duas frações já se referem à mesma base, então subtraia 1/4 de 1/2."]
 ]),
 ...pool("practice",[
  ["offset","Uma conta inicia em −12 unidades, recebe 35 e paga 19. Quanto fica no saldo?","4",["−4","46","−28"],"Some o crédito e subtraia o pagamento: −12+35−19=4."],
  ["bundles","Setenta e duas peças serão repartidas em oito caixas com quantidades iguais. Quantas por caixa?","9",["8","10","64"],"Dividir 72 por oito produz nove peças por caixa."],
  ["whole-cut","Uma peça de fita de 13,4 m recebe cortes de 2,75 m e 3,8 m. Qual o comprimento restante?","6,85 m",["5,85 m","6,95 m","7,15 m"],"Subtraia a soma das partes cortadas, 6,55 m, de 13,4 m."],
  ["split-reference","De 56 cartões são entregues 3/7 à equipe A. Dos restantes, 1/4 vai para B. Quantos vão para B?","8",["14","6","24"],"A recebe 24. B recebe um quarto dos 32 restantes, ou oito cartões."],
  ["equal-tapes","Duas fitas de 90 e 126 cm devem virar pedaços iguais com o maior comprimento possível e sem sobras. Qual comprimento?","18 cm",["6 cm","9 cm","36 cm"],"O maior divisor comum é 18: 90=5·18 e 126=7·18."],
  ["route-return","Duas rotas circulares independentes levam 16 e 24 min a cada volta. Partindo juntas de um mesmo marco, quando os veículos voltam juntos pela primeira vez?","48 min",["24 min","40 min","64 min"],"MMC(16,24)=48, que completa três voltas na primeira rota e duas na segunda."],
  ["weights-and-units","Uma caixa tem 4 embalagens de 250 g e 6 de 0,5 kg. Qual estratégia dá a massa total em kg?","4·0,25+6·0,5=4 kg.",["Somar 250+0,5 para cada embalagem.","Multiplicar 250·6 e chamar o resultado de kg.","Dividir toda a massa por 4 embalagens."],"Converta gramas a quilogramas e multiplique as massas unitárias pelas respectivas quantidades."],
  ["wrap","Um ciclo inicia no turno 1 e repete A,B,C,D,E. Em que turno ocorre a cor ou estado E pela 12ª vez?","60",["55","56","59"],"O estado E ocupa os turnos múltiplos de cinco. A 12ª ocorrência é 12·5=60."]
 ]),
 ...pool("module_check",[
  ["extra-stock","Uma escola tem 63 conjuntos e recebe outros 27. Cede 19. Qual o saldo final?","71",["90","44","109"],"Some a chegada e subtraia a cessão: 63+27−19=71."],
  ["price-by-quantity","Quatro ingressos custam R$ 12 cada e há um encargo único de R$ 5. Qual o total?","R$ 53",["R$ 48","R$ 68","R$ 17"],"O preço dos ingressos é 4·12=48. O encargo único soma 5 apenas uma vez."],
  ["negative-balance","Uma medição inicialmente em +4,8 sofre mudança de −7,1. Qual a nova posição?","−2,3",["2,3","11,9","−11,9"],"A posição final é 4,8+(-7,1)=-2,3."],
  ["recipe","Uma mistura usa 0,75 L de um líquido para cada recipiente. Quantos litros são usados em seis recipientes?","4,5 L",["3,6 L","4,0 L","6,75 L"],"A quantidade por recipiente é constante. Multiplique 0,75·6=4,5."],
  ["tickets-multiple","Uma promoção entrega selos em cartelas de 8 e outra em cartelas de 14. Qual menor total positivo que pode ser montado integralmente por qualquer das duas opções?","56",["28","48","112"],"O total deve ser múltiplo de ambos. MMC(8,14)=56."],
  ["phase-first","Uma máquina A emite sinais em 0, 4, 8 minutos e assim por diante; B em 2, 8, 14 e assim por diante. Qual primeira emissão simultânea?","8 min",["2 min","4 min","12 min"],"Os primeiros eventos de A são 0,4,8 e de B são 2,8. O primeiro minuto comum é 8."],
  ["reserve-before","Um estoque de 90 placas perde 18 e depois doa 1/3 do restante. Qual conta respeita a ordem?","A doação é (90−18)/3=24.",["A doação é 90/3=30.","A doação é 18/3=6.","A doação é 90/3−18=12."],"A fração se aplica à disponibilidade depois da perda: 72 placas."],
  ["common-divisor","Duas equipes querem dividir 60 e 84 por uma mesma quantidade de grupos sem resto. Qual afirmação justifica o máximo de 12 grupos?","Os números 60 e 84 têm MDC 12; qualquer número de grupos precisa dividir ambos.",["12 é o menor múltiplo comum de 60 e 84.","A média de 60 e 84 fornece 12.","Dividir 84 por 60 dá exatamente 12."],"Fatorando: 60=2²·3·5 e 84=2²·3·7. Os fatores comuns formam 2²·3=12."]
 ]),
 ...pool("proficiency",[
  ["counter","Um portal registra 321 acessos e depois passa a 358. Quantos acessos foram acrescentados?","37",["27","38","679"],"Subtraia o registro inicial do posterior: 358−321=37."],
  ["unit-cart","Um carrinho transporta 11 unidades por viagem. Qual é o total em oito viagens sempre lotadas?","88",["19","80","99"],"Com quantidade fixa por viagem, o total é 11·8=88."],
  ["net-debits","Um saldo de 48 recebe duas retiradas de 12,50 e um depósito de 7,25. Quanto resta?","30,25",["17,75","35,50","55,25"],"As duas retiradas somam 25; então 48−25+7,25=30,25."],
  ["multiply-fraction","Uma mesa usa 3/8 m de tecido por módulo. Qual comprimento para 14 módulos?","21/4 m",["21/8 m","17/8 m","7/12 m"],"Multiplique 14·3/8=42/8=21/4."],
  ["time-to-fill","Um painel distribui 360 cartões em unidades de 25 por compartimento. O último pode ficar parcial. Quantos compartimentos são necessários, e qual é a quantidade no último?","15; 10 cartões",["14; 10 cartões","15; 15 cartões","14; 25 cartões"],"Quatorze compartimentos cheios acomodam 350. O 15º recebe os dez restantes."],
  ["fraction-after-fraction","Um número é reduzido em 1/5. Em seguida, o resultado é aumentado em 1/4 de si mesmo. Qual o fator líquido?","1",["21/20","19/20","4/5"],"Os fatores são 4/5 e 5/4, cujo produto é exatamente um."],
  ["index-mod","Um cronograma repete R,S,T,U,V a partir do dia 1. Qual procedimento identifica o código no dia 42?","Calcular o resto de 41 por 5 e acessar a segunda posição, S.",["Usar o número 42 como índice direto sem repetir.","Dividir 42 por 5 e tomar apenas o quociente como posição.","Calcular resto 2 e somar 1 diretamente, obtendo terceira posição."],"Use deslocamento a partir do primeiro dia: 42−1=41, que tem resto 1, a segunda posição."],
  ["phase-never","Um evento ocorre nos minutos 1,5,9 e seguintes. Outro ocorre nos minutos 2,8,14 e seguintes. Por que não podem coincidir?","O primeiro ocorre apenas em minutos ímpares e o segundo apenas em pares.",["O MMC de 4 e 6 não é inteiro.","Os períodos são iguais.","Todos os instantes do primeiro são divisíveis por seis."],"Somar múltiplos de quatro a 1 mantém a paridade ímpar; somar múltiplos de seis a 2 mantém a paridade par."]
 ]),
 ...pool("retention",[
  ["sharing","Uma caixa de 96 prendedores é dividida igualmente entre 12 pessoas. Quantos recebem cada uma?","8",["6","7","9"],"A divisão 96/12 dá oito prendedores por pessoa."],
  ["cuts","Um poste é vendido por R$ 21 o metro. Quanto custam 2,5 m?","R$ 52,50",["R$ 42","R$ 63","R$ 23,50"],"Multiplique o valor unitário por 2,5 m: 21·2,5=52,50."],
  ["sum-signed","Um nível começa em −4,5 e sobe 2,8. Qual a posição resultante?","−1,7",["1,7","−7,3","7,3"],"Uma subida é acréscimo: −4,5+2,8=−1,7."],
  ["remainder-bags","Há 143 sementes. Quantos saquinhos completos de 10 podem ser montados, e quantas sementes sobram?","14 saquinhos e 3 sementes.",["15 saquinhos e 3 sementes.","14 saquinhos e 7 sementes.","13 saquinhos e 13 sementes."],"A divisão euclidiana é 143=14·10+3, com resto menor que dez."],
  ["combined-rate","Um salão usa 2/3 de 30 cadeiras numa sala e 5/8 de 24 em outra. Quantas cadeiras estão em uso?","35",["30","32","40"],"As quantidades em uso são 20 e 15; some apenas depois de aplicar as frações aos respectivos totais."],
  ["pack-boundary","Um estoque tem 68 itens e deseja montar grupos de 12. Se chegar uma caixa adicional de 9, quantos grupos completos extras serão possíveis?","1",["0","2","3"],"Com 68 itens formam-se 5 grupos. Com 77 formam-se 6 grupos, um adicional."],
  ["gcd-not-lcm","Um corte exige pedaços idênticos e sem sobras de barras de 42 e 70 cm. Por que o MMC não fornece o maior pedaço?","O pedaço deve dividir ambos os comprimentos, e o MMC é múltiplo dos dois.",["O MMC sempre é menor que os comprimentos dados.","O MMC é necessariamente zero.","O comprimento de corte precisa ser uma fração negativa."],"Para formar cópias inteiras sem sobras, cada comprimento deve ser múltiplo do pedaço. Procure divisores comuns."],
  ["units-v-round","Uma produção precisa de ao menos 18,1 kg. Os pacotes fechados têm 750 g. Qual cálculo dá a menor quantidade de pacotes?","Converter para kg e arredondar 18,1/0,75 para cima, obtendo 25.",["Arredondar 18,1/0,75 para baixo, obtendo 24.","Usar 18,1/750 e arredondar para um só.","Somar 18,1 e 0,75 e arredondar a 19."],"Vinte e quatro pacotes fornecem 18 kg, abaixo do mínimo; 25 fornecem 18,75 kg."]
 ])
];
