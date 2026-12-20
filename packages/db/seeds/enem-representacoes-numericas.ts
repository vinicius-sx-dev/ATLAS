import type {SeedBlock,SeedMaterial} from "./matematica-inicial.ts";
import type {ObjectiveRow} from "./objetivas-proporcao.ts";

export const numericRepresentationSource="https://download.inep.gov.br/download/enem/matriz_referencia.pdf";
const skill="ENEM-MT-01";
const reference:SeedBlock={
 kind:"reference",body:"INEP, Matriz de Referência do ENEM, Matemática, habilidade H1. Material original Atlas.",
 url:numericRepresentationSource,rights:"LINK_ONLY — referência curricular, sem reprodução de questões.",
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

export const numericRepresentationContent=[
 lesson("enem-numrep-positional","Valor posicional, frações e porcentagens",[
  {kind:"theory",body:"Objetivos: reconhecer o valor de uma posição da escrita numérica, traduzir entre fração, decimal e porcentagem e comparar números referidos à mesma base. Pré-requisitos: leitura dos inteiros e operações básicas. Na escrita decimal, a posição multiplicada por 10 vale dez vezes a posição à direita. À direita da vírgula estão décimos, centésimos e assim por diante. Por isso 2,405 representa 2+4/10+0/100+5/1000. Acrescentar zeros finais depois da vírgula não muda o número; deslocar um zero intermediário pode mudar as posições dos algarismos vizinhos."},
  {kind:"example",body:"Uma placa marca 0,375 de um comprimento de referência. Lendo em milésimos, 0,375=375/1000=3/8. Marcando na mesma unidade em cem partes, isso representa 37,5%. Uma representação em uma reta divide o intervalo entre 0 e 1 em oito partes iguais e marca a terceira. Se o comprimento todo for 80 cm, a marca estará a 30 cm do início. O decimal 0,375 é uma proporção, ao passo que 30 cm é a medida obtida ao multiplicar pela referência."},
  {kind:"theory",body:"Escritas diferentes podem representar o mesmo número. Uma fração não muda se numerador e denominador forem multiplicados pelo mesmo número não nulo. Para comparar frações positivas use um denominador comum ou multiplicação cruzada com denominadores positivos. Decimal finito após simplificação é possível quando o denominador tem somente fatores primos 2 e 5, porque a expansão usa potências de 10. Uma dízima periódica é racional; pode-se recuperar sua fração alinhando dois múltiplos que tenham a mesma cauda periódica."},
  {kind:"example",body:"Se d=0,272727…, então 100d=27,272727…. Subtrair d cancela a cauda e dá 99d=27, logo d=27/99=3/11. A escrita 0,27 sem reticências vale 27/100, menor que 3/11. As duas coincidem ao arredondar a duas casas, mas não são iguais exatamente. Use o símbolo ≈ para o valor arredondado em uma leitura que exige distinguir aproximação e igualdade."},
  {kind:"example",body:"Prática resolvida: compare 7/16, 44% e 0,435. Como 7/16=0,4375 e 44%=0,44, a ordem crescente é 0,435 < 7/16 < 44%. Arredondar tudo para uma casa decimal produziria 0,4 e destruiria a ordem. Síntese: use a mesma escala para comparar, conserve casas suficientes até o fim e identifique a grandeza que serve de unidade ou base."}
 ]),
 lesson("enem-numrep-context","Escalas de escrita, sinais e aproximações",[
  {kind:"theory",body:"Objetivos: ler números em notação científica, distinguir representação de medida e interpretar saldos ou deslocamentos com sinais. Pré-requisitos: potências de dez, ordem e frações. Em notação científica convencional, um número não nulo é escrito c·10ⁿ com 1≤|c|<10 e n inteiro. Para multiplicar por 10, cada algarismo passa a contribuir dez vezes mais. Para comparar valores positivos com expoentes distintos já normalizados, compare os expoentes; com o mesmo expoente, compare os coeficientes. A ordem muda para valores negativos ao comparar seus módulos."},
  {kind:"example",body:"Um registro de laboratório mostra dois comprimentos: 3,9×10⁻⁴ m e 5,1×10⁻⁵ m. O primeiro é maior, pois 3,9×10⁻⁴=39×10⁻⁵ e 39>5,1. Em milímetros, multiplique os valores em metros por 1000 e obtenha 0,39 mm e 0,051 mm. A diferença é 0,339 mm. O prefixo mili altera a unidade utilizada para expressar a mesma medição, sem modificar o objeto medido."},
  {kind:"theory",body:"Um número com sinal pode representar diferença em relação a uma referência ou uma posição orientada. A distância a zero é o módulo, e a distância entre a e b na reta é |a−b|. Uma variação tem direção: valor final menos inicial. Para arredondamento ao múltiplo mais próximo de um passo, o erro em módulo é no máximo metade do passo. Uma leitura arredondada a 0,1 determina um intervalo de possíveis valores reais; trate o empate nos extremos conforme a regra declarada."},
  {kind:"example",body:"Um nível está 2,4 m abaixo de um marco zero, depois passa a 1,8 m acima. As posições são −2,4 e +1,8; a variação é +4,2 m. Se a pergunta for qual ponto fica mais distante do marco, o primeiro está a 2,4 m e o segundo a 1,8 m. Se o instrumento arredonda a décimos, uma leitura de 1,8 pode representar valores entre 1,75 e 1,85, com inclusão de pontas decidida pela convenção de arredondamento."},
  {kind:"example",body:"Prática resolvida: um campo digital representa 1,26 milhão como 1,26 em uma coluna cuja unidade é milhão. Em milhares, escreva 1260; em unidades, 1.260.000. O mesmo total tem escrita científica 1,26×10⁶. Em relatórios internacionais, a vírgula e o ponto podem trocar papéis: leia a convenção declarada. Síntese: registre sinal e unidade, decodifique o fator da coluna e mantenha a precisão necessária ao uso pretendido."}
 ]),
 exercise("enem-numrep-open-multiplicity","A mesma medida em três representações","Uma equipe etiqueta uma amostra como 0,0625 L. Represente em mililitros e como fração irredutível de um litro. Uma ficha escreve 6,25% de um litro. Mostre se descreve o mesmo volume.",[
  ["Converter 0,0625 L em 62,5 mL.",30],
  ["Simplificar 625/10000 para 1/16 de litro.",35],
  ["Justificar que 6,25%=6,25/100=0,0625 da referência de um litro.",35]
 ]),
 exercise("enem-numrep-open-rounding","Valores distintos exibidos da mesma forma","Um monitor mostra 2,7 após arredondar a uma casa decimal. Dê dois valores diferentes compatíveis com a leitura e indique um intervalo que contenha todos os valores possíveis. Uma pessoa diz que 2,76 é compatível. Avalie.",[
  ["Dar dois valores estritamente entre 2,65 e 2,75 que arredondem a 2,7.",30],
  ["Identificar [2,65; 2,75] como intervalo que contém todos os possíveis, explicitando a regra de empate para as pontas.",40],
  ["Demonstrar que 2,76 arredonda a 2,8 e fica fora.",30]
 ]),
 exercise("enem-numrep-open-sign","Altura em relação ao mesmo referencial","O fundo de um elevador de carga fica inicialmente 1,35 m abaixo do nível zero e termina 0,85 m acima. Escreva as posições com sinais, calcule o deslocamento e determine qual ponto está mais distante do nível zero.",[
  ["Representar as posições como −1,35 m e +0,85 m.",30],
  ["Obter variação +2,20 m usando final menos inicial.",40],
  ["Comparar 1,35 m e 0,85 m em módulo e escolher a posição inicial.",30]
 ]),
 exercise("enem-numrep-open-scientific","Comparação sem arredondar os números","Compare 8,4×10⁻⁴ m, 0,078 cm e 0,81 mm em ordem crescente. Mostre uma conversão consistente e explique por que comparar apenas 8,4, 0,078 e 0,81 dá uma ordenação inválida.",[
  ["Converter os valores para uma unidade comum, por exemplo 0,84; 0,78; 0,81 mm.",45],
  ["Estabelecer ordem crescente 0,078 cm, 0,81 mm, 8,4×10⁻⁴ m.",30],
  ["Justificar que os números iniciais têm fatores de unidade ou escala diferentes.",25]
 ])
] satisfies SeedMaterial[];

type Question=[slug:string,prompt:string,answer:string,distractors:[string,string,string],solution:string];
function pool(purpose:ObjectiveRow["purpose"],questions:Question[]):ObjectiveRow[]{
 const diagnostic=purpose==="diagnostic";
 const bands=diagnostic?[1,2,3] as const:[1,1,2,2,3,3,2,3] as const;
 if(questions.length!==bands.length)throw new Error("ENEM numeric representation pool size mismatch");
 return questions.map(([slug,prompt,answer,distractors,solution],index)=>({
  purpose,slug,prompt,answer,distractors,solution,difficulty:bands[index],
  dimension:index>=(diagnostic?2:6)?"transfer":"application"
 }));
}
export const objectiveNumericRepresentation=[
 ...pool("diagnostic",[
  ["position","Na escrita 5,307, qual algarismo ocupa a casa dos milésimos?","7",["3","0","5"],"A terceira casa à direita da vírgula corresponde aos milésimos."],
  ["share-fraction","Um tanque tem 3/5 do volume ocupado. Qual porcentagem descreve essa fração do volume total?","60%",["35%","5%","75%"],"3/5=0,6=60/100, portanto a ocupação relativa é 60%."],
  ["approx-compare","Uma placa exibe 0,33 com duas casas. Por que isso não demonstra igualdade exata com 1/3?","1/3 tem expansão periódica e apenas arredonda para 0,33 a duas casas.",["0,33 é maior que 1/3.","A escrita 1/3 é irracional.","Números arredondados sempre ficam mais altos."],"O número 0,33 é 33/100, enquanto 1/3=0,333…; conferir o arredondamento não prova igualdade."]
 ]),
 ...pool("practice",[
  ["tenths","Qual fração representa 0,7?","7/10",["7/100","70/10","7/1000"],"O algarismo 7 está na primeira posição decimal, a dos décimos."],
  ["temperature-sign","Um sensor indica 6 unidades abaixo de zero. Qual número representa a posição medida?","−6",["6","0","1/6"],"Uma posição abaixo da referência zero recebe sinal negativo."],
  ["decimal-order","Qual é o menor número entre 0,71, 0,705, 0,709 e 0,712?","0,705",["0,71","0,709","0,712"],"Escreva 0,71 como 0,710 e compare as quatro quantidades em milésimos."],
  ["metric","Qual escrita representa 2,08 km em metros?","2080 m",["208 m","2008 m","20,8 m"],"Cada quilômetro vale mil metros. Multiplique 2,08 por 1000."],
  ["recurring","Qual é a fração irredutível equivalente a 0,454545…?","5/11",["45/100","4/9","9/20"],"Multiplicar por 100 e subtrair a expressão original dá 99x=45; simplifique 45/99."],
  ["large-small","Qual é a ordem correta entre 8,2×10⁻⁵ e 1,1×10⁻⁴?","8,2×10⁻⁵ < 1,1×10⁻⁴",["8,2×10⁻⁵ > 1,1×10⁻⁴","8,2×10⁻⁵ = 1,1×10⁻⁴","São opostos aditivos."],"Na mesma potência 10⁻⁵, o segundo é 11×10⁻⁵, maior que 8,2×10⁻⁵."],
  ["written-context","Uma pessoa compara 4% de uma jarra e 0,04 mL sem saber a capacidade da jarra. Qual avaliação é correta?","Não se pode igualar a quantidade absoluta sem conhecer o volume total da jarra.",["As duas medidas são iguais porque 4%=0,04.","A primeira sempre é maior.","A primeira nunca é positiva."],"A porcentagem é uma razão sem unidade. Para convertê-la em volume absoluto é necessário multiplicar pelo volume de referência."],
  ["decimal-powers","Por que 0,0084 em notação científica é 8,4×10⁻³?","A multiplicação por 10⁻³ desloca a vírgula três posições à esquerda de 8,4.",["Qualquer número menor que 1 usa expoente −1.","O número 84 tem sempre expoente 3.","Um expoente negativo troca o sinal do valor."],"Dividir 8,4 por mil desloca as posições e produz 0,0084, preservando o sinal."]
 ]),
 ...pool("module_check",[
  ["thousand-unit","Uma coluna está expressa em milhares e exibe 3,6. Quantas unidades isso representa?","3600",["36","360","36000"],"Multiplique o valor da coluna por mil, conforme a unidade declarada."],
  ["fraction-write","Qual fração simplificada equivale a 25%?","1/4",["1/5","1/25","2/5"],"25%=25/100, e dividir numerador e denominador por 25 dá 1/4."],
  ["spelling-cost","Um preço aparece como R$ 0,08. Quanto representa em centavos?","8 centavos",["0,8 centavo","80 centavos","800 centavos"],"Um centavo é um centésimo de real. O número 0,08 corresponde a oito centésimos."],
  ["rational-order","Qual número está estritamente entre 1/4 e 1/2?","0,4",["25%","0,50","0,55"],"As fronteiras são 0,25 e 0,5. Apenas 0,4 fica no interior."],
  ["base-balance","Um saldo inicial de −3,2 passa a −1,8. Qual é a variação com sinal?","+1,4",["−1,4","−5,0","+5,0"],"Subtraia a posição inicial da final: −1,8−(−3,2)=+1,4."],
  ["scientific-add","Qual escrita normalizada representa 9×10⁴+2×10⁴?","1,1×10⁵",["11×10⁵","1,1×10⁴","7×10⁴"],"Some os coeficientes no mesmo expoente: 11×10⁴; normalize como 1,1×10⁵."],
  ["place-zero","Qual argumento demonstra que 0,4 e 0,40 são iguais?","4/10 e 40/100 são frações equivalentes.",["Todo zero pode ser apagado em qualquer posição.","Os dois têm exatamente um algarismo decimal.","O número 40 é menor que 4."],"Completar com zero na última casa não muda o valor; multiplicamos numerador e denominador por dez."],
  ["rounding-unit","Um comprimento foi arredondado ao milímetro mais próximo e a leitura é 31 mm. Qual valor não pode ter originado a leitura?","31,8 mm",["30,8 mm","31,1 mm","31,4 mm"],"31,8 está mais perto de 32 que de 31. Os outros valores estão a menos de 0,5 mm de 31."]
 ]),
 ...pool("proficiency",[
  ["metric-litre","Quanto valem 750 mL em litros?","0,75 L",["7,5 L","0,075 L","750 L"],"Cada litro contém mil mililitros. Divida 750 por 1000."],
  ["fraction-scale","Qual decimal representa 17/1000?","0,017",["0,17","0,0017","1,7"],"Dezessete milésimos têm exatamente três posições depois da vírgula: 0,017."],
  ["compare-negative","Qual saldo é maior na reta numérica, −0,42 ou −0,47?","−0,42",["−0,47","Empatam","0,47"],"Entre números negativos, o mais próximo de zero é maior. Quarenta e dois centésimos negativos excedem quarenta e sete."],
  ["mixed-number","Qual fração imprópria representa 2 inteiros e 3/7?","17/7",["5/7","14/7","23/7"],"Dois inteiros equivalem a 14/7. Acrescentar 3/7 dá 17/7."],
  ["terminating","Qual fração irredutível entre as alternativas admite expansão decimal finita?","7/80",["5/12","2/9","7/15"],"80=2⁴·5, sem fatores além de 2 e 5. Os demais denominadores contêm fator 3."],
  ["ratio-exponent","O quociente (6,3×10⁻³)/(2,1×10⁻⁵) pode ser escrito, de modo normalizado, como quê?","3×10²",["3×10⁻²","3×10⁻⁸","0,3×10²"],"Divida os coeficientes e subtraia os expoentes: 6,3/2,1=3 e −3−(−5)=2."],
  ["tolerances","Uma tabela informa valores em milhares com uma casa decimal. Quantas unidades correspondem a um passo entre 8,2 e 8,3 nessa tabela?","100 unidades.",["10 unidades.","1 unidade.","1000 unidades."],"O passo 0,1 está em milhares: 0,1·1000=100 unidades."],
  ["same-reading","Dois sensores indicam 41,2 mm após arredondar a décimos. Qual conclusão sobre as medições antes do arredondamento é válida?","As medidas podem ser diferentes mesmo com mesma leitura exibida.",["São necessariamente iguais exatamente.","A diferença é pelo menos 0,1 mm.","Uma medida necessariamente supera 41,25 mm."],"Por exemplo, 41,17 e 41,22 mm arredondam para a mesma leitura, embora sejam distintas."]
 ]),
 ...pool("retention",[
  ["order-digits","Em 6304, qual é a contribuição do algarismo 3 para o total?","300",["3","30","3000"],"O 3 está na posição das centenas, representando 3·100."],
  ["positive-module","Qual número mede a distância entre −1,7 e zero?","1,7",["−1,7","0","3,4"],"Distância é não negativa. O módulo de −1,7 é 1,7."],
  ["four-fractions","Qual fração está mais à direita na reta: 2/3, 5/8, 3/5 ou 7/12?","2/3",["5/8","3/5","7/12"],"Em centésimos aproximados são 0,667, 0,625, 0,600 e 0,583, com 2/3 sendo a maior."],
  ["small-percent","Qual escrita decimal equivale a 0,6%?","0,006",["0,06","0,6","6"],"Porcentagem significa divisão por cem: 0,6/100=0,006."],
  ["changes-reference","Uma linha marca os níveis −0,8 m e +1,6 m em relação à mesma referência. Qual a distância entre eles?","2,4 m",["0,8 m","−2,4 m","1,6 m"],"A distância na reta é |1,6−(−0,8)|=2,4 m."],
  ["exponent-check","Das escritas abaixo, qual representa exatamente 0,000047?","4,7×10⁻⁵",["4,7×10⁻⁴","4,7×10⁻⁶","4,7×10⁵"],"Dividir 4,7 por 100000 gera 0,000047, com quatro zeros depois da vírgula antes do 4."],
  ["zero-baselines","Por que 10% de 200 peças e 20% de 100 peças podem corresponder à mesma quantidade?","As bases são diferentes; 0,10·200 e 0,20·100 valem 20.",["Porcentagens diferentes nunca geram quantidades iguais.","Multiplica-se 10 por 20 diretamente.","A menor taxa sempre dá menor quantidade."],"A quantidade depende tanto da taxa quanto da base. O dobro da taxa combina com a metade da base."],
  ["fraction-rounding","Uma régua apresenta 1/6 de metro como 0,17 m a duas casas. Qual anotação preserva a diferença entre valor exato e leitura?","1/6 m ≈ 0,17 m.",["1/6 m = 0,17 m exatamente.","1/6 m > 0,17 m.","1/6 m não é racional."],"A expansão 0,1666… arredonda para 0,17, mas os dois números não são exatamente iguais."]
 ])
];
