import type {SeedBlock,SeedMaterial} from "./matematica-inicial.ts";
import type {ObjectiveRow} from "./objetivas-proporcao.ts";

export const unitRelationsSource="https://download.inep.gov.br/download/enem/matriz_referencia.pdf";
const skill="ENEM-MT-10";
const reference:SeedBlock={
 kind:"reference",body:"INEP, Matriz de Referência do ENEM, Matemática, habilidade H10. Desenvolvimento original Atlas.",
 url:unitRelationsSource,rights:"LINK_ONLY — referência curricular, sem reprodução de questões.",
};
function lesson(slug:string,title:string,blocks:SeedBlock[]):SeedMaterial{
 return {slug,skill,title,kind:"lesson",blocks:[...blocks,reference]};
}
function exercise(slug:string,title:string,prompt:string,criteria:[string,number][]):SeedMaterial{
 return {slug,skill,title,kind:"open_question",purpose:"independent_reasoning",family:slug,
  blocks:[{kind:"prompt",body:prompt},...criteria.map(([body,points])=>({kind:"rubric",body,points})),reference]};
}

export const unitRelationsContent=[
 lesson("enem-units-dimension","Escolher unidades e converter comprimento, área e capacidade",[
  {kind:"theory",body:"Objetivos: identificar a grandeza medida, escolher unidade compatível e converter medidas sem alterar o objeto representado. Pré-requisitos: operações com decimais e potências inteiras. Uma unidade mede uma grandeza: metro para comprimento, metro quadrado para área e metro cúbico para volume. Para mudar a unidade de um comprimento, aplique o fator linear. Para área, aplique o quadrado do fator; para volume, o cubo. Converter a unidade não é ampliar a figura."},
  {kind:"example",body:"Como 1 m corresponde a 100 cm, um quadrado de 1 m de lado contém 100·100=10 000 cm². Um cubo de 1 m de lado preenche 100³=1 000 000 cm³. Logo, 0,45 m² correspondem a 4500 cm² e 0,45 m³ correspondem a 450 000 cm³, embora o número de partida seja o mesmo."},
  {kind:"theory",body:"Capacidade e volume podem descrever o espaço de um recipiente em unidades diferentes. Um litro é um decímetro cúbico; um mililitro é um centímetro cúbico. Um metro contém 10 decímetros, então 1 m³ corresponde a 1000 dm³ e a 1000 L. Uma massa em quilogramas depende do material, não pode ser convertida em litros sem informação adicional como densidade."},
  {kind:"example",body:"Uma caixa interna mede 40 cm por 25 cm por 18 cm. Seu volume vale 18 000 cm³. Em mililitros o valor continua 18 000; em litros passa a 18 L. Se uma operação exige espaço de reserva de 2 L, a capacidade utilizável é 16 L, apesar de a capacidade geométrica continuar sendo 18 L."},
  {kind:"example",body:"Prática resolvida: 2,4 ha e 30 000 m² expressam área. Como 1 ha = 10 000 m², a primeira área é 24 000 m² e mede 6000 m² a menos que a segunda. A comparação só exige a conversão para a mesma unidade, sem conhecer a forma dos terrenos."}
 ]),
 lesson("enem-units-rates","Converter duração, velocidade e outras taxas",[
  {kind:"theory",body:"Objetivos: transformar taxas com unidades compostas, usar fatores de conversão na orientação correta e reconhecer quando só a unidade não basta. Pré-requisitos: multiplicação e divisão de frações. Para representar a mesma taxa, multiplique por uma equivalência igual a 1 e cancele unidades em posições opostas. Um denominador requer atenção: ao converter km/h para m/s, substitua km por 1000 m e h por 3600 s. Isso dá o fator 1000/3600, ou divisão por 3,6."},
  {kind:"example",body:"Uma bicicleta se move a 6 m/s. Multiplicar por 3600 s/h e por 1 km/1000 m elimina s e m e dá 21,6 km/h. O número cresce porque a unidade composta muda; a bicicleta percorre a mesma distância por unidade de tempo equivalente."},
  {kind:"theory",body:"A hora tem 60 minutos, então a parte decimal da hora representa uma fração de 60, e não a mesma quantidade de minutos indicada após a vírgula. Uma duração de 1,4 h equivale a 1h24min. Uma leitura de 1h40min corresponde a 1+40/60 h. Em taxas de volume por tempo, converta numerador e denominador separadamente para evitar confundir L/min com L/s."},
  {kind:"example",body:"Um escoamento de 18 L/min equivale a 18/60=0,3 L/s, ou 300 mL/s. Para calcular quanto passa em 45 s, use a mesma unidade: 0,3·45=13,5 L. Não combine diretamente 18 L/min com 45 s sem converter."},
  {kind:"example",body:"Prática resolvida: a medição média de um material é 0,8 g/cm³. Como 1000 g = 1 kg e 1000 cm³ = 1 L, mudar as duas unidades produz 0,8 kg/L. Dois litros pesariam 1,6 kg sob a hipótese de densidade uniforme. A taxa permite relacionar grandezas de tipos diferentes."}
 ]),
 exercise("enem-units-open-area","Relacionar área de terreno e peças de revestimento","Uma passagem tem área de 0,54 m². Cada placa tem área de 180 cm². Supondo encaixe sem perda e cobertura integral, determine quantas placas usar. Mostre por que converter m² com o fator 100 produziria uma conta incompatível.",[
  ["Converter 0,54 m² em 5400 cm², justificando 100².",40],
  ["Obter 5400/180=30 placas.",35],
  ["Explicar que o fator 100 converte comprimento, enquanto ambas as dimensões da área precisam ser convertidas.",25]
 ]),
 exercise("enem-units-open-flow","Converter uma vazão em dois sistemas","Uma mangueira libera 2,4 L por minuto. Determine essa vazão em mL/s e estime quanto líquido passa em 2 min e 15 s com vazão constante.",[
  ["Obter 2400 mL por 60 s e 40 mL/s.",40],
  ["Converter 2 min e 15 s para 135 s.",25],
  ["Obter 5400 mL ou 5,4 L e usar unidades coerentes.",35]
 ]),
 exercise("enem-units-open-prices","Comparar preços usando taxa por massa","Um produto A custa R$ 9,60 por 240 g e um produto B custa R$ 18 por 500 g. Compare os preços por quilograma e calcule a diferença para uma compra equivalente a 1 kg, desconsiderando indivisibilidade de pacotes.",[
  ["Converter 240 g para 0,24 kg e obter R$ 40/kg para A.",35],
  ["Converter 500 g para 0,5 kg e obter R$ 36/kg para B.",35],
  ["Comparar nas mesmas unidades e concluir diferença de R$ 4 por quilograma.",30]
 ]),
 exercise("enem-units-open-capacity","Verificar capacidade sem confundir volume e massa","Uma caixa mede internamente 50 × 32 × 20 cm. Dê sua capacidade geométrica em m³ e L. Explique qual informação adicional seria necessária para determinar a massa de um líquido que a preenche.",[
  ["Calcular 32 000 cm³ e converter para 0,032 m³.",35],
  ["Obter 32 L usando 1000 cm³ por litro.",35],
  ["Indicar a densidade do líquido, ou relação equivalente massa/volume, e não atribuir massa sem essa informação.",30]
 ])
] satisfies SeedMaterial[];

