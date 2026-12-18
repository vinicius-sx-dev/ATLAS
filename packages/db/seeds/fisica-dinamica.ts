import type {SeedBlock,SeedMaterial} from "./matematica-inicial.ts";
const base="https://openstax.org/books/university-physics-volume-1/pages/";
const ref=(section:string,body:string):SeedBlock=>({kind:"reference",body,url:base+section,rights:"LINK_ONLY — referência conceitual; texto e exercícios originais do Atlas, sem reprodução."});
const theory=(body:string):SeedBlock=>({kind:"theory",body});
const formula=(body:string):SeedBlock=>({kind:"formula",body});
const example=(body:string):SeedBlock=>({kind:"example",body});
const fig=(section:string,body:string):SeedBlock=>({kind:"figure",body,url:base+section,rights:"LINK_ONLY — consultar a representação na fonte original."});
const reasoning=(slug:string,title:string,prompt:string,rubric:[string,number][],section:string):SeedMaterial=>({slug,skill:"ITA-FIS-04",kind:"open_question",purpose:"independent_reasoning",title,family:slug,blocks:[{kind:"prompt",body:prompt},...rubric.map(([body,points])=>({kind:"rubric",body,points})),ref(section,"OpenStax University Physics Vol. 1, seção de referência; consultada em 17/12/2026.")]});
export const dynamicsContent:SeedMaterial[]=[
 {slug:"dinamica-leis-newton",skill:"ITA-FIS-04",kind:"lesson",title:"Leis de Newton: do diagrama de forças à aceleração",blocks:[
 theory("Objetivos: identificar o corpo ou sistema escolhido, separar velocidade de aceleração e determinar a resultante das forças externas em um referencial inercial. Pré-requisitos: vetores, decomposição trigonométrica, unidades SI e cinemática com aceleração constante. Massa é uma propriedade inercial, medida em quilogramas; peso é uma força gravitacional local, medida em newtons."),
 theory("A primeira lei estabelece a classe de referenciais inerciais: um corpo com força externa resultante nula mantém seu vetor velocidade. Ele não precisa estar parado. A segunda lei relaciona a taxa de variação da quantidade de movimento à resultante; para massa constante, a resultante é o produto da massa pela aceleração. A terceira lei descreve pares de interação entre corpos distintos; não se deve somar ação e reação sobre um único corpo."),
 formula("ΣF⃗_ext = dp⃗/dt; p⃗ = m v⃗; para m constante, ΣF⃗_ext = m a⃗. Peso P⃗ = m g⃗. Se A exerce F⃗_AB em B, então B exerce F⃗_BA = −F⃗_AB em A."),
 theory("Procedimento: (1) escolha o sistema e o referencial; (2) liste apenas forças que atuam sobre o sistema; (3) desenhe setas com rótulos e escolha eixos; (4) projete cada força; (5) escreva as equações independentes por componente, incluindo vínculos geométricos; (6) resolva, verifique unidades, sinais, casos-limite e contato físico. Normal é uma reação perpendicular, não necessariamente igual ao peso. Tensão atua ao longo do fio; sua igualdade em segmentos depende das hipóteses de fio e polia ideais."),
 example("Caixa de 4 kg em superfície horizontal recebe 22 N à direita e 6 N à esquerda. Na vertical há apenas peso e normal, que se equilibram. Na horizontal a resultante é 16 N; a=4 m/s². Se v0=−2 m/s (para a esquerda), após 0,5 s sua rapidez é zero, mas a aceleração continua para a direita enquanto as forças persistirem."),
 example("Dois blocos de 3 e 7 kg encostados em piso sem atrito, com 40 N aplicados ao menor. Para o sistema, forças de contato internas se cancelam e a=4 m/s². Isolando o maior: contato=7×4=28 N. Isolando o menor: 40−28=12=3×4. O par de contato tem sentidos opostos entre os blocos; nenhuma das forças se cancela no diagrama de um único bloco."),
 example("Pessoa de massa 60 kg num elevador que sobe desacelerando à razão de 2 m/s²: tomando eixo vertical positivo para cima, a=−2 m/s². Com g=10, N−600=−120, logo N=480 N. Subir não implica aceleração positiva. Quando a cabine está em queda livre, N=0; a ausência de normal não significa ausência de gravidade."),
 fig("5-3-newtons-second-law","Consulte as representações de forças da seção. Refaça o diagrama para os dois blocos: desenho do sistema inteiro e dois desenhos isolados. Trace as componentes horizontais e confira o par de interação."),
 theory("Erros comuns: usar velocidade em lugar de aceleração; confundir força total com uma das forças; aplicar m·g à horizontal; contar reação sobre o corpo errado; impor N=mg em plano inclinado ou elevador. Contraexemplo: em movimento circular uniforme a rapidez é constante, mas a direção da velocidade varia, portanto a resultante não é nula."),
 example("Autoexplicação: um cabo puxa um carrinho de 6 kg com 30 N à direita, oposição de 12 N. Determine a=3 m/s² e explique como a direção da velocidade inicial pode ser diferente da aceleração. Em seguida resolva os itens independentes no banco, sem consultar os exemplos."),
 ref("5-summary","OpenStax University Physics Volume 1, capítulo 5. Consultado em 17/12/2026."),
 ref("5-5-newtons-third-law","OpenStax, seção 5.5, pares de interação.")
 ]},
 {slug:"dinamica-vinculos-atrito",skill:"ITA-FIS-04",kind:"lesson",title:"Atrito, planos inclinados e sistemas vinculados",blocks:[
 theory("Objetivos: formular as restrições de atrito estático, distinguir atrito cinético e resolver sistemas ligados por fio ideal ou contato. Pré-requisitos: leis de Newton, vetores, seno e cosseno. Modelamos blocos como partículas, superfícies rígidas, coeficientes de atrito constantes e movimento no plano; modelos reais podem exigir deformação, rolamento ou variação do coeficiente."),
 formula("0 ≤ |f_s| ≤ μ_s N; |f_k| = μ_k N. Em plano inclinado de ângulo θ sem outras forças perpendiculares, N=mg cosθ. Se o bloco desliza para baixo, a=g(senθ−μ_k cosθ) com eixo positivo para baixo. O sinal deve ser deduzido após definir o movimento, não presumido."),
 theory("Atrito estático é adaptativo: primeiro calcule a força necessária para impedir movimento relativo na interface; só depois compare com μsN. Se o valor requerido excede o máximo, o repouso não é compatível com as hipóteses. Em deslizamento, o atrito cinético opõe a velocidade relativa de contato, não necessariamente a velocidade do centro de massa."),
 example("Uma caixa de 10 kg, g=10, μs=0,45 em piso horizontal recebe 35 N na horizontal: N=100 N, máximo estático 45 N. Portanto f_s=35 N e a=0. Se a força passar a 60 N e μk=0,3, o modelo em deslize dá f_k=30 N e a=(60−30)/10=3 m/s²."),
 example("Um plano tem senθ=0,6 e cosθ=0,8. Uma caixa repousa se μs≥senθ/cosθ=0,75 na ausência de outras forças. Com μs=0,5, não pode permanecer parada. Durante a descida com μk=0,25 e g=10, a=10(0,6−0,2)=4 m/s². Verifique se a projeção do peso e o sentido do atrito são coerentes."),
 example("Sistema com massa de 6 kg em mesa sem atrito e massa pendente de 4 kg, unidos por fio e polia ideais. A restrição do comprimento dá acelerações de mesmo módulo. T=6a na mesa; 40−T=4a na massa suspensa. Somando: 40=10a; a=4 m/s² e T=24 N. A tensão é interna ao sistema completo, mas indispensável para descrever cada corpo."),
 example("Se o bloco de 6 kg deslizar em piso com μk=0,2, a oposição é 12 N. Agora 40−12=10a: a=2,8 m/s², T=6a+12=28,8 N. Apesar de a diminuir, T aumenta. É um bom teste para evitar inferir todos os efeitos pela intuição."),
 fig("6-2-friction","Consulte os diagramas de atrito da seção. Para um novo desenho de rampa, marque componentes do peso paralela e perpendicular, normal e atrito. Desenhe os eixos inclinados antes de escrever as equações."),
 theory("Limites: a condição de contato N≥0 deve ser verificada. Um cálculo de normal negativa revela perda de contato, não uma força de adesão automaticamente disponível. A igualdade de trações requer corda ideal e polia ideal; com inércia rotacional, tensões podem diferir. Resolver por força total do sistema é válido apenas se as restrições de aceleração estiverem corretamente estabelecidas."),
 example("Prática sem consultar o gabarito: em rampa de 45°, qual μs mínimo para impedir deslizamento? Justifique pelo equilíbrio das componentes e obtenha μs≥1. Em seguida examine o caso de força externa paralela à rampa e escreva a força de atrito requerida."),
 ref("6-2-friction","OpenStax University Physics Volume 1, seção 6.2. Consultado em 17/12/2026."),
 ref("5-3-newtons-second-law","OpenStax, seção 5.3, resultante e aceleração.")
 ]},
 reasoning("dinamica-raciocinio-contato","Contato em três blocos","Três blocos de 2, 3 e 5 kg estão encostados nessa ordem em mesa sem atrito. Uma força horizontal de 40 N empurra o bloco de 2 kg em direção aos outros. Derive a aceleração comum e as duas forças de contato; explique por que as forças internas se cancelam somente ao considerar o sistema completo.",[
 ["Obtém a=40/10=4 m/s² a partir da resultante externa.",30],
 ["Isola 5 kg para contato C23=20 N; isola 3+5 kg para C12=32 N. Aceitar método equivalente.",45],
 ["Identifica pares opostos em corpos diferentes e explica o cancelamento somente no sistema agregado.",25]],"5-3-newtons-second-law"),
 reasoning("dinamica-raciocinio-limiar","Atrito estático e troca de regime","Uma caixa de 8 kg em mesa tem μs=0,5 e μk=0,3, g=10. A força horizontal aumenta lentamente desde zero até 50 N. Derive a expressão do módulo da força de atrito antes e depois do início do movimento e a aceleração quando a força vale 50 N. Justifique a hipótese de movimento.",[
 ["Calcula N=80 N e f_s máximo=40 N.",25],
 ["Para F≤40 N, estática possível com f_s=F e a=0; para F>40, inicia deslizamento com f_k=24 N.",45],
 ["Calcula a=(50−24)/8=3,25 m/s²; distingue o limiar e a região cinética.",30]],"6-2-friction"),
 reasoning("dinamica-raciocinio-atwood-tensao","Máquina de Atwood com massas simbólicas","Duas massas positivas m e M, M>m, são conectadas por fio ideal em polia ideal. Obtenha simbolicamente a aceleração e a tensão, verificando o limite em que M se aproxima de m. Explicite os sentidos escolhidos.",[
 ["Escreve Mg−T=Ma e T−mg=ma com sentidos coerentes.",35],
 ["Obtém a=(M−m)g/(M+m) e T=2Mm g/(M+m).",45],
 ["No limite M→m, a→0 e T→mg; explica equilíbrio sem confundir velocidade com aceleração.",20]],"5-3-newtons-second-law"),
 reasoning("dinamica-raciocinio-forca-variavel","Impulso a partir de gráfico","Uma força resultante sobre uma massa de 5 kg aumenta linearmente de 0 a 20 N nos dois primeiros segundos e cai linearmente a zero nos três segundos seguintes. O corpo estava em repouso. Calcule o impulso total e a velocidade final, demonstrando a relação com a área do gráfico. Explique por que usar a força máxima durante todo o intervalo é incorreto.",[
 ["Decompõe área em dois triângulos: 20 N·s e 30 N·s, total 50 N·s.",40],
 ["Relaciona J=Δp=mΔv e obtém v=10 m/s, na direção da força.",35],
 ["Explica variação temporal e erro de usar F máxima×5; aceita integração por função por partes.",25]],"9-2-impulse-and-collisions")
];
