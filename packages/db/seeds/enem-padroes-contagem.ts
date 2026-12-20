import type {SeedBlock,SeedMaterial} from "./matematica-inicial.ts";
import type {ObjectiveRow} from "./objetivas-proporcao.ts";

export const countingPatternSource="https://download.inep.gov.br/download/enem/matriz_referencia.pdf";
const skill="ENEM-MT-02";
const reference:SeedBlock={
 kind:"reference",body:"INEP, Matriz de Referência do ENEM, Matemática, habilidade H2. Desenvolvimento original Atlas.",
 url:countingPatternSource,rights:"LINK_ONLY — referência curricular, sem reprodução de questões.",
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

export const countingPatternContent=[
 lesson("enem-countpat-order","Padrões aditivos, multiplicativos e periódicos",[
  {kind:"theory",body:"Objetivos: descrever uma sequência por posição, distinguir regras aditivas e multiplicativas e usar divisões com resto para ciclos. Pré-requisitos: operações elementares e leitura de tabelas. Num padrão aditivo com valor inicial a e acréscimo constante d, o termo de posição n, começando em 1, é a+(n−1)d. Se o fator multiplicativo é constante q, o termo é aqⁿ⁻¹. Saltar posições exige contar transições entre termos, e não o total de termos que inclui o primeiro."},
  {kind:"example",body:"Uma organização empilha fileiras com 6, 10, 14 e 18 peças e informa que sempre adiciona quatro ao passar para a próxima fileira. A oitava tem 6+7·4=34 peças. Já num registro que dobra a cada nova linha, os primeiros termos 6, 12 e 24 revelam o fator 2. A oitava linha tem 6·2⁷=768. Em ambos, existem sete passos entre primeira e oitava; mas um usa soma repetida, outro multiplicação repetida."},
  {kind:"theory",body:"Um padrão periódico reinicia após um bloco fixo. Se o primeiro elemento está na posição 1, converta a posição n ao deslocamento n−1 antes de dividir pelo tamanho do bloco. O resto identifica o índice a partir de zero. Padrões figurais também podem representar uma operação acumulada, como acrescentar uma moldura a cada figura. Uma lista finita pode admitir diversas leis; use a regra de construção declarada para justificar termos posteriores."},
  {kind:"example",body:"Um mosaico repete [quadrado, círculo, triângulo, círculo]. A figura 23 deixa resto 2 para 22 dividido por 4, então é a terceira do bloco: triângulo. Em 26 figuras há seis blocos completos e duas figuras do sétimo. Há dois círculos por bloco e um círculo nos dois primeiros elementos do próximo: 13 círculos. Contar só blocos completos perderia a ocorrência do resto."},
  {kind:"example",body:"Prática resolvida: para formar uma faixa de n quadrados alinhados, o primeiro tem quatro lados, e cada quadrado anexado compartilha um lado e acrescenta três novos segmentos ao desenho. O total é 4+3(n−1)=3n+1. Para dez quadrados, são 31 segmentos. A mudança por anexação é constante; multiplicar 4 por 10 contaria cada segmento interno compartilhado duas vezes. Síntese: explique a transição, conte passos e indique a hipótese de repetição."}
 ]),
 lesson("enem-countpat-outcomes","Contagem por etapas sem duplicar resultados",[
  {kind:"theory",body:"Objetivos: decompor uma contagem em etapas, identificar quando somar ou multiplicar e decidir se ordem ou repetição muda o resultado. Pré-requisitos: multiplicação, divisão e leitura de regras. Se há a escolhas em uma etapa e b escolhas para cada opção da primeira, existem a·b pares. Se as opções se dividem em casos disjuntos, some seus totais. Se o número de possibilidades depende da etapa anterior, conte por caso, pois não há um segundo fator uniforme."},
  {kind:"example",body:"Um centro oferece 3 oficinas de manhã com 4 horários de visita compatíveis com cada uma; à tarde há 2 oficinas com 2 horários compatíveis cada. Escolher uma oficina e um horário do mesmo turno dá 3·4+2·2=16 opções. Multiplicar 5 oficinas por 6 horários produziria 30 e incluiria combinações em turnos incompatíveis. A separação em manhã e tarde é disjunta, por isso somar os resultados não gera contagem dupla."},
  {kind:"theory",body:"Escolher responsáveis com funções diferentes torna a ordem relevante. Escolher apenas um grupo, sem cargos, não distingue permutações internas. Para formar uma dupla sem ordem entre n pessoas distintas, conte n(n−1) pares ordenados e divida por dois, porque cada dupla apareceu exatamente duas vezes. Se houver códigos que permitem repetição, as opções de uma posição não são consumidas por escolhas anteriores. Se o primeiro símbolo não pode ser zero, trate essa posição separadamente."},
  {kind:"example",body:"Para escolher uma dupla sem ordem entre 9 ciclistas, existem 9·8/2=36 duplas. Se uma pessoa específica precisa participar, basta escolher seu companheiro entre oito: oito duplas. Se ela deve ficar de fora, sobram 8·7/2=28. A soma 8+28=36 confirma que os casos cobrem todas as duplas, sem interseção."},
  {kind:"example",body:"Prática resolvida: códigos de três símbolos usam 0,1,2,3 e não permitem repetir. Se o primeiro não pode ser zero, há 3 escolhas iniciais, 3 seguintes e 2 finais, total 18. Se também se exige que o último seja zero, há 3 escolhas na primeira e 2 na segunda, total 6. Síntese: determine o que faz dois resultados serem iguais, respeite as restrições de posição e confira casos que exigem divisões ou exclusões."}
 ]),
 exercise("enem-countpat-open-strip","Número de segmentos numa faixa", "Uma faixa começa com dois quadrados adjacentes, usando sete segmentos unitários. Cada novo quadrado compartilha exatamente um lado com a faixa. Encontre a expressão para o número de segmentos em função do número n de quadrados e determine o menor n que exige mais de 46 segmentos.",[
  ["Explicar por que cada quadrado extra acrescenta três segmentos.",35],
  ["Obter 7+3(n−2)=3n+1.",30],
  ["Resolver 3n+1>46 e obter n mínimo 16, com 49 segmentos.",35]
 ]),
 exercise("enem-countpat-open-cases","Escolha com compatibilidade por grupo","Um evento oferece três atividades internas com quatro horários cada e duas externas com três horários cada. Uma atividade interna perde dois de seus horários por reforma. Quantas escolhas de uma atividade e um horário ainda são possíveis? Justifique por que não se deve multiplicar o total de atividades pela soma das quantidades de horários por categoria.",[
  ["Contar as três internas como 4+4+2=10.",35],
  ["Contar seis externas e totalizar 16 opções.",35],
  ["Explicar a compatibilidade por atividade e a soma de casos disjuntos.",30]
 ]),
 exercise("enem-countpat-open-team","Comissões ordenadas e não ordenadas","Há 7 voluntários, sendo 3 de fotografia e 4 de registro. Uma dupla deve ter uma pessoa de cada área. Conte duplas sem cargos. Depois conte duplas em que, além das áreas, se atribui a uma pessoa o papel de porta-voz, que pode ser de qualquer área.",[
  ["Contar 3·4=12 duplas de áreas distintas, sem dividir por dois porque as escolhas já têm áreas fixas.",40],
  ["Reconhecer duas atribuições distintas de porta-voz por dupla.",35],
  ["Obter 24 com cargo e explicar o que diferencia as duas atribuições.",25]
 ]),
 exercise("enem-countpat-open-block","Contagem de símbolos em bloco incompleto","Uma fita repete V,V,A,B,A a partir da posição 1 e mede 58 símbolos. Quantos símbolos A aparecem? Qual é o último símbolo? Mostre como lidar com o bloco incompleto.",[
  ["Decompor 58 em 11 blocos completos e 3 posições restantes.",35],
  ["Contar 22 símbolos A nos blocos e um no trecho V,V,A, obtendo 23.",40],
  ["Identificar A como último símbolo por ser o terceiro lugar do bloco parcial.",25]
 ])
] satisfies SeedMaterial[];

type Question=[slug:string,prompt:string,answer:string,distractors:[string,string,string],solution:string];
function pool(purpose:ObjectiveRow["purpose"],questions:Question[]):ObjectiveRow[]{
 const diagnostic=purpose==="diagnostic";
 const bands=diagnostic?[1,2,3] as const:[1,1,2,2,3,3,2,3] as const;
 if(questions.length!==bands.length)throw new Error("ENEM counting pattern pool size mismatch");
 return questions.map(([slug,prompt,answer,distractors,solution],index)=>({
  purpose,slug,prompt,answer,distractors,solution,difficulty:bands[index],
  dimension:index>=(diagnostic?2:6)?"transfer":"application"
 }));
}
export const objectiveCountingPattern=[
 ...pool("diagnostic",[
  ["add-five","Uma sequência começa 2, 7, 12 e mantém o acréscimo. Qual o próximo termo?","17",["14","18","24"],"Cada diferença observada é cinco. Somar cinco a 12 dá 17."],
  ["ticket-style","Um ingresso pode ter uma de quatro cores e um de dois formatos, livremente combinados. Quantos modelos distintos?","8",["6","4","16"],"Há dois formatos para cada uma das quatro cores: quatro vezes dois."],
  ["order-cycles","Uma sequência repete X,Y,Z a partir da posição 1. Uma pessoa toma o resto de 10 por 3, que é 1, e aponta X. Por que funciona nesse caso?","A posição 10 é a primeira depois de três blocos completos.",["A posição 10 é a última de um bloco.","O resto 1 corresponde sempre ao último item.","X representa o índice 3 do bloco."],"As primeiras nove posições são três blocos completos. A próxima reinicia em X."]
 ]),
 ...pool("practice",[
  ["double","O número de pontos de um desenho dobra a cada etapa, começando com 3. Quantos pontos há na terceira?","12",["6","9","24"],"Da primeira à terceira etapa, há duas duplicações: 3·2²=12."],
  ["switch","A sequência de sinais alterna +,− a partir de +. Qual sinal aparece na posição 19?","+",["−","0","Nenhum, pois o bloco termina no 18."],"As posições ímpares são positivas porque cada bloco de dois começa por +."],
  ["fixed-step","O primeiro degrau de um padrão usa 8 blocos; cada degrau seguinte usa três blocos a mais que o anterior. Quantos no sexto?","23",["26","21","18"],"Há cinco acréscimos depois do primeiro degrau. 8+5·3=23."],
  ["two-roles","Há seis participantes elegíveis. Escolha um mediador e um relator, com papéis distintos e pessoas distintas. Quantas atribuições?","30",["15","12","36"],"São seis escolhas para mediador e cinco para relator, dando 30."],
  ["package-rules","Um brinde usa dois sabores distintos escolhidos entre cinco, sem ordem, e uma entre três embalagens. Quantos brindes distintos?","30",["15","45","60"],"Há 5·4/2=10 pares de sabores; para cada par são três embalagens."],
  ["repeat-count","O padrão P,Q,P,R,T repete-se nas primeiras 47 posições. Quantas vezes aparece P?","19",["18","20","21"],"Há nove blocos completos com dois P cada, e sobra P,Q, acrescentando um P."],
  ["two-cases","Para uma trilha curta, há quatro guias e dois horários por guia. Para a longa, dois guias e três horários por guia. Por que a contagem de uma escolha única de trilha, guia e horário é 14?","Os casos são disjuntos e contribuem com 4·2 e 2·3.",["Somam-se seis guias e cinco horários para obter 30.","Cada guia tem cinco horários, independentemente da trilha.","As duas trilhas precisam ser feitas juntas, por isso multiplica-se 8 por 6."],"Escolher apenas uma trilha torna os casos excludentes. A soma de produtos é 8+6=14."],
  ["same-prefix","Um código tem duas letras diferentes de A,B,C e um dígito de 0 a 4. A letra A deve vir na primeira posição. Qual justificativa dá a contagem?","A primeira é fixa, a segunda tem duas opções e o dígito cinco, total 10.",["A primeira tem três opções e as outras são fixas.","Todas as letras têm três escolhas, total 45.","As letras podem ser trocadas sem mudar o código, total 5."],"Depois de fixar A, restam B ou C à segunda posição; o dígito é livre nos cinco valores permitidos."]
 ]),
 ...pool("module_check",[
  ["menu-choice","Um pedido escolhe uma entre 3 entradas e uma entre 5 sobremesas. Quantas combinações?","15",["8","10","25"],"Pelo princípio multiplicativo, cada entrada admite cinco sobremesas."],
  ["odd-position","As posições ímpares de um painel estão ligadas e as pares, desligadas. Qual é o estado da posição 38?","Desligada.",["Ligada.","Pisca por ser múltipla de 2.","Não definida."],"Trinta e oito é par, então aplica-se a regra de desligamento."],
  ["stairs","Uma figura usa 11 palitos e cada etapa acrescenta cinco. Quantos palitos usa a nona figura se 11 é a primeira?","51",["56","45","50"],"Somam-se oito incrementos: 11+8·5=51."],
  ["unlabeled-pairs","Quantas duplas distintas podem ser formadas de cinco pessoas sem cargos?","10",["20","5","25"],"Os 5·4 pares ordenados contam cada dupla duas vezes. Divida por dois."],
  ["no-repeat","Identificadores têm quatro dígitos escolhidos entre 1,2,3,4,5, sem repetição. Quantos começam por 5?","24",["12","60","120"],"Fixe 5 e arranje três dos quatro restantes: 4·3·2=24."],
  ["choices-overlap","Em um grupo, 17 pessoas preferem A e 14 preferem B; seis preferem ambas. Quantas preferem ao menos uma?","25",["31","37","19"],"A soma 17+14 contabiliza as seis interseções duas vezes; subtraia seis."],
  ["square-growth","Uma figura quadrada tem lado n, e sua moldura forma a figura de lado n+1. Qual argumento dá o número de quadradinhos acrescentados?","A diferença de áreas (n+1)²−n²=2n+1.",["É sempre 1, porque o lado cresce uma unidade.","É n²+1, porque a moldura contém a área anterior.","É sempre 4, pelo número de lados."],"Compare as duas contagens quadradas. A expansão do quadrado retira a área antiga e deixa 2n+1."],
  ["non-equivalent","Na contagem de duas atrações para uma lista sem ordem, alguém usou 8·7. Qual ajuste se as oito atrações são distintas e não se repete uma atração?","Dividir por 2, pois cada conjunto aparece em duas ordens.",["Somar 8 para corrigir as repetições.","Usar 8² porque ordem não conta.","Multiplicar por 2 para trocar os resultados."],"Para cada par de atrações diferentes, a ordem AB e BA foi contada. Há 28 conjuntos."]
 ]),
 ...pool("proficiency",[
  ["monthly-pattern","Uma atividade ocorre de três em três dias, a partir do dia 2. Qual destes dias segue o padrão?","17",["15","16","18"],"Os dias são da forma 2+3k. Para 17, k=5 é inteiro."],
  ["tile-start","Uma faixa repete [azul, amarelo, violeta, branco]. Qual cor aparece na 14ª posição?","Amarelo",["Azul","Violeta","Branco"],"Depois de 12 posições completas, 14 é a segunda posição do novo bloco."],
  ["schedule-restrictions","Há 4 filmes com 3 sessões cada. Um deles perde uma sessão. Quantos pares filme-sessão restam?","11",["9","10","12"],"A contagem inicial é 12; a exclusão de uma sessão de um filme retira uma escolha."],
  ["binary-stickers","Cada adesivo tem cinco posições, cada uma podendo receber ○ ou ■ de modo independente. Quantos desenhos são possíveis?","32",["10","25","64"],"Cinco posições independentes, com duas escolhas cada, dão 2⁵=32."],
  ["route-grid","Uma pessoa caminha entre pontos de uma grade seguindo exatamente três passos para leste e dois para o norte. Quantas ordens distintas existem?","10",["5","6","20"],"Escolher duas das cinco posições para norte determina o trajeto. C(5,2)=10."],
  ["last-symbol","Um código tem três dígitos diferentes usando 0,1,2,3,4. O primeiro não pode ser zero e o último é zero. Quantos códigos existem?","12",["9","16","20"],"O primeiro tem quatro opções e a posição intermediária três, pois não usa o primeiro nem zero. Assim 4·3=12."],
  ["given-rule","Os primeiros registros de uma cadeia são 2, 4, 8 e 16. Por que não basta a lista para provar que o próximo é 32?","Outras regras podem coincidir nesses quatro registros e divergir no seguinte.",["A definição de 16 impede duplicar.","Sequências não podem ser descritas por regras.","As quatro observações já estabelecem 31 exatamente."],"Duplicar é compatível com a lista, mas a previsão precisa de uma regra declarada ou justificativa adicional."],
  ["shift-cycle","Uma faixa começa no dia 4 com a sequência semanal A,B,C,D,E,F,G. Qual o código no dia 19?","B",["A","C","D"],"O deslocamento de 4 a 19 é 15. O resto por sete é um, correspondente à segunda posição."]
 ]),
 ...pool("retention",[
  ["two-shapes","Escolhe-se uma entre cinco bordas e um entre quatro símbolos para uma placa. Quantas placas distintas?","20",["9","11","25"],"Cada uma das cinco bordas pode receber quatro símbolos: 5·4=20."],
  ["increments","Uma fila começa com 21 senhas e perde sempre três a cada intervalo. Quantas restam depois de quatro intervalos?","9",["6","12","18"],"Quatro intervalos retiram 12 senhas. Subtraia 12 de 21."],
  ["base-five","Cada nova geração de um desenho tem três cópias de cada elemento da anterior. Se a primeira tem dois elementos, quantos há na quarta?","54",["18","24","81"],"Há três gerações de multiplicação entre a primeira e a quarta. 2·3³=54."],
  ["officers","Há oito candidatos para um cargo e, excluída a pessoa escolhida, apenas quatro dos demais são elegíveis ao segundo em qualquer caso. Quantas atribuições são possíveis?","32",["12","24","56"],"Para cada uma das oito escolhas iniciais há quatro para a outra função. 8·4=32."],
  ["at-least-blue","Um crachá usa três posições, cada uma azul ou branca. Quantos padrões incluem pelo menos uma posição azul?","7",["3","6","8"],"Há oito padrões binários no total e só um sem azul, o todo branco."],
  ["set-pairs","Nove pessoas participarão de uma dinâmica. Quantas duplas incluem uma pessoa específica P?","8",["9","16","36"],"Escolha o outro integrante entre os oito restantes. Cada escolha gera uma dupla única."],
  ["classification","Uma contagem de códigos permite repetir símbolos. Qual mudança é necessária se a repetição passa a ser proibida?","Reduzir o número de escolhas à medida que símbolos são usados.",["Aumentar o número de opções ao preencher cada posição.","Manter sempre um fator idêntico ao primeiro.","Dividir toda contagem por dois em qualquer comprimento."],"Sem repetição, símbolos já usados saem do conjunto disponível nas posições seguintes."],
  ["two-kind-overlap","Em um painel, posição múltipla de 3 recebe A e múltipla de 5 recebe B. Quantas das posições 1 a 30 recebem ao menos uma marca?","14",["16","15","12"],"Há dez múltiplos de três e seis de cinco. Dois múltiplos de 15 foram contados duas vezes: 10+6−2=14."]
 ])
];
