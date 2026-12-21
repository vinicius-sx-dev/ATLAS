import type {SeedBlock,SeedMaterial} from "./matematica-inicial.ts";
import type {ObjectiveRow} from "./objetivas-proporcao.ts";

export const appliedGeometrySource="https://download.inep.gov.br/download/enem/matriz_referencia.pdf";
const skill="ENEM-MT-08";
const reference:SeedBlock={
 kind:"reference",body:"INEP, Matriz de Referência do ENEM, Matemática, habilidade H8. Desenvolvimento original Atlas.",
 url:appliedGeometrySource,rights:"LINK_ONLY — referência curricular, sem reprodução de questões.",
};
function lesson(slug:string,title:string,blocks:SeedBlock[]):SeedMaterial{
 return {slug,skill,title,kind:"lesson",blocks:[...blocks,reference]};
}
function exercise(slug:string,title:string,prompt:string,criteria:[string,number][]):SeedMaterial{
 return {slug,skill,title,kind:"open_question",purpose:"independent_reasoning",family:slug,
  blocks:[{kind:"prompt",body:prompt},...criteria.map(([body,points])=>({kind:"rubric",body,points})),reference]};
}

export const appliedGeometryContent=[
 lesson("enem-appliedgeo-composite","Resolver problemas de coberturas, contornos e trajetos",[
  {kind:"theory",body:"Objetivos: calcular áreas e perímetros de espaços compostos, tratar trechos compartilhados e decidir qual medida responde à situação. Pré-requisitos: propriedades de polígonos e unidades quadradas. Para área, divida a região em partes sem sobreposição e some, ou use uma área maior menos recortes. Para perímetro, percorra o contorno que receberá material. A fronteira comum entre duas áreas vizinhas não contribui ao perímetro externo quando elas formam um recinto único."},
  {kind:"example",body:"Uma varanda era retangular, com 8 m por 5 m. Um recorte de 2 m por 2 m retirado de um canto reduz a área de 40 m² para 36 m². O perímetro fica em 26 m: no canto saem dois segmentos de 2 m, mas entram dois segmentos de mesmo comprimento junto ao recorte. A área diminui sem que o contorno fique mais curto."},
  {kind:"theory",body:"Se o problema compara comprimentos em figuras semelhantes, todas as medidas lineares variam pelo mesmo fator k e as áreas por k². Uma diagonal é um caminho direto apenas quando é possível atravessar o interior; seguir a borda é outro percurso. Em terreno plano e retangular, o caminho direto usa o teorema de Pitágoras. Considere quais segmentos estarão acessíveis antes de aplicar a fórmula."},
  {kind:"example",body:"Uma praça retangular mede 24 por 18 m. Para ir entre vértices opostos, a caminhada pela borda tem 42 m. Se uma passagem diagonal estiver aberta, o trecho mede √(24²+18²)=30 m. O trajeto pela passagem economiza 12 m, supondo solo plano e acesso direto aos extremos."},
  {kind:"example",body:"Prática resolvida: duas áreas de jardim de 6 por 4 m e 5 por 4 m compartilham uma borda inteira de 4 m. O revestimento de solo precisa cobrir 24+20=44 m². A cerca externa mede 20+18−2·4=30 m, pois a aresta compartilhada foi contada uma vez em cada perímetro individual."}
 ]),
 lesson("enem-appliedgeo-solid","Calcular capacidade, revestimento e projeção de objetos",[
  {kind:"theory",body:"Objetivos: escolher entre volume e área de superfície, usar dimensões internas quando se trata de capacidade e reconhecer partes incluídas ou excluídas. Pré-requisitos: prismas, cilindros e conversão de unidades. O volume de um prisma ou cilindro é área da base vezes altura perpendicular. A área de revestimento soma as faces realmente cobertas. Em um cilindro reto, a superfície lateral é a área do retângulo de altura h e comprimento igual à circunferência da base."},
  {kind:"example",body:"Um reservatório cilíndrico de raio interno 0,5 m e altura útil de 1,6 m comporta π(0,5)²·1,6=0,4π m³, ou 400π L. Se pintar apenas a parede interna lateral, é necessário revestir 2π·0,5·1,6=1,6π m². A tampa e o fundo só entram na área se o problema pedir."},
  {kind:"theory",body:"Volumes de sólidos semelhantes variam com o cubo do fator linear. Em um prisma reto parcialmente cheio em pé, o volume é diretamente proporcional à altura preenchida porque toda seção horizontal tem a mesma área. Num cone com vértice para baixo, a parte preenchida também é um cone semelhante e o volume relativo varia com o cubo da fração da altura."},
  {kind:"example",body:"Dois copos têm altura 12 cm e o mesmo volume quando cheios. Um é cilíndrico reto; o outro é cônico, com vértice para baixo. Aos 6 cm de altura, o cilindro tem 1/2 da capacidade. O cone tem (6/12)³=1/8 da sua capacidade. A forma da seção explica por que marcas na mesma altura não indicam o mesmo volume."},
  {kind:"example",body:"Prática resolvida: revestem-se fundo e paredes de uma caixa sem tampa de dimensões internas 4 por 3 por 2 dm. O fundo mede 12 dm². As paredes somam 2·4·2+2·3·2=28 dm². A área é 40 dm², enquanto a capacidade geométrica é 4·3·2=24 dm³ ou 24 L."}
 ]),
 exercise("enem-appliedgeo-open-recess","Calcular piso e rodapé de uma sala recortada","Uma sala mede 9 m por 6 m, exceto por um recorte retangular de 3 m de largura e 2 m de profundidade no meio de um dos lados de 9 m. Calcule a área do piso e o comprimento do rodapé em todo o contorno, descontando uma porta de 1 m instalada no lado oposto ao recorte.",[
  ["Obter 9·6−3·2=48 m² de piso.",35],
  ["Calcular o contorno com recorte como 30−3+2+3+2=34 m.",40],
  ["Descontar a porta e obter 33 m de rodapé.",25]
 ]),
 exercise("enem-appliedgeo-open-run","Comparar percursos permitidos","Num espaço de 40 por 30 m, uma pessoa vai de um canto ao oposto. Calcule a distância que percorre pela borda e em diagonal; depois explique por que escolher a diagonal pode ser inadequado se uma cerca divide o interior sem passagem.",[
  ["Somar dois lados adjacentes para obter 70 m pela borda.",25],
  ["Aplicar Pitágoras e obter 50 m na diagonal.",35],
  ["Explicitar que a economia geométrica é 20 m, mas o trajeto direto exige acesso por todo o segmento e não deve ser usado se a cerca o cruza.",40]
 ]),
 exercise("enem-appliedgeo-open-coating","Distinguir o revestimento de uma caixa e sua capacidade","Um viveiro aberto, sem tampa, tem base quadrada interna de 2 m por 2 m e altura de 0,75 m. Determine a capacidade e a área de revestimento se apenas fundo e paredes internas serão cobertos. Expresse a capacidade também em litros.",[
  ["Determinar o volume de 3 m³ e a equivalência de 3000 L.",35],
  ["Obter 4 m² para o fundo e 6 m² para as quatro paredes.",40],
  ["Somar 10 m² e explicar por que nenhuma tampa entra no revestimento.",25]
 ]),
 exercise("enem-appliedgeo-open-cones","Analisar a altura de dois recipientes","Um recipiente cilíndrico reto e um cônico reto de vértice voltado para baixo têm a mesma altura e a mesma capacidade, de 640 mL cada. Ambos têm líquido até 3/4 da altura interna. Calcule o volume em cada um e justifique a diferença.",[
  ["Usar seção constante no cilindro para obter 640·3/4=480 mL.",30],
  ["Usar semelhança de cones para obter 640·(3/4)³=270 mL.",45],
  ["Explicar que a seção do cone aumenta com a altura e o volume não é linear na altura.",25]
 ])
] satisfies SeedMaterial[];

