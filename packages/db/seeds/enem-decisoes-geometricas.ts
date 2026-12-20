import type {SeedBlock, SeedMaterial} from "./matematica-inicial.ts";
import type {ObjectiveRow} from "./objetivas-proporcao.ts";

export const geometryDecisionSource = "https://download.inep.gov.br/download/enem/matriz_referencia.pdf";
const reference: SeedBlock = {
 kind:"reference",
 body:"INEP, Matriz de Referência do ENEM, Matemática, habilidade H23. Desenvolvimento original Atlas.",
 url:geometryDecisionSource,
 rights:"LINK_ONLY — referência curricular, sem reprodução de questões."
};

function lesson(slug:string, title:string, blocks:SeedBlock[]):SeedMaterial {
 return {slug,skill:"ENEM-MT-23",kind:"lesson",title,blocks:[...blocks,reference]};
}
function exercise(slug:string,title:string,prompt:string,criteria:[string,number][]):SeedMaterial {
 return {
  slug,skill:"ENEM-MT-23",kind:"open_question",title,purpose:"independent_reasoning",family:slug,
  blocks:[{kind:"prompt",body:prompt},...criteria.map(([body,points])=>({kind:"rubric",body,points})),reference]
 };
}

export const geometryDecisionContent = [
 lesson("enem-geodec-layout","Medidas, encaixe e decisões de projeto",[
  {kind:"theory",body:"Objetivos: transformar restrições geométricas em desigualdades, comparar arranjos e justificar uma escolha. Pré-requisitos: perímetro, áreas, conversão de unidades e desigualdades. Uma área total fornece um limite de capacidade, mas nem sempre revela se as peças encaixam. Em uma grade retangular sem cortes ou mistura de orientações, o número de peças é o produto das quantidades inteiras que cabem ao longo dos lados. Cada divisão deve ser arredondada para baixo antes de multiplicar."},
  {kind:"example",body:"Uma base de 11×8 m recebe módulos de 3×2 m, alinhados em uma grade com orientação única. Com 3 m ao longo do lado de 11, cabem 3×4=12. Girar todos os módulos permite 5×2=10. A área disponível, 88 m², dividida por 6 m², sugere um teto de 14 módulos, que não é atingido por essas grades. Se o projeto permitir orientações mistas, os resultados anteriores são construções possíveis, sem prova de máximo global."},
  {kind:"theory",body:"Quando é necessário comprar material, pode ser preciso arredondar para cima. Para cobrir uma área de A com caixas que rendem q, são necessárias pelo menos ⌈A/q⌉ caixas se o material for efetivamente fracionável no uso. Se houver cortes, orientação, sobras não reaproveitáveis ou juntas, inclua essas condições no cálculo. Para cercar um contorno, use comprimento, descontando somente aberturas sem cerca. Área e perímetro têm unidades e funções diferentes na decisão."},
  {kind:"example",body:"Uma sala de 4,8×3,2 m recebe revestimento vendido em caixas que rendem 1,6 m². Com margem de 12% para perdas, a compra planejada deve cobrir pelo menos 4,8·3,2·1,12=17,2032 m². Dez caixas cobrem 16 m²; onze cobrem 17,6 m². Se cada caixa custa R$ 68, a compra é R$ 748. A margem entra antes do arredondamento e o preço depende da quantidade inteira comprada."},
  {kind:"example",body:"Prática resolvida: duas molduras sem cortes de 60×40 cm devem ser instaladas lado a lado em um painel de largura 110 cm e altura 65 cm. Se ambas forem giradas, sua largura combinada é 80 cm e a altura 60 cm; cabem. Sem giro, ocupam 120 cm e excedem a largura. A área somada é a mesma nos dois arranjos, por isso uma comparação só de área não distingue a decisão. Síntese: determine orientação permitida, conte unidades inteiras e confira cada limite separadamente."}
 ]),
 lesson("enem-geodec-opt","Otimização com modelos algébricos e geométricos",[
  {kind:"theory",body:"Objetivos: modelar a construção com restrições, escolher a variável de decisão e validar um extremo em domínio contínuo ou discreto. Quando um retângulo tem dois lados x e um lado y cercados com L metros, 2x+y=L e A=x(L−2x), com 0<x<L/2. Completar o quadrado dá A=L²/8−2(x−L/4)². Sem outras restrições, o maior valor ocorre em x=L/4. Com restrições, escolha o valor admissível mais próximo desse ponto, pois o termo subtraído depende do quadrado da distância."},
  {kind:"example",body:"Um galpão fecha um dos lados de um depósito retangular. Há 28 m de tela para os outros três lados, e a profundidade deve ser inteira e pelo menos 9 m. Se x é a profundidade, o lado paralelo ao galpão mede 28−2x. O máximo livre ocorre em x=7. Como x≥9, escolha o ponto viável mais próximo, x=9, e obtenha 9·10=90 m². Conferir x=10 dá 80 m²; o argumento da distância prova que os demais admissíveis tampouco superam 90 m²."},
  {kind:"theory",body:"Uma escolha ótima depende da grandeza comparada. Maximizar volume, minimizar superfície e minimizar custo podem indicar projetos diferentes. Registre as premissas: espessura desprezada, obstáculos, número inteiro de peças, preço por área ou por unidade e dimensões úteis. Se houver duas restrições, a região admissível é a interseção das duas. Para valores discretos poucos, uma tabela de todos os candidatos viáveis demonstra a escolha sem interpolar alternativas impossíveis."},
  {kind:"example",body:"É possível comprar caixas retangulares fechadas com a mesma base quadrada de 4 dm de lado e altura de 3 a 7 dm. Para conter 80 L, usa-se 1 dm³=1 L e V=16h, de modo que h≥5. A superfície total é 32+16h em dm² e cresce com h. Entre as opções viáveis, h=5 dm minimiza o material, com 112 dm². Se fosse usada a área lateral apenas, a expressão de custo perderia as duas tampas."},
  {kind:"example",body:"Prática resolvida: uma unidade de armazenamento aceita pacotes com largura até 3,4 m, profundidade até 2,0 m e altura até 1,8 m. Uma caixa de 3,2×2,1×1,4 m não cabe em posição fixa, mesmo com menor volume que o compartimento. Se qualquer rotação entre eixos for permitida, atribua 3,2 à largura, 1,4 à altura e 2,1 à profundidade: a profundidade continua excedida. As duas maiores dimensões do pacote são 3,2 e 2,1, mas só um eixo do compartimento supera 2,0; logo nenhuma permutação basta. A análise assume caixas e eixos alinhados, deixando rotações oblíquas fora do modelo."}
 ]),
 exercise("enem-geodec-open-panels","Comparação de grades e orçamento","Uma parede mede 7,4×3,3 m. Painéis de 1,2×0,8 m custam R$ 54 cada. Instale em grade sem cortes, todos na mesma orientação. A meta é instalar no mínimo 20 painéis sem ultrapassar R$ 1200. Determine a orientação que permite cumprir a meta com o menor gasto.",[
  ["Calcular os limites das grades: 6·4=24 com 1,2 m alinhado à largura e 9·2=18 na orientação girada.",45],
  ["Escolher a primeira orientação e instalar exatamente 20 painéis por R$ 1080; demonstrar que 19 não satisfazem a meta.",55]
 ]),
 exercise("enem-geodec-open-enclosure","Área admissível com cerca","Um abrigo retangular usa uma parede para um lado. Há 36 m de cerca para os outros três. A profundidade inteira deve ser de pelo menos 11 m. Determine a maior área possível e a largura correspondente, justificando que é a melhor escolha.",[
  ["Modelar largura como 36−2x e área como x(36−2x), com 11≤x<18.",35],
  ["Demonstrar máximo livre em 9 por completar o quadrado ou argumento equivalente.",30],
  ["Escolher x=11 como mais próximo de 9 no domínio, com largura 14 e área 154 m².",35]
 ]),
 exercise("enem-geodec-open-boxes","Capacidade e limite de superfície","Um reservatório retangular fechado tem base de 5 dm por 3 dm e altura inteira em decímetros. Precisa conter pelo menos 100 L, e pode usar no máximo 150 dm² de material. Determine se há uma altura viável desprezando espessura.",[
  ["Relacionar volume 15h à capacidade e obter h≥7.",35],
  ["Modelar superfície 30+16h e obter h≤7 para h inteiro.",35],
  ["Concluir que h=7 é a única alternativa e conferir volume 105 e superfície 142.",30]
 ]),
 exercise("enem-geodec-open-frame","Consumo ao aproveitar a parede","Uma moldura retangular de dimensões 2,4×1,8 m receberá fita em três lados, aproveitando uma barra instalada em um dos lados longos. A fita é vendida em rolos de 2,2 m que podem ser unidos e cortados sem perda. Há três rolos disponíveis. Determine se bastam e quanto sobra. Compare com a hipótese de instalar a barra em um lado curto.",[
  ["Obter 6 m na primeira hipótese e comparar com o estoque de 6,6 m.",35],
  ["Calcular sobra de 0,6 m.",20],
  ["Obter 6,6 m para o uso da barra no lado curto e concluir que três rolos também bastam, sem sobra.",45]
 ])
] satisfies SeedMaterial[];

