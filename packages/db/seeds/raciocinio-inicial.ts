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
];
