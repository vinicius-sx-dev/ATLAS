import type {SeedBlock,SeedMaterial} from "./matematica-inicial.ts";
import type {ObjectiveRow} from "./objetivas-proporcao.ts";

export const scaleRepresentationSource="https://download.inep.gov.br/download/enem/matriz_referencia.pdf";
const skill="ENEM-MT-11";
const reference:SeedBlock={
 kind:"reference",body:"INEP, Matriz de Referência do ENEM, Matemática, habilidade H11. Desenvolvimento original Atlas.",
 url:scaleRepresentationSource,rights:"LINK_ONLY — referência curricular, sem reprodução de questões.",
};
function lesson(slug:string,title:string,blocks:SeedBlock[]):SeedMaterial{
 return {slug,skill,title,kind:"lesson",blocks:[...blocks,reference]};
}
function exercise(slug:string,title:string,prompt:string,criteria:[string,number][]):SeedMaterial{
 return {slug,skill,title,kind:"open_question",purpose:"independent_reasoning",family:slug,
  blocks:[{kind:"prompt",body:prompt},...criteria.map(([body,points])=>({kind:"rubric",body,points})),reference]};
}

export const scaleRepresentationContent=[
 lesson("enem-scales-map","Interpretar escalas numéricas, gráficas e plantas",[
  {kind:"theory",body:"Objetivos: resolver problemas de distância a partir de escala, determinar escala de desenho e converter a leitura para unidade adequada. Pré-requisitos: razões, decimais e unidades de comprimento. Uma escala 1:n informa que uma unidade no desenho corresponde a n unidades iguais na realidade. Medida real dividida pela medida gráfica, ambas na mesma unidade, dá n. Uma escala gráfica representa essa equivalência com uma barra graduada."},
  {kind:"example",body:"Uma planta tem escala 1:250. A distância de 3,2 cm no papel representa 3,2·250=800 cm, ou 8 m. Um corredor de 12,5 m mede 1250/250=5 cm nessa planta. O fator tem sinal e unidades coerentes: multiplicar pelo denominador vai do papel ao real; dividir vai do real ao papel."},
  {kind:"theory",body:"Na comparação de mapas, a mesma feição aparece maior no que tem denominador menor. Se um mapa já impresso é redimensionado, sua escala numérica precisa ser atualizada quando não acompanha a mudança. Uma barra gráfica redimensionada junto com a imagem mantém a relação entre seus comprimentos e a distância real indicada, desde que a ampliação seja uniforme. Em deformações diferentes por eixo, uma única escala pode deixar de representar todo o desenho."},
  {kind:"example",body:"Em um mapa 1:20 000, uma barra de 5 cm representa 1 km. A cópia é reduzida a 80% do tamanho linear. A barra passa a medir 4 cm e continua a representar 1 km. Um centímetro da cópia indica 250 m, então a escala numérica passa a ser 1:25 000."},
  {kind:"example",body:"Prática resolvida: uma trilha desenhada a 1:10 000 tem 2,7 cm no primeiro trecho e 4,1 cm no segundo. O comprimento do percurso representado é (2,7+4,1)·10 000=68 000 cm, ou 680 m. Se a distância em linha reta entre extremos for menor, isso não invalida o comprimento em dois trechos."}
 ]),
 lesson("enem-scales-similar","Distinguir escala linear, área e volume em modelos",[
  {kind:"theory",body:"Objetivos: reconhecer quando usar o fator de escala ao quadrado ou ao cubo, interpretar modelos em tamanho reduzido e calcular medidas a partir de vistas em escalas diferentes. Pré-requisitos: semelhança, perímetro, área e volume. Para figuras semelhantes, cada par de comprimentos correspondentes varia pelo mesmo fator. Áreas variam pelo quadrado e volumes pelo cubo. Essa lei vale para cópias geométricas fiéis, não para objetos com alterações diferentes em cada dimensão."},
  {kind:"example",body:"Em uma planta 1:50, uma sala tem 20 cm² de área gráfica. A área real é 20·50²=50 000 cm² ou 5 m². A operação 20·50 trataria equivocadamente uma área como comprimento. Para saber a diagonal de um desenho semelhante, o fator linear 50 continua adequado."},
  {kind:"theory",body:"Um modelo 1:10 tem um décimo de cada comprimento real. Sua área é 1/100 e seu volume é 1/1000 da peça correspondente. Numa representação em vistas distintas, observe se a legenda de escala se aplica a toda a página ou se cada vista tem sua própria escala. Se um projeto traz desenho ampliado 4:1, a medida real é um quarto da medida desenhada."},
  {kind:"example",body:"Um detalhe de engrenagem é desenhado em 5:1 e mostra um furo de 20 mm de diâmetro. O furo real tem 4 mm. Uma área de 25 mm² nessa mesma vista corresponde a 1 mm² na peça, pois o fator de ampliação de área é 5²."},
  {kind:"example",body:"Prática resolvida: uma maquete de geometria semelhante em 1:25 ocupa 64 cm³ na escala do modelo. O volume da parte real é 64·25³=1 000 000 cm³, ou 1 m³. Aplicar 25 apenas uma vez daria 1600 cm³ e não preservaria as três dimensões."}
 ]),
 exercise("enem-scales-open-resize","Atualizar a escala após impressão reduzida","Uma planta em 1:750 é impressa a 60% do tamanho linear original. Determine a nova escala. Na cópia, um caminho mede 7,2 cm. Calcule o comprimento real.",[
  ["Reconhecer que cada comprimento da cópia é 0,6 do anterior, mantendo a mesma distância real.",30],
  ["Obter nova escala 1:(750/0,6)=1:1250.",35],
  ["Calcular 7,2·1250=9000 cm, ou 90 m.",35]
 ]),
 exercise("enem-scales-open-two-maps","Comparar representações em dois mapas","No mapa A, em escala 1:40 000, um trecho retilíneo mede 5 cm. No mapa B, o mesmo trecho mede 8 cm. Determine a distância real e a escala do mapa B, explicando por que o denominador é menor.",[
  ["Calcular 5·40 000=200 000 cm, ou 2 km de comprimento real.",35],
  ["Determinar 200 000/8=25 000, dando escala 1:25 000.",40],
  ["Explicar que o maior comprimento gráfico representa a mesma distância real, logo o fator papel → real diminui.",25]
 ]),
 exercise("enem-scales-open-area-plan","Dimensionar área e contorno em uma planta","Uma planta 1:80 mostra uma sala retangular de 6 cm por 3,5 cm. Determine as dimensões reais, o perímetro real e a área real em unidades do SI.",[
  ["Converter os lados para 4,8 m e 2,8 m.",35],
  ["Obter perímetro 15,2 m.",30],
  ["Obter área 13,44 m², por lados reais ou escala de área combinada com a conversão de unidade.",35]
 ]),
 exercise("enem-scales-open-bars","Usar a barra gráfica depois de redimensionar o mapa","Uma barra identifica 600 m e mede 3 cm numa impressão. Uma rua mede 7,5 cm nessa mesma impressão. Calcule o comprimento real da rua. Explique como sua medida gráfica mudaria se a impressão inteira fosse ampliada uniformemente em 20%, e por que a distância real não muda.",[
  ["Usar a razão 7,5/3 para obter 1500 m.",40],
  ["Aumentar a barra para 3,6 cm e a rua para 9 cm.",35],
  ["Mostrar que 9/3,6=7,5/3, mantendo a distância real.",25]
 ])
] satisfies SeedMaterial[];

