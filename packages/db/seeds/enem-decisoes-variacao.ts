import type {SeedBlock, SeedMaterial} from "./matematica-inicial.ts";
import type {ObjectiveRow} from "./objetivas-proporcao.ts";

export const variationDecisionSource = "https://download.inep.gov.br/download/enem/matriz_referencia.pdf";
const skill = "ENEM-MT-18";
const reference: SeedBlock = {
 kind: "reference",
 body: "INEP, Matriz de Referência do ENEM, Matemática, habilidade H18. Material original Atlas.",
 url: variationDecisionSource,
 rights: "LINK_ONLY — referência curricular, sem reprodução de questões."
};

function lesson(slug: string, title: string, blocks: SeedBlock[]): SeedMaterial {
 return {slug, skill, kind: "lesson", title, blocks: [...blocks, reference]};
}
function exercise(slug: string, title: string, prompt: string, criteria: [string, number][]): SeedMaterial {
 return {
  slug, skill, kind: "open_question", title, purpose: "independent_reasoning", family: slug,
  blocks: [{kind: "prompt", body: prompt}, ...criteria.map(([body, points]) => ({kind: "rubric", body, points})), reference]
 };
}

export const variationDecisionContent = [
 lesson("enem-vardec-options", "Escolher entre opções conforme a demanda", [
  {kind:"theory",body:"Objetivos: modelar alternativas com custos iniciais e variáveis, achar quando elas empatam e recomendar uma opção com base na demanda. Pré-requisitos: porcentagens, unidades, relações funcionais e leitura de taxas. Antes de comparar, fixe a grandeza que pode variar e os limites possíveis. Para um custo C(q)=f+rq, f é a cobrança fixa, r é a cobrança por unidade e q é a quantidade. As duas parcelas de C precisam estar na mesma unidade monetária. O menor custo pode mudar quando q muda."},
  {kind:"example",body:"Uma gráfica oferece A por R$ 18 mais R$ 0,50 por cartaz e B por R$ 42 mais R$ 0,20 por cartaz. Igualar A e B dá 0,30q=24, logo q=80. A diferença A−B=0,30q−24 é negativa abaixo de 80, zero em 80 e positiva acima. Com 75 cartazes, A custa R$ 55,50 e B, R$ 57. Com 110 cartazes, A custa R$ 73 e B, R$ 64. Os testes em dois pontos conferem a orientação da desigualdade."},
  {kind:"theory",body:"Se a grandeza é contável, aplique o limite aos valores inteiros viáveis. Para duas opções com mesmo custo variável, a diferença é constante e o menor custo fixo domina. Descontos por faixa, franquias e taxas únicas exigem fórmulas por trecho. Compare também separadamente os limites onde muda a regra. A recomendação usa os requisitos da decisão: menor preço, capacidade, prazo ou uma combinação explícita."},
  {kind:"example",body:"Um plano C custa R$ 60 por até 12 visitas e R$ 8 por visita adicional. D custa R$ 6 por visita. Até 12 visitas, D é mais barato abaixo de 10 e empata em 10. Acima de 12, C=60+8(q−12)=8q−36, e o segundo empate ocorre em q=18. Logo C é mais barato de 11 a 17 visitas, D abaixo de 10 ou acima de 18, e nos empates a escolha por preço é indiferente. Usar apenas a equação acima da franquia perderia o primeiro empate."},
  {kind:"example",body:"Prática resolvida: um fornecedor exige pelo menos 40 unidades. Seu preço é R$ 25 fixos mais R$ 2 por unidade; outro cobra R$ 3 por unidade sem mínimo. Para uma demanda de 30 unidades, comprar 30 do primeiro é inviável. Se excedente for permitido, o menor pedido desse fornecedor custa R$ 105, enquanto o segundo custa R$ 90. A decisão depende da quantidade comprada, que pode diferir da quantidade usada. Síntese: escreva as regras, restrinja as opções viáveis, compare nos trechos relevantes e explique o motivo da escolha."}
 ]),
 lesson("enem-vardec-limits", "Decidir com restrições e cenários de variação", [
  {kind:"theory",body:"Objetivos: usar limites e intervalos para decidir, distinguir economia de viabilidade e identificar quando a recomendação depende de uma hipótese. Pré-requisitos: desigualdades, leitura de tabelas e taxa média. Uma restrição delimita as opções admissíveis. Um objetivo ordena as opções admissíveis, como maximizar capacidade ou minimizar custo. Se a quantidade futura é incerta, pode-se testar cenários possíveis e indicar os valores em que a recomendação muda. Para garantir um limite, verifique o pior caso compatível com o modelo."},
  {kind:"example",body:"Uma atividade exige 120 kits e o orçamento é R$ 300. Cada caixa contém 18 kits e custa R$ 42. Seis caixas custam R$ 252, mas entregam 108 kits. Sete custam R$ 294 e entregam 126; oito excedem o orçamento. As duas restrições obrigam exatamente sete caixas. A fração 120/18≈6,67 não é um pedido válido: arredonde para cima para satisfazer a demanda e depois confira o custo."},
  {kind:"theory",body:"Para saber se uma opção atende uma faixa de demanda, identifique onde o custo ou a capacidade assume o valor mais desfavorável. Em uma função crescente, o maior custo em um intervalo fechado ocorre no extremo superior. Em funções com saltos ou trechos com inclinações diferentes, inclua os pontos de mudança. Uma estimativa média serve a um cenário típico, mas não garante que o orçamento resista ao pico."},
  {kind:"example",body:"Uma equipe prevê usar entre 28 e 45 unidades de um serviço. A custa 15+4q e B custa 75+2q. O empate ocorre em q=30. A vence em 28 e 29; B vence acima de 30. Com teto rígido de R$ 170, no pior caso A custa R$ 195 e B custa R$ 165. Assim B é a única escolha que garante o teto em toda a faixa, embora A seja mais econômica em parte dos cenários."},
  {kind:"example",body:"Prática resolvida: uma equipe usa duas máquinas. A processa 36 peças/h e exige 20 minutos de preparação; B processa 30 peças/h sem preparação. Em duas horas, A dispõe de 100 minutos úteis e processa 60 peças; B também processa 60. Para uma hora, A faz 24 e B faz 30; para três horas, A faz 96 e B faz 90. Os resultados supõem taxas constantes e contagem integral de peças. Síntese: confira unidades e hipóteses, compare opções viáveis e declare em qual horizonte sua recomendação vale."}
 ]),
 exercise("enem-vardec-transport", "Escolha com demanda variável", "O transporte A custa R$ 24 fixos mais R$ 3 por caixa. B custa R$ 72 fixos mais R$ 1 por caixa. Dê a decisão por menor custo para qualquer número inteiro não negativo de caixas. Se a demanda variar de 20 a 35 e o teto for R$ 110, indique qual opção garante o orçamento.", [
  ["Modelar as duas regras e achar o empate em 24 caixas.",35],
  ["Identificar A abaixo de 24, B acima de 24 e equivalência no empate.",30],
  ["No pior caso, comparar A=129 e B=107, justificando que apenas B garante o teto.",35]
 ]),
 exercise("enem-vardec-supplies", "Capacidade inteira com teto de compra", "Uma escola precisa de pelo menos 92 mudas. Cada bandeja traz 14 mudas e custa R$ 29. O orçamento é R$ 220. Quantas bandejas podem ser compradas cumprindo as duas restrições? E se a demanda aumentar em 10% sobre a quantidade inicial?", [
  ["Obter mínimo de 7 bandejas para 92 e máximo de 7 pelo orçamento.",45],
  ["Verificar que sete entregam 98 mudas ao custo de R$ 203.",20],
  ["Verificar que 101,2 exige ao menos 102 mudas inteiras, portanto 8 bandejas e R$ 232. A nova demanda é inviável no teto.",35]
 ]),
 exercise("enem-vardec-internet", "Franquia e custo por faixa", "A conexão A custa R$ 40 e inclui 10 GB, com R$ 5 por GB inteiro adicional. B custa R$ 4 por GB inteiro consumido, sem tarifa fixa. Determine a alternativa mais econômica para 8, 10, 14 e 20 GB. Explique se A pode ser estritamente mais barata para algum consumo inteiro.", [
  ["Escrever C_A=40 para q≤10 e C_A=5q−10 para q>10; C_B=4q.",35],
  ["Comparar, em ordem, B por R$ 32, empate a R$ 40, B por R$ 56 e B por R$ 80.",35],
  ["Justificar que A−B≥0 nos dois trechos, com igualdade somente em q=10.",30]
 ]),
 exercise("enem-vardec-water", "Escolha com margem de segurança", "Um evento precisa de 80 L de água na primeira hora e de 12 a 18 L a cada uma das três horas seguintes. A opção P entrega 125 L e custa R$ 96. Q entrega 140 L e custa R$ 108. O teto é R$ 112. Compare a escolha para 14 L por hora após a primeira e a escolha que garante atendimento em todos os cenários.", [
  ["Calcular 122 L no cenário de 14 L/h e escolher P pelo menor custo.",35],
  ["Calcular a demanda máxima 80+3·18=134 L.",30],
  ["Selecionar Q como única que cobre 134 L dentro do teto e explicitar que a decisão muda com a garantia desejada.",35]
 ])
] satisfies SeedMaterial[];