type Question=[slug:string,prompt:string,answer:string,distractors:[string,string,string],solution:string];
function pool(purpose:ObjectiveRow["purpose"],questions:Question[]):ObjectiveRow[]{
 const diagnostic=purpose==="diagnostic";
 const bands=diagnostic?[1,2,3] as const:[1,1,2,2,3,3,2,3] as const;
 if(questions.length!==bands.length)throw new Error("ENEM applied geometry pool size mismatch");
 return questions.map(([slug,prompt,answer,distractors,solution],index)=>({
  purpose,slug,prompt,answer,distractors,solution,difficulty:bands[index],
  dimension:index>=(diagnostic?2:6)?"transfer":"application"
 }));
}
export const objectiveAppliedGeometry=[
 ...pool("diagnostic",[
  ["protect-wall","Uma lona cobre por inteiro um mural retangular de 5 m por 2,4 m, sem sobras. Qual a área de lona?","12 m²",["7,4 m²","14,8 m²","24 m²"],"A área retangular é 5·2,4=12 m²."],
  ["steps-platform","Um tablado triangular tem base de 7 m e altura perpendicular de 4 m. Qual é sua superfície superior?","14 m²",["11 m²","22 m²","28 m²"],"A área do triângulo é metade de base vezes altura: (7·4)/2=14."],
  ["paint-open","Uma caixa sem tampa tem fundo interno de 3 m por 2 m e altura de 1 m. Vai receber pintura apenas no interior. Qual área é pintada?","16 m²",["10 m²","12 m²","22 m²"],"Pinta-se o fundo de 6 m² e paredes internas de 3+3+2+2=10 m², total 16."]
 ]),
 ...pool("practice",[
  ["chord-step","Um jardim quadrado tem lado de 9 m. Qual comprimento de corrente cerca três lados dele?","27 m",["18 m","36 m","81 m"],"Cada um dos três trechos mede 9 m. Basta o comprimento, 3·9=27."],
  ["stone-rectangle","Um piso de 6 m por 5 m será coberto sem folgas. Cada painel cobre exatamente 1 m² e o encaixe é possível sem corte. Quantos painéis são necessários?","30",["11","22","60"],"A área total é 6·5=30 m². Com painéis unitários, são necessários 30."],
  ["land-shared","Dois lotes retangulares de 8 por 3 m e 5 por 3 m compartilham um lado inteiro de 3 m. Qual a extensão da única cerca externa para ambos?","32 m",["35 m","38 m","41 m"],"Some 22 e 16 e subtraia duas vezes o lado comum de 3, obtendo 32 m."],
  ["triangular-patch","Em um terreno de 100 m², uma área impermeável triangular tem base 12 m e altura perpendicular 5 m. Qual área permanece permeável?","70 m²",["40 m²","68 m²","83 m²"],"O triângulo ocupa 12·5/2=30 m². O terreno restante tem 100−30=70 m²."],
  ["short-way","Um estande retangular de 8 por 15 m pode ser atravessado em diagonal ou pela borda, entre cantos opostos. Qual a economia da diagonal em relação aos dois lados da borda?","6 m",["5 m","8 m","17 m"],"A borda mede 8+15=23 m, e a diagonal é √(64+225)=17 m. A economia é 6 m."],
  ["cylinder-left","Um tanque cilíndrico de raio interno 2 dm está cheio até 3 dm de altura. Quantos litros há nele, sem arredondar π?","12π L",["6π L","8π L","24π L"],"O volume é π·2²·3=12π dm³. Cada dm³ equivale a um litro."],
  ["same-area-border","Dois painéis medem 10×4 m e 8×5 m. Qual precisa de menos moldura perimetral, com ambas as áreas iguais?","O de 8×5 m, com 26 m de moldura.",["O de 10×4 m, com 26 m de moldura.","Ambos, pois a área de 40 m² implica moldura igual.","O de 8×5 m, com 40 m de moldura."],"Os perímetros são 2(10+4)=28 m e 2(8+5)=26 m. A igualdade das áreas não impõe igualdade dos perímetros."],
  ["same-window-mod","Uma faixa cerâmica retangular de 12 m por 3 m terá um painel central de 4 m por 2 m, também retangular, sem cerâmica. Se cada caixa cobre 3 m² e o aproveitamento é integral, qual o menor número de caixas?","10",["9","11","12"],"A área a cobrir é 36−8=28 m². Nove caixas cobrem 27 m², então dez são necessárias."]
 ]),
 ...pool("module_check",[
  ["rect-running","Um corredor percorre três voltas completas em torno de um canteiro retangular de 12 m por 7 m. Qual a distância?","114 m",["57 m","76 m","252 m"],"Cada volta mede 2(12+7)=38 m. Três voltas são 114 m."],
  ["container-length","Uma caixa retangular interna mede 3 dm, 4 dm e 5 dm. Qual seu volume?","60 dm³",["12 dm³","24 dm³","47 dm³"],"O volume do paralelepípedo retângulo é o produto 3·4·5=60 dm³."],
  ["paint-two-sides","Uma divisória retangular de 4 m por 2,2 m vai ser pintada nas duas faces planas maiores, sem pintar bordas. Qual a área total?","17,6 m²",["8,8 m²","12,4 m²","24,8 m²"],"Cada face possui 4·2,2=8,8 m². As duas juntas têm 17,6 m²."],
  ["trapezoid-plot","Um terreno trapezoidal tem lados paralelos de 14 m e 20 m a 6 m de distância perpendicular. Qual é a área?","102 m²",["84 m²","120 m²","204 m²"],"A área é a média das bases vezes a altura: (14+20)·6/2=102 m²."],
  ["circle-border","Um jardim circular de raio 4 m receberá caminho anelar até 6 m do centro. Qual área corresponde apenas ao caminho?","20π m²",["4π m²","12π m²","36π m²"],"Subtraia a área interna da externa: π(6²−4²)=20π m²."],
  ["diagonal-screen","Uma lona triangular cobre metade de um retângulo de 7 m por 24 m cortado pela diagonal. Quanto mede essa borda inclinada?","25 m",["17 m","31 m","84 m"],"A diagonal mede √(7²+24²)=25 m. A metade da área não determina o comprimento da diagonal."],
  ["cone-water","Um recipiente cônico com vértice para baixo tem capacidade de 216 mL. Com líquido até metade da altura, quanto contém?","27 mL",["54 mL","72 mL","108 mL"],"Os cones são semelhantes na razão 1/2; o volume é (1/2)³=1/8 da capacidade, isto é, 27 mL."],
  ["wood-box-coverage","Uma caixa cúbica de aresta externa de 0,8 m já tem a face de cima selada e inacessível. Quantos metros quadrados precisam ser revestidos nas demais faces externas?","3,2 m²",["2,56 m²","3,84 m²","4 m²"],"Cada face possui 0,64 m². As cinco faces restantes somam 3,2 m²."]
 ]),
 ...pool("proficiency",[
  ["base-hex-area","Um palco ocupa uma base retangular de 11 por 6 m e uma extensão triangular contígua de base 6 m e altura 4 m, sem sobreposição. Qual é a área total?","78 m²",["66 m²","72 m²","90 m²"],"Some a parte retangular 66 m² à triangular 6·4/2=12 m²."],
  ["fence-opening","Um viveiro retangular de 10 por 6 m precisa de tela em todo o contorno, menos um acesso de 2 m. Qual comprimento de tela?","30 m",["28 m","32 m","58 m"],"O perímetro é 32 m. O acesso não recebe tela, restando 30 m."],
  ["pool-side-liner","Uma piscina retangular tem 8 por 5 m, com 1,2 m de profundidade constante. Qual área corresponde apenas às quatro paredes internas?","31,2 m²",["15,6 m²","40 m²","71,2 m²"],"A área lateral é o perímetro da base, 26 m, vezes a profundidade, 1,2 m."],
  ["parcel-cut","Uma área quadrada de lado 12 m perde um recorte de 3 por 5 m inteiramente contido no interior. Quanto resta de área?","129 m²",["114 m²","132 m²","141 m²"],"O quadrado tem 144 m²; o retângulo interno retira 15 m²."],
  ["scale-tiles","Um painel decorativo semelhante a outro de área 15 m² possui lados lineares 20% maiores. Qual é sua área?","21,6 m²",["18 m²","20,4 m²","24 m²"],"O fator linear é 1,2. O fator de áreas é 1,2²=1,44. Multiplique 15 por 1,44."],
  ["curved-surface","Um cilindro reto de raio 0,4 m e altura 2 m terá revestimento somente na superfície curva. Qual área vai receber material?","1,6π m²",["0,32π m²","0,8π m²","1,92π m²"],"Ao planificar a lateral, obtém-se retângulo de altura 2 m e comprimento 2π·0,4 m."],
  ["recess-corner","Uma área retangular 8 por 6 m perde um recorte de 2 por 3 m num canto, com lados do recorte paralelos aos do retângulo. O perímetro da área restante é qual?","28 m",["22 m","26 m","38 m"],"Retiram-se segmentos externos de 2 e 3 m e entram segmentos internos com a mesma soma. O perímetro original 2(8+6)=28 m permanece."],
  ["volume-difference","Um reservatório retangular de 80 por 50 cm tem altura útil de 40 cm. Um objeto maciço de 12 L ocupa parte do reservatório por completo. Qual é a capacidade geométrica restante?","148 L",["120 L","152 L","160 L"],"O volume original é 160 000 cm³=160 L. Subtraindo os 12 L ocupados pelo objeto, sobram 148 L."]
 ]),
 ...pool("retention",[
  ["quiet-corner","Uma placa quadrada de 4 m de lado recebe tinta em apenas uma face. Qual a área de aplicação?","16 m²",["8 m²","12 m²","32 m²"],"A área de uma face é 4²=16 m², e a outra não recebe material."],
  ["tile-rectangle","Uma bancada de 3 m por 1,5 m recebe todo o material de cobertura sem sobreposição. Qual superfície é coberta?","4,5 m²",["3 m²","6 m²","9 m²"],"O produto das dimensões é 3·1,5=4,5 m²."],
  ["wrap-poster","Um cartaz mede 2,4 m por 1,2 m. Qual é o comprimento de uma fita que cobre o contorno inteiro?","7,2 m",["2,88 m","3,6 m","8,4 m"],"A fita depende do perímetro 2(2,4+1,2)=7,2 m, não da área."],
  ["tri-floor","De dois pisos triangulares com base 6 m, um tem altura perpendicular 5 m e o outro, 7 m. Qual área a mais o segundo piso requer?","6 m²",["3 m²","12 m²","18 m²"],"A diferença é 6·(7−5)/2=6 m²."],
  ["tank-height","Um tanque de base retangular 4 dm por 6 dm tem 15 L de água. Qual é a altura preenchida em dm?","0,625 dm",["0,25 dm","1,6 dm","3,75 dm"],"O volume é 15 dm³, e a área da base é 24 dm². Dividir dá 15/24=0,625 dm."],
  ["road-split","Uma praça circular de raio 10 m possui um jardim no setor de 90° e o restante recebe piso. Qual a área pavimentada?","75π m²",["25π m²","50π m²","100π m²"],"O setor de jardim é 1/4 do disco de área 100π. O piso ocupa 3/4, totalizando 75π m²."],
  ["brick-scale","Um molde cúbico é reduzido ao meio em todas as arestas. Em relação ao molde anterior, que parte do volume cabe no menor?","1/8",["1/2","1/4","1/6"],"O volume é proporcional à terceira potência da aresta. Reduzir para metade multiplica o volume por 1/8."],
  ["shared-border-corner","Duas placas retangulares de 4×3 m e 4×2 m são unidas por um lado inteiro de 4 m, sem sobreposição. Qual perímetro externo fica para aplicar uma fita única?","18 m",["22 m","26 m","30 m"],"Os perímetros isolados são 14 e 12. Como o lado de 4 m é interno dos dois lados, retire 8 de 26."]
 ])
];
