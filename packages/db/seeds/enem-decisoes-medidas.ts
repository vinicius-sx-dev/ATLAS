import type {SeedBlock,SeedMaterial} from "./matematica-inicial.ts";
import type {ObjectiveRow} from "./objetivas-proporcao.ts";

export const measureDecisionSource="https://download.inep.gov.br/download/enem/matriz_referencia.pdf";
const skill="ENEM-MT-14";
const reference:SeedBlock={
 kind:"reference",body:"INEP, Matriz de Referência do ENEM, Matemática, habilidade H14. Desenvolvimento original Atlas.",
 url:measureDecisionSource,rights:"LINK_ONLY — referência curricular, sem reprodução de questões.",
};
function lesson(slug:string,title:string,blocks:SeedBlock[]):SeedMaterial{
 return {slug,skill,title,kind:"lesson",blocks:[...blocks,reference]};
}
function exercise(slug:string,title:string,prompt:string,criteria:[string,number][]):SeedMaterial{
 return {slug,skill,title,kind:"open_question",purpose:"independent_reasoning",family:slug,
  blocks:[{kind:"prompt",body:prompt},...criteria.map(([body,points])=>({kind:"rubric",body,points})),reference]};
}

export const measureDecisionContent=[
 lesson("enem-measuredec-feasible","Escolher um projeto que respeite as restrições de medidas",[
  {kind:"theory",body:"Objetivos: comparar propostas geométricas mediante restrições, ordenar critérios e fundamentar a escolha usando medidas coerentes. Pré-requisitos: unidades de comprimento, área e volume, e leitura de tabelas. Comece pelas condições obrigatórias: capacidade mínima, dimensões máximas, percurso acessível, reserva de material ou limite de tempo. Compare custo, sobra ou conveniência apenas entre propostas admissíveis. Uma área disponível maior do que a área de um objeto não basta se a largura ou a altura impedir o encaixe."},
  {kind:"example",body:"Uma estante ocupa uma área de piso de 120×43 cm e só pode ser montada com a face de 120 cm alinhada ao corredor. A alcova dispõe de 128×41 cm. A área da alcova é 5248 cm², maior que os 5160 cm² da estante, mas a profundidade de 43 cm excede 41 cm. Se a alternativa de 115×40 cm atende à capacidade mínima, ela é admissível; comparar apenas áreas levaria a escolher a peça errada."},
  {kind:"theory",body:"Quando comparar dispositivos por capacidade e área ocupada, mantenha as grandezas separadas. A exigência de no mínimo 200 L deve ser convertida na mesma unidade de todas as capacidades. A exigência de até 1,2 m² de base deve ser avaliada em área, sem confundir uma dimensão máxima de largura com área total. Defina uma prioridade explícita, como reduzir altura entre as alternativas que passam pelos limites."},
  {kind:"example",body:"Duas caixas retangulares têm base interna de 0,5×0,6 m. A de 0,8 m de altura comporta 240 L, e a de 0,6 m comporta 180 L. Um projeto precisa de ao menos 200 L e de altura máxima de 0,85 m. Apenas a primeira atende. Se também exigir 10% da capacidade vazia, a primeira oferece até 216 L úteis e segue adequada."},
  {kind:"example",body:"Prática resolvida: para separar uma área de horta, 28 m de cerca são reservados. O retângulo de 9×5 usa 28 m e cobre 45 m²; o de 8×6 usa os mesmos 28 m e cobre 48 m². Se o local comporta largura de até 5,5 m, e somente o lado mais curto pode ficar nessa direção, 9×5 é admissível. Se o limite for 6 m e o critério for área, a segunda proposta é a melhor entre as duas."}
 ]),
 lesson("enem-measuredec-guarantee","Tomar decisões com margem, incerteza e custo total",[
  {kind:"theory",body:"Objetivos: usar a combinação desfavorável de medidas para garantir uma exigência e decidir com critérios de tempo, gasto ou desperdício. Pré-requisitos: unidades, desigualdades e interpretação de intervalos. Se a condição é garantir abastecimento, dimensione para o maior consumo plausível e a menor vazão disponível. Se a condição é não exceder espaço ou material, adote o maior tamanho possível. Diferencie um requisito de garantia de um objetivo que aceita uma estimativa central."},
  {kind:"example",body:"Um tanque deve receber 240 L em até 12 min. A bomba A varia entre 19 e 23 L/min e B entre 20 e 21 L/min. Em 12 min, A pode fornecer apenas 228 L, enquanto B fornece ao menos 240 L. As duas podem atingir o alvo em algumas situações, mas só B garante a meta considerando os intervalos informados."},
  {kind:"theory",body:"Uma compra ou rota pode combinar restrições. Calcule a quantidade mínima de caixas indivisíveis só depois de estimar a necessidade total de área com margem. Compare custo total e sobra separadamente, pois a cobertura de uma caixa maior nem sempre reduz a despesa. Nas decisões de percurso, a rota mais curta só é preferível se passar nos limites de inclinação, largura ou tempo que o enunciado definiu."},
  {kind:"example",body:"Uma obra precisa cobrir 19 m², incluindo reserva. A caixa A cobre 4 m² por R$ 88; a B cobre 6 m² por R$ 109. Cinco A cobrem 20 m² por R$ 440, e quatro B cobrem 24 m² por R$ 436. B minimiza gasto, A minimiza sobra. Sem uma prioridade, não há uma escolha única para os dois critérios."},
  {kind:"example",body:"Prática resolvida: duas rotas atravessam um parque. A mede 0,75 km e tem trecho inclinado de 8%; B mede 0,92 km e não excede 5%. Com inclinação máxima permitida de 6%, A é excluída. O comprimento maior de B não muda essa conclusão. Se houver outra rota de 0,88 km com os mesmos limites válidos e o objetivo for menor distância, ela passa à frente de B."}
 ]),
 exercise("enem-measuredec-open-box","Escolher armazenamento com reserva de capacidade","Um equipamento precisa armazenar 95 L deixando 10% da capacidade total livres. A caixa A tem dimensões internas 60×50×36 cm; B tem 60×48×36 cm. O compartimento aceita largura de até 50 cm e altura de até 36 cm, sem giro. As duas custam o mesmo. Qual é admissível com as condições dadas?",[
  ["Calcular volumes A=108 L e B=103,68 L.",30],
  ["Obter capacidades utilizáveis de 97,2 L e 93,312 L, respectivamente.",40],
  ["Confirmar que as duas respeitam dimensões e escolher apenas A, que atende 95 L com a reserva.",30]
 ]),
 exercise("enem-measuredec-open-paint","Comparar cobertura de material e compra indivisível","Um piso exige 26 m² de revestimento mais uma reserva de 10% da área do piso. A loja A vende caixas que cobrem 4 m² por R$ 75, e B caixas de 5 m² por R$ 96. Sem misturar lojas, escolha a menor despesa e indique qual opção deixaria menor sobra em relação à meta com reserva.",[
  ["Calcular área-alvo de 28,6 m² e quantidades mínimas de oito caixas A e seis B.",40],
  ["Obter despesas de R$ 600 e R$ 576, escolhendo B.",35],
  ["Calcular sobras de 3,4 m² e 1,4 m²; B deixa menor sobra.",25]
 ]),
 exercise("enem-measuredec-open-ramp","Selecionar um percurso com largura garantida","Uma cadeira precisa de faixa livre com largura mínima de 0,86 m. As rotas A, B e C medem, respectivamente, 38 m, 44 m e 52 m. As larguras são A [0,83;0,89] m, B [0,86;0,90] m e C [0,89;0,93] m. Qual percurso minimiza a distância garantindo a largura?",[
  ["Verificar o limite inferior de cada rota e excluir A, pois 0,83<0,86 m.",40],
  ["Confirmar que B e C garantem o mínimo, incluindo igualdade em B.",35],
  ["Escolher B porque 44 m é menor que 52 m entre as rotas válidas.",25]
 ]),
 exercise("enem-measuredec-open-tank","Planejar abastecimento com interrupção","Uma caixa precisa receber 420 L em até 25 minutos e o procedimento tem uma pausa fixa de 4 minutos sem vazão. A bomba X fornece de 18 a 23 L/min e Y de 20 a 22 L/min. Com operação constante dentro desses intervalos, qual bomba garante a meta? Justifique usando o tempo disponível.",[
  ["Calcular 21 min efetivos.",30],
  ["Obter mínimos de 378 L para X e 420 L para Y.",40],
  ["Escolher Y por atingir a meta no pior caso e distinguir viabilidade possível de garantia para X.",30]
 ])
] satisfies SeedMaterial[];