type Question = [slug: string, prompt: string, answer: string, distractors: [string,string,string], solution: string];
function pool(purpose: ObjectiveRow["purpose"], questions: Question[]): ObjectiveRow[] {
 const diagnostic = purpose === "diagnostic";
 const bands = diagnostic ? [1,2,3] as const : [1,1,2,2,3,3,2,3] as const;
 if (questions.length !== bands.length) throw new Error("ENEM decision pool size mismatch");
 return questions.map(([slug,prompt,answer,distractors,solution], index) => ({
  purpose, slug, prompt, answer, distractors, solution, difficulty: bands[index],
  dimension: index >= (diagnostic ? 2 : 6) ? "transfer" : "application"
 }));
}

export const objectiveVariationDecision = [
 ...pool("diagnostic", [
  ["crates","Caixas de 9 livros atendem um pedido de 32 livros. Qual menor número de caixas completas a comprar?","4",["3","5","32"],"Três caixas entregam só 27; quatro entregam 36."],
  ["cab","Uma corrida A cobra R$ 12 mais 3 por km e B cobra R$ 24 mais 1 por km. Qual fica mais barata em 8 km?","B, a R$ 32.",["A, a R$ 32.","A, a R$ 24.","Empatam a R$ 36."],"Em 8 km, A custa 36 e B custa 32."],
  ["demand-interval","Uma cozinha pode servir até 85 pessoas. A previsão varia de 70 a 90. O que deve mudar para garantir atendimento?","Elevar a capacidade em pelo menos 5 pessoas.",["Reduzir a capacidade para 70.","Construir a decisão com a média 80 somente.","Aumentar a capacidade em 20."],"O pior caso é 90, cinco acima da capacidade existente."]
 ]),
 ...pool("practice", [
  ["sandwich","Lanches custam R$ 7 cada. Quantos é possível comprar com R$ 50 no máximo?","7",["8","6","50"],"Sete custam 49; oito custam 56, acima do teto."],
  ["capacity","Um caminhão leva 120 caixas por viagem. Qual menor número de viagens para 370 caixas?","4",["3","2","5"],"Três viagens transportam 360 caixas. É preciso mais uma."],
  ["cross","Uma copiadora cobra C=6+0,8q e outra D=16+0,3q. Em quantas cópias ocorre empate?","20",["10","32","40"],"A equação é 0,5q=10, resolvida por q=20."],
  ["discount","Um item custa R$ 120. A loja A dá 15% de desconto sem frete. B dá R$ 22 de desconto e cobra R$ 7 de frete. Qual oferta custa menos?","A, a R$ 102.",["B, a R$ 98.","B, a R$ 101.","Empate em R$ 105."],"A custa 120·0,85=102. B custa 120−22+7=105."],
  ["capacity-rate","Uma fila exige processar 90 pedidos em 3 horas. A estação A gasta meia hora em calibração e processa 34/h. B começa imediatamente e processa 31/h. Qual atende ao prazo?","Só B.",["Só A.","As duas.","Nenhuma."],"A processa 34·2,5=85; B processa 31·3=93."],
  ["budget-band","Um plano cobra R$ 48 por até 6 aulas e R$ 11 pelas adicionais. Com R$ 100, quantas aulas cabem no máximo?","10",["9","11","15"],"Restam R$ 52; isso cobre quatro aulas adicionais, pois a quinta custa R$ 55 no total adicional."],
  ["same-marginal","Duas ofertas cobram o mesmo valor por item e têm cobranças fixas diferentes. Quando empatarão por quantidade?","Em nenhuma quantidade comum aos domínios.",["Quando a quantidade for zero.","Quando a quantidade exceder a maior taxa fixa.","Em todas as quantidades."],"A diferença entre preços é constante e igual à diferença não nula entre cobranças fixas."],
  ["goal","Uma rota barata leva 70 minutos. Outra mais cara leva 52. O compromisso exige chegar em até 60 minutos. Qual argumento sustenta a escolha?","A rota de 52 minutos é a única viável pelo prazo.",["A de 70 minutos é viável por ser mais barata.","Basta escolher a duração média das duas.","O preço zera a diferença de duração."],"A restrição de 60 minutos elimina a rota de 70 antes da comparação de preços."]
 ]),
 ...pool("module_check", [
  ["ticket-book","Um pacote de quatro ingressos custa R$ 70. Ingressos avulsos custam R$ 19 cada. Qual opção minimiza o gasto para quatro pessoas?","Pacote, com economia de R$ 6.",["Avulsos, com economia de R$ 6.","Pacote, com economia de R$ 19.","As duas custam R$ 76."],"Quatro ingressos avulsos custam R$ 76."],
  ["volume","Um fabricante precisa de 46 L. Compra galões de 10 L por R$ 35. Qual é a menor despesa em galões completos?","R$ 175",["R$ 140","R$ 161","R$ 210"],"São necessários cinco galões; 5·35=175."],
  ["per-unit","O plano A custa 30+2x e B custa 10+4x. Qual é mais econômico a partir de 11 unidades?","A",["B","Empate em todas as quantidades maiores que 10","Depende de arredondar a cobrança fixa"],"A−B=20−2x. A diferença é negativa quando x>10."],
  ["threshold","Uma máquina opera a 14 peças/min. Após 18 minutos deve ter produzido 260 peças. Quantas peças faltam?","8",["4","12","18"],"Ela produz 252 peças; faltam 260−252=8."],
  ["plan-worst","O consumo varia de 13 a 18 unidades. A cobra 18+7q e B cobra 80+3q. Qual plano garante um limite de R$ 138 em toda a faixa?","Somente B.",["Somente A.","Ambos.","Nenhum."],"No extremo 18, A=144 e B=134; ambos são crescentes."],
  ["rounding","Um serviço cobra R$ 8 por bloco começado de 15 minutos. Outro cobra R$ 0,52 por minuto inteiro. Qual é mais barato para 47 minutos?","O segundo, a R$ 24,44.",["O primeiro, a R$ 24.","O primeiro, a R$ 16.","Empate a R$ 32."],"O primeiro cobra quatro blocos, total R$ 32. O segundo cobra 47·0,52=24,44."],
  ["uncertainty","Um fornecedor é sempre mais barato que outro entre 25 e 40 peças. A demanda estimada é 35, mas pode subir a 50. Qual conclusão é justificada?","A preferência já está demonstrada até 40 peças; acima disso deve-se comparar novamente.",["O mesmo fornecedor é garantidamente melhor a 50.","Deve-se usar a média entre 35 e 50 como certeza.","Qualquer aumento de demanda inverte a preferência."],"O domínio onde se demonstrou a vantagem termina em 40. A decisão para 50 precisa de dados adicionais."],
  ["policy","O ônibus atende 42 pessoas e custa R$ 300. Uma van atende 18 e custa R$ 120. Para 36 pessoas, o gestor compara um ônibus a duas vans. Qual conclusão vale pelo menor custo sem exceder capacidade?","Duas vans, com economia de R$ 60.",["Um ônibus, porque uma van só acomoda 18.","Uma van, por R$ 120.","Empate a R$ 300."],"Duas vans acomodam 36 e custam 240, contra 300 do ônibus."]
 ]),
 ...pool("proficiency", [
  ["advance","Para um curso de R$ 250, a inscrição antecipada oferece redução de 8%. Qual preço deve entrar no orçamento de quem satisfaz o prazo?","R$ 230",["R$ 242","R$ 225","R$ 270"],"A redução vale 20; o saldo é 230."],
  ["tank","Um recipiente enche à taxa de 6 L/min e tem 42 L livres. Qual maior duração inteira para enchê-lo sem transbordar?","7 min",["6 min","8 min","36 min"],"O limite é 6t≤42, logo t≤7."],
  ["compare","Uma estação cobra 19+0,8q e outra 7+1,2q. Qual volume inteiro mínimo dá vantagem estrita à primeira?","31",["30","29","12"],"A primeira vence quando 12<0,4q, ou q>30."],
  ["bundles","Um pacote tem seis cadernos por R$ 42 e a unidade avulsa custa R$ 8. Qual o menor custo para exatamente oito cadernos?","R$ 58",["R$ 64","R$ 42","R$ 84"],"Um pacote mais dois avulsos custa 42+16=58. Oito avulsos custam 64."],
  ["longer","A máquina A faz 22 unidades/h após uma hora de ajuste. B faz 16 unidades/h, sem ajuste. Em um turno de 5 horas, qual produz mais?","A, por 8 unidades.",["B, por 8 unidades.","A, por 30 unidades.","Empate em 80."],"A opera por 4 h, produzindo 88. B produz 80."],
  ["two-constraints","Um aluguel custa R$ 32 fixos mais R$ 9 por hora inteira. O teto é R$ 91 e são necessárias pelo menos 5 horas. Quais durações são viáveis?","5 ou 6 horas",["Somente 5 horas","6 ou 7 horas","5, 6 ou 7 horas"],"Cinco horas custam 77; seis, 86; sete, 95. A duração mínima elimina valores menores que cinco."],
  ["switch-point","A alternativa X é mais barata antes de 25 unidades, e Y é mais barata depois de 25. Só há quantidades possíveis de 26 a 40. Como decidir se o objetivo é menor preço?","Escolher Y em toda a faixa viável.",["Escolher X porque fica mais barato em algumas quantidades.","Esperar medir 25 para decidir.","As alternativas empatam de 26 a 40."],"Toda a faixa viável está estritamente acima do ponto de mudança."],
  ["resilience","Um plano sai por R$ 130 em um cenário típico e R$ 180 no pior caso. O outro sai por R$ 145 e R$ 160. Um teto de R$ 165 é obrigatório. Qual decisão é defensável?","O segundo, considerando o pior caso.",["O primeiro, pelo custo típico somente.","Ambos garantem o teto.","Nenhum consegue operar abaixo do teto."],"Somente o maior custo do segundo continua abaixo de R$ 165."]
 ]),
 ...pool("retention", [
  ["sequence","Uma aula em grupo custa R$ 16 por aluno, sem taxa fixa. Qual despesa deve ser prevista para nove alunos?","R$ 144",["R$ 128","R$ 160","R$ 25"],"Multiplique nove alunos pelo preço individual: 9·16=144 reais."],
  ["minimum","Uma equipe precisa cortar 65 m de fita em tiras de 5 m. Quantas tiras inteiras correspondem ao total?","13",["12","14","65"],"Dividir o comprimento total pelo unitário dá 65/5=13 sem sobra."],
  ["distance","Entre dois estacionamentos, A custa 4+3h e B custa 10+2h. Qual é mais barato para 4 horas?","A, por R$ 16.",["B, por R$ 16.","Empate por R$ 18.","A, por R$ 14."],"Substituindo h=4, A=16 e B=18."],
  ["deliveries","Um veículo faz uma entrega a cada 12 minutos desde a partida. Qual o menor tempo para concluir sete entregas?","84 min",["72 min","60 min","96 min"],"Cada entrega consome 12 minutos; sete consomem 84."],
  ["envelope","Para 50 envelopes, A cobra R$ 32 por lote de 20, indivisível. B cobra R$ 1,75 por envelope. Se sobras forem permitidas, qual minimiza a despesa?","B, por R$ 87,50.",["A, por R$ 80.","A, por R$ 64.","Empate a R$ 96."],"A exige três lotes, total 96. B custa 50·1,75=87,50."],
  ["setup","Um projeto pede 100 peças em 6 horas. Sem preparação, a linha A faz 16 peças/h. B faz 20 peças/h após 45 minutos de preparo. Qual única linha atende?","B, com capacidade de 105 peças.",["A, com capacidade de 100 peças.","As duas atendem.","Nenhuma atende."],"A faz 96. B tem 5,25 h úteis e faz 105."],
  ["domain","Um fornecedor exige pedido mínimo de 100 unidades. A demanda é de 80 e comprar excedente é proibido. O preço unitário desse fornecedor é o menor. Como justificar a exclusão?","A quantidade viável não pertence ao domínio da oferta.",["O menor preço sempre torna a oferta viável.","Basta arredondar a demanda para 100.","A exigência do mínimo altera só a unidade monetária."],"Comprar 80 viola o mínimo e comprar 100 viola a proibição de excedentes."],
  ["benefit","A reforma A reduz um gasto mensal de R$ 200 para R$ 160 e custa R$ 600. A reforma B reduz para R$ 175 e custa R$ 250. Sem outros efeitos, qual traz maior economia líquida em 12 meses?","B, com R$ 50 líquidos.",["A, com R$ 480 líquidos.","A, com R$ 120 líquidos.","Empate sem economia."],"A economiza 12·40−600=−120. B economiza 12·25−250=50."]
 ])
];