type Question = [slug:string,prompt:string,answer:string,distractors:[string,string,string],solution:string];
function pool(purpose:ObjectiveRow["purpose"],questions:Question[]):ObjectiveRow[] {
 const diagnostic=purpose==="diagnostic";
 const bands=diagnostic?[1,2,3] as const:[1,1,2,2,3,3,2,3] as const;
 if(questions.length!==bands.length)throw new Error("ENEM geometry decision pool size mismatch");
 return questions.map(([slug,prompt,answer,distractors,solution],index)=>({
  purpose,slug,prompt,answer,distractors,solution,difficulty:bands[index],
  dimension:index>=(diagnostic?2:6)?"transfer":"application"
 }));
}

export const objectiveGeometryDecision = [
 ...pool("diagnostic",[
  ["floor","Um piso retangular de lados 9 m e 4 m receberá proteção. Qual área precisa ser protegida?","36 m²",["26 m²","13 m²","18 m²"],"O produto dos dois lados é 9·4=36 m²."],
  ["tank-choice","Para guardar pelo menos 33 L, pode-se usar um recipiente de 40×30×25 cm ou um de 40×25×40 cm. Qual atende?","Somente o de 40×25×40 cm.",["Somente o de 40×30×25 cm.","Os dois.","Nenhum."],"Os volumes são 30 e 40 litros, pois um litro corresponde a 1000 cm³."],
  ["count-limit","Uma sala de 7×7 m precisa acomodar nove mesas quadradas de 2,5 m de lado em grade sem cortes. Qual decisão é justificada?","Reduzir a meta ou obter mais espaço: cabem quatro nessa grade.",["As nove cabem pois a sala é quadrada.","Cabem sete, um por metro.","Cabem oito, pelo quociente de áreas arredondado."],"São duas mesas por direção, porque três exigiriam 7,5 m. A grade contém 2·2=4 unidades."]
 ]),
 ...pool("practice",[
  ["trim","Um rodapé contorna uma sala de 5×3 m, exceto uma abertura de 1 m. Quantos metros de rodapé são necessários?","15 m",["16 m","14 m","8 m"],"O perímetro é 16 m e a abertura retira 1 m."],
  ["blocks","Uma obra precisa de 38 m² de cobertura. Cada caixa rende 5 m², com aproveitamento integral. Quantas caixas comprar no mínimo?","8",["7","6","9"],"Sete caixas cobrem 35 m²; oito cobrem 40 m²."],
  ["orient","Uma bancada de 5×4 m recebe módulos de 2×1 m em grade alinhada. Qual alinhamento permite usar 10 módulos?","Alinhar o lado de 2 m com o lado de 4 m da bancada.",["Alinhar o lado de 2 m com o lado de 5 m da bancada.","Os dois alinhamentos produzem 10.","Nenhum alinhamento alcança 10."],"No alinhamento proposto cabem 2·5=10; no outro, 2·4=8."],
  ["scale-material","Uma planta na escala 1:200 registra percurso de 3,5 cm. Qual comprimento real deve orientar a compra do cabo?","7 m",["0,7 m","70 m","700 m"],"3,5·200=700 cm, equivalentes a 7 m."],
  ["best-fence","Um terreno junto a um muro usa 48 m de cerca em três lados, sem outras restrições. Qual profundidade maximiza sua área?","12 m",["8 m","16 m","24 m"],"Para profundidade x, A=48x−2x²=288−2(x−12)². O máximo está em 12."],
  ["framing","Um quadro de 1,2×0,8 m recebe borda de 0,1 m em cada lado. Qual é a área de borda que deve ser revestida?","0,44 m²",["0,24 m²","0,40 m²","1,40 m²"],"Subtraia a área interna 0,96 m² da externa 1,4·1=1,4 m²."],
  ["cost-per-area","Um projeto exige duas placas retangulares de 2×3 m. Uma loja cobra por área líquida, outra por placa. Qual dado basta para comparar após confirmar que ambas têm estoque?","Preço por m² na primeira e preço por placa na segunda.",["Apenas o perímetro das placas.","Apenas o preço da loja por placa.","A espessura de uma única placa."],"O custo é 12 vezes o preço por m² na primeira e 2 vezes o preço por placa na segunda."],
  ["area-not-fit","Uma peça de 2,7×0,2 m tem área menor que a de uma abertura quadrada de lado 2 m. Com os lados paralelos aos da abertura, ela pode passar de frente?","Não, o comprimento excede ambos os lados da abertura.",["Sim, porque sua área é menor.","Sim, porque sua largura é menor.","Não, porque seu perímetro é menor."],"O encaixe alinhado requer comparar cada dimensão. O comprimento 2,7 m excede 2 m nas duas orientações."]
 ]),
 ...pool("module_check",[
  ["gate","Um pátio quadrado tem lado de 7 m e portão de 2 m sem cerca. Qual comprimento de cerca é necessário?","26 m",["28 m","21 m","49 m"],"Cerca-se o perímetro de 28 m menos a abertura de 2 m."],
  ["paint","Para pintar 42 m² em uma demão com rendimento de 7 m²/L, quantos litros são necessários?","6 L",["7 L","8 L","294 L"],"Divida a área total pelo rendimento: 42/7=6 litros."],
  ["volume-price","Uma caixa de 50×40×20 cm custa R$ 32. Qual é o custo por litro de capacidade?","R$ 0,80/L",["R$ 1,25/L","R$ 8/L","R$ 0,40/L"],"A capacidade geométrica é 40 L. O preço dividido por 40 resulta em 0,80 por litro."],
  ["waste","Uma obra pede 24 m² de revestimento e 10% de reserva. Cada caixa cobre 2,5 m². Qual menor número de caixas?","11",["10","12","9"],"Com a reserva são 26,4 m²; dez caixas cobrem 25 e onze cobrem 27,5."],
  ["parabola","Duas profundidades viáveis são 8 m e 13 m. O modelo de área é A=200−2(x−10)². Qual profundidade maximiza A entre essas opções?","8 m",["13 m","Ambas produzem a mesma área.","Nenhuma tem área positiva."],"Os afastamentos de 10 são 2 e 3. A menor penalidade ocorre em x=8."],
  ["path","Um trajeto entre cantos opostos de uma praça de 12×16 m pode seguir dois lados ou a diagonal. Quantos metros a diagonal economiza?","8 m",["4 m","12 m","20 m"],"O trajeto externo mede 28 m. A diagonal é √(144+256)=20 m, economizando 8."],
  ["orientation-assumption","Um cálculo de 12 peças em grade uniforme foi apresentado como máximo para qualquer arranjo. Que verificação falta?","Testar ou limitar arranjos com orientações mistas, se forem permitidos.",["Confirmar que 12 é inteiro.","Dividir o perímetro por dois.","Subtrair uma peça em cada lado sem medir."],"A prova vale dentro da grade e da orientação impostas. Arranjos fora desse domínio podem ter outra capacidade."],
  ["rotation-volume","Dois recipientes têm a mesma capacidade. Um é mais alto e estreito. Para decidir qual passa por um vão horizontal com ambos em pé, o que deve ser comparado?","As dimensões horizontais úteis do recipiente e do vão.",["Apenas o volume de cada recipiente.","A altura, ignorando o espaço horizontal.","A área da tampa, independentemente de seus lados."],"A condição de passagem em posição vertical depende do perfil horizontal. Volumes iguais não determinam esse perfil."]
 ]),
 ...pool("proficiency",[
  ["tiles","Uma faixa de 1,8 m receberá peças de 30 cm alinhadas, sem perda. Quantas peças cabem?","6",["5","7","60"],"Converta 1,8 m para 180 cm e divida por 30."],
  ["packing-height","Uma prateleira tem altura livre de 31 cm. Caixas de 9 cm são empilhadas. Qual maior pilha sem ultrapassar o vão?","3 caixas",["4 caixas","2 caixas","31 caixas"],"Três ocupam 27 cm; quatro ocupariam 36 cm."],
  ["top-open","Um tanque sem tampa tem base 4×6 dm e altura 5 dm. Qual área interna, incluindo o fundo, deve receber proteção?","124 dm²",["100 dm²","148 dm²","120 dm²"],"O fundo mede 24 e as quatro paredes totalizam 2·5·(4+6)=100 dm²."],
  ["route-option","Dois caminhos externos do mesmo prédio medem 15+8 m e 12+14 m. Qual economia de comprimento oferece o mais curto?","3 m",["1 m","6 m","23 m"],"As somas são 23 e 26 m, com diferença de 3 m."],
  ["constrained-plot","Uma horta tem área A=128−2(x−8)². Há profundidades inteiras disponíveis de 10 a 14 m. Qual área máxima se obtém?","120 m²",["128 m²","96 m²","126 m²"],"A opção mais próxima de 8 é 10. Substituir dá 128−2·4=120."],
  ["fit-pallet","Uma base de 260×170 cm receberá peças de 85×60 cm em grade sem cortes e orientação uniforme. Qual maior quantidade entre os dois alinhamentos?","8 peças",["4 peças","6 peças","9 peças"],"Com lado 85 na direção de 260, cabem 3·2=6. Girar dá 4·2=8; assim o maior é 8."],
  ["recommendation","Um projeto compara uma caixa alta e outra baixa, ambas com 48 L. A caixa alta ocupa área de base menor, e a baixa cabe sob a bancada. Se todas devem ficar sob a bancada, como escolher?","A baixa, desde que seus lados também caibam no espaço em planta.",["A alta, porque ter menor base garante encaixe.","Tanto faz, pois os volumes são iguais.","Escolher pela área da base sem olhar as medidas."],"A altura é uma restrição de viabilidade. A base também precisa caber nas duas dimensões úteis."],
  ["objective-choice","Duas formas têm mesma área útil. A primeira tem perímetro 30 m e a segunda 34 m. Se a decisão é minimizar a cerca em todo o contorno com igual custo por metro, qual argumento é suficiente?","A primeira requer 4 m a menos de cerca.",["Mesma área implica mesmo custo.","A segunda gasta menos por ter perímetro maior.","Nenhuma comparação é possível sem medidas dos lados."],"A cerca percorre o perímetro; com custo unitário comum e positivo, menor comprimento implica menor custo."]
 ]),
 ...pool("retention",[
  ["wood","Uma moldura de 60×50 cm consome madeira em todos os lados. Qual comprimento somado é necessário, sem sobras?","2,2 m",["1,1 m","3,0 m","2,0 m"],"O perímetro é 220 cm, que equivalem a 2,2 m."],
  ["plate","Uma peça de 12×8 cm será cortada de uma chapa. Quanto de chapa a peça ocupa?","96 cm²",["40 cm²","20 cm²","48 cm²"],"A área do recorte retangular é 12·8=96 cm²."],
  ["cross-section","Um recipiente cúbico de aresta 4 dm precisa de revestimento nas seis faces. Qual metragem em dm² deve ser adquirida antes de perdas?","96 dm²",["64 dm²","32 dm²","16 dm²"],"Há seis faces quadradas de 4²=16 dm² cada."],
  ["half-fence","Uma cerca de 70 m cobre todo o perímetro retangular. Se a frente mede 22 m, qual profundidade o projeto admite?","13 m",["26 m","24 m","11 m"],"A soma de frente e profundidade é 35. Subtrair 22 dá 13."],
  ["pooled-units","Um teto de 18 m² exige duas demãos. Um balde cobre 10 m² por demão. Qual menor quantidade integral de baldes?","4",["2","3","5"],"Duas demãos exigem rendimento total de 36 m²; quatro baldes cobrem 40."],
  ["trays","Uma estante mede 3,7×1,8 m. Bandejas de 0,9×0,6 m devem ficar alinhadas em grade. Qual capacidade máxima entre as duas orientações uniformes?","12",["10","9","13"],"Com 0,9 na largura, cabem 4·3=12; na outra orientação cabem 6·2=12."],
  ["material-choice","Uma proteção custa por metro quadrado instalado. Duas soluções cobrem a mesma base, mas uma exige também quatro faces laterais. Com mesma tarifa unitária, em qual condição o custo pode ser igual?","Quando a área lateral efetivamente cobrada for zero.",["Sempre, pois a base é igual.","Quando o volume da solução lateral for maior.","Quando a área da base for calculada em centímetros."],"Com tarifa positiva e igual, acrescentar qualquer área lateral cobrada eleva o preço."],
  ["redesign","Um lote de área 180 m² é retangular. Exige-se frente de pelo menos 20 m e profundidade de pelo menos 10 m. Qual decisão se justifica?","Redimensionar alguma exigência ou escolher lote maior.",["Adotar 20×10, pois ocupa 180 m².","Adotar frente 20 e profundidade 9, sem mudar exigências.","Aumentar só a frente para acomodar a profundidade."],"Os mínimos implicam área de pelo menos 200 m², incompatível com 180 m²."]
 ])
];
