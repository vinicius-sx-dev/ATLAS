import type {SeedMaterial,SeedBlock} from "./matematica-inicial.ts";
const skill="CPNU8-MT-02";
const ref:SeedBlock={kind:"reference",body:"CPNU Bloco 8 — edital histórico de 2024, Anexo IV, Matemática, item 2, p. 43 na versão de 01/10/2024. Conferir retificações completas antes da publicação; exemplos e questões Atlas não são provas oficiais.",url:"https://www.gov.br/gestao/pt-br/concursonacional/editais/edital_bloco8_versaoretificada01out2024.pdf#page=43",rights:"LINK_ONLY — referência ao programa, não reprodução de prova."};
const b=(kind:string,body:string):SeedBlock=>({kind,body});
const lesson=(slug:string,title:string,blocks:SeedBlock[]):SeedMaterial=>({slug,skill,title,kind:"lesson",blocks:[...blocks,ref]});
const open=(slug:string,title:string,prompt:string,criteria:[string,number][]):SeedMaterial=>({slug,skill,title,kind:"open_question",purpose:"independent_reasoning",family:slug,level:"civil_service",levelReason:"Resolução de unidades e grandezas previstas no edital histórico CPNU 2024 Bloco 8, Matemática item 2.",blocks:[b("prompt",prompt),...criteria.map(([body,points])=>({kind:"rubric",body,points})),ref]});
export const cpnuMeasuresContent:SeedMaterial[]=[
lesson("cpnu-medida-dimensional","Comprimento, área, volume e conversão dimensional",[
 b("theory","Objetivos: distinguir grandeza de unidade, converter medidas lineares, quadradas e cúbicas, verificar a coerência de cálculos, usar escala de planta e capacidade de recipientes. Pré-requisitos: operações com números decimais, potências e divisão. Grandeza é aquilo que medimos; unidade é o padrão de comparação. Uma medida de 2 m representa o mesmo comprimento que 200 cm, embora os números sejam diferentes."),
 b("theory","Use fatores de conversão escritos como quocientes de medidas equivalentes. Para converter 3,4 m em centímetros, multiplique por (100 cm)/(1 m). Cancelar a unidade m mostra qual unidade sobra: 340 cm. Em sentido inverso use (1 m)/(100 cm). O fator é uma razão igual a um quando as unidades são consideradas. Não é uma regra de mover vírgulas sem pensar."),
 b("example","Comprimento de um percurso composto por 1,6 km e 350 m: 1,6 km=1600 m; somar 350 m resulta 1950 m=1,95 km. Comparar 1,6 com 350 antes de uniformizar unidades é inválido. Para um mapa de escala 1:5000, 2,4 cm representam 12000 cm ou 120 m; a escala sempre compara comprimentos escritos na mesma unidade."),
 b("theory","Área mede uma extensão bidimensional. Um quadrado de lado 1 m possui 100 cm por 100 cm, logo 1 m²=10000 cm². Para volumes, 1 m³=1000000 cm³, pois há três dimensões. Em hectares, 1 ha=10000 m²; 1 km²=100 ha. Converter área ou volume pelo fator linear gera erro sistemático. Dimensão física não depende da forma específica do objeto."),
 b("example","Um depósito quadrado tem 6 m de lado e a planta em escala 1:100 mostra lado 6 cm. A planta ocupa 36 cm² e a área real é 36 m². O fator entre as áreas em uma unidade comum é 100². Um revestimento de 30 cm por 20 cm ocupa 600 cm² ou 0,06 m²; cobrir 36 m² sem perdas exige 600 peças, se o arranjo for viável."),
 b("theory","Capacidade e volume: 1 L=1 dm³; 1 mL=1 cm³. Assim 1 m³=1000 L. Uma garrafa com volume interno 1,5 L não tem necessariamente massa de 1,5 kg: a conversão massa/volume exige densidade e depende da substância. Esse é um contraexemplo a tratar todas as unidades com prefixos semelhantes como equivalentes."),
 b("example","Um recipiente interno de 45 cm×20 cm×30 cm tem volume 27000 cm³=27 L. Se está preenchido até 80% da altura e possui seção constante, contém 21,6 L. Não use dimensões externas sem descontar paredes; não assuma proporcionalidade da capacidade à altura para um recipiente de seção variável."),
 b("example","Prática comentada: um terreno de 0,27 ha corresponde a 2700 m². Se duas áreas somam 900 m² e 0,12 ha, o total é 2100 m². Se uma caixa ocupa 0,09 m³, sua capacidade geométrica é 90 L. Síntese: identificar dimensão, escolher unidade comum, elevar corretamente o fator e conferir ordem de grandeza.")
]),
lesson("cpnu-massa-tempo","Massa, tempo e operações com unidades compostas",[
 b("theory","Objetivos: operar com gramas, quilogramas e toneladas, interpretar horas decimais e sexagesimais, estimar quantidades e resolver problemas de estoque e jornadas. Pré-requisitos: frações, decimais e unidades de medida. Massa é medida por unidades como kg; peso físico é força, mas expressões cotidianas como peso da embalagem geralmente informam massa em kg. Não converter massa em volume sem densidade."),
 b("theory","Relações exatas: 1 t=1000 kg; 1 kg=1000 g; 1 g=1000 mg. Uma tonelada não tem cem quilogramas. Para estoque, converter primeiro e depois somar ou subtrair. Massa bruta inclui embalagem; massa líquida é conteúdo; tara é a diferença. Verificar se uma comparação usa a mesma grandeza."),
 b("example","Um carregamento pesa 1,48 t na entrada. Retiram-se 175 kg de embalagem. A massa líquida é 1480−175=1305 kg ou 1,305 t. Se forem feitas 13 porções de 100 kg, restam 5 kg. Se o objetivo é determinar o número mínimo de contêineres de 100 kg, arredondar 13,05 para cima: 14 contêineres."),
 b("theory","Tempo: 1 h=60 min e 1 min=60 s. Portanto 1 h=3600 s. A relação não é decimal: 2,4 h significa 2 h e 0,4×60=24 min, não 2 h 40 min. Para converter h:min:s a horas decimais, some h+min/60+s/3600. Para calcular diferença entre horários, escolha uma origem comum e conte a mudança de data."),
 b("example","Um plantão das 22h25 às 01h10 do dia seguinte dura 95 minutos até meia-noite mais 70 depois, total 165 min=2 h 45 min=2,75 h. Uma pausa não remunerada de 20 min deixa 145 min efetivos. Considere horários civis na mesma escala e sem mudança de fuso ou horário de verão, salvo se o enunciado informar outra condição."),
 b("theory","Grandezas compostas: uma taxa de 90 kg/h significa 1,5 kg/min. Para trocar a unidade no denominador por uma menor, o valor numérico da taxa diminui. A multiplicação taxa×tempo cancela a unidade temporal e produz massa. Analogamente, km/h para m/s envolve fatores de comprimento e tempo simultaneamente. Não somar taxa com quantidade acumulada."),
 b("example","Uma linha embala 180 pacotes por hora, uniformemente, durante 50 min. A taxa é 3 pacotes/min; total de 150 pacotes. Outra linha usa 12 g por pacote. A massa empregada é 1800 g=1,8 kg. Uma estimativa rápida permite detectar uma resposta 1000 vezes maior."),
 b("example","Prática comentada: 0,85 kg+250 g=1100 g. Duração de 4 h 30 min=4,5 h. Uma tarefa de 80 minutos e outra de 1,25 h duram 80 e 75 min, diferença de 5 min. Síntese: escrever unidades, converter com fatores exatos, decidir arredondamento pelo contexto e distinguir quantidade, capacidade, massa e taxa.")
]),
open("cpnu-medidas-revestimento","Piso, revestimento e reserva","Uma sala retangular mede 5,4 m por 3,6 m. O piso será coberto por placas de 30 cm por 20 cm em uma orientação que permite encaixe sem recortes. Calcule a área, a quantidade de placas e a compra mínima se forem desejadas 8% de placas adicionais, arredondando para cima.",[
 ["Área 5,4×3,6=19,44 m² e conversão de lados da placa a 0,30 e 0,20 m.",25],
 ["Área da placa 0,06 m²; 19,44/0,06=324, ou contagem 18×18 na orientação indicada.",35],
 ["Reserva 324×0,08=25,92, arredondada para 26 placas.",25],
 ["Total mínimo 350, com unidades e justificativa de arredondamento.",15]
]),
open("cpnu-medidas-pesagem","Conciliação de massa bruta e líquida","Uma carga de 2,4 t inclui 18 recipientes vazios de 7,5 kg cada. Calcule a massa líquida total em kg e em t. Em seguida determine quantos lotes completos de 80 kg podem ser formados e o restante.",[
 ["Converte 2,4 t=2400 kg.",20],
 ["Tara total 18×7,5=135 kg.",25],
 ["Massa líquida 2265 kg=2,265 t.",25],
 ["Divisão inteira 2265=28×80+25; 28 lotes e 25 kg restantes.",30]
]),
open("cpnu-medidas-turnos","Registro de jornada cruzando datas","Um turno começa às 21h38 e termina às 02h17 do dia seguinte, com duas pausas de 18 min e 27 min. Encontre a duração efetiva em h:min, minutos e horas decimais. Se o relatório exige arredondar horas decimais para duas casas, explique o arredondamento.",[
 ["De 21h38 a 00h00 são 142 min, depois 137 min, total 279 min.",30],
 ["Pausas somam 45 min; duração efetiva 234 min.",25],
 ["234 min=3 h 54 min=3,9 h.",30],
 ["Relatório 3,90 h, exato a duas casas; distingue 3,54 h de 3 h 54 min.",15]
]),
open("cpnu-medidas-cubagem","Cubagem de um reservatório","Um reservatório de dimensões internas 1,2 m × 75 cm × 50 cm contém água a 70% da capacidade. Determine volume total em litros, volume contido e quantidade de recipientes completos de 18 L que podem ser abastecidos, com sobra.",[
 ["Converte comprimentos para 1,2 m, 0,75 m e 0,50 m; volume 0,45 m³.",30],
 ["Converte 0,45 m³ em 450 L.",20],
 ["Calcula conteúdo 315 L.",20],
 ["315=17×18+9; 17 recipientes completos e 9 L de sobra.",30]
])
];
