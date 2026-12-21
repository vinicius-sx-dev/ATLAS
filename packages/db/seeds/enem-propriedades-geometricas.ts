import type {SeedBlock,SeedMaterial} from "./matematica-inicial.ts";
import type {ObjectiveRow} from "./objetivas-proporcao.ts";

export const shapePropertiesSource="https://download.inep.gov.br/download/enem/matriz_referencia.pdf";
const skill="ENEM-MT-07";
const reference:SeedBlock={
 kind:"reference",body:"INEP, Matriz de Referência do ENEM, Matemática, habilidade H7. Desenvolvimento original Atlas.",
 url:shapePropertiesSource,rights:"LINK_ONLY — referência curricular, sem reprodução de questões.",
};
function lesson(slug:string,title:string,blocks:SeedBlock[]):SeedMaterial{
 return {slug,skill,title,kind:"lesson",blocks:[...blocks,reference]};
}
function exercise(slug:string,title:string,prompt:string,criteria:[string,number][]):SeedMaterial{
 return {slug,skill,title,kind:"open_question",purpose:"independent_reasoning",family:slug,
  blocks:[{kind:"prompt",body:prompt},...criteria.map(([body,points])=>({kind:"rubric",body,points})),reference]};
}

export const shapePropertiesContent=[
 lesson("enem-shapes-plane","Propriedades de triângulos, quadriláteros e simetrias",[
  {kind:"theory",body:"Objetivos: classificar formas planas por propriedades que independem da posição do desenho e usar ângulos, diagonais e simetria para reconhecer figuras. Pré-requisitos: ângulos, reta paralela e segmento. Em qualquer triângulo euclidiano, os ângulos internos somam 180°. Dois lados de mesmo comprimento têm ângulos opostos iguais. Num quadrilátero convexo, uma diagonal divide a figura em dois triângulos e permite obter a soma 360°."},
  {kind:"example",body:"Uma estrutura triangular tem dois lados iguais e ângulo de 38° entre eles. Os outros dois ângulos são iguais e somam 142°, portanto medem 71° cada. Mudar a orientação no papel não altera medidas, paralelismo, perpendicularidade ou a classificação."},
  {kind:"theory",body:"Paralelogramo tem dois pares de lados opostos paralelos. Retângulo é um paralelogramo com quatro ângulos retos; losango é um paralelogramo com todos os lados iguais; quadrado reúne as duas propriedades. As diagonais de qualquer paralelogramo se cortam ao meio. No retângulo têm comprimentos iguais, e no losango são perpendiculares. Observar só o cruzamento no ponto médio não distingue essas famílias."},
  {kind:"example",body:"Uma placa em forma de paralelogramo tem diagonais iguais. Ela é um retângulo, mas pode ter dimensões 3 por 5. Para deduzir que é quadrada, pode-se verificar também que as diagonais são perpendiculares ou que lados adjacentes têm igual comprimento."},
  {kind:"example",body:"Prática resolvida: em um retângulo não quadrado, as retas de simetria passam pelos pontos médios de lados opostos e são duas. Um giro de 180° leva a figura a coincidir consigo mesma. O giro de 90° troca comprimento e largura em cada direção, por isso só funciona no caso quadrado."}
 ]),
 lesson("enem-shapes-solids","Faces, arestas e planificações dos sólidos",[
  {kind:"theory",body:"Objetivos: identificar prismas e pirâmides pela relação entre bases e faces e decidir se uma descrição plana pode corresponder a um sólido. Pré-requisitos: classificação de polígonos e leitura de vértices e lados. Um prisma de base n-gonal tem dois conjuntos de n vértices nas bases e n arestas ligando vértices correspondentes. Tem 2n vértices, 3n arestas e n+2 faces. Uma pirâmide de base n-gonal tem n vértices na base e um ápice, com n arestas laterais. Tem n+1 vértices, 2n arestas e n+1 faces."},
  {kind:"example",body:"Um prisma de base pentagonal tem 10 vértices, 15 arestas e sete faces. Duas faces são pentágonos e as cinco laterais são paralelogramos. Em uma pirâmide pentagonal, há seis vértices, dez arestas e seis faces, cinco delas triangulares. Ambos obedecem a V−A+F=2, como qualquer poliedro convexo, mas a propriedade sozinha não indica um tipo específico."},
  {kind:"theory",body:"Uma planificação deve permitir que as faces se unam sem sobreposição ao dobrar. Contar as faces é necessário e insuficiente: é importante verificar os lados compartilhados e onde cada face deve ficar. Em um cubo, cada vértice reúne três quadrados. Uma cruz de quatro quadrados em fila com um acima e um abaixo do segundo é uma planificação válida. Uma malha 2×3 de seis quadrados não é válida, pois um encontro de quatro faces no bloco 2×2 teria de ser um vértice do cubo."},
  {kind:"example",body:"Ao fechar um prisma reto de base triangular a partir de uma faixa de três retângulos de altura comum, acrescente dois triângulos congruentes em bordas que fechem extremidades opostas da faixa. Cada comprimento lateral na faixa corresponde a um lado do triângulo. Se os dois triângulos forem ligados somente ao mesmo lado da faixa, o fechamento das extremidades fica incompleto."},
  {kind:"example",body:"Prática resolvida: um sólido convexo tem duas bases hexagonais congruentes, paralelas, unidas por faces laterais. É um prisma hexagonal: 12 vértices, 18 arestas e oito faces. A possibilidade de desenhar a estrutura inclinada no papel não altera as contagens."}
 ]),
 exercise("enem-shapes-open-classify","Distinguir retângulo e quadrado","Uma peça convexa tem lados opostos paralelos e diagonais de mesmo comprimento. Explique por que a peça é um retângulo. Dê um exemplo que contradiga a afirmação de que a peça deve sempre ser quadrada e acrescente uma condição suficiente para ser quadrada.",[
  ["Identificar o paralelogramo e usar a propriedade de que diagonais de igual comprimento caracterizam o retângulo entre paralelogramos.",40],
  ["Fornecer retângulo com lados adjacentes distintos, por exemplo 3 e 5, cujas diagonais têm o mesmo comprimento.",30],
  ["Acrescentar lados adjacentes de mesmo comprimento ou diagonais perpendiculares como condição suficiente.",30]
 ]),
 exercise("enem-shapes-open-angles","Inferir ângulos a partir dos lados iguais","Um triângulo isósceles tem dois lados iguais e um ângulo de 46°. Determine os conjuntos de ângulos possíveis e explique por que há duas respostas.",[
  ["Se 46° estiver entre os lados iguais, calcular os outros dois como (180°−46°)/2=67°.",40],
  ["Se 46° estiver na base, usar o outro ângulo da base de 46° e obter 88° no vértice.",40],
  ["Verificar que ambos têm ângulos positivos e que o enunciado não indica a posição do ângulo.",20]
 ]),
 exercise("enem-shapes-open-prism","Identificar um prisma por suas arestas","Um prisma convexo possui 21 arestas. Determine o polígono das bases, os números de vértices e de faces e verifique a relação de Euler.",[
  ["Dividir 21 por 3 para obter base heptagonal, justificando as duas bases e as arestas laterais.",40],
  ["Obter 14 vértices e nove faces.",35],
  ["Conferir V−A+F=14−21+9=2.",25]
 ]),
 exercise("enem-shapes-open-net","Detectar quatro faces indevidas numa planificação","Um grupo desenha seis quadrados unitários na forma de um retângulo 2×3 para montar um cubo, sem recortar as divisões internas. Mostre por que a montagem falha e descreva outra disposição de seis quadrados que funcione.",[
  ["Identificar um encontro de quatro quadrados no interior da malha 2×3 que se preservaria unido ao dobrar.",40],
  ["Justificar que cada vértice de um cubo reúne exatamente três faces, inviabilizando o encontro de quatro.",35],
  ["Descrever uma planificação válida, como quatro quadrados em fila com um acima e outro abaixo do segundo.",25]
 ])
] satisfies SeedMaterial[];

