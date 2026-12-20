import type {SeedBlock,SeedMaterial} from "./matematica-inicial.ts";
import type {ObjectiveRow} from "./objetivas-proporcao.ts";

export const planeGeometrySource="https://www.vestibular.ita.br/instrucoes/edital_2027.pdf";
const skill="ITA-MAT-09";
const reference:SeedBlock={
 kind:"reference",body:"ITA, edital de admissão 2027, Anexo D, Matemática. Material original Atlas, sujeito a revisão independente.",
 url:planeGeometrySource,rights:"LINK_ONLY — referência curricular, sem reprodução de provas.",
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

export const planeGeometryContent=[
 lesson("ita-plane-similarity","Semelhança, projeções e razões de área",[
  {kind:"theory",body:"Objetivos: reconhecer triângulos semelhantes, demonstrar relações métricas com projeções e obter razões de área. Pré-requisitos: ângulos, paralelismo, proporcionalidade e teorema de Pitágoras. Determine a correspondência entre vértices antes de escrever razões. Dois ângulos correspondentes iguais bastam para semelhança em geometria euclidiana. Se a razão linear é k, alturas e perímetros seguem k e áreas seguem k². Se a altura é comum, as áreas variam linearmente com as bases, independentemente de os triângulos serem semelhantes."},
  {kind:"example",body:"Um triângulo retângulo ABC, reto em A, tem pé H da altura sobre BC. Os triângulos ABH, ACH e ABC são semelhantes, pois cada menor tem ângulo reto e compartilha um ângulo agudo com o maior. Da semelhança obtemos AB²=BC·BH, AC²=BC·HC e AH²=BH·HC. Se BH=4 e HC=9, BC=13, AH=6, AB=2√13 e AC=3√13. As relações de projeção verificam Pitágoras: 52+117=169."},
  {kind:"theory",body:"A área também pode ser comparada por decomposição. Se D divide BC em BD/DC=m/n, os triângulos ABD e ADC têm mesma altura relativa à reta BC e áreas em razão m/n. Se uma transversal é paralela à base, o triângulo menor e o total são semelhantes; a região restante é a diferença de áreas, ou seja, fração 1−k² do total. Para justificar uma resposta, indique qual altura é comum ou qual correspondência torna válida a semelhança."},
  {kind:"example",body:"No triângulo ABC de área 84, D em AB satisfaz AD/AB=2/3 e DE é paralelo a BC, com E em AC. A área de ADE é 84·4/9=112/3. O trapézio restante tem 84·5/9=140/3. Se ligarmos A a um ponto F de BC com BF:FC=2:5, a área de ABF é 2/7 do total, ou 24, porque a altura sobre BC é a mesma. Aplicar o quadrado nessa segunda razão seria trocar uma decomposição de bases por uma semelhança inexistente."},
  {kind:"example",body:"Prática resolvida: um polígono ampliado tem área 25/16 vezes a original e perímetro de 45 cm. A escala linear é 5/4, então o perímetro inicial era 36 cm. Se a ampliação for desigual nas duas direções, saber apenas o fator de área deixa o fator de perímetro indeterminado. Síntese: estabeleça a hipótese de semelhança, confira vértices correspondentes e use a potência adequada ao tipo de grandeza."}
 ]),
 lesson("ita-plane-circles","Circunferência, cordas e potência de um ponto",[
  {kind:"theory",body:"Objetivos: combinar ângulos inscritos, tangência e potência para resolver configurações com círculos. Pré-requisitos: semelhança de triângulos, Pitágoras, relações métricas e ângulos. Um ângulo inscrito mede metade do arco interceptado; uma mesma corda determina ângulos inscritos iguais em um mesmo segmento. Em quadrilátero convexo inscrito, ângulos opostos somam 180 graus porque os arcos correspondentes completam a circunferência. Um raio que chega ao ponto de tangência é perpendicular à tangente."},
  {kind:"example",body:"Um quadrilátero ABCD inscrito tem ângulos A=72° e B=106°. Seus opostos medem C=108° e D=74°. A soma dá 360°, como esperado. Se A e C fossem 72° e 106°, o par não seria suplementar e esses ângulos opostos seriam incompatíveis com uma circunferência comum. Na análise, os segmentos de arco e os vértices opostos precisam ser identificados; somar dois vizinhos não fornece o mesmo teste."},
  {kind:"theory",body:"Se duas secantes saem de P exterior e interceptam o círculo em A,B e C,D na ordem de proximidade, PA·PB=PC·PD. Isso usa distâncias de P às duas interseções, não somente o trecho interno AB ou CD. Se PT é tangente, PT²=PA·PB. Quando cordas AB e CD se cruzam em P interno, PA·PB=PC·PD usando comprimentos positivos dos quatro trechos. A relação decorre de triângulos semelhantes formados pelas cordas e ângulos no mesmo arco; pode ser checada pela potência assinada OP²−r², que é negativa no interior."},
  {kind:"example",body:"P está fora de um círculo. Uma secante tem trecho externo 4 e interno 5. As distâncias a partir de P são 4 e 9, e a potência é 36. A tangente a partir de P mede 6. Se outra secante tem distância à primeira interseção 3, a segunda é 12, logo seu trecho interno mede 9. A conta errada 4·5 usaria o trecho interno no lugar da secante inteira."},
  {kind:"example",body:"Prática resolvida: uma circunferência de raio 10 tem corda a distância 6 do centro. A perpendicular do centro bissecta a corda. A meia corda mede √(100−36)=8 e a corda mede 16. No ponto médio P, os dois trechos da corda têm produto 64. Sobre o diâmetro que passa por P, os trechos medem 4 e 16, com mesmo produto. Síntese: combine perpendicularidade, semelhança e relações de arco, preservando segmentos inteiros e ordem das interseções."}
 ]),
 exercise("ita-plane-open-bisector","Bissetriz e razão entre áreas","No triângulo ABC, AB=10, AC=15 e BC=20. A bissetriz interna de A encontra BC em D. Determine BD e DC e a área de ABD se a área de ABC é S. Justifique a razão da bissetriz, por exemplo ao comparar áreas via os lados AB e AC e os senos dos ângulos em A.",[
  ["Demonstrar [ABD]/[ADC]=AB/AC pelo seno igual em A e pelo lado AD comum.",40],
  ["Usar a altura comum em relação a BC para obter BD/DC=2/3 e as medidas 8 e 12.",35],
  ["Obter [ABD]=2S/5.",25]
 ]),
 exercise("ita-plane-open-tangent","Tangentes, secante e reconstrução de comprimento","Um círculo tem centro O e raio 5. P é exterior e OP=13. A partir de P traça-se uma tangente e uma secante; a primeira interseção da secante dista 9 de P. Calcule o comprimento da tangente, a distância da segunda interseção e o comprimento da corda interceptada. Justifique as relações usadas.",[
  ["Usar perpendicularidade e Pitágoras para obter tangente √(169−25)=12.",35],
  ["Usar potência 144 e calcular a distância distal 16.",35],
  ["Subtrair o trecho externo e obter corda 7, mantendo clara a ordem das interseções.",30]
 ]),
 exercise("ita-plane-open-parallel","Trapézio formado por corte paralelo","Em ABC, um corte DE paralelo a BC deixa o trapézio DBCE com 64% da área original. D pertence ao interior de AB. Determine AD/AB e a razão entre os perímetros de ADE e ABC. Justifique por que a fração de área restante usa o quadrado da escala.",[
  ["Obter 36% para a área de ADE.",25],
  ["Demonstrar a semelhança pelo paralelismo, aplicar k²=0,36 e obter k=3/5.",45],
  ["Explicar que a razão entre perímetros é k=3/5 por soma de lados proporcionais.",30]
 ]),
 exercise("ita-plane-open-chords","Cordas concorrentes com relação de comprimentos","Cordas AB e CD cruzam-se interiormente em P. AP=3, PB=12 e CP é metade de PD. Determine CP, PD e CD. Deduza a relação entre os produtos usando ângulos e semelhança.",[
  ["Justificar a semelhança entre APC e DPB com ângulos verticais e ângulos sobre o mesmo arco.",40],
  ["Obter CP·PD=36 e usar PD=2CP.",30],
  ["Obter CP=3√2, PD=6√2 e CD=9√2, descartando a raiz negativa por comprimento.",30]
 ])
] satisfies SeedMaterial[];

type Question=[slug:string,prompt:string,answer:string,distractors:[string,string,string],solution:string];
function pool(purpose:ObjectiveRow["purpose"],questions:Question[]):ObjectiveRow[]{
 const diagnostic=purpose==="diagnostic";
 const bands=diagnostic?[1,2,3] as const:[1,1,2,2,3,3,2,3] as const;
 if(questions.length!==bands.length)throw new Error("ITA plane geometry pool size mismatch");
 return questions.map(([slug,prompt,answer,distractors,solution],index)=>({
  purpose,slug,prompt,answer,distractors,solution,difficulty:bands[index],
  dimension:index>=(diagnostic?2:6)?"transfer":"application"
 }));
}
export const objectivePlaneGeometry=[
 ...pool("diagnostic",[
  ["triangle-angle","Dois ângulos internos de um triângulo medem 44° e 61°. Qual é o terceiro?","75°",["105°","85°","71°"],"Subtraia a soma dos ângulos dados de 180°: 180−44−61=75."],
  ["similar-side","Dois triângulos têm lados correspondentes 4 e 10. Se outro lado do primeiro é 6, qual o correspondente no segundo, assumindo semelhança?","15",["12","24","10"],"A razão de ampliação é 10/4=2,5. Multiplique 6 por 2,5."],
  ["interior-power","Uma corda atravessa um ponto P no interior de um círculo. Qual argumento permite calcular o produto dos dois trechos sem medir essa corda?","Usar o produto dos trechos de outra corda que passa pelo mesmo ponto.",["Medir apenas a maior corda do círculo.","Usar a soma de todos os lados de um quadrilátero.","Aplicar o produto de quaisquer cordas que não passam por P."],"Os produtos para cordas que se cruzam em P coincidem, pela semelhança dos triângulos correspondentes."]
 ]),
 ...pool("practice",[
  ["regular-hexagon","Qual é a medida de cada ângulo interno de um hexágono regular?","120°",["90°","108°","135°"],"Um hexágono tem soma interna 4·180=720 graus. Divida pelos seis ângulos iguais."],
  ["inscribed-angle","Um ângulo inscrito intercepta arco de 138°. Qual sua medida?","69°",["42°","138°","111°"],"O ângulo inscrito mede metade do arco interceptado."],
  ["median-area","Uma mediana divide a base de um triângulo de área 74 cm². Qual a área de cada parte?","37 cm²",["18,5 cm²","24,7 cm²","74 cm²"],"As bases obtidas são iguais e as alturas coincidem; as áreas são iguais e totalizam 74."],
  ["projection","A projeção de um cateto mede 8 sobre uma hipotenusa de 18. Qual é o comprimento desse cateto?","12",["6","10","16"],"O quadrado do cateto é o produto de hipotenusa e projeção: 18·8=144."],
  ["cyclic","Num quadrilátero inscrito, A=3x+10° e o vértice oposto C=2x−5°. Qual o valor de x em graus?","35",["25","33","37"],"Ângulos opostos somam 180°. Assim 5x+5=180 e x=35."],
  ["secant-tangent","Uma secante de P corta um círculo a distâncias 2 e 18 de P. Qual é o comprimento da tangente?","6",["4","8","16"],"A tangente ao quadrado é 2·18=36; só a raiz positiva é comprimento."],
  ["constant-height","Os segmentos AB e CD pertencem a uma mesma reta. Dois triângulos usam essas bases e o mesmo vértice fora da reta. Como comparar as áreas?","Usar a razão AB/CD porque as alturas coincidem.",["Elevar AB/CD ao quadrado sempre.","Comparar somente os perímetros.","Usar o inverso CD/AB para a razão das áreas na ordem dada."],"A distância do vértice à reta é a mesma. Na fórmula base·altura/2, ela se cancela."],
  ["equal-arc","A e B são extremos de uma corda. C e D pertencem ao mesmo arco aberto de AB. Qual afirmação sustenta a igualdade entre ∠ACB e ∠ADB?","Os dois ângulos interceptam o mesmo arco complementar.",["O triângulo ABC é necessariamente congruente a ABD.","Os vértices C e D sempre são antipodais.","As medidas são iguais porque somam 180° em qualquer caso."],"Como os vértices estão do mesmo lado da corda, ambos interceptam o mesmo arco sem seus vértices."]
 ]),
 ...pool("module_check",[
  ["trapezoid","Um trapézio tem bases paralelas 9 e 15, separadas por altura 4. Qual sua área?","48",["36","60","96"],"A área é a média das bases multiplicada pela altura: (9+15)/2·4."],
  ["midpoint-chord","Um raio perpendicular à corda corta seu interior. Se um trecho da corda nesse ponto tem 7 cm, qual o comprimento todo?","14 cm",["7 cm","21 cm","3,5 cm"],"A perpendicular que passa pelo centro é mediatriz da corda e produz metades iguais."],
  ["equilateral-height","Um triângulo equilátero tem lado 14 cm. Qual é sua altura?","7√3 cm",["14√3 cm","7√2 cm","7 cm"],"A altura bissecta a base, e Pitágoras fornece √(14²−7²)=7√3."],
  ["scale-trapezoid","Um triângulo de área 150 tem um corte paralelo à base formando um menor de escala linear 1/5. Qual a área da faixa restante?","144",["120","125","30"],"A área menor é 150/25=6, então a diferença vale 144."],
  ["central-chord","Qual a distância ao centro de um círculo de raio 13 cuja corda mede 10?","12",["5","8","√69"],"A meia corda mede 5. Pelo triângulo retângulo, a distância vale √(169−25)=12."],
  ["length-from-area","O perímetro de um triângulo semelhante a outro é 36, e a razão de suas áreas, na mesma ordem, é 9/16. Qual é o perímetro do segundo?","48",["27","64","42"],"A razão linear é 3/4, logo 36=(3/4) do perímetro procurado."],
  ["tangent-angle","Um círculo tangencia uma reta em T e seu centro é O. Que propriedade sustenta usar Pitágoras no triângulo formado por P, T e O para P na reta?","OT é perpendicular à reta tangente.",["PT é necessariamente igual a OT.","OP é sempre um diâmetro.","A tangente passa pelo centro."],"O raio ao ponto de tangência é normal à reta. O triângulo é retângulo em T."],
  ["secant-mistake","Uma secante tem parte externa 5 e corda interna 7. Uma pessoa usa 5·7 para obter potência. Qual correção deve fazer?","Usar 5·(5+7)=60.",["Usar 7²=49.","Usar 5+7=12.","Usar (7−5)²=4."],"A potência multiplica distâncias de P a cada interseção, 5 e 12, e não os dois trechos consecutivos."]
 ]),
 ...pool("proficiency",[
  ["diagonals","Quantas diagonais ligam um vértice de um octógono aos outros vértices?","5",["6","7","8"],"Exclua o próprio vértice e os dois vizinhos: 8−3=5."],
  ["circle-sector","Qual fração da área do círculo ocupa um setor de ângulo central 45°?","1/8",["1/4","1/6","1/9"],"A fração de área é a fração da volta completa: 45/360=1/8."],
  ["bisector","Uma bissetriz de triângulo separa a base em proporção 3:5. Se a base tem 32, quanto mede seu trecho menor?","12",["8","16","20"],"A soma das partes da razão é 8, cada parte vale 4, e a menor usa três partes."],
  ["equal-tangents","As tangentes de P tocam um círculo em A e B, com PA=9. Qual comprimento de PB?","9",["4,5","18","√9"],"As duas tangentes do mesmo ponto exterior têm o mesmo comprimento, pela congruência dos triângulos unidos ao centro."],
  ["products","Cordas cruzam-se em P. Os trechos da primeira medem 5 e 9; na outra medem x e x+4. Qual é x?","5",["4","9","√45"],"x(x+4)=45. As raízes são 5 e −9, e só 5 é comprimento."],
  ["angle-ratio","Em ABC retângulo em A, a altura divide BC em segmentos 2 e 8. Qual é a razão entre o menor e o maior cateto?","1/2",["1/4","2/5","√5/2"],"Os quadrados dos catetos têm razão 2/8. A razão de comprimentos é a raiz positiva: 1/2."],
  ["max-chord","Qual argumento explica por que nenhuma corda supera o diâmetro de um círculo de raio r?","A meia corda mede √(r²−d²)≤r para distância d ao centro.",["Toda corda tem comprimento r.","A corda mais longa nunca passa pelo centro.","A circunferência menor tem perímetro 2r."],"A perpendicular pelo centro bissecta a corda. Pelo teorema de Pitágoras, a meia corda tem máximo em d=0."],
  ["angle-supplement","P e Q são pontos em lados opostos de uma corda AB, todos no círculo. Se ∠APB=57°, qual é a justificativa para ∠AQB?","Os arcos interceptados completam 360°, então o ângulo suplementar é 123°.",["É igual a 57° por usar a mesma corda em qualquer situação.","É 33° porque os ângulos sempre são complementares.","É 114° porque ângulos inscritos são o dobro do arco."],"Com vértices de lados opostos, os arcos interceptados são complementares na volta completa. A soma dos ângulos é 180°."]
 ]),
 ...pool("retention",[
  ["sum-pentagon","Qual é a soma dos ângulos internos de um pentágono convexo?","540°",["360°","720°","900°"],"Três triângulos formados a partir de um vértice determinam 3·180 graus."],
  ["area-ratio","Um triângulo tem base 12 e altura 7. Qual sua área?","42",["84","19","38"],"Multiplique base e altura e divida por dois: 12·7/2=42."],
  ["inradius","Um triângulo de área 54 tem semiperímetro 18. Qual é o raio da circunferência inscrita?","3",["6","9","18"],"A área é a soma de três triângulos de altura r, dando área igual a r vezes o semiperímetro."],
  ["parallel-ratios","Em ABC, DE é paralelo a BC com D em AB e E em AC. Se AD=6, DB=4 e AC=15, qual é AE?","9",["6","10","12"],"Pela semelhança, AE/AC=AD/AB=6/10, então AE=9."],
  ["chord-radius","A corda de 24 cm dista 5 cm do centro. Qual o raio?","13 cm",["12 cm","17 cm","√601 cm"],"A meia corda tem 12 cm. Pitágoras nos catetos 5 e 12 produz raio 13."],
  ["power-from-distance","Um ponto P dista 17 do centro de um círculo de raio 8. Qual o comprimento tangente a partir de P?","15",["9","25","√353"],"A hipotenusa é 17 e o raio é um cateto de 8. O outro vale √(289−64)=15."],
  ["equal-area","Dois triângulos de mesma base têm a mesma área. Qual conclusão vale se seus vértices opostos estiverem no mesmo lado da base?","Os vértices opostos têm a mesma distância perpendicular à reta da base.",["Os triângulos são necessariamente congruentes.","Os perímetros são iguais se as alturas forem quaisquer.","As duas alturas têm soma zero."],"Com base comum, área é proporcional à altura. Igualdade de áreas impõe igualdade das distâncias perpendiculares."],
  ["invalid-projection","Qual hipótese é necessária para afirmar que a altura ao lado c tem quadrado igual ao produto das duas projeções em c?","O triângulo é retângulo e c é a hipotenusa.",["O triângulo é apenas escaleno.","O lado c é necessariamente o menor.","Uma altura qualquer bissecta todos os lados."],"Os dois triângulos menores são semelhantes quando o ângulo oposto à hipotenusa é reto, fornecendo a relação métrica."]
 ])
];