type Question=[slug:string,prompt:string,answer:string,distractors:[string,string,string],solution:string];
function pool(purpose:ObjectiveRow["purpose"],questions:Question[]):ObjectiveRow[]{
 const diagnostic=purpose==="diagnostic";
 const bands=diagnostic?[1,2,3] as const:[1,1,2,2,3,3,2,3] as const;
 if(questions.length!==bands.length)throw new Error("ENEM scale representation pool size mismatch");
 return questions.map(([slug,prompt,answer,distractors,solution],index)=>({
  purpose,slug,prompt,answer,distractors,solution,difficulty:bands[index],
  dimension:index>=(diagnostic?2:6)?"transfer":"application"
 }));
}
export const objectiveScaleRepresentation=[
 ...pool("diagnostic",[
  ["plan-wall","Uma parede mede 4 cm numa planta 1:100. Qual seu comprimento real?","4 m",["0,4 m","40 m","400 m"],"Multiplique por 100 para obter 400 cm, que corresponde a 4 m."],
  ["bar-map-scale","Uma barra de 2 cm no mapa representa 500 m. Qual a escala numérica?","1:25 000",["1:250","1:2500","1:50 000"],"500 m equivalem a 50 000 cm. A divisão por 2 dá o denominador 25 000."],
  ["area-factor","Uma maquete 1:12 tem uma face de área 8 cm². Qual a área correspondente no objeto real, em cm²?","1152 cm²",["96 cm²","192 cm²","13 824 cm²"],"A área varia pelo quadrado do fator 12. Então 8·144=1152 cm²."]
 ]),
 ...pool("practice",[
  ["first-drawing","Uma porta de 2 m de altura será desenhada em escala 1:50. Qual altura usar no papel?","4 cm",["1 cm","10 cm","100 cm"],"Dois metros são 200 cm. Divida 200 por 50 para obter 4 cm."],
  ["bridge-segment","Em 1:500, um trecho de ponte mede 1,8 cm. Qual distância representa?","9 m",["0,9 m","90 m","900 m"],"1,8·500=900 cm, que são 9 m."],
  ["device-enlarged","Um detalhe eletrônico foi desenhado em escala 3:1. Seu pino aparece com largura de 12 mm. Qual largura real?","4 mm",["3 mm","9 mm","36 mm"],"Em 3:1, o desenho mede três vezes o real. A largura é 12/3=4 mm."],
  ["path-two","Um mapa 1:2500 mostra um trajeto composto de trechos de 3 cm e 5 cm. Qual o comprimento total real?","200 m",["20 m","125 m","2000 m"],"Some 8 cm de traçado e multiplique por 2500: são 20 000 cm, ou 200 m."],
  ["density-copy","Um mapa 1:80 000 é ampliado para 200% de suas dimensões lineares. Qual a nova escala numérica?","1:40 000",["1:20 000","1:80 000","1:160 000"],"O dobro do comprimento na cópia representa a mesma distância; o denominador reduz à metade."],
  ["map-two-variants","Em duas plantas, a mesma quadra mede 9 cm em A e 3 cm em B. Se B está em 1:1200, qual escala de A?","1:400",["1:300","1:900","1:3600"],"O comprimento real vale 3·1200=3600 cm. Em A, 3600/9=400 é o denominador."],
  ["wrong-area-mult","Um estudante mede 12 cm² de uma região numa planta 1:200 e anota 2400 cm² no espaço real. Qual correção deve fazer?","Usar 12·200² cm².",["Dividir 12 por 200.","Usar 12·200³ cm².","Manter 2400 cm² porque a planta é uma redução."],"A área se forma pelo produto de duas dimensões lineares multiplicadas por 200, portanto o fator é 200²."],
  ["physical-bar","Uma barra mede 4,5 cm e representa 900 m. Uma trilha no mesmo mapa mede 6 cm. Qual a distância real?","1200 m",["600 m","1000 m","1350 m"],"Cada centímetro representa 900/4,5=200 m. Os 6 cm correspondem a 1200 m."]
 ]),
 ...pool("module_check",[
  ["real-ten-centimeters","Uma maquete 1:20 exibe uma coluna de 10 cm. Qual a altura real?","2 m",["0,5 m","20 m","200 m"],"O valor real é 10·20=200 cm, ou 2 m."],
  ["street-denominator","Um segmento de 5 cm num mapa representa 2,5 km. Qual é sua escala numérica?","1:50 000",["1:5000","1:25 000","1:125 000"],"Converta 2,5 km para 250 000 cm e divida pelo comprimento gráfico 5."],
  ["equal-real","Num desenho 1:25, uma mesa aparece com comprimento de 7,2 cm. Uma mesa de 1,7 m seria maior ou menor que ela na realidade?","Menor por 0,1 m.",["Maior por 0,1 m.","Menor por 0,8 m.","Igual, porque ambas estão na mesma planta."],"A primeira mesa mede 7,2·25=180 cm, ou 1,8 m. A outra mede 1,7 m."],
  ["extent-window","Uma janela real de 2,1 m será representada com 7 cm no papel. Qual escala foi usada?","1:30",["1:3","1:20","1:300"],"Converta o real para 210 cm e faça 210/7=30."],
  ["growth-stage","Um modelo em escala 1:15 foi refeito em escala 1:10. Uma haste media 8 cm no primeiro modelo. Quanto mede no novo?","12 cm",["5,33 cm","8 cm","18 cm"],"A haste real mede 120 cm. Dividindo por 10, o novo modelo apresenta 12 cm."],
  ["volume-machine","Uma maquete 1:8 tem volume de 6 cm³. Qual o volume do sólido semelhante real?","3072 cm³",["48 cm³","384 cm³","6144 cm³"],"A escala de volume é 8³=512. Multiplique o volume do modelo por 512."],
  ["map-accuracy","Uma impressora estica o mapa no eixo horizontal e não altera o vertical. Uma única escala linear pode representar com exatidão qualquer segmento da cópia?","Não, pois direções diferentes passam a ter fatores de transformação diferentes.",["Sim, se a área externa permanecer retangular.","Sim, pois basta usar o fator do eixo horizontal em todo segmento.","Não, pois nem os segmentos verticais mantêm a escala original."],"Esticar apenas um eixo altera a proporção horizontal, mas preserva a vertical. Uma única escala não reproduz ambas."],
  ["tape-actual","Em uma planta 1:125, o contorno de uma área ocupa perímetro de 32 cm. Quantos metros de fita são necessários para o contorno real, sem sobra?","40 m",["4 m","25 m","400 m"],"Perímetro é medida linear, então 32·125=4000 cm=40 m."]
 ]),
 ...pool("proficiency",[
  ["model-size","Uma sala de 4,8 m de largura deve aparecer numa planta 1:60. Qual largura desenhar?","8 cm",["0,8 cm","28,8 cm","80 cm"],"Use 480 cm de largura real e divida por 60."],
  ["area-simple-square","Um quadrado de 2,2 cm de lado em planta 1:100 representa qual lado e área reais?","2,2 m e 4,84 m².",["2,2 m e 2,2 m².","0,22 m e 4,84 m².","22 m e 48,4 m²."],"O lado real equivale a 220 cm ou 2,2 m. A área é (2,2)²=4,84 m²."],
  ["scale-interpret","No mapa 1:75 000, qual distância real corresponde a 2 cm?","1,5 km",["0,15 km","7,5 km","15 km"],"Multiplique para obter 150 000 cm. Como 1 km contém 100 000 cm, são 1,5 km."],
  ["bar-interpret-river","Uma carta usa barra de 3 cm para 1200 m. Um trecho retilíneo do rio mede 9 cm na carta. Qual extensão real representa?","3,6 km",["0,4 km","1,2 km","7,2 km"],"A medida é três vezes a da barra, dando 3600 m ou 3,6 km."],
  ["large-cutout","Uma placa triangular original tem área de 120 cm². Seu desenho técnico tem escala linear 2:1. Qual área ocupa no desenho?","480 cm²",["60 cm²","240 cm²","960 cm²"],"O fator linear é 2, então a área é multiplicada pelo fator 4. Multiplicando 120 por 4 dá 480 cm²."],
  ["reduced-copy-65","Uma planta 1:195 passa por redução linear a 65%. Qual escala fica correta para a cópia?","1:300",["1:126,75","1:195","1:260"],"A distância gráfica diminui por 0,65, mantendo a distância real. O novo denominador é 195/0,65=300."],
  ["compared-routes","Duas escalas retratam percursos em locais diferentes. A tem 6 cm em 1:12 000; B tem 4 cm em 1:20 000. Qual é maior, com que diferença?","B por 80 m.",["A por 80 m.","B por 8 m.","Empate em 760 m."],"A representa 72 000 cm (720 m) e B representa 80 000 cm (800 m). A diferença é 80 m."],
  ["graphic-preservation","Uma barra gráfica vale 1 km. Ao ampliar mapa e barra juntos uniformemente, qual elemento continua interpretável sem reescrever o valor impresso?","A barra, pois o aumento das medidas do mapa e da própria barra é proporcional.",["A escala numérica copiada, pois seu denominador independe do tamanho gráfico.","O valor em centímetros de qualquer rua no papel, porque permanece igual.","A escala numérica e os comprimentos gráficos, pois ambos são invariantes."],"A barra e o trecho têm os comprimentos multiplicados pelo mesmo fator. A razão entre eles se preserva, ao contrário da escala numérica antiga."]
 ]),
 ...pool("retention",[
  ["garden-plan","Em 1:250, uma faixa de 2,4 cm na planta representa qual medida real?","6 m",["0,6 m","24 m","60 m"],"A distância real é 2,4·250=600 cm, ou 6 m."],
  ["road-scale-photo","Uma estrada de 900 m mede 6 cm na planta. Qual é a escala?","1:15 000",["1:1500","1:5400","1:90 000"],"Use 900 m=90 000 cm. Dividir por 6 resulta em 15 000."],
  ["larger-on-paper","O mesmo bairro aparece em mapas 1:5000 e 1:15 000. Onde suas ruas aparecem maiores no papel?","Em 1:5000.",["Em 1:15 000.","Em ambos igualmente.","Depende apenas do norte indicado."],"Dividir uma distância real por denominador menor produz comprimento gráfico maior."],
  ["objects-7","Uma peça de largura 35 mm é desenhada com 14 mm de largura. Qual razão desenho:real, na forma reduzida?","2:5",["1:5","5:2","7:5"],"A razão entre medidas na mesma unidade é 14:35. Dividir os dois termos por 7 dá 2:5."],
  ["proportion-square-times","Uma imagem é reduzida a 50% no comprimento e na altura. Que parte da área original ela ocupa?","1/4",["1/2","1/8","3/4"],"A redução se aplica a duas direções. O fator de área é (1/2)²=1/4."],
  ["maquette-block","Uma maquete 1:20 corresponde a uma peça cujo volume real é 4 m³. Qual o volume da maquete em cm³?","500 cm³",["50 cm³","200 cm³","2000 cm³"],"Quatro m³ são 4 000 000 cm³. Divida por 20³=8000 e obtenha 500 cm³."],
  ["length-uncalibrated","Uma planta impressa foi ampliada por fator desconhecido e conserva impressa a escala numérica anterior. Para recuperar a escala real a partir da cópia, que dado basta?","Um segmento medido na cópia e seu comprimento real correspondente.",["A cor original do papel.","A quantidade de paredes desenhadas.","Somente o número de folhas usadas na impressão."],"A relação entre as duas medidas correspondentes na mesma unidade determina a escala da cópia."],
  ["area-illustration","Uma vista técnica ampliada 4:1 mostra um desenho de área 160 mm². Qual a área da superfície real representada?","10 mm²",["20 mm²","40 mm²","640 mm²"],"Na ampliação, a área desenhada é dezesseis vezes a real. Então 160/16=10 mm²."]
 ])
];