type Question=[slug:string,prompt:string,answer:string,distractors:[string,string,string],solution:string];
function pool(purpose:ObjectiveRow["purpose"],questions:Question[]):ObjectiveRow[]{
 const diagnostic=purpose==="diagnostic";
 const bands=diagnostic?[1,2,3] as const:[1,1,2,2,3,3,2,3] as const;
 if(questions.length!==bands.length)throw new Error("ENEM shape properties pool size mismatch");
 return questions.map(([slug,prompt,answer,distractors,solution],index)=>({
  purpose,slug,prompt,answer,distractors,solution,difficulty:bands[index],
  dimension:index>=(diagnostic?2:6)?"transfer":"application"
 }));
}
export const objectiveShapeProperties=[
 ...pool("diagnostic",[
  ["quadrilateral","Uma figura plana convexa tem quatro ângulos retos e dois lados adjacentes de comprimentos diferentes. Que figura ela é?","Retângulo não quadrado",["Losango não quadrado","Quadrado","Triângulo retângulo"],"Os quatro ângulos retos caracterizam o retângulo; a desigualdade entre lados adjacentes exclui quadrado."],
  ["pentagonal-n","Em uma pirâmide de base pentagonal, quantas faces laterais triangulares existem?","5",["4","6","10"],"Cada uma das cinco arestas da base, junto com o ápice, determina uma face lateral triangular."],
  ["frame-diagonals","Uma moldura foi identificada como paralelogramo com diagonais perpendiculares. Qual propriedade dos lados é garantida?","Os quatro lados medem o mesmo.",["Os lados consecutivos formam quatro ângulos retos.","A moldura possui exatamente um par de lados paralelos.","Cada lado tem o mesmo comprimento de uma diagonal."],"A perpendicularidade, junto com o corte das diagonais ao meio, torna iguais os quatro lados pelos triângulos retângulos formados."]
 ]),
 ...pool("practice",[
  ["triangle-third","Duas aberturas internas de um triângulo medem 72° e 51°. Qual é a terceira?","57°",["51°","67°","123°"],"A soma interna é 180°. Subtraindo 72 e 51, sobra 57."],
  ["cube-vertex","Quantas arestas de um cubo encontram-se em um vértice escolhido?","3",["2","4","6"],"Em cada vértice há três direções ortogonais das arestas do cubo."],
  ["prism-hex-faces","Um prisma tem seis faces laterais retangulares. Que polígono constitui cada base?","Hexágono",["Pentágono","Heptágono","Octógono"],"Cada lado do polígono da base corresponde a uma face lateral. Seis lados formam um hexágono."],
  ["iso-peak","Um triângulo isósceles tem ângulo de vértice de 24° entre os lados iguais. Qual é a medida de cada ângulo da base?","78°",["66°","84°","156°"],"Os dois ângulos iguais dividem 180°−24°=156°."],
  ["pyramid-edges","Uma pirâmide tem seis vértices incluindo o ápice. Quantas arestas tem?","10",["6","9","12"],"Cinco vértices ficam na base pentagonal. Há cinco arestas na base e cinco unindo essa base ao ápice."],
  ["square-from-rhombus","Num losango, qual condição adicional garante que o ângulo interno em todos os vértices seja de 90°?","As diagonais têm o mesmo comprimento.",["As diagonais se cruzam no ponto médio.","Os lados opostos são paralelos.","As diagonais são perpendiculares."],"As três condições dos distratores já valem em todo losango. Diagonais de mesmo comprimento também tornam o paralelogramo retângulo."],
  ["rectangle-fold","Para cortar um retângulo 7 por 3 em duas partes que se sobreponham por reflexão sobre a linha de corte, qual corte é válido?","A reta que liga os pontos médios dos dois lados longos.",["Uma diagonal do retângulo.","Uma reta paralela aos lados longos longe do centro.","Uma reta ligando um vértice ao ponto médio do lado curto oposto."],"A reta central perpendicular aos lados longos é eixo de reflexão. Num retângulo não quadrado, a diagonal não é eixo."],
  ["trapezoid-sum","Um quadrilátero convexo tem um ângulo reto e dois outros medindo 112° e 78°. O quarto ângulo mede quanto?","80°",["70°","90°","100°"],"A soma interna é 360°. A soma conhecida é 90+112+78=280, restando 80."]
 ]),
 ...pool("module_check",[
  ["equal-three","Um triângulo tem três lados iguais. Qual é a medida de cada ângulo interno?","60°",["45°","90°","120°"],"Os três ângulos são iguais e sua soma é 180°."],
  ["square-symmetry","Quantos eixos de reflexão tem um quadrado?","4",["2","3","8"],"Há os dois eixos centrais que passam por lados opostos e as duas diagonais."],
  ["prism-nine","Um prisma triangular é construído com varetas nas arestas. Quantas varetas são necessárias, uma por aresta?","9",["6","8","12"],"Duas bases triangulares usam três varetas cada, e três varetas ligam as bases."],
  ["diamond-unequal","Um paralelogramo tem quatro lados de igual comprimento, mas diagonais com comprimentos diferentes. Como classificá-lo?","Losango não quadrado",["Retângulo não quadrado","Quadrado","Trapézio isósceles com apenas um par de lados paralelos"],"Os quatro lados iguais garantem losango. Em um quadrado, as diagonais teriam medidas iguais."],
  ["net-pentagon","Uma planificação contém um pentágono e cinco triângulos, cada triângulo ligado a um lado distinto do pentágono. Se todas as abas alcançam um ápice comum ao dobrar, qual sólido se forma?","Pirâmide pentagonal",["Prisma pentagonal","Pirâmide hexagonal","Prisma triangular"],"O pentágono é uma única base e os cinco triângulos unem seus lados ao ápice."],
  ["rotational-rectangle","Um retângulo não quadrado gira em torno do seu centro. Qual é o menor giro positivo que devolve o contorno à posição original?","180°",["45°","90°","120°"],"Um giro de 180° troca lados opostos. Como as dimensões são diferentes, 90° troca o comprimento pela largura, e giros menores não preservam as direções dos lados."],
  ["adjacent-supplement","Um paralelogramo tem um ângulo de 128°. Quanto mede um ângulo adjacente a ele?","52°",["62°","128°","142°"],"Ângulos adjacentes do paralelogramo são suplementares. Assim, 180°−128°=52°."],
  ["euler-missing","Um poliedro convexo tem 12 vértices e oito faces. Quantas arestas deve possuir?","18",["16","19","22"],"A relação V−A+F=2 resulta em A=12+8−2=18."]
 ]),
 ...pool("proficiency",[
  ["not-rectangular","Uma bicicleta decorativa tem base triangular com ângulos internos 49°, 71° e 60°. Como é classificado o triângulo pelos lados?","Escaleno",["Equilátero","Isósceles não equilátero","Não existe"],"Os três ângulos são distintos e somam 180°. Assim, os lados opostos a eles têm comprimentos distintos."],
  ["opposite-equal","Em um paralelogramo ABCD, o lado AB mede 9 cm. Qual lado necessariamente tem o mesmo comprimento?","CD",["BC","DA","AC"],"Lados opostos de um paralelogramo são congruentes. A diagonal AC não está sujeita a essa igualdade."],
  ["diagonal-proportion","As diagonais AC e BD de um paralelogramo se cruzam em O. Se AO mede 6 cm e BO mede 4 cm, quanto mede a soma AC+BD?","20 cm",["10 cm","16 cm","24 cm"],"As diagonais se bissetam: AC=12 cm e BD=8 cm. A soma é 20 cm."],
  ["oct-prism","Com 24 arestas, um prisma tem quantas faces?","10",["8","11","14"],"Como A=3n, a base tem oito lados. O prisma tem oito faces laterais e duas bases."],
  ["pyramid-ratio","Uma pirâmide de base poligonal tem 14 arestas. Qual é a diferença entre o número de arestas e o de vértices?","6",["5","7","8"],"A base tem sete lados, então são oito vértices contando o ápice. A diferença é 14−8=6."],
  ["shared-count","Um prisma de base n-gonal e uma pirâmide de base m-gonal têm o mesmo número de vértices. Se o prisma tem base hexagonal, quantos lados tem a base da pirâmide?","11",["6","10","12"],"O prisma hexagonal tem 12 vértices. Na pirâmide, 11 vértices formam a base e o último é o ápice."],
  ["rotational-equilateral","Um triângulo equilátero gira em torno de seu centro. Qual afirmação é correta?","O contorno coincide consigo mesmo depois de 120°.",["O menor giro positivo de coincidência é 60°.","Um giro de 90° preserva os vértices.","A coincidência só ocorre após 360°."],"Os três vértices ocupam posições com 120° de intervalo em torno do centro."],
  ["cube-net-falsify","Para montar um cubo sem sobreposição, qual condição é suficiente para descartar uma malha de seis quadrados unidos pelos lados?","A malha inclui um bloco 2×2 com quatro quadrados unidos em torno do mesmo ponto.",["Quatro quadrados formam uma fileira retilínea.","Pelo menos um quadrado faz fronteira com três outros na malha.","Dois quadrados compartilham um lado."],"O encontro das quatro faces no bloco teria de existir também quando dobrado. Cada vértice de um cubo só admite três faces."]
 ]),
 ...pool("retention",[
  ["rect-diag","Qual propriedade é garantida para as duas diagonais de todo retângulo?","Mesmo comprimento",["Perpendicularidade","Comprimento igual ao menor lado","Encontro num vértice"],"Cada diagonal é hipotenusa de um triângulo retângulo com os mesmos catetos."],
  ["prism-bases","Um sólido é um prisma reto de base trapezoidal. Quantas de suas faces são laterais?","4",["2","5","6"],"A base trapezoidal é um quadrilátero. Cada lado dá origem a uma face lateral."],
  ["angular-check","Um triângulo tem ângulos internos propostos de 30°, 50° e 110°. Qual verificação rejeita a proposta?","Eles somam 190°, e a soma interna deve ser 180°.",["Nenhum ângulo pode ser menor que 45°.","A presença de um ângulo obtuso impede ser triângulo.","A soma interna deveria ser 360°."],"A soma 30+50+110=190 não atende a condição angular de um triângulo euclidiano."],
  ["base-five","Uma pirâmide tem seis faces, incluindo a base. Quantos lados tem sua base?","5",["4","6","7"],"Das seis faces, cinco são triangulares laterais e correspondem aos cinco lados da base."],
  ["mirror-isosceles","Qual segmento está contido no eixo de simetria de um triângulo isósceles que não é equilátero?","O segmento entre o vértice dos dois lados iguais e o ponto médio da base.",["O segmento que é um dos lados iguais.","O segmento entre um vértice da base e o meio de um lado oblíquo qualquer.","A própria base inteira."],"A reflexão preserva o vértice dos lados iguais e troca os extremos da base. O eixo passa pelo ponto médio da base."],
  ["equispaced-angles","Um quadrilátero convexo tem quatro ângulos da mesma medida. Qual conclusão independe do comprimento de seus lados?","Cada ângulo é reto.",["Todos os lados são iguais.","As diagonais são perpendiculares.","O menor giro que preserva o contorno é sempre 90°."],"Dividir 360° em quatro ângulos iguais dá 90°. Um retângulo não quadrado refuta as demais propriedades."],
  ["halfway-cuts","Uma diagonal divide um quadrilátero convexo em dois triângulos. Como isso explica a soma dos ângulos internos do quadrilátero?","As duas somas de 180° se somam; os ângulos repartidos pela diagonal são recompostos.",["Cada triângulo repete os quatro ângulos inteiros e por isso a soma é 180°.","A diagonal acrescenta um novo ângulo interno de 180°.","A soma depende de o quadrilátero ser um retângulo."],"A diagonal divide dois dos ângulos originais em partes que pertencem aos triângulos. Reunir as partes conta exatamente 360°."],
  ["polygon-incompatible","Uma embalagem é anunciada como prisma de duas bases hexagonais e sete faces ao todo. Qual dado denuncia o erro?","O prisma precisa de seis faces laterais e duas bases, total oito faces.",["Um hexágono só pode ser a base de uma pirâmide.","As duas bases de um prisma devem ter números diferentes de lados.","Um prisma de base hexagonal precisa de 18 faces."],"A cada lado da base corresponde uma face lateral, depois se somam as duas bases."]
 ])
];