type Question=[slug:string,prompt:string,answer:string,distractors:[string,string,string],solution:string];
function pool(purpose:ObjectiveRow["purpose"],questions:Question[]):ObjectiveRow[]{
 const diagnostic=purpose==="diagnostic";
 const bands=diagnostic?[1,2,3] as const:[1,1,2,2,3,3,2,3] as const;
 if(questions.length!==bands.length)throw new Error("ENEM unit relations pool size mismatch");
 return questions.map(([slug,prompt,answer,distractors,solution],index)=>({
  purpose,slug,prompt,answer,distractors,solution,difficulty:bands[index],
  dimension:index>=(diagnostic?2:6)?"transfer":"application"
 }));
}
export const objectiveUnitRelations=[
 ...pool("diagnostic",[
  ["tall-plant","Um caule mede 1,65 m. Qual comprimento equivalente em centímetros?","165 cm",["16,5 cm","1650 cm","0,165 cm"],"Um metro contém cem centímetros. Multiplicar 1,65 por 100 dá 165."],
  ["table-square","Uma área de bancada é de 0,6 m². Quanto isso representa em centímetros quadrados?","6000 cm²",["60 cm²","600 cm²","60 000 cm²"],"Multiplique por 100²=10 000; converter as duas dimensões resulta em 6000 cm²."],
  ["travel-rate","O painel de um trem mostra 54 km/h. Qual velocidade equivalente em m/s?","15 m/s",["5,4 m/s","19,44 m/s","150 m/s"],"Converta o numerador com 1000 m/km e a hora em 3600 s. Assim 54÷3,6=15."]
 ]),
 ...pool("practice",[
  ["small-pipe","A espessura de uma parede é registrada como 28 mm. Qual é a mesma medida em centímetros?","2,8 cm",["0,28 cm","28 cm","280 cm"],"Cada centímetro contém 10 mm. Então 28÷10=2,8."],
  ["cup-ml","Uma garrafa contém 0,82 L. Quanto é esse volume em mL?","820 mL",["82 mL","8,2 mL","8200 mL"],"Multiplique por 1000 mL/L, obtendo 820 mL."],
  ["warehouse-surface","Uma área de 45 000 cm² deve entrar em uma ficha em m². Qual valor inserir?","4,5 m²",["0,45 m²","45 m²","450 m²"],"Como cada m² contém 10 000 cm², divida 45 000 por 10 000."],
  ["cadence-time","Um ciclo dura 0,35 h. Qual é a duração em minutos?","21 min",["3,5 min","15 min","35 min"],"A fração 0,35 de 60 minutos é 21 min."],
  ["field-hectares","A prefeitura mede uma área de 12 500 m². Qual registro em hectares a representa?","1,25 ha",["0,125 ha","12,5 ha","125 ha"],"Um hectare tem 10 000 m²; 12 500/10 000=1,25."],
  ["mixed-rect","Um painel mede 2,5 m por 80 cm. Qual a área em m²?","2 m²",["0,2 m²","20 m²","200 m²"],"Converta 80 cm em 0,8 m antes de multiplicar por 2,5 m."],
  ["volume-choices","Um tanque de 0,42 m³ e outro de 390 L vão ser comparados. Qual é a diferença de capacidade?","30 L",["3 L","39 L","420 L"],"No mesmo sistema, os volumes são 420 L e 390 L. A diferença é de 30 L."],
  ["faster-which","Um veículo vai a 10 m/s e outro a 32 km/h. Qual tem velocidade maior e por quanto, usando km/h?","O primeiro, por 4 km/h.",["O segundo, por 22 km/h.","O primeiro, por 2,8 km/h.","Empate, pois ambos têm velocidades expressas como taxas."],"Converta 10 m/s em 36 km/h. A diferença é 36−32=4 km/h."]
 ]),
 ...pool("module_check",[
  ["roll-paper","Um rolo tem 240 cm de comprimento. Quantos metros ele contém?","2,4 m",["0,24 m","24 m","2400 m"],"Divida por 100 cm/m para expressar o mesmo comprimento em metros."],
  ["chalk-box","Uma medida de 3,6 kg de giz será anotada em gramas. Qual a anotação?","3600 g",["36 g","360 g","36 000 g"],"Cada quilograma tem 1000 gramas, portanto o produto é 3600 g."],
  ["litre-cube","Uma peça submersa desloca 1250 cm³ de água. Qual volume em litros corresponde ao deslocamento?","1,25 L",["0,125 L","12,5 L","125 L"],"O volume de 1000 cm³ equivale a 1 L. Dividir 1250 por 1000 dá 1,25."],
  ["observation-time","Um registro durou 1h45min. Qual é a duração em horas decimais?","1,75 h",["1,45 h","1,5 h","1,8 h"],"Os 45 min são 45/60=0,75 h. Some 1 h."],
  ["printing-rate","Uma impressora está configurada para fazer 0,5 página por segundo. Quantas páginas por minuto representa essa taxa?","30",["0,03","3","120"],"Em um minuto há 60 segundos. Multiplicar 0,5 por 60 dá 30 páginas/min."],
  ["from-height","Um fabricante mostra 1,6 m³ de espaço. Para comparar com caixas de 80 L, que medida em litros deve usar?","1600 L",["16 L","160 L","16 000 L"],"Um m³ tem 1000 L. O espaço corresponde a 1,6·1000=1600 L."],
  ["density-bottle","Uma amostra homogênea tem densidade 1,2 g/cm³. Qual expressão em kg/L mantém a mesma densidade?","1,2 kg/L",["0,0012 kg/L","12 kg/L","1200 kg/L"],"Converter g para kg e cm³ para L divide numerador e denominador por 1000. O valor numérico permanece 1,2."],
  ["conversion-check","Um colega anota 0,09 m² como 9 cm². Qual verificação corrige a conversão?","Uma área quadrada com lado 30 cm mede 900 cm² e equivale a 0,09 m².",["Multiplicar 0,09 por 100 já converte área porque centímetros são menores.","Dividir 9 por 1000 mostra que os valores são equivalentes.","Um quadrado de 9 cm de lado tem exatamente 9 cm²."],"Um quadrado de lado 0,3 m tem área 0,09 m². O mesmo lado é 30 cm, cuja área quadrada vale 900 cm²."]
 ]),
 ...pool("proficiency",[
  ["cloth-width","Uma faixa mede 1,42 m. Qual largura equivalente em milímetros?","1420 mm",["14,2 mm","142 mm","14 200 mm"],"Para passar de metros a milímetros, multiplique por mil."],
  ["rain-container","Um recipiente contém 6750 mL. Qual a expressão em litros?","6,75 L",["0,675 L","67,5 L","675 L"],"Como 1000 mL valem 1 L, 6750÷1000=6,75 L."],
  ["track-session","Uma aula de 2,05 h foi agendada em horas decimais. Qual duração em horas e minutos é equivalente?","2h03min",["2h05min","2h15min","2h30min"],"A parte decimal é 0,05 de 60 min, que vale 3 min."],
  ["map-area-mixed","Um espaço possui área total 8 m². Um tapete ocupa 2500 cm². Quantos metros quadrados ficam fora do tapete, assumindo-o dentro da área?","7,75 m²",["5,5 m²","7,5 m²","8,25 m²"],"Converter 2500 cm² resulta em 0,25 m². Subtraindo de 8 m² sobram 7,75 m²."],
  ["movement-interval","Um ciclista percorre 1800 m a velocidade constante de 6 m/s. Quanto tempo leva em minutos?","5 min",["3 min","6 min","30 min"],"Dividir 1800 m por 6 m/s dá 300 s; em minutos, 300÷60=5."],
  ["vat-litre","Três recipientes iguais têm capacidade total de 0,084 m³. Qual a capacidade de cada um em litros?","28 L",["2,8 L","8,4 L","280 L"],"O volume coletivo é 84 L e a divisão em três dá 28 L por recipiente."],
  ["rate-denominator","Uma torneira entrega 450 mL/s. Qual vazão equivalente em L/min?","27 L/min",["0,45 L/min","7,5 L/min","270 L/min"],"São 0,45 L a cada segundo; em 60 s o volume é 0,45·60=27 L."],
  ["parcel-same-dim","Uma equipe compara 0,018 km² a 1,5 ha. Qual relação é correta?","A primeira área é maior por 0,3 ha.",["A primeira área é menor por 0,3 ha.","As áreas são iguais.","A primeira área é maior por 16,5 ha."],"Um km² vale 100 ha, logo 0,018 km² corresponde a 1,8 ha. A diferença é 1,8−1,5=0,3 ha."]
 ]),
 ...pool("retention",[
  ["long-cord","Um cabo é especificado como 2,9 km. Qual é a distância em metros?","2900 m",["29 m","290 m","29 000 m"],"Um quilômetro representa 1000 m. O produto é 2900 m."],
  ["shop-weight","Uma peça tem massa de 850 g. Qual é o valor em kg?","0,85 kg",["0,085 kg","8,5 kg","85 kg"],"Divida a quantidade de gramas por 1000 para expressá-la em quilogramas."],
  ["quarter-shift","Uma sessão dura 0,75 h. Quantos minutos isso representa?","45 min",["25 min","30 min","75 min"],"Multiplique a fração de hora pelos 60 minutos inteiros: 0,75·60=45."],
  ["small-square","Uma peça cobre 350 mm². Qual é sua área em cm²?","3,5 cm²",["0,35 cm²","35 cm²","3500 cm²"],"Cada cm² vale 10²=100 mm². A divisão 350/100 resulta em 3,5 cm²."],
  ["mixer-comparison","Uma máquina opera 96 ciclos em 4 min. Qual é a taxa média em ciclos por segundo?","0,4",["0,24","4","24"],"Quatro minutos são 240 segundos. A taxa é 96/240=0,4 ciclo/s."],
  ["cubic-ml","O volume de uma câmara é 0,0009 m³. Quantos mililitros são isso?","900 mL",["0,9 mL","9 mL","90 mL"],"Um m³ equivale a um milhão de cm³ e, portanto, de mL. Multiplicar 0,0009 por 1 000 000 dá 900."],
  ["price-check","Um saco de sementes custa R$ 14 por 700 g. Qual é a taxa equivalente em reais por quilograma?","R$ 20/kg",["R$ 9,80/kg","R$ 14,70/kg","R$ 98/kg"],"Como o saco tem 0,7 kg, divida R$ 14 por 0,7 kg para obter R$ 20/kg."],
  ["compare-density","Uma tabela informa massas de diferentes líquidos, todos com volume de 0,5 L. Qual unidade é apropriada para o quociente massa em kg por volume em litros?","kg/L",["kg·L","L/kg","kg²/L"],"O quociente tem a unidade do numerador, kg, dividida pela do denominador, L."]
 ])
];
