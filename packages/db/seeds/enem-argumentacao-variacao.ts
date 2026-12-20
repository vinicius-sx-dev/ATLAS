import type {SeedBlock, SeedMaterial} from "./matematica-inicial.ts";

const skill = "ENEM-MT-17";
const reference: SeedBlock = {
 kind: "reference",
 body: "INEP, Matriz de Referência do ENEM, Matemática, habilidade H17. Desenvolvimento original Atlas.",
 url: "https://download.inep.gov.br/download/enem/matriz_referencia.pdf",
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

export const variationArgumentContent = [
 lesson("enem-vararg-bases", "Como sustentar uma comparação de variações", [
  {kind:"theory",body:"Objetivos: comparar mudanças absolutas e relativas, identificar a base de uma porcentagem e justificar qual comparação responde à pergunta. Pré-requisitos: frações, porcentagens e leitura de tabelas. Se uma quantidade passa de a para b, sua mudança absoluta é b−a, na unidade original. Para a>0, a taxa relativa é (b−a)/a. Quantidades que começam em patamares diferentes podem produzir rankings diferentes conforme a medida. A taxa relativa fica indefinida quando o valor inicial é zero."},
  {kind:"example",body:"Duas bibliotecas aumentaram seus empréstimos mensais: Norte passou de 240 a 300, Sul de 80 a 112. A Norte ganhou 60 e cresceu 25%; a Sul ganhou 32 e cresceu 40%. Se a pergunta é quem adicionou mais empréstimos, a Norte lidera. Se a pergunta é quem mais cresceu em relação ao próprio movimento, a Sul lidera. Registre no argumento tanto a unidade (empréstimos mensais) quanto a base de cada percentual."},
  {kind:"theory",body:"Quando a quantidade inicial e final já são porcentagens, a subtração mede pontos percentuais. A taxa relativa divide essa diferença pela porcentagem inicial. Para mudanças sucessivas sobre bases variáveis, multiplique fatores. Uma alta de r seguida de queda s leva ao fator (1+r)(1−s), com taxas em forma decimal. Isso difere de aplicar r−s à base original."},
  {kind:"example",body:"A participação de viagens de bicicleta passou de 8% para 12%. A diferença é 4 pontos percentuais; o crescimento relativo da participação é 4/8=50%. Como o total de viagens pode ter mudado, essas participações sozinhas deixam em aberto o número de viagens de bicicleta. Se eram 1000 viagens totais antes e 600 depois, as contagens são 80 e 72, uma queda de 8 apesar da participação maior."},
  {kind:"example",body:"Prática resolvida: um indicador de 250 sobe 20% e depois cai 20%. Ele passa a 300 e em seguida a 240, queda líquida de 10 ou 4%. A alta foi de 50 e a queda de 60 devido às bases diferentes. Para voltar de 240 a 250 seria necessário crescer 10/240, cerca de 4,17%. Síntese: escolha uma medida que corresponda à afirmação, explicite seu denominador e confira o sentido da variação."}
 ]),
 lesson("enem-vararg-rates", "O que taxas médias e tabelas permitem concluir", [
  {kind:"theory",body:"Objetivos: comparar taxas médias em intervalos de durações diferentes, reconhecer hipóteses de extrapolação e avaliar uma afirmação com evidência ou contraexemplo. Pré-requisitos: divisão, leitura de tabelas e dependência funcional. Entre instantes t₁<t₂, a taxa média é (valor final−valor inicial)/(t₂−t₁). Sua unidade combina as unidades das duas grandezas. Ela resume o intervalo inteiro; medições apenas nos extremos deixam a trajetória interna indeterminada."},
  {kind:"example",body:"Uma cisterna tinha 100 L às 8h, 140 L às 10h e 170 L às 13h. As médias são 20 L/h no primeiro trecho e 10 L/h no segundo. No período todo, a média é 70 L/5 h=14 L/h. Calcular (20+10)/2 daria 15 L/h e trataria incorretamente os trechos como se tivessem a mesma duração. A média de 14 equivale a ponderar cada taxa pela duração de seu trecho."},
  {kind:"theory",body:"Uma relação diretamente proporcional tem a forma y=kx e exige razão y/x constante para x≠0. Uma relação afim y=a+bx tem inclinação constante, mas pode ter valor inicial diferente de zero. Uma tabela pode refutar um modelo com um único contraexemplo. Uma tabela finita compatível com um modelo sustenta seu uso nos pontos observados; prever fora deles demanda uma hipótese adicional ou informação sobre o mecanismo."},
  {kind:"example",body:"Uma gráfica cobra R$ 18 por 5 cópias e R$ 28 por 10. Com uma cobrança inicial fixa e um preço unitário constante, a inclinação seria R$ 2 por cópia e o valor inicial seria R$ 8. Os custos observados por cópia são R$ 3,60 e R$ 2,80, o que refuta a proporcionalidade direta. Sob a hipótese afim, 20 cópias custariam R$ 48. Descontos a partir de certa quantidade poderiam invalidar essa projeção."},
  {kind:"example",body:"Prática resolvida: dois sensores medem 12 e 18 unidades nos minutos 0 e 3. Um caminho compatível registra 12,14,16,18 a cada minuto. Outro registra 12,17,13,18. Ambos têm taxa média de 2 unidades/minuto, e apenas o primeiro tem acréscimos constantes. Síntese: normalize por intervalo, declare a hipótese do modelo e teste se outra trajetória também explica os dados."}
 ]),
 exercise("enem-vararg-routes","Mudança de participação e de contagem","Em abril houve 500 entregas e 16% foram feitas de bicicleta. Em maio houve 350 entregas, das quais 20% por bicicleta. Uma pessoa afirma que houve mais entregas de bicicleta em maio. Avalie a afirmação e expresse a mudança da participação em pontos percentuais.",[
  ["Calcular 80 entregas de bicicleta em abril e 70 em maio.",40],
  ["Refutar a afirmação pela queda de 10 entregas e identificar a mudança de base.",35],
  ["Apurar aumento de 4 pontos percentuais na participação.",25]
 ]),
 exercise("enem-vararg-harvest","Comparação de produtividade em dois períodos","Um grupo colheu 63 caixas em 3 horas e depois 169 caixas em 13 horas. Compare as taxas e calcule a taxa total. Julgue a afirmação de que a taxa total é a média aritmética simples das taxas dos dois períodos.",[
  ["Obter 21 e 13 caixas/hora, identificando o primeiro período como mais produtivo por hora.",35],
  ["Obter 232/16=14,5 caixas/hora.",35],
  ["Explicar que 17 caixas/hora atribuiria pesos iguais a trechos de durações diferentes.",30]
 ]),
 exercise("enem-vararg-maintenance","Acréscimo seguido de abatimento","O preço de uma manutenção subiu de R$ 400 em 15%. Depois foi concedido abatimento de 10% sobre o preço reajustado. A empresa anuncia que o preço líquido ficou 5% acima do inicial. Avalie o anúncio com fatores e determine o valor final.",[
  ["Identificar os fatores 1,15 e 0,90 e suas respectivas bases.",30],
  ["Calcular R$ 414 e aumento líquido de 3,5%.",40],
  ["Explicar por que subtrair diretamente as taxas dá a conclusão incorreta.",30]
 ]),
 exercise("enem-vararg-reservoir","Limite de uma previsão linear","Um reservatório mede 52 L ao meio-dia e 34 L às 15h. Uma pessoa prevê 16 L às 18h. Dê a hipótese que sustenta a previsão e dois valores distintos possíveis às 18h, ambos compatíveis com as medições e com um volume não crescente.",[
  ["Calcular a taxa média de −6 L/h de 12h a 15h.",25],
  ["Explicitar a hipótese de manutenção da taxa no novo intervalo.",35],
  ["Fornecer dois valores entre 0 e 34 L inclusive e justificar a compatibilidade, por exemplo 16 L e 34 L com perda constante ou interrupção após 15h.",40]
 ])
] satisfies SeedMaterial[];
