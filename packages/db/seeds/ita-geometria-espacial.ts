import type {SeedBlock,SeedMaterial} from "./matematica-inicial.ts";
import type {ObjectiveRow} from "./objetivas-proporcao.ts";

export const spatialGeometrySource="https://www.vestibular.ita.br/instrucoes/edital_2027.pdf";
const skill="ITA-MAT-11";
const reference:SeedBlock={
 kind:"reference",body:"ITA, edital 2027, Anexo D, Matemática. Material original Atlas sujeito a revisão independente.",
 url:spatialGeometrySource,rights:"LINK_ONLY — referência curricular, sem reprodução de provas.",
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

export const spatialGeometryContent=[
 lesson("ita-spatial-projection","Projeções, distâncias e ângulos no espaço",[
  {kind:"theory",body:"Objetivos: decompor segmentos em projeção e altura, calcular distâncias a planos e interpretar seções de sólidos. Pré-requisitos: Pitágoras, áreas planas e semelhança. A projeção ortogonal de um ponto sobre um plano é o pé da perpendicular. Para um segmento, projete os extremos. Se um extremo pertence ao plano, o segmento, sua projeção e a altura ao plano formam um triângulo retângulo. O ângulo entre a reta e o plano é o menor ângulo entre a reta e sua projeção, de 0° a 90°, tomando 90° no caso perpendicular."},
  {kind:"example",body:"Um paralelepípedo tem arestas ortogonais 3, 4 e 12, sendo 12 perpendicular à base. A diagonal da base mede 5. A diagonal espacial mede √(5²+12²)=13. Sua inclinação em relação à base tem seno 12/13 e cosseno 5/13. Não use uma aresta da base no lugar da projeção: a sombra da diagonal espacial liga os vértices opostos da base, não apenas os extremos de uma aresta."},
  {kind:"theory",body:"Para o plano ax+by+cz+d=0, com normal n=(a,b,c) não nula, a distância de P é |n·P+d|/‖n‖. O pé é P−[(n·P+d)/‖n‖²]n. Entender a normal reduz a distância a projeção escalar. A seção de uma esfera por um plano a distância t do centro, quando t<r, é um círculo de raio √(r²−t²). Para t=r resta um ponto; para t>r não há interseção. Alguns cortes têm centros deslocados do centro original, por isso área da seção depende da posição do plano."},
  {kind:"example",body:"Uma esfera de raio 10 é cortada por um plano a distância 8 do centro. O raio da seção é 6, e sua área 36π. Se dois planos paralelos estiverem à mesma distância 8 em lados opostos, suas seções têm mesma área, embora estejam separadas por 16. Um corte central produz raio 10 e área 100π, a maior possível."},
  {kind:"example",body:"Prática resolvida: para P=(2,3,4) e o plano x+2y+2z=7, o valor linear com constante é 2+6+8−7=9, e a norma da normal é 3. A distância é 3. O pé é P−(9/9)(1,2,2)=(1,1,2); verificar 1+2+4=7 confirma a incidência. Síntese: preserve a direção perpendicular, identifique explicitamente a projeção e verifique pelas equações do sólido ou do plano."}
 ]),
 lesson("ita-spatial-volumes","Volumes, seções semelhantes e truncamentos",[
  {kind:"theory",body:"Objetivos: comparar volumes de prismas, pirâmides e cones, modelar truncamentos por semelhança e conferir unidades. Pré-requisitos: áreas planas, proporcionalidade e geometria espacial básica. Prismas e cilindros de seção constante têm volume A_b h, onde h é a altura perpendicular. Pirâmides e cones têm volume A_b h/3. Em sólidos semelhantes com escala linear k, áreas variam com k² e volumes com k³. Para cortar paralelamente à base de cone ou pirâmide, a parte junto ao vértice é semelhante ao todo, e o volume restante é a diferença."},
  {kind:"example",body:"Um cone com altura 15 e raio da base 6 é cortado por plano paralelo à base a 5 unidades do vértice. O cone superior tem escala 1/3, raio 2, volume 20π/3. O cone total tem volume 180π; o tronco tem 520π/3. A fração retirada é 1/27, coerente com a escala cúbica. Se o plano estivesse a 5 unidades da base, a distância ao vértice seria 10, mudando a escala para 2/3."},
  {kind:"theory",body:"Um tronco de pirâmide ou cone de altura h, com bases paralelas de áreas A e B, tem volume h(A+√(AB)+B)/3. A expressão surge ao subtrair dois sólidos semelhantes e eliminar a altura do vértice comum. A altura entra de forma linear; as áreas têm unidade quadrada. Quando as duas bases coincidem em área e a seção mantém sua forma, o limite dá hA, volume de um prisma ou cilindro. A expressão de tronco não se aplica a um corte oblíquo ou a qualquer sólido arbitrário com duas faces paralelas."},
  {kind:"example",body:"Um tronco de cone reto tem raios 3 e 7, altura 9. As áreas são 9π e 49π, com média geométrica 21π. O volume é 9(9π+21π+49π)/3=237π. A média aritmética das áreas multiplicada pela altura daria 261π, pois o raio varia linearmente, mas a área da seção varia quadraticamente. Para calcular superfície lateral, é preciso a geratriz: √(9²+4²)=√97, não apenas a altura."},
  {kind:"example",body:"Prática resolvida: uma pirâmide de base quadrada de lado 12 e altura 9 perde a ponta até uma seção cuja aresta é 8. A escala da parte removida é 2/3, com altura 6. O volume total é 432, e a ponta removida tem volume 128. Restam 304 unidades cúbicas, ou fração 19/27 do original. Síntese: localize o vértice e a seção, use medidas lineares para semelhança e declare se o pedido se refere à ponta, ao tronco ou ao total."}
 ]),
 exercise("ita-spatial-open-oblique","Distância e projeção sobre plano inclinado","Encontre a distância de P=(4,−1,5) ao plano 2x−2y+z=3 e obtenha o pé da perpendicular. Use a equação do plano para verificar o resultado.",[
  ["Identificar normal (2,−2,1), norma 3 e valor assinado 12.",35],
  ["Calcular distância 4 e pé (4/3,5/3,11/3).",40],
  ["Verificar que 2·4/3−2·5/3+11/3=3 e que o deslocamento é normal ao plano.",25]
 ]),
 exercise("ita-spatial-open-slices","Áreas e separação entre seções esféricas","Uma esfera de raio 13 tem seções paralelas de raios 5 e 12. Calcule as distâncias dos planos ao centro e todas as separações possíveis entre eles.",[
  ["Calcular distâncias √(169−25)=12 e √(169−144)=5.",40],
  ["Obter separação 7 quando ambos estão no mesmo lado do centro.",30],
  ["Obter 17 quando os planos estão em lados opostos e justificar que são as duas posições relativas possíveis.",30]
 ]),
 exercise("ita-spatial-open-fit","Corte paralelo em pirâmide de base retangular","Uma pirâmide com base de lados 12 e 18 e altura 15 é cortada por plano paralelo a 6 unidades da base. Encontre as dimensões da seção e o volume do tronco junto à base.",[
  ["Obter distância de 9 ao vértice e escala 3/5.",30],
  ["Calcular lados 36/5 e 54/5 na seção.",30],
  ["Calcular volume total 1080 e subtrair ponta de volume 1080·27/125, obtendo 21168/25.",40]
 ]),
 exercise("ita-spatial-open-cone","Relação entre altura e fração de volume","Qual deve ser a distância de um plano paralelo à base de um cone até seu vértice para que o topo contenha 1/8 do volume total? Expresse em função da altura H e obtenha a fração da área da base presente na seção.",[
  ["Modelar a escala linear como k=d/H.",35],
  ["Resolver k³=1/8 para obter distância H/2.",35],
  ["Calcular razão de áreas k²=1/4 e distinguir área de volume.",30]
 ])
] satisfies SeedMaterial[];

type Question=[slug:string,prompt:string,answer:string,distractors:[string,string,string],solution:string];
function pool(purpose:ObjectiveRow["purpose"],questions:Question[]):ObjectiveRow[]{
 const diagnostic=purpose==="diagnostic";
 const bands=diagnostic?[1,2,3] as const:[1,1,2,2,3,3,2,3] as const;
 if(questions.length!==bands.length)throw new Error("ITA spatial geometry pool size mismatch");
 return questions.map(([slug,prompt,answer,distractors,solution],index)=>({
  purpose,slug,prompt,answer,distractors,solution,difficulty:bands[index],
  dimension:index>=(diagnostic?2:6)?"transfer":"application"
 }));
}
export const objectiveSpatialGeometry=[
 ...pool("diagnostic",[
  ["box","Qual o volume de um bloco retangular de arestas 2, 5 e 7?","70",["14","24","35"],"Multiplique a área 2·5 pela altura 7 para obter 70."],
  ["sphere-center","Qual é o raio da seção feita por um plano que passa pelo centro de uma esfera de raio 9?","9",["18","4,5","81"],"O plano central contém um círculo máximo, cujo raio coincide com o da esfera."],
  ["inclination","Como se justifica que a diagonal espacial de um bloco retangular é maior que sua projeção não nula na base, quando a altura é positiva?","A diagonal é a hipotenusa de um triângulo retângulo com altura positiva.",["A base tem área menor que o volume em qualquer unidade.","A diagonal é uma soma de todas as arestas.","A projeção sempre vale metade do comprimento."],"O quadrado da diagonal soma o da projeção e o de uma altura não nula."]
 ]),
 ...pool("practice",[
  ["cube-face","Qual a área total de um cubo de aresta 5 cm?","150 cm²",["125 cm²","25 cm²","100 cm²"],"Seis faces quadradas de área 5² resultam em 150 cm²."],
  ["right-cone","Qual o volume de um cone com área da base 21 cm² e altura 8 cm?","56 cm³",["168 cm³","84 cm³","29 cm³"],"Um cone tem um terço de A_b h, ou 21·8/3=56."],
  ["diagonal","Qual a diagonal espacial de um bloco com lados 2, 3 e 6?","7",["√13","√45","11"],"Pelo teorema de Pitágoras em duas etapas, o quadrado é 4+9+36=49."],
  ["plane-distance","Qual a distância de (2,1,0) ao plano 2x+y+2z=11?","2",["3","6","6/5"],"O módulo do valor linear é 6, e a normal tem comprimento 3."],
  ["sphere-slice","Uma esfera de raio 15 tem uma seção plana a distância 9 do centro. Qual a área da seção?","144π",["81π","225π","36π"],"O quadrado do raio da seção vale 225−81=144."],
  ["parallel-cone","Um plano paralelo corta um cone a 2/5 de sua altura, medidos a partir do vértice. Qual fração de volume fica na ponta?","8/125",["2/5","4/25","117/125"],"O topo é semelhante ao cone com escala 2/5, portanto o volume segue o cubo da escala."],
  ["orthogonality","Se um segmento está contido em um plano, o que ocorre com sua projeção ortogonal nesse mesmo plano?","Coincide com o segmento original.",["Reduz-se a um ponto em todos os casos.","Seu comprimento dobra.","Torna-se uma reta perpendicular ao plano."],"Cada ponto do segmento já pertence ao plano e é fixado pela projeção."],
  ["cut-position","Corta-se um cone de altura 20 a 5 unidades da base, por plano paralelo. Que escala deve ser usada para calcular o volume da ponta?","3/4, porque a distância ao vértice é 15.",["1/4, porque a distância à base é 5.","3/16, porque os volumes variam quadraticamente.","1/2, porque são obtidas duas partes."],"A semelhança usa as alturas medidas do vértice: 15/20=3/4."]
 ]),
 ...pool("module_check",[
  ["prism-base","Um prisma tem base triangular de área 16 e altura perpendicular 9. Qual o volume?","144",["48","72","25"],"O prisma tem seção constante, logo o volume é 16·9."],
  ["cube-vertices","Quantas arestas saem de um vértice de um cubo?","3",["2","4","6"],"Partem três arestas mutuamente ortogonais do vértice."],
  ["normal","Qual vetor é normal ao plano 5x−2y+3z=7?","(5,−2,3)",["(5,2,3)","(2,5,0)","(0,3,2)"],"A normal tem como componentes os coeficientes das três coordenadas."],
  ["inclined-prism","Um prisma oblíquo tem base de área 24, aresta lateral 10 e altura perpendicular 8. Qual o volume?","192",["240","80","96"],"Volume usa altura perpendicular: A_b·h=24·8."],
  ["sphere-separation","Dois planos paralelos estão a 3 e 7 do centro de uma esfera, de lados opostos. Qual a separação?","10",["4","7","21"],"Com centro entre os planos, a separação soma as duas distâncias."],
  ["truncated-cone","Um tronco de cone tem raios 2 e 5 e altura 3. Qual volume?","39π",["29π","33π","87π"],"Calcule πh(R²+Rr+r²)/3: π(25+10+4)=39π."],
  ["distance-formula","Como a distância a um plano muda quando todos os coeficientes da equação são triplicados?","Permanece igual, por cancelamento do fator 3.",["Triplica, pois o numerador cresce.","É dividida por três.","Passa a depender de qual coordenada é zero."],"O valor linear em módulo e a norma da normal recebem o mesmo fator positivo."],
  ["face-proportion","Dois sólidos semelhantes têm áreas totais iguais. Qual argumento decide a razão de volumes?","A escala linear positiva tem quadrado 1, logo é 1 e os volumes são iguais.",["A igualdade de áreas permite qualquer razão de volumes entre semelhantes.","O volume necessariamente dobra.","A escala linear é −1."],"Na semelhança, a área multiplica por k². Como k>0 e k²=1, também k³=1."]
 ]),
 ...pool("proficiency",[
  ["cylinder","O raio de um cilindro mede 3 e sua altura mede 11. Qual o volume?","99π",["33π","66π","121π"],"A área da base é 9π; multiplique pela altura 11."],
  ["sphere-volume","Qual o volume de uma esfera de raio 3?","36π",["27π","108π","18π"],"Use 4πr³/3, obtendo 4π·27/3=36π."],
  ["dihedral","Os planos x=0 e y=0 se intersectam em qual conjunto?","O eixo z.",["O eixo x.","O eixo y.","Somente a origem."],"As duas condições mantêm x=y=0 e deixam z livre."],
  ["net-surface","Um prisma reto de base triangular com lados 3, 4 e 5 tem altura 8. Qual é a área lateral?","96",["48","108","36"],"As faces laterais são retângulos com altura 8. Some 8·(3+4+5)=96."],
  ["sphere-tangent","A esfera de centro (1,2,4) tem raio 3. Quais planos horizontais são tangentes?","z=1 e z=7",["z=−3 e z=3","z=4 e z=7","z=2 e z=6"],"A distância até z=k é |k−4|. Igualar a 3 resulta em k=1 ou 7."],
  ["cube-surface-scale","Dois cubos têm volumes em razão 27:64. A área total do menor vale 54. Qual a área total do maior?","96",["72","128","54"],"A razão linear menor:maior é 3:4; as áreas seguem 9:16, então 54·16/9=96."],
  ["projection-shorter","Uma reta não perpendicular a um plano forma ângulo de 60° com esse plano. Um segmento de comprimento 10 sobre a reta projeta-se com qual comprimento?","5",["10√3/2","10","5√3/2"],"A projeção é o cateto adjacente ao ângulo reta-plano, logo 10 cos 60°=5."],
  ["same-slices","Dois sólidos de mesma altura têm áreas de seção iguais em toda altura correspondente. Que argumento sustenta a igualdade dos volumes?","O princípio de Cavalieri, pelas seções paralelas correspondentes de mesma área.",["A igualdade de perímetros de todas as seções é suficiente sem considerar área.","A altura igual garante o volume sozinha.","As formas externas precisam ser congruentes."],"Cavalieri compara o volume pela igualdade das áreas a cada altura, ainda que os sólidos tenham outras formas."]
 ]),
 ...pool("retention",[
  ["cube-total","Qual o comprimento total das 12 arestas de um cubo de aresta 8?","96",["64","48","128"],"As 12 arestas medem 8 cada, então o total é 96."],
  ["pyramid-height","Uma pirâmide tem área da base 30 e volume 120. Qual a altura?","12",["4","6","9"],"De V=A_b h/3 resulta 120=10h, logo h=12."],
  ["ellipse-independent","Que seção resulta ao cortar uma esfera com um plano passando pelo seu interior?","Um círculo na superfície e um disco quando o interior sólido é incluído.",["Uma elipse com eixos distintos em todo corte.","Um triângulo equilátero.","Uma reta que passa pelo centro."],"Os pontos de interseção estão a mesma distância da projeção ortogonal do centro no plano."],
  ["cone-slant","Um cone reto tem altura 12 e raio 5. Qual é sua geratriz?","13",["7","17","√119"],"A geratriz liga o vértice à borda e mede √(144+25)=13."],
  ["surface-cone","Qual a área lateral de um cone reto de raio 6 e altura 8?","60π",["48π","96π","36π"],"A geratriz mede √(36+64)=10; a área lateral é π·6·10."],
  ["truncation-pyramid","Uma ponta semelhante a uma pirâmide tem aresta correspondente 3/4 da original. Que fração do volume fica no sólido restante?","37/64",["1/4","7/16","27/64"],"A ponta remove (3/4)³=27/64; sobra 1−27/64."],
  ["projection-argument","Como justificar que a projeção de um segmento não pode aumentar seu comprimento?","A componente perpendicular ao plano contribui com quadrado não negativo ao comprimento total.",["A projeção sempre tem comprimento zero.","O ângulo com o plano tem cosseno maior que um.","A altura projeta-se duplicada sempre."],"O quadrado do comprimento original é soma dos quadrados da projeção e da diferença de altura."],
  ["volume-ratio","Um cone e um cilindro têm a mesma base e a mesma altura. Se o cone é enchido três vezes e o conteúdo transferido sem perda, qual argumento prevê o resultado?","O cilindro enche exatamente porque cada cone comporta um terço do volume comum A_b h.",["O cilindro transborda porque a área lateral é maior.","O cilindro fica pela metade porque o cone é pontudo.","As três porções dependem só das geratrizes."],"Com base e altura iguais, o volume do cone é A_b h/3 e o do cilindro é A_b h."]
 ])
];
