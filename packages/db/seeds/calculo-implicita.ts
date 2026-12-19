import type {SeedMaterial,SeedBlock} from "./matematica-inicial.ts";
const skill="MIT1801-CALC-02";
const ref:SeedBlock={kind:"reference",body:"MIT OpenCourseWare 18.01SC, Fall 2010, Unidade 1 Parte B, sessões 13–20. Programa histórico consultado nesta rodada. Conteúdo e problemas Atlas originais, sem vínculo de certificação com MIT.",url:"https://ocw.mit.edu/courses/18-01sc-single-variable-calculus-fall-2010/pages/1.-differentiation/part-b-implicit-differentiation-and-inverse-functions/",rights:"LINK_ONLY — referência ao programa e à consulta, não reprodução."};
const b=(kind:string,body:string):SeedBlock=>({kind,body});
const lesson=(slug:string,title:string,blocks:SeedBlock[]):SeedMaterial=>({slug,skill,title,kind:"lesson",blocks:[...blocks,ref]});
const open=(slug:string,title:string,prompt:string,criteria:[string,number][]):SeedMaterial=>({slug,skill,title,kind:"open_question",purpose:"independent_reasoning",family:slug,level:"higher_education",levelReason:"Resolução fundamentada de cálculo diferencial universitário: Unidade 1B do MIT 18.01SC.",blocks:[b("prompt",prompt),...criteria.map(([body,points])=>({kind:"rubric",body,points})),ref]});
export const implicitContent:SeedMaterial[]=[
lesson("grad-implicit-branches","Derivação implícita e ramos locais de curvas",[
 b("theory","Objetivos: diferenciar relações entre x e y sem isolar explicitamente y, identificar condições de validade da fórmula da inclinação, distinguir regularidade local e global e calcular uma segunda derivada. Pré-requisitos: derivada, regra da cadeia, produto, álgebra e tangente. Uma equação F(x,y)=0 pode descrever uma curva que não é o gráfico global de uma função. Pense em percorrer somente um pequeno trecho cuja coordenada y depende de x."),
 b("theory","Se y=y(x) é diferenciável e F é continuamente diferenciável perto de um ponto da curva, diferenciar a identidade F(x,y(x))=0 dá F_x+F_y y'=0. Quando F_y não é zero, y'=−F_x/F_y. Em um ponto de solução com F_y≠0, o teorema da função implícita justifica a existência local de um ramo diferenciável; não garante que exista um único ramo para todos os x. A notação F_x é a derivada parcial tratando y como constante."),
 b("example","Na elipse 9x²+4y²=36, o ponto (0,3) pertence à curva. Diferenciar dá 18x+8yy'=0; se y≠0, y'=−9x/(4y). No ponto (0,3) a inclinação é zero, e a tangente é y=3. Em (2,0), o denominador zera, mas a curva não desaparece: podemos resolver localmente x como função de y, com dx/dy=0. A tangente geométrica é vertical, x=2."),
 b("example","Considere x²y+y³=10 nas proximidades de (1,2). É solução porque 2+8=10. A regra do produto fornece 2xy+x²y'+3y²y'=0. Então y'=−2xy/(x²+3y²), que em (1,2) é −4/13. A condição x²+3y²≠0 permite o ramo local. A tangente é y−2=−(4/13)(x−1)."),
 b("theory","A segunda derivada pode ser obtida diferenciando novamente a identidade original. Em x²+y²=R², derive 2x+2yy'=0 e depois 2+2(y')²+2yy''=0. Isso resulta y''=−[1+(y')²]/y, quando y≠0, equivalente a −R²/y³. O sinal distingue a concavidade dos ramos superior e inferior. Não trate y' como constante na segunda derivação."),
 b("example","Contraexemplo à divisão automática: y²=x² em (0,0). Os ramos y=x e y=−x cruzam-se. F_x=F_y=0 e a expressão −F_x/F_y fica indeterminada. A equação não seleciona uma única inclinação; o ponto tem duas tangentes de ramos diferentes. Uma indeterminação algébrica deve ser investigada, não convertida em zero."),
 b("theory","Aplicação: estabelecer sensibilidades entre variáveis vinculadas por uma restrição. Para um retângulo de área A constante, largura w e altura h satisfazem wh=A. Com w>0, dh/dw=−h/w. A relação instantânea não representa uma queda linear de altura em todo o domínio; depende do ponto. Erros comuns: esquecer y' na derivada de y² e ignorar a regra do produto para xy."),
 b("example","Prática comentada: em x³+2y³=10 no ponto (2,1), a expressão 3x²+6y²y'=0 dá y'=−2. Como 6y²≠0, há ramo local e tangente y−1=−2(x−2). Síntese: verificar pertencimento, derivar com cadeia, agrupar y', checar denominador e interpretar a inclinação.")
]),
lesson("grad-inverse-logarithmic","Inversas, exponenciais e derivação logarítmica",[
 b("theory","Objetivos: estabelecer a derivada de uma função inversa, escolher ramos de funções trigonométricas, derivar potências de expoente variável, interpretar as restrições de domínio. Pré-requisitos: funções injetivas, composição, logaritmos naturais, regra da cadeia. A inversa desfaz f em seu contradomínio restrito à imagem; f⁻¹ não significa 1/f."),
 b("theory","Se g=f⁻¹ e a função f é diferenciável perto de a com f'(a)≠0 e é localmente inversível, a razão incremental de g em b=f(a) é o recíproco da razão incremental de f em a. Portanto g'(b)=1/f'(a). Geometricamente, refletir no eixo diagonal y=x troca subida e deslocamento horizontal. A fórmula exige derivada não nula e ponto na imagem."),
 b("example","Se f(x)=2x+x³, f'(x)=2+3x²>0 e f é estritamente crescente. Para b=12, f(2)=12; g'(12)=1/(2+12)=1/14. Não precisamos resolver explicitamente a equação cúbica para todos os valores. Para f(x)=x³, a condição falha em zero: g(x)=∛x tem tangente vertical nesse ponto."),
 b("theory","O seno restrito a [−π/2,π/2] tem inversa arcsen com domínio [−1,1]. A identidade sen y=x fornece cos y·y'=1. No interior do ramo escolhido, cos y=√(1−x²)>0, logo (arcsen x)'=1/√(1−x²). Para arccos, o ramo em [0,π] dá derivada negativa da mesma magnitude. A tangente restrita a (−π/2,π/2) dá arctan, de derivada 1/(1+x²)."),
 b("example","Derivar arccos(2x−1) para 0<x<1: −2/√(1−(2x−1)²). O domínio aberto é necessário para a fórmula finita. Substituir x=1 diretamente gera divisão por zero, não uma derivada nula. Também não se deve trocar arcsen x por 1/sen x: são funções distintas."),
 b("theory","Exponenciais e logaritmos: d(a^x)/dx=a^x ln a para a>0, usando a^x=e^(x ln a). Se y=u(x)^{v(x)} e u>0, tomar ln y=v ln u; derivar dá y'/y=v' ln u+v u'/u. Essa técnica também simplifica produtos e quocientes de fatores positivos. Se o produto puder ser negativo, considerar ln|y| somente em intervalos onde y≠0."),
 b("example","Se y=(1+x²)^(sen x), a base é sempre positiva. ln y=sen x·ln(1+x²); derivando, y'=y[cos x·ln(1+x²)+2x sen x/(1+x²)]. Não use apenas a regra de potência n x^(n−1) pois o expoente depende de x. Como aplicação, y=5^(−t) tem taxa −ln(5)·5^(−t), e não −5^(−t) sem o fator de escala."),
 b("theory","As funções hiperbólicas também aparecem nessa unidade: senh x=(e^x−e^(−x))/2 e cosh x=(e^x+e^(−x))/2. Diferenciar as exponenciais mostra que (senh x)' = cosh x e (cosh x)' = senh x, com sinais diferentes das correspondentes trigonométricas. A identidade cosh²x−senh²x=1 resulta da diferença de quadrados."),
 b("example","Prática comentada: f(x)=ln x+x em x>0. Como f(1)=1 e f'(1)=2, (f⁻¹)'(1)=1/2. Em paralelo derive x^(√x), x>0: ln y=√x ln x, então y'=y[(ln x)/(2√x)+1/√x]. Síntese: escolha domínio, aplique a identidade da inversa ou o logaritmo e confirme se o resultado possui sentido no ponto.")
]),
open("grad-implicit-cubic-curve","Curva implícita e tangente","Na curva x²+xy+2y²=16, trabalhe no ponto (2,2). Justifique a existência de um ramo local y(x), calcule y' e y'' no ponto e escreva a tangente.",[
 ["Verifica 4+4+8=16; F_y=x+4y=10 no ponto, não nulo, aplicando condição local.",25],
 ["Deriva 2x+y+(x+4y)y'=0 e obtém y'=−6/10=−3/5.",25],
 ["Deriva novamente: 2+2y'+4(y')²+(x+4y)y''=0; substitui e obtém y''=−28/125. Aceitar método equivalente.",35],
 ["Tangente y−2=−3(x−2)/5, com interpretação de inclinação.",15]
]),
open("grad-implicit-inverse-proof","Prova da derivada da inversa","Se f é continuamente diferenciável e estritamente crescente perto de a, com f'(a)>0, demonstre pela definição de derivada a fórmula para (f⁻¹)'(f(a)). Explique por que retirar a condição f'(a)>0 pode invalidar a fórmula, com contraexemplo.",[
 ["Define b=f(a), g=f⁻¹ no intervalo local; usa continuidade da inversa para g(b+h)→a.",25],
 ["Escreve [g(b+h)−a]/h=(g(b+h)−a)/(f(g(b+h))−f(a)), h≠0.",30],
 ["Passa ao limite da razão recíproca com denominador tendendo a f'(a)>0; conclui 1/f'(a).",25],
 ["Exemplo f(x)=x³ em a=0, inversa ∛x e razão divergente 1/|h|^(2/3), ou equivalente.",20]
]),
open("grad-implicit-power-analysis","Diferenciação logarítmica e domínio","Para x>0, considere y=(x+1)^(1/x). Obtenha y' e prove que y é estritamente decrescente em x>0, usando uma desigualdade para ln(1+x) ou o teorema do valor médio.",[
 ["Identifica y>0, ln y=ln(1+x)/x.",20],
 ["Deriva y'/y=[x/(1+x)−ln(1+x)]/x².",30],
 ["Prova ln(1+x)>x/(1+x): derivada de ln(1+x)−x/(1+x) é x/(1+x)²>0 e valor em zero é 0; ou método equivalente.",35],
 ["Conclui y'<0 em todo x>0, portanto estritamente decrescente.",15]
]),
open("grad-implicit-tangent-singular","Ramos locais versus tangentes verticais","Compare a curva x²+4y²=4 perto de (2,0) com a curva y²=x⁴ perto de (0,0). Em cada uma, explique se é possível representar toda a curva localmente como y(x) e determine a(s) tangente(s) geométrica(s) no ponto.",[
 ["Na elipse identifica y=±√(4−x²)/2, dois ramos, F_y=0 e não há único gráfico y(x).",25],
 ["Representa x como 2√(1−y²), dx/dy=0 em zero, tangente x=2.",25],
 ["Na segunda curva identifica y=±x²; dois ramos distintos para x≠0, logo não é gráfico único.",25],
 ["Inclinações ±2x tendem ambas a zero, tangente comum y=0; explica que indeterminação da fórmula não determina singularidade ou inclinação.",25]
])
];
