import type {SeedMaterial} from "./matematica-inicial.ts";
const sources={proportion:"https://openstax.org/books/elementary-algebra-2e/pages/8-9-use-direct-and-inverse-variation",linear:"https://openstax.org/books/college-algebra-2e/pages/4-2-modeling-with-linear-functions",stats:"https://openstax.org/books/introductory-statistics-2e/pages/2-formula-review"};
function reasoning(slug:string,skill:string,title:string,prompt:string,rubric:[string,number][],source:string):SeedMaterial{
 return {slug,skill,kind:"open_question",purpose:"independent_reasoning",title,family:slug,blocks:[{kind:"prompt",body:prompt},...rubric.map(([body,points])=>({kind:"rubric",body,points})),{kind:"reference",body:"Referência conceitual OpenStax, consultada em 16/12/2026. Questão e rubrica autorais do Atlas.",url:source,rights:"LINK_ONLY; sem reprodução da obra."}]};
}
export const reasoningMath=[
 reasoning("raciocinio-prop-composicao","ENEM-MT-16","Composição de duas relações inversas","Uma bomba enche um reservatório em tempo inversamente proporcional à sua vazão. O custo por litro de combustível consumido pela bomba é inversamente proporcional ao tempo de uso, por um desconto hipotético. Mostre que o custo por litro varia diretamente com a vazão sob essas hipóteses. Explique por que isso não prova que o custo total cresce na mesma proporção.",[
 ["Introduz V>0, t=k/V, c=h/t com constantes positivas e unidades coerentes.",35],
 ["Substitui e deriva c=(h/k)V; identifica proporcionalidade direta e justifica.",40],
 ["Distingue custo por litro de custo total c vezes quantidade de combustível, cuja dependência da vazão não foi informada.",25]],sources.proportion),
 reasoning("raciocinio-prop-dominio","ENEM-MT-16","Modelo inverso em domínio discreto","Um lote deve ser dividido igualmente entre n equipes de tamanho idêntico, sem perdas. A quantidade por equipe é q=120/n. Explique quais valores de n são admissíveis se o lote consiste em peças indivisíveis e cada equipe recebe pelo menos uma peça. Prove que aumentar n em 1 nem sempre produz uma diminuição de q do mesmo tamanho.",[
 ["Identifica n inteiro positivo divisor de 120, n≤120, e q inteiro positivo; pode listar divisores ou descrever conjunto.",35],
 ["Deriva q(n)-q(n+1)=120/[n(n+1)] quando ambos são admissíveis, ou compara dois pares admissíveis consecutivos com diferenças distintas (n=1,2 e 2,3).",40],
 ["Explica que a diferença depende de n; distingue taxa não constante de proporcionalidade inversa.",25]],sources.proportion),
 reasoning("raciocinio-afim-incerteza","ENEM-MT-19","Um ponto não determina uma reta","Um sensor registra 18 unidades no instante t=4. Dois técnicos propõem y=2t+10 e y=−3t+30. Explique como as duas propostas podem ser compatíveis com a medida, encontre a família de todos os modelos afins compatíveis e proponha uma segunda medida que permita distingui-los, incluindo a razão matemática.",[
 ["Verifica corretamente ambos os modelos em t=4.",20],
 ["Caracteriza y=a(t−4)+18 ou b=18−4a com a arbitrário real.",45],
 ["Justifica que uma medida em t≠4 identifica a taxa; exemplo t=5 dá 20 e 15 respectivamente.",35]],sources.linear),
 reasoning("raciocinio-afim-transformacao","ENEM-MT-19","Mudança de origem e leitura de inclinação","Uma medição de temperatura segue T(t)=24+1,5t em graus Celsius, t em horas. Um segundo técnico usa minutos contados a partir de duas horas após o início. Derive a expressão na nova variável u e explique por que o valor numérico da inclinação mudou sem alterar o comportamento físico.",[
 ["Estabelece t=2+u/60.",30],
 ["Obtém T=27+0,025u, com unidades e interpretação do intercepto.",40],
 ["Explica que 1,5 °C/h e 0,025 °C/min são a mesma taxa física; deslocamento de origem muda intercepto, não taxa física.",30]],sources.linear),
 reasoning("raciocinio-estat-combinacao","ENEM-MT-27","Média de grupos e ponderação","Uma turma A com 18 estudantes tem média 7, turma B com 30 tem média 9. Um relatório calcula média geral igual a 8. Demonstre se o valor está correto e deduza uma condição geral sob a qual a média simples de duas médias de grupo é igual à média conjunta.",[
 ["Soma as notas agregadas: 18×7+30×9=396; divide por 48 e obtém 8,25.",35],
 ["Escreve média conjunta (n₁m₁+n₂m₂)/(n₁+n₂).",25],
 ["Iguala a (m₁+m₂)/2 e deriva (n₁−n₂)(m₁−m₂)=0; interpreta igualdade dos tamanhos ou das médias.",40]],sources.stats),
 reasoning("raciocinio-estat-variancia","ENEM-MT-27","Dispersão após mudança de unidade","Uma série de temperaturas X tem média 20 °C e variância populacional 9 °C². Converte-se cada medida para Fahrenheit pela transformação Y=1,8X+32. Determine média e variância de Y e justifique a transformação da variância sem listar observações individuais.",[
 ["Calcula E(Y)=1,8×20+32=68 °F.",25],
 ["Mostra Y−E(Y)=1,8(X−E(X)); o deslocamento cancela.",40],
 ["Deriva Var(Y)=1,8²×9=29,16 °F²; não adiciona 32 à variância.",35]],sources.stats)
,
 reasoning("raciocinio-prop-escalas","ENEM-MT-16","Escala cartográfica e medida de área","Uma planta de uma praça usa escala linear 1:400. Um desenho ampliado por fotocópia tem todas as distâncias multiplicadas por 1,5. Determine a nova escala linear e a razão entre a área real e a área na cópia. Justifique por que a área não segue a mesma relação linear.",[
 ["Relaciona comprimento na cópia e comprimento original: c=1,5d; real=400d.",30],
 ["Obtém razão real/cópia 400/1,5=800/3; escala 3:800 ou 1:(800/3).",35],
 ["Eleva a razão linear ao quadrado: 640000/9; explica as duas dimensões com unidades compatíveis.",35]],sources.proportion),
 reasoning("raciocinio-prop-mistura","ENEM-MT-16","Mistura e conservação de soluto","Um recipiente contém 12 L de solução com concentração de soluto de 20 g/L. Acrescenta-se água pura sem retirar solução e supondo volumes aditivos. Determine a quantidade de água para obter 8 g/L e demonstre a relação entre concentração e volume final. Explique por que a concentração não é inversamente proporcional apenas à quantidade de água adicionada.",[
 ["Conserva a massa de soluto: 240 g.",30],
 ["Escreve c=240/(12+x), com x≥0; resolve x=18 L.",40],
 ["Justifica inversa em relação ao volume total e não a x isoladamente, inclusive em x=0.",30]],sources.proportion),
 reasoning("raciocinio-afim-envelope","ENEM-MT-19","Envelope de dois planos de consumo","Duas assinaturas custam A(q)=30+4q e B(q)=90+q para q≥0 unidades consumidas. Uma pessoa escolhe a mais barata para cada q. Encontre a função custo mínimo por intervalos, mostre que ela é contínua e explique por que não é uma única função afim.",[
 ["Iguala os planos e obtém q=20, custo130; compara sinais da diferença.",35],
 ["Descreve A para 0≤q≤20 e B para q≥20, com igualdade na fronteira.",35],
 ["Demonstra continuidade no ponto e mudança de inclinação 4 para 1, incompatível com uma única reta.",30]],sources.linear),
 reasoning("raciocinio-afim-triangulo","ENEM-MT-19","Área sob uma reta de interceptos","Uma reta com inclinação negativa corta os eixos positivos formando com eles um triângulo retângulo de área 12. Seu intercepto vertical vale o dobro do horizontal. Determine a equação da reta e explique por que, sem a segunda condição, a área não determinaria uma reta única.",[
 ["Com interceptos a>0 e b=2a, usa ab/2=12; obtém a=√12=2√3 e b=4√3.",40],
 ["Obtém inclinação −b/a=−2 e equação y=−2x+4√3.",35],
 ["Para só área, b=24/a com qualquer a>0, portanto infinitas retas.",25]],sources.linear),
 reasoning("raciocinio-estat-mediana","ENEM-MT-27","Média e mediana sob valor discrepante","Considere cinco observações ordenadas 2, 3, 4, 5, 6. Substitui-se o último valor por M≥6. Derive média e mediana em função de M, explique qual delas é mais sensível e indique uma situação em que cada medida é informativa sem considerar os valores discrepantes necessariamente inválidos.",[
 ["Obtém média (14+M)/5 e mediana 4.",35],
 ["Mostra crescimento linear da média e constância da mediana no domínio.",35],
 ["Discute média representando total por observação e mediana valor central resistente, com contexto ou exemplo coerente.",30]],sources.stats),
 reasoning("raciocinio-estat-inversao","ENEM-MT-27","Comparação agregada e por subgrupo","Em uma amostra hipotética, o método A tem 9 acertos em 10 casos simples e 20 em 100 difíceis; B tem 80 em 100 simples e 1 em 10 difíceis. Compare a taxa de acerto por tipo e no total. Explique matematicamente a aparente contradição e indique como comparar os métodos com ponderação comum.",[
 ["Calcula por tipo A=90% e 20%, B=80% e 10%; A supera B nos dois.",30],
 ["Calcula totais A=29/110 e B=81/110; B supera A no agregado.",30],
 ["Explica pesos distintos de casos; propõe mesmos pesos, por exemplo 50% cada, A=55% e B=45%, sem concluir causalidade.",40]],sources.stats)
];
