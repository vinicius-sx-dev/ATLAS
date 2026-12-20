import type {SeedBlock, SeedMaterial} from "./matematica-inicial.ts";
import type {ObjectiveRow} from "./objetivas-proporcao.ts";

export const algebraArgumentSource = "https://download.inep.gov.br/download/enem/matriz_referencia.pdf";
const reference: SeedBlock = {
 kind: "reference",
 body: "INEP, Matriz de Referência do ENEM, Matemática, habilidade H22. Desenvolvimento original Atlas.",
 url: algebraArgumentSource,
 rights: "LINK_ONLY — referência curricular, sem reprodução de questões."
};

function lesson(slug: string, title: string, blocks: SeedBlock[]): SeedMaterial {
 return {slug, skill:"ENEM-MT-22", kind:"lesson", title, blocks:[...blocks,reference]};
}
function exercise(slug: string, title: string, prompt: string, criteria: [string,number][]): SeedMaterial {
 return {
  slug, skill:"ENEM-MT-22", kind:"open_question", title, purpose:"independent_reasoning", family:slug,
  blocks:[{kind:"prompt",body:prompt},...criteria.map(([body,points])=>({kind:"rubric",body,points})),reference]
 };
}

export const algebraArgumentContent = [
 lesson("enem-algarg-validity","Argumentos algébricos, condições e contraexemplos",[
  {kind:"theory",body:"Objetivos: distinguir identidade de equação, usar condições de validade em manipulações e construir contraexemplos. Pré-requisitos: distributividade, equações, funções e leitura de notação. Uma identidade iguala duas expressões para todos os valores admitidos. Uma equação pergunta para quais valores a igualdade vale. Para provar uma afirmação universal, encadeie fatos que valem no domínio inteiro. Um único caso admitido que viola a conclusão refuta a afirmação universal, ainda que muitos exemplos a favoreçam."},
  {kind:"example",body:"Considere a afirmação (x+y)²=x²+y². Ao expandir obtém-se x²+2xy+y². Assim a igualdade vale precisamente quando xy=0. Tomar x=2 e y=1 dá 9 à esquerda e 5 à direita, o que refuta a identidade. O cálculo algébrico faz mais do que refutar: identifica todos os pares nos quais a afirmação particular é verdadeira."},
  {kind:"theory",body:"Somar o mesmo termo a ambos os lados é reversível. Multiplicar ou dividir ambos os lados por um termo exige examinar quando ele pode ser zero. Em uma inequação, multiplicar por um número negativo troca o sentido; quando o sinal de uma expressão varia, separe casos. Elevar ao quadrado pode introduzir soluções, por exemplo quando os membros antes tinham sinais opostos. Após uma etapa não reversível, confira os valores candidatos na equação original."},
  {kind:"example",body:"Na equação (x−4)(x+3)=0, dividir por x−4 sem restrição perderia x=4. Separe as possibilidades: se x−4=0, a equação é satisfeita. Caso contrário, divida e obtenha x=−3. Na equação √(x+6)=x, o lado esquerdo é não negativo, logo x≥0. Quadrar resulta em x²−x−6=0, com raízes 3 e −2. A condição x≥0 exclui −2; substituir 3 confirma √9=3."},
  {kind:"example",body:"Prática resolvida: explique por que a soma de dois inteiros ímpares sempre é par. Escreva 2a+1 e 2b+1, com a e b inteiros. A soma é 2(a+b+1), múltiplo de dois. Verificar 3+7 e 5+9 ajuda a perceber o padrão; representar inteiros ímpares de forma geral cobre todos os casos. Síntese: declare o domínio, escolha uma transformação válida e verifique o que sua conclusão realmente implica."}
 ]),
 lesson("enem-algarg-geometry","Argumentação entre figuras, fórmulas e escalas",[
  {kind:"theory",body:"Objetivos: relacionar grandezas geométricas por argumentos algébricos, distinguir existência de unicidade e conferir se as hipóteses bastam. Pré-requisitos: área e perímetro de retângulos, semelhança e manipulação de expressões. Quando todos os comprimentos de figuras semelhantes são multiplicados por k>0, perímetros são multiplicados por k, áreas por k² e volumes por k³. As diferentes potências refletem quantas dimensões lineares são multiplicadas. A regra de área só vale com o mesmo fator nas duas dimensões."},
  {kind:"example",body:"Duas fotografias têm razão de ampliação 3/2. Se a original mede 12×8 cm, a ampliada mede 18×12 cm. O perímetro muda de 40 para 60 cm, fator 1,5. A área muda de 96 para 216 cm², fator 2,25. Se a altura fosse mantida e somente a largura mudasse, a transformação deixaria de ser uma ampliação uniforme e a área cresceria apenas por 1,5."},
  {kind:"theory",body:"Para retângulos de perímetro 2s, se um lado é x, o outro é s−x com 0<x<s. A área pode ser escrita como A=x(s−x)=s²/4−(x−s/2)². Como o quadrado é não negativo, a maior área ocorre quando x=s/2. A fórmula justifica o máximo para todos os comprimentos admitidos, inclusive valores não inteiros. A afirmação de que mesmo perímetro implica mesma área é refutada por dois comprimentos diferentes que não sejam apenas troca de lados."},
  {kind:"example",body:"Com perímetro 28 m, a soma de lados adjacentes é 14 m. O retângulo 5×9 tem 45 m²; o quadrado 7×7 tem 49 m². Os 4 m² de diferença são exatamente (5−7)². Se uma das dimensões precisar ser pelo menos 9 m, o quadrado fica fora do domínio. Para x≥9, afastar-se de 7 reduz a área, então o máximo permitido ocorre em x=9, com 45 m²."},
  {kind:"example",body:"Prática resolvida: um terreno de 15×10 m perde 3 m em um lado, mantendo o outro. Na área nova, a redução de 30 m² é 20% de 150. O perímetro muda de 50 para 44 m, redução de 12%. A igualdade das reduções percentuais só seria esperada se as grandezas variassem pelo mesmo fator. Síntese: escreva uma expressão para cada grandeza, preserve o domínio geométrico e use exemplos para conferir a direção das desigualdades."}
 ]),
 exercise("enem-algarg-open-square","Condições para uma desigualdade", "Uma estudante afirma que (a+b)² é maior que a²+b² para quaisquer reais a,b não nulos. Refute a afirmação e descreva precisamente quando a desigualdade proposta vale.",[
  ["Expandir e reduzir a comparação ao sinal de 2ab.",35],
  ["Apresentar contraexemplo de sinais opostos e conferir numericamente ou pelo produto.",30],
  ["Demonstrar que a desigualdade é estrita apenas com sinais iguais, e indicar igualdade se houver fator zero.",35]
 ]),
 exercise("enem-algarg-open-fence","Área máxima com dimensão restrita","Uma horta retangular usa 44 m de cerca. Uma dimensão precisa medir ao menos 14 m para acomodar um equipamento. Determine a maior área possível e prove que nenhum outro retângulo admissível possui área maior.",[
  ["Modelar lados x e 22−x, com 14≤x<22.",30],
  ["Escrever a área 121−(x−11)² ou usar argumento equivalente válido em todo o domínio.",40],
  ["Demonstrar que o máximo restrito ocorre em x=14 e obter 112 m².",30]
 ]),
 exercise("enem-algarg-open-diagonal","Quando uma distância determina a forma","Dois retângulos têm diagonal 13 cm. Um mede 5×12 cm. Encontre outro retângulo com a mesma diagonal e área diferente. Justifique por que a diagonal, sozinha, não determina a área.",[
  ["Usar a²+b²=169 para os lados.",30],
  ["Fornecer lados positivos diferentes e conferir a distância, por exemplo 13/√2 para ambos os lados.",40],
  ["Comparar as áreas, 60 cm² e 169/2 cm² no exemplo, identificando a falha da unicidade.",30]
 ]),
 exercise("enem-algarg-open-radical","Verificação de candidatos","Resolva √(2x+3)=x−1 nos reais. Explique por que nem toda raiz da equação obtida por quadratura é solução.",[
  ["Identificar a restrição x≥1 decorrente do sinal e do domínio.",30],
  ["Obter x²−4x−2=0 e os candidatos 2±√6.",35],
  ["Excluir 2−√6 e justificar que 2+√6 satisfaz a equação, usando sinais ou verificação.",35]
 ])
] satisfies SeedMaterial[];

