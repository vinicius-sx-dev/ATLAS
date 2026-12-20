import type {SeedBlock,SeedMaterial} from "./matematica-inicial.ts";
import type {ObjectiveRow} from "./objetivas-proporcao.ts";

export const analyticGeometrySource="https://www.vestibular.ita.br/instrucoes/edital_2027.pdf";
const skill="ITA-MAT-10";
const reference:SeedBlock={
 kind:"reference",body:"ITA, edital de admissão 2027, Anexo D, Matemática. Material original Atlas sujeito a revisão independente.",
 url:analyticGeometrySource,rights:"LINK_ONLY — referência curricular, sem reprodução de provas.",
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

export const analyticGeometryContent=[
 lesson("ita-analytic-lines","Retas, distâncias e circunferências no plano",[
  {kind:"theory",body:"Objetivos: construir equações de retas, calcular distâncias e classificar a incidência entre reta e círculo. Pré-requisitos: sistemas lineares, quadrados e geometria euclidiana. Uma reta ax+by+c=0 tem vetor normal (a,b), com pelo menos uma componente não nula. Um vetor diretor é (b,−a), perpendicular à normal. A distância de P=(x₀,y₀) à reta é |ax₀+by₀+c|/√(a²+b²); o numerador é o valor da expressão linear e o denominador normaliza a projeção. Mantendo o sinal, a expressão normalizada diferencia os dois semiplanos."},
  {kind:"example",body:"Para a reta 3x−4y+10=0 e P=(2,1), o valor linear é 12 e o quadrado da norma é 25. A distância é 12/5. O pé da perpendicular é P−(12/25)(3,−4)=(14/25,73/25). Substituir dá 42/25−292/25+10=0. O deslocamento do pé a P é paralelo à normal, justificando a minimização da distância, inclusive quando uma reta é vertical e a inclinação angular não é um número finito."},
  {kind:"theory",body:"Uma circunferência de centro (h,k) e raio r>0 satisfaz (x−h)²+(y−k)²=r². Para passar de forma expandida a forma de centro e raio, complete quadrados sem alterar o termo constante do outro lado. Reta a distância d do centro corta em dois pontos quando d<r, tangencia em um quando d=r e não corta quando d>r. Isso acompanha Pitágoras: a meia corda mede √(r²−d²) quando a raiz é real."},
  {kind:"example",body:"Considere x²+y²−8x+2y−8=0. Completar quadrados dá (x−4)²+(y+1)²=25. A vertical x=7 está a 3 do centro (4,−1). Como 3<5, a meia corda mede 4 e os pontos são (7,3) e (7,−5). A reta x=9 tangencia em (9,−1). A reta x=10 não corta, pois d=6>5. A observação evita uma quadrática separada para cada caso e esclarece por que uma solução dupla corresponde a tangência."},
  {kind:"example",body:"Prática resolvida: a mediatriz de A=(1,5) e B=(7,1) passa pelo ponto médio (4,3) e é perpendicular ao vetor (6,−4). Sua equação é 6(x−4)−4(y−3)=0, equivalente a 3x−2y−6=0. Outra derivação iguala as distâncias ao quadrado e cancela x²,y². Síntese: use normal e ponto para construir retas, consulte a geometria antes de expandir e confira o resultado por substituição."}
 ]),
 lesson("ita-analytic-conics","Cônicas por equações e lugares geométricos",[
  {kind:"theory",body:"Objetivos: obter formas padrão de parábola, elipse e hipérbole, identificar focos e interpretar as condições geométricas. Pré-requisitos: equações de segundo grau, distâncias e leitura cartesiana. Na parábola (x−h)²=4p(y−k), o vértice é (h,k), foco (h,k+p) e diretriz y=k−p, com p não nulo. Essa estrutura decorre de igualar a distância ao foco à distância perpendicular à diretriz. Trocar x e y dá a forma de eixo horizontal e muda a interpretação de foco e diretriz."},
  {kind:"example",body:"Pontos equidistantes de F=(1,4) e da reta y=0 formam uma parábola com vértice (1,2). As distâncias satisfazem (x−1)²+(y−4)²=y², logo (x−1)²=8(y−2). O eixo é vertical e a abertura aponta para cima. Como os dois membros originais são distâncias não negativas, passar aos quadrados preserva a equivalência nessa derivação."},
  {kind:"theory",body:"Para a elipse (x−h)²/a²+(y−k)²/b²=1 com a>b>0, o eixo maior é horizontal, os focos têm deslocamento horizontal c=√(a²−b²), e a soma das distâncias aos focos é 2a. Para a hipérbole (x−h)²/a²−(y−k)²/b²=1, o eixo transverso é horizontal, c=√(a²+b²) e o valor absoluto da diferença das distâncias focais é 2a. As assíntotas são y−k=±(b/a)(x−h). Trocar os termos positivos troca a orientação. Classificar pela forma exige observar sinais e desigualdades, inclusive casos degenerados."},
  {kind:"example",body:"A equação 9x²+25y²−18x+100y−116=0 equivale a 9(x−1)²+25(y+2)²=225. Dividir por 225 dá semieixos 5 e 3, centro (1,−2) e focos (−3,−2) e (5,−2), com c=4. A hipérbole (x−1)²/9−(y+2)²/16=1 tem o mesmo centro, c=5, e assíntotas y+2=±4(x−1)/3. Confundir os sinais troca soma e diferença de quadrados na localização focal."},
  {kind:"example",body:"Prática resolvida: para y²=12x, intersecte com a reta y=2x. Substituir dá 4x²=12x, ou x(x−3)=0. Os pontos são (0,0) e (3,6). Dividir por x na primeira transformação perderia o vértice. Se uma substituição produz quadrática, examine suas raízes reais e teste as condições geométricas, sem descartar zero quando ele pertence ao domínio."}
 ]),
 exercise("ita-analytic-open-projection","Projeção e reflexão em uma reta","Seja P=(5,2) e r: 2x+y−3=0. Encontre o pé H da perpendicular e a reflexão de P em r. Justifique usando o vetor normal e o ponto médio.",[
  ["Identificar normal (2,1) e fator de projeção (10+2−3)/5=9/5.",35],
  ["Obter H=(7/5,1/5) e verificar que pertence a r.",30],
  ["Obter reflexão 2H−P=(−11/5,−8/5), justificando a perpendicularidade e o ponto médio.",35]
 ]),
 exercise("ita-analytic-open-chord","Parâmetro de reta e comprimento de corda","A circunferência tem centro (−2,3) e raio 10. Encontre todas as retas horizontais cuja corda interceptada mede 16. Explique por que aparecem exatamente duas soluções.",[
  ["Fixar a meia corda em 8 e obter distância √(100−64)=6.",40],
  ["Obter y=3±6, ou y=9 e y=−3.",35],
  ["Justificar que a condição |y−3|=6 determina apenas essas duas retas.",25]
 ]),
 exercise("ita-analytic-open-locus","Parábola construída a partir da definição","Determine a equação do lugar geométrico de pontos equidistantes de F=(6,−1) e da reta x=2. Encontre seus pontos com ordenada 3 e explique a orientação da abertura.",[
  ["Igualar (x−6)²+(y+1)² a (x−2)² e obter (y+1)²=8(x−4).",45],
  ["Substituir y=3 e obter (6,3), verificando as distâncias iguais.",30],
  ["Explicar que o eixo é horizontal, vértice (4,−1), e a abertura é para x crescente.",25]
 ]),
 exercise("ita-analytic-open-tangent","Reta paralela que tangencia uma elipse","Na elipse x²/16+y²/9=1, determine as duas retas horizontais tangentes e calcule as abscissas dos focos. Justifique pela equação e pela relação entre semieixos e focos.",[
  ["Provar que |y|≤3 na elipse e que y=±3 produz somente x=0.",40],
  ["Identificar eixo maior horizontal, com a=4 e b=3.",25],
  ["Calcular c=√7 e focos com abscissas −√7 e √7.",35]
 ])
] satisfies SeedMaterial[];

type Question=[slug:string,prompt:string,answer:string,distractors:[string,string,string],solution:string];
function pool(purpose:ObjectiveRow["purpose"],questions:Question[]):ObjectiveRow[]{
 const diagnostic=purpose==="diagnostic";
 const bands=diagnostic?[1,2,3] as const:[1,1,2,2,3,3,2,3] as const;
 if(questions.length!==bands.length)throw new Error("ITA analytic geometry pool size mismatch");
 return questions.map(([slug,prompt,answer,distractors,solution],index)=>({
  purpose,slug,prompt,answer,distractors,solution,difficulty:bands[index],
  dimension:index>=(diagnostic?2:6)?"transfer":"application"
 }));
}
export const objectiveAnalyticGeometry=[
 ...pool("diagnostic",[
  ["mid","Qual o ponto médio do segmento de (−2,4) a (6,8)?","(2,6)",["(4,12)","(4,6)","(2,4)"],"Tome a média das abscissas e das ordenadas separadamente."],
  ["inclination","Qual a inclinação da reta que passa por (2,3) e (6,15)?","3",["4","1/3","12"],"A inclinação é (15−3)/(6−2)=12/4=3."],
  ["zero-slope","Por que calcular a inclinação não é necessário para provar que a reta x=4 é perpendicular a y=7?","São respectivamente vertical e horizontal no plano cartesiano.",["Ambas têm a mesma inclinação nula.","As duas contêm a origem.","Seus vetores diretores são paralelos."],"Um vetor diretor vertical é (0,1), e um horizontal é (1,0). O produto escalar é zero."]
 ]),
 ...pool("practice",[
  ["coordinates","Qual a distância de (1,2) a (4,6)?","5",["7","3","4"],"As diferenças são 3 e 4; Pitágoras dá √(9+16)=5."],
  ["normal-read","Qual pode ser um vetor normal à reta 4x−3y+11=0?","(4,−3)",["(−3,−4)","(1,1)","(4,3)"],"Os coeficientes de x e y dão diretamente a direção perpendicular à reta."],
  ["radius","Na circunferência (x+3)²+(y−2)²=36, qual é o centro?","(−3,2)",["(3,−2)","(3,2)","(−3,6)"],"O centro zera ambos os quadrados: x=−3 e y=2."],
  ["parallel","Qual reta é paralela a 5x+2y=7 e passa por (1,6)?","5x+2y=17",["5x−2y=−7","2x+5y=32","5x+2y=7"],"Mantenha o vetor normal e calcule 5·1+2·6=17."],
  ["perpendicular-distance","Qual é a distância de (3,4) à reta 4x+3y−4=0?","4",["5","20","√20"],"O valor linear é 12+12−4=20, e a norma da normal é 5, dando 4."],
  ["circle-intersection","Quais y satisfazem a interseção de x=4 com (x−1)²+(y+2)²=25?","2 e −6",["4 e −4","6 e −2","3 e −7"],"Com x=4, (y+2)²=16, de onde y+2=±4."],
  ["focal-direction","A parábola (y−2)²=−8(x+1) abre em qual direção?","Para abscissas decrescentes.",["Para abscissas crescentes.","Para ordenadas crescentes.","Para ordenadas decrescentes."],"A direita da equação só é não negativa se x≤−1. O eixo é horizontal."],
  ["tangency-check","A reta 3x+4y=25 tangencia o círculo x²+y²=25?","Sim, pois está a 5 unidades do centro.",["Não, pois o intercepto é 25.","Sim, pois passa pela origem.","Não, porque o vetor normal tem módulo 5."],"A distância da origem à reta é 25/√(9+16)=5, igual ao raio."]
 ]),
 ...pool("module_check",[
  ["horizontal","Qual equação representa a reta horizontal que passa por (7,−2)?","y=−2",["x=7","y=7","x=−2"],"Uma reta horizontal mantém constante a ordenada, que é −2 nesse ponto."],
  ["axis-method","Qual é o vértice da parábola (x+2)²=16(y−3)?","(−2,3)",["(2,−3)","(−2,7)","(3,−2)"],"Na forma padrão, o deslocamento é x−(−2) e y−3; o ponto onde os termos zeram é o vértice."],
  ["circumference","A circunferência x²+y²−6x+8y=0 tem raio igual a quanto?","5",["7","25","3"],"Completar quadrados dá (x−3)²+(y+4)²=25."],
  ["focus-ellipse","Quais são os focos de x²/49+y²/24=1?","(−5,0) e (5,0)",["(0,−5) e (0,5)","(−7,0) e (7,0)","(−√73,0) e (√73,0)"],"O eixo maior é horizontal e c²=49−24=25."],
  ["hyperbola-asymptotes","Quais as assíntotas de (x−1)²/16−(y+3)²/9=1?","y+3=±3(x−1)/4",["y−3=±3(x+1)/4","y+3=±4(x−1)/3","y+3=±(x−1)"],"Anular a diferença de quadrados fornece (y+3)/3=±(x−1)/4."],
  ["sec-two","Para quais k reais a reta y=k corta em dois pontos o círculo (x+2)²+(y−1)²=9?","−2<k<4",["−2≤k≤4","k<−2 ou k>4","1<k<4"],"A distância do centro a y=k é |k−1|. Dois pontos exigem distância estritamente menor que 3."],
  ["normal-scaling","Multiplicar todos os coeficientes de ax+by+c=0 por −2 muda a distância de um ponto à reta?","Não, porque numerador em módulo e norma da normal recebem o mesmo fator 2.",["Sim, dobra a distância.","Sim, muda o sinal da distância.","Sim, divide a distância por dois."],"O quociente de dois termos multiplicados pelo mesmo fator positivo se mantém."],
  ["degenerate-circle","Que conjunto descreve x²+y²−2x+6y+10=0 nos reais?","Somente o ponto (1,−3).",["Circunferência de raio 10.","Conjunto vazio.","Reta y=−3."],"Completando quadrados resulta (x−1)²+(y+3)²=0; os dois quadrados devem zerar."]
 ]),
 ...pool("proficiency",[
  ["collinear-point","Qual ponto pertence a 2x+y=8?","(3,2)",["(1,2)","(2,3)","(4,1)"],"Substituir (3,2) dá 6+2=8, satisfazendo a equação."],
  ["radius-origin","Qual o raio da circunferência centrada na origem que passa por (−5,12)?","13",["17","7","169"],"A distância à origem é √(25+144)=13."],
  ["mediatrix","Qual a mediatriz do segmento entre (2,1) e (6,3)?","2x+y−10=0",["x+2y−10=0","2x−y−6=0","x−2y=0"],"O ponto médio é (4,2). A normal (2,1) é paralela ao segmento original; o termo constante é −10."],
  ["parabola-focus","Qual o foco da parábola (x−5)²=−12(y+2)?","(5,−5)",["(5,1)","(−5,−5)","(2,−2)"],"Temos h=5, k=−2 e p=−3. O foco vertical tem ordenada k+p=−5."],
  ["radical-axis","As circunferências x²+y²=25 e (x−6)²+y²=25 se cortam. Em qual reta estão os pontos comuns?","x=3",["x=6","y=3","x+y=6"],"Igualar os lados esquerdos cancela y² e x², restando 12x=36."],
  ["tangent-family","Quais k tornam 4x−3y=k tangente ao círculo com centro (1,2) e raio 2?","−12 e 8",["−10 e 10","−8 e 12","−2 e 2"],"A distância é |−2−k|/5. Igualar a 2 dá k=−2±10."],
  ["squared-sides","Para classificar interseção entre uma reta e um círculo de raio positivo, por que comparar d² com r² é suficiente?","A distância e o raio são não negativos e o quadrado preserva a ordem nesse domínio.",["O quadrado é crescente em toda a reta real.","O raio pode ser negativo sem mudar a comparação.","Os números devem ter a mesma soma."],"A função quadrado é crescente no domínio não negativo, permitindo decidir sem calcular raízes."],
  ["no-gradient","Uma reta tem vetor diretor (0,3). Qual abordagem dá uma reta perpendicular por (2,−1)?","Usar direção horizontal (1,0), obtendo y=−1.",["Tomar produto de inclinações finitas e obter x=2.","Usar vetor (0,1), obtendo x=2.","Usar vetor (1,1), obtendo y=x−3."],"O produto escalar de (0,3) com (1,0) é zero. A perpendicular é horizontal."]
 ]),
 ...pool("retention",[
  ["line-from-point","Uma reta de inclinação 2 passa por (0,−3). Qual equação vale?","y=2x−3",["y=−3x+2","y=2x+3","y=x−3"],"O ponto no eixo y fornece o intercepto −3. Combine-o com inclinação 2."],
  ["vertical-spacing","Qual a distância entre as retas x=−4 e x=7?","11",["3","7","28"],"Mede-se horizontalmente, perpendicular às retas. O módulo da diferença é 11."],
  ["conic-id","Qual tipo de cônica a equação x²/16−y²/9=1 representa?","Hipérbole",["Elipse","Parábola","Circunferência"],"Uma forma padrão com dois termos quadráticos de sinais opostos e constante 1 é uma hipérbole."],
  ["ellipse-vertices","Quais os extremos do eixo maior de (x+1)²/9+(y−2)²/25=1?","(−1,−3) e (−1,7)",["(−4,2) e (2,2)","(−6,2) e (4,2)","(−1,−1) e (−1,5)"],"O eixo maior é vertical, com semieixo 5. Some e subtraia 5 da ordenada 2 do centro."],
  ["parabola-cross","Quais os pontos da parábola y²=8x onde y=4 ou y=−4?","(2,4) e (2,−4)",["(4,2) e (−4,2)","(2,4) e (−2,−4)","(8,4) e (8,−4)"],"Para as duas ordenadas, y²=16, dando x=2."],
  ["line-distance-center","Qual o comprimento da corda de x²+y²=100 sobre y=6?","16",["8","12","20"],"A abscissa de cada extremo é ±√(100−36)=±8. A diferença horizontal vale 16."],
  ["slope-and-vertical","Se duas retas têm vetores normais proporcionais, o que é necessário conferir antes de declarar que não se cruzam?","Se os termos constantes na mesma proporção tornam as duas equações equivalentes.",["Se ambas inclinações são positivas.","Se os vetores normais possuem zeros.","Se as retas passam pela origem, sem observar as equações."],"Normais proporcionais dão mesma direção. As retas podem ser coincidentes quando todos os coeficientes são proporcionais."],
  ["two-foci","Uma curva tem soma constante de distâncias a dois focos igual a 14, e focos separados por 10. Qual argumento valida a existência de uma elipse não degenerada?","A soma excede a distância focal; 2a=14 e 2c=10 dão a>c.",["A soma precisa ser menor que a distância focal.","A distância focal deve ser igual à soma.","O valor de b² é a²+c²."],"Pela desigualdade triangular, a soma deve ser pelo menos a distância direta. A desigualdade estrita dá b²=a²−c²>0."]
 ])
];