type Question=[slug:string,prompt:string,answer:string,distractors:[string,string,string],solution:string];
function pool(purpose:ObjectiveRow["purpose"],questions:Question[]):ObjectiveRow[]{
 const diagnostic=purpose==="diagnostic";
 const bands=diagnostic?[1,2,3] as const:[1,1,2,2,3,3,2,3] as const;
 if(questions.length!==bands.length)throw new Error("ENEM measure decision pool size mismatch");
 return questions.map(([slug,prompt,answer,distractors,solution],index)=>({
  purpose,slug,prompt,answer,distractors,solution,difficulty:bands[index],
  dimension:index>=(diagnostic?2:6)?"transfer":"application"
 }));
}
export const objectiveMeasureDecision=[
 ...pool("diagnostic",[
  ["capacity-choice","Um quiosque precisa de caixa com capacidade de ao menos 26 L. A caixa A comporta 24 L, B 26 L e C 25 L. Qual atende?","Somente B.",["A e B.","B e C.","Nenhuma."],"Ao menos inclui 26 L. As caixas A e C não alcançam o limite."],
  ["route-width-choice","Uma passagem deve medir pelo menos 94 cm de largura. A rota A tem 0,92 m; B tem 0,96 m. Qual rota atende à restrição?","Somente B.",["Somente A.","Ambas.","Nenhuma."],"Convertendo, as larguras são 92 e 96 cm. Só 96 cm superam o mínimo."],
  ["sample-pump","Um reservatório exige 360 L em até 18 min. A bomba A fornece 19 L/min e a B, 22 L/min. Qual é viável?","Apenas B.",["Apenas A.","As duas.","Nenhuma das duas."],"A entrega até 342 L em 18 min, enquanto B pode entregar 396 L. Só B atinge 360 L."]
 ]),
 ...pool("practice",[
  ["fit-desk","Um nicho tem 60 cm de profundidade. Quais pés de mesa não podem ser encaixados com suas bases orientadas ao longo dessa profundidade?","Os de base de 0,64 m.",["Os de base de 0,58 m.","Os de base de 59 cm.","Os de base de 0,60 m."],"A base de 0,64 m mede 64 cm e excede 60 cm. O limite permite igualdade."],
  ["area-floor-min","Uma sala exige tapete de pelo menos 12 m². Qual das opções atende usando a área indicada pelas dimensões retangulares?","4 m por 3,1 m.",["5 m por 2,2 m.","3 m por 3 m.","4,5 m por 2,5 m."],"As áreas são 12,4; 11; 9; e 11,25 m². Somente a primeira atinge 12 m²."],
  ["twice-coating","Para aplicar 14 m² de revestimento são usados pacotes inteiros de 3,2 m². Qual compra mínima garante a cobertura assumindo aproveitamento integral?","Cinco pacotes.",["Quatro pacotes.","Seis pacotes.","Três pacotes."],"Quatro pacotes cobrem 12,8 m². Cinco cobrem 16 m², quantidade suficiente."],
  ["model-road","Uma equipe pretende percorrer até 1,2 km. Em 1:20 000, a rota A mede 5,8 cm e B 6,3 cm. Qual atende ao limite?","Apenas A.",["Apenas B.","As duas.","Nenhuma."],"A representa 1,16 km e B, 1,26 km. Só A respeita 1,2 km."],
  ["conservative-space","Um vão está entre 78 e 82 cm. Para garantir encaixe de um móvel de largura exata, qual medida é segura no limite inclusive?","78 cm",["79 cm","81 cm","82 cm"],"Escolha uma largura de até o menor vão compatível. A medida de 78 cm cabe em todo o intervalo."],
  ["compare-light","Duas lâmpadas cumprem a mesma iluminação. A usa 60 W por 9 h, e B 85 W por 5 h. Qual consome menos no intervalo previsto?","B, que usa 0,425 kWh.",["A, pois 60 W é menor que 85 W.","Empate em 0,5 kWh.","A, porque 9 h de uso reduz o consumo da potência de 60 W."],"As energias são 0,060·9=0,54 kWh e 0,085·5=0,425 kWh. B consome menos."],
  ["area-too-wide","Um suporte de 70×44 cm tem área menor que uma base disponível de 85×40 cm. Qual decisão é correta se os lados devem permanecer alinhados e o suporte não pode girar?","Rejeitar, pois 44 cm ultrapassam a profundidade de 40 cm.",["Aceitar, porque a área disponível é maior.","Aceitar, porque o produto das medidas está na mesma unidade.","Rejeitar apenas se o custo por centímetro quadrado exceder o orçamento."],"Apesar da área menor, o suporte invade a profundidade requerida. O encaixe exige atender a cada dimensão."],
  ["route-two-limits","Duas rotas têm a mesma velocidade média prevista de 4 km/h. A mede 900 m e permite somente largura de 0,79 m; B mede 1,1 km e oferece 0,9 m. Exigem-se largura ≥0,85 m e tempo ≤18 min. Qual é admissível?","Somente B.",["Somente A.","Ambas.","Nenhuma."],"B atende a largura e dura (1,1/4) h=16,5 min. A é mais curta, mas não atende a largura."]
 ]),
 ...pool("module_check",[
  ["liquid-headroom","Uma bandeja deve receber 40 L deixando ao menos 5 L livres. Qual capacidade indicada é a menor que atende?","45 L",["40 L","42 L","44 L"],"A capacidade mínima é a soma do volume recebido com a reserva, 40+5=45 L."],
  ["path-better-cut","Entre duas rotas admissíveis, A mede 580 m e B mede 0,62 km. Qual é a escolha para menor distância?","A, por 40 m.",["B, por 40 m.","A, por 4 m.","Empate em 620 m."],"B mede 620 m. O menor caminho é A, com 620−580=40 m de diferença."],
  ["bottle-options","Precisam ser armazenados 16 L. Caixas do tipo A acomodam 3,6 L úteis por unidade, e do tipo B, 4,2 L. Com quatro caixas idênticas, qual tipo atende?","Somente B.",["Somente A.","Ambos.","Nenhum."],"Quatro A acomodam 14,4 L. Quatro B acomodam 16,8 L, acima da necessidade."],
  ["rope-budget","Há um rolo de 8 m para trechos de 2,36 m, 2,52 m e 2,75 m, com 8 cm extras por trecho. Qual avaliação atende às medidas?","O rolo serve e sobram 13 cm.",["O rolo serve e sobram 37 cm.","Faltam 11 cm.","Faltam 24 cm."],"As medidas básicas somam 7,63 m; as sobras exigidas adicionam 0,24 m. O consumo é 7,87 m e a sobra, 0,13 m."],
  ["budget-and-paint","Duas tintas cobrem 3 e 4 m² por lata, custando R$ 27 e R$ 38, respectivamente. Para cobrir 12 m² sem combinar tipos, qual compra minimiza o gasto?","Quatro latas da primeira por R$ 108.",["Três latas da segunda por R$ 108.","Quatro latas da segunda por R$ 152.","Três latas da primeira por R$ 81."],"Quatro latas da primeira atingem 12 m² e custam R$ 108. Três da segunda também atingem, mas custam R$ 114."],
  ["roof-model","Um modelo de telhado semelhante em escala 1:40 tem 150 cm² de área de face. A equipe dispõe de 25 m² de cobertura pronta. Sem reserva, qual decisão é correta?","O material é suficiente, pois a face real tem 24 m².",["O material é insuficiente, pois a face real tem 240 m².","O material é suficiente, pois a face real tem 0,6 m².","O material é insuficiente, pois a face real tem 40 m²."],"A área real é 150·40²=240 000 cm², isto é, 24 m². Há 1 m² disponível além da face."],
  ["safe-flow","Uma tarefa precisa de ao menos 270 L em 15 min. A menor vazão prevista é 17 L/min e a maior é 20 L/min. Qual decisão é sustentada para garantir a tarefa?","A vazão informada não garante 270 L; o menor total pode ser 255 L.",["A vazão garante a tarefa, pois o maior total é 300 L.","A tarefa é impossível, pois a menor vazão entrega 255 L.","A margem é sempre de 15 L acima da meta."],"Para garantia, use o mínimo: 17·15=255 L. O máximo torna a meta possível, mas não garantida."],
  ["screen-fit","Uma projeção precisa preencher ao menos 5,5 m² sem exceder largura 3,2 m. As telas medem A=3,3×1,9 m, B=3×1,85 m e C=2,8×1,9 m, na ordem largura×altura. Qual atende aos dois critérios?","Somente B.",["Somente A.","A e C.","B e C."],"A excede a largura. C tem área 5,32 m². B tem 5,55 m² e usa 3 m de largura."]
 ]),
 ...pool("proficiency",[
  ["panel-pick","Um painel precisa ter pelo menos 6 m de comprimento. As peças disponíveis medem 570, 610 e 595 cm. Qual é admissível?","610 cm",["570 cm","595 cm","Todas, pois estão em centímetros."],"Seis metros são 600 cm. Das três peças, só 610 cm ultrapassam esse valor."],
  ["time-window","Um trajeto dura 2h10. A janela disponível é 125 min. Quanto o trajeto excede esse limite?","5 min",["0 min","10 min","15 min"],"2h10 são 130 min. Subtraindo o limite de 125 min, há excedente de 5 min."],
  ["short-planks","Para um painel com 1,8 m de largura, só se aceitam peças inteiras sem emendas. Há réguas de 170 cm e de 205 cm. Qual escolha respeita a exigência?","A régua de 205 cm, que pode ser cortada para 180 cm.",["A régua de 170 cm, por estar 10 cm abaixo da largura.","Ambas sem corte, pois as medidas ficam em torno de 1,8 m.","Nenhuma, porque 205 cm é maior que a largura."],"A régua mais longa fornece um trecho contínuo de 180 cm mediante corte; a menor não."],
  ["plot-face","Duas propostas retangulares, A 9×6 m e B 7×8 m, ocupam o mesmo espaço disponível sem conflito. A cerca disponível é de 30 m. Qual maximiza a área entre elas?","B, pois cobre 56 m² e usa os mesmos 30 m de cerca.",["A, pois cobre 54 m² e exige 24 m de cerca.","B, pois cobre 56 m² e exige 32 m de cerca.","Empate, pois o mesmo perímetro implica a mesma área."],"Ambas têm perímetro 30. Entre as medidas dadas, B maximiza área com 56 contra 54 m²."],
  ["run-reserve","Uma caixa de 0,230 m³ será abastecida com 200 L e precisa manter livres pelo menos 12% da capacidade total. Qual conclusão se sustenta?","Serve, pois restam 30 L, acima dos 27,6 L exigidos.",["Não serve, pois 0,230 m³ são apenas 23 L.","Serve porque a reserva precisa ser 12 L.","Não serve, pois restam menos de 20 L."],"A caixa comporta 230 L. A reserva mínima é 0,12·230=27,6 L e o espaço livre será 30 L."],
  ["box-buy","Um trabalho já com perdas estimadas precisa de 16,5 m². Caixas A cobrem 2,5 m² por R$ 54 e caixas B, 3,8 m² por R$ 76. Sem misturar tipos, qual a menor compra que cobre o trabalho pelo menor custo?","Sete caixas A por R$ 378.",["Seis caixas A por R$ 324.","Quatro caixas B por R$ 304.","Cinco caixas B por R$ 378."],"Sete A cobrem 17,5 m² e custam R$ 378. Cinco B cobrem 19 m² e custam R$ 380; menos caixas de cada tipo não atendem."],
  ["time-constrained-flow","Um nebulizador didático precisa cobrir uma área com 14 L de água. A vazão do modelo A é de 0,85 L/min e a do B de 1,15 L/min. Há 15 minutos úteis. Qual modelo preenche a meta?","Somente B, pois fornece 17,25 L no tempo disponível.",["Somente A, pois fornece 12,75 L.","Ambos, porque cada taxa é próxima de 1 L/min.","Nenhum, porque 14 L não é múltiplo inteiro das vazões."],"A fornece 0,85·15=12,75 L, insuficientes. B fornece 1,15·15=17,25 L, podendo ser desligado ao atingir 14 L."],
  ["conservative-tour","Um corredor deve permitir passagem de uma estrutura de até 1,05 m de largura, com folga mínima de 0,06 m. A rota A mede 82 m e tem largura de 1,09 a 1,12 m; B mede 96 m e tem largura de 1,12 a 1,14 m. Qual rota garante passagem?","Somente B.",["Somente A.","Ambas.","Nenhuma."],"A garantia exige largura de pelo menos 1,11 m mesmo no pior caso. A pode ter 1,09; B tem ao menos 1,12."]
 ]),
 ...pool("retention",[
  ["storage-min","Um armário só aceita um recipiente de até 42 cm de altura. Qual altura está fora do limite?","0,45 m",["0,39 m","41 cm","420 mm"],"0,45 m correspondem a 45 cm, acima de 42. As demais alturas são menores ou iguais."],
  ["carry-limit","O limite de carga de um carrinho é 32 kg. Três sacos já somam 27 kg. Qual massa adicional máxima respeita o limite?","5 kg",["4 kg","6 kg","27 kg"],"A margem disponível é 32−27=5 kg."],
  ["short-cable","Dois aparelhos equivalentes têm cabos de 1,65 m e 214 cm. A tomada está a 1,9 m e é proibida extensão. Qual aparelho pode ser usado, desprezando folgas?","Somente o de cabo de 214 cm.",["Somente o de cabo de 1,65 m.","Os dois.","Nenhum."],"214 cm correspondem a 2,14 m, maior que 1,9 m. O cabo de 1,65 m não alcança."],
  ["compare-litre-pack","Precisa-se de pelo menos 15 L. Uma opção vende garrafões inteiros de 4 L com R$ 11 cada. Quantos devem ser comprados para o menor gasto na opção?","Quatro",["Três","Cinco","Seis"],"Três dão 12 L, insuficientes. Quatro dão 16 L pelo menor número admissível de garrafões."],
  ["choose-cover-layers","Uma caixa sem tampa de base 3×2 m e altura 1,2 m será revestida no fundo e paredes internas. Os rolos disponíveis cobrem 8 m² cada. Quantos rolos no mínimo, com aproveitamento integral?","Três",["Dois","Quatro","Cinco"],"A área é 6+2(3+2)·1,2=18 m². Dois rolos cobrem 16, e três cobrem 24."],
  ["energy-budget-choice","Uma estação pode consumir até 0,50 kWh em uma sessão. A opera 160 W por 3 h. B opera 110 W por 5 h. Qual é admissível?","Somente A.",["Somente B.","As duas.","Nenhuma."],"A consome 0,48 kWh e B 0,55 kWh. Apenas A respeita o limite."],
  ["short-draw-scale","Para reduzir comprimento de fibra, comparam-se dois trajetos. A mede 4,8 cm numa planta em 1:500 e B mede 7 cm em 1:300. Qual exige menos fibra?","B, por 3 m.",["A, por 3 m.","B, por 30 m.","As duas exigem 24 m."],"A representa 24 m e B 21 m. O desenho maior no papel pode corresponder ao menor comprimento real."],
  ["tolerance-and-cost","Uma barra deve ter pelo menos 48 mm em todos os valores da tolerância. A custa R$ 9 e é 49 ± 2 mm; B custa R$ 10 e é 49 ± 1 mm. Qual compra atende a garantia?","B, pois seu menor comprimento possível é 48 mm.",["A, pois a leitura central é igual à de B e o preço é menor.","Ambas, pois as medidas centrais são 49 mm.","Nenhuma, pois a maior medida possível supera 48 mm."],"O mínimo de A é 47 mm. O de B é 48 mm, aceito pelo limite inclusivo. O custo é comparável depois da condição dimensional."]
 ])
];