type Question = [slug: string, prompt: string, answer: string, distractors: [string,string,string], solution: string];
function pool(purpose: ObjectiveRow["purpose"], questions: Question[]): ObjectiveRow[] {
 const diagnostic = purpose === "diagnostic";
 const bands = diagnostic ? [1,2,3] as const : [1,1,2,2,3,3,2,3] as const;
 if (questions.length !== bands.length) throw new Error("ENEM algebra argument pool size mismatch");
 return questions.map(([slug,prompt,answer,distractors,solution], index) => ({
  purpose,slug,prompt,answer,distractors,solution,difficulty:bands[index],
  dimension:index >= (diagnostic ? 2 : 6) ? "transfer" : "application"
 }));
}

export const objectiveAlgebraArgument = [
 ...pool("diagnostic",[
  ["distribute","Qual expressão é sempre igual a 4(x+3)?","4x+12",["4x+3","x+12","4x+7"],"Distribuir o fator 4 multiplica cada termo dentro dos parênteses."],
  ["perimeter","Dois retângulos têm lados 2×8 e 4×6, na mesma unidade. Qual afirmação é correta?","Têm perímetros iguais e áreas distintas.",["Têm áreas iguais e perímetros distintos.","Têm ambas as medidas iguais.","O primeiro tem perímetro maior."],"Ambos têm perímetro 20; as áreas são respectivamente 16 e 24."],
  ["universal","Qual das opções refuta a afirmação de que x²>x para todo x real positivo?","x=1/2",["x=2","x=4","x=10"],"Quando x=1/2, seu quadrado é 1/4 e fica abaixo do valor original."]
 ]),
 ...pool("practice",[
  ["parity","Todo inteiro ímpar pode ser escrito em qual forma, com n inteiro?","2n+1",["2n","4n","n²"],"Um número ímpar deixa resto 1 na divisão euclidiana por dois."],
  ["expand","Qual expressão equivale a (p−2)(p+2)?","p²−4",["p²+4","p²−4p+4","p²+4p+4"],"Os termos cruzados opostos se cancelam, restando a diferença dos quadrados."],
  ["scale-area","Uma praça quadrada de 36 m² tem seus lados triplicados. Qual área resulta?","324 m²",["108 m²","216 m²","39 m²"],"A área é multiplicada por 3², pois ambos os lados triplicam."],
  ["inequality","Por que −2x<8 implica x>−4?","Dividir por um número negativo inverte a desigualdade.",["O sinal do 8 se mantém ao dividir.","Inequações sempre trocam de sentido ao dividir.","O número −4 é positivo."],"A divisão por −2 troca a ordem dos valores e produz a fronteira 8/(−2)=−4."],
  ["cancel","Qual solução se perderia ao dividir a equação (x−2)(x+5)=x−2 por x−2 sem examinar o domínio?","x=2",["x=−4","x=−5","x=1"],"Em x=2 a igualdade original se torna 0=0, mas o divisor é zero."],
  ["rectangle","Um canteiro retangular tem perímetro de 24 m e uma dimensão x. Qual forma mostra diretamente que 36 m² é a maior área?","36−(x−6)²",["36+(x−6)²","24−(x−6)²","x²+12x"],"Os lados são x e 12−x; completar o quadrado dá 36−(x−6)², com máximo 36."],
  ["convert","Uma maquete usa escala linear 1:50. Por que a área real não é 50 vezes a área da maquete?","Ambas as dimensões de comprimento são multiplicadas por 50.",["A escala altera apenas o perímetro.","A multiplicação só vale para volumes.","As áreas sempre permanecem fixas."],"A ampliação uniforme multiplica a área por 50²; cada dimensão fornece um fator 50."],
  ["division-domain","Uma solução apresenta (x²−16)/(x−4)=x+4 para qualquer x real. Qual correção preserva o domínio?","A igualdade vale apenas para x≠4.",["A igualdade exige x>4.","A igualdade vale somente para x=4.","A igualdade exige x≠−4."],"O cancelamento usa o fator x−4 e é válido quando ele não é zero. A fração original é indefinida em 4."]
 ]),
 ...pool("module_check",[
  ["coefficient","Qual é o coeficiente de y após simplificar 7y−3y+2?","4",["10","2","6"],"Os termos semelhantes 7y e −3y somam 4y."],
  ["triangle-area","Um triângulo tem base b e altura h. Se a base dobra e a altura se mantém, como varia a área?","Dobra.",["Quadruplica.","Mantém-se.","Aumenta em h²."],"A fórmula A=bh/2 é linear em b quando h fica fixo."],
  ["odd-product","Se n é inteiro ímpar, qual fatoração prova que n²−1 é múltiplo de quatro?","(n−1)(n+1), produto de dois pares.",["(n−1)², quadrado de um par.","n(n−1), produto de um ímpar e um par.","n²−2n, produto de dois ímpares."],"Os vizinhos de n são pares; a diferença de quadrados fornece o produto, divisível por quatro."],
  ["radical-check","Quadrar a equação √x=−2 gera x=4. Qual é o conjunto solução original?","Vazio.",["{4}","{−4}","{2}"],"A raiz quadrada real é não negativa, então nunca é igual a −2."],
  ["exclusion","Um retângulo de perímetro 20 m deve ter um lado x≥7 m. Qual é a maior área?","21 m²",["25 m²","20 m²","24 m²"],"A área é 25−(x−5)². Com x≥7, o menor afastamento de 5 é em 7: área 7·3=21."],
  ["rectangle-product","Se dois retângulos de lados positivos têm a mesma área, qual par prova que seus perímetros podem diferir?","3×8 e 4×6",["2×7 e 7×2","3×5 e 5×3","6×8 e 8×6"],"As áreas são 24 em ambos. Os perímetros são 22 e 20; as outras opções apenas trocam os lados."],
  ["line-proof","Uma reta passa pelos pontos (1,4) e (3,10). Qual evidência decide se (4,12) pertence a ela?","A taxa de 3 por unidade exige y=13 quando x=4.",["Os dois pontos têm coordenadas positivas.","O ponto (4,12) tem y maior que 10.","A diferença entre as abscissas é inteira."],"A inclinação é (10−4)/(3−1)=3. Continuando uma unidade além de 3, a ordenada é 13."],
  ["same-angle","Alguém afirma que dois triângulos com os três ângulos correspondentes iguais possuem áreas iguais. Por que a conclusão falha?","Os triângulos são semelhantes, mas seu fator de escala pode ser diferente de um.",["Ângulos determinam os lados em centímetros.","A área independe dos comprimentos.","Ângulos iguais impedem semelhança."],"Ângulos determinam a forma. Se um lado correspondente duplica, toda a figura duplica linearmente e a área quadruplica."]
 ]),
 ...pool("proficiency",[
  ["identity-proof","Qual expressão evidencia que x²+6x+9 nunca é negativa para x real?","(x+3)²",["(x−3)²","x²+9","(x+6)²"],"A expressão é o quadrado de x+3, sempre maior ou igual a zero."],
  ["units","Uma área em centímetros quadrados será convertida para metros quadrados. Por qual fator se multiplica o valor numérico?","1/10000",["1/100","100","10000"],"Cada dimensão em centímetros é dividida por 100, aplicando fator 1/100² à área."],
  ["inverse-exclusion","A pessoa resolve x(x+7)=4x e cancela x. Quais são todas as soluções?","−3 e 0",["Somente −3","Somente 0","−7 e 4"],"Passar 4x ao primeiro membro e fatorar dá x(x+3)=0; uma raiz é zero."],
  ["similarity","Duas figuras são semelhantes. Em uma figura a área é 9 vezes a da outra. Qual é a razão entre os comprimentos correspondentes?","3",["9","81","1,5"],"O fator de área é o quadrado do fator linear, que é positivo."],
  ["sign-case","Para quais x reais é válida a desigualdade x²≤4x?","0≤x≤4",["x≤4","x≥0","x≤0 ou x≥4"],"O produto x(x−4) deve ser não positivo, o que ocorre entre suas raízes, inclusive."],
  ["dimension-restriction","Para todo retângulo de lados positivos com área 36 m², vale x+y≥12. Qual justificativa usa somente relações algébricas?","(x+y)²=(x−y)²+4xy≥144.",["(x+y)²=x²+y²−4xy.","Como xy=36, então x+y=36.","Todo retângulo tem lados iguais."],"Substituir xy=36 produz o limite 144. A soma x+y é positiva, então é pelo menos 12."],
  ["finite-check","Testar a identidade proposta (n+1)²=n²+2n+1 em n=1,2,3 basta para prová-la para todos os inteiros?","Não; a distributividade prova a igualdade no domínio todo.",["Sim; três valores sempre provam uma identidade.","Sim; inteiros maiores não precisam ser testados.","Não; a igualdade de fato falha em n=4."],"Exemplos confirmam apenas valores particulares. A expansão por distributividade vale para qualquer n."],
  ["distance-proof","Um quadrado e um retângulo têm o mesmo perímetro. Com lados x,y para o retângulo, por que seu quadrado de perímetro igual tem área pelo menos tão grande?","A diferença de áreas é (x−y)²/4.",["A diferença é sempre xy.","O lado do quadrado é x+y.","A área do retângulo é (x+y)²."],"O lado do quadrado é (x+y)/2. Subtrair xy de seu quadrado produz (x−y)²/4."]
 ]),
 ...pool("retention",[
  ["alternating","Qual forma representa a soma de dois múltiplos de 3, escritos como 3a e 3b?","3(a+b)",["6(a+b)","3ab","a+b+3"],"Colocar 3 em evidência conserva o mesmo fator em ambos os termos."],
  ["circle-scale","O raio de um círculo é multiplicado por dois. Qual fator multiplica a área?","4",["2","8","1"],"A área πr² depende do quadrado do raio."],
  ["sign-product","Se a<0 e b>0, como o sinal de ab se compara ao de a²?","ab é negativo e a² positivo.",["Ambos negativos.","Ambos positivos.","ab positivo e a² negativo."],"Fatores com sinais opostos dão produto negativo; quadrado de um real não nulo é positivo."],
  ["range","Para qual x a igualdade |x|=x vale?","Todos os x≥0.",["Todos os x≤0.","Somente x=0.","Todos os x reais."],"Para x negativo, |x|=−x, que é diferente de x."],
  ["integer-proof","Qual expressão estabelece que n(n+1) sempre é par para n inteiro?","Um fator é par por serem consecutivos.",["Os dois fatores são sempre pares.","Os fatores são ambos primos.","O produto é uma soma de ímpares."],"Entre dois consecutivos, exatamente um é par; seu fator 2 também divide o produto."],
  ["inequality-case","Um retângulo com lados s e s+2 tem área 48. Qual valor de s faz sentido?","6",["−8","8","−6"],"A equação s²+2s−48=0 tem raízes 6 e −8. O comprimento precisa ser positivo."],
  ["triangle-counter","Afirma-se que dois triângulos de mesma base têm mesma área. Qual dado adicional seria suficiente para sustentar a conclusão?","As alturas relativas à base também são iguais.",["As alturas são ambas positivas.","Um triângulo tem um lado maior.","Um dos lados é horizontal no desenho."],"A área depende do produto da base pela altura relativa; igualar ambas garante áreas iguais."],
  ["radius-distortion","Um mapa é esticado por fator 3 na horizontal e por fator 2 na vertical. Uma área retangular original vale 5 cm². Qual argumento sustenta corretamente a nova área?","Multiplicar pelos dois fatores, obtendo 30 cm².",["Elevar 3 ao quadrado, obtendo 45 cm².","Somar os fatores, obtendo 25 cm².","Elevar 2 ao quadrado, obtendo 20 cm²."],"A base é multiplicada por 3 e a altura por 2, para um fator de área 6. A escala não é uniforme."]
 ])
];
