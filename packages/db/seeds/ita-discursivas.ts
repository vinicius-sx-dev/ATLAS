import type {SeedMaterial} from "./matematica-inicial.ts";
// Original problems and worked rubrics; exam scenarios are mathematical models,
// not asserted experimental observations. References are conceptual, not copied.
const M="https://openstax.org/books/precalculus-2e/pages/preface";
const F="https://openstax.org/books/university-physics-volume-1/pages/preface";
const E="https://openstax.org/books/university-physics-volume-2/pages/preface";
const O="https://openstax.org/books/university-physics-volume-3/pages/preface";
const Q="https://openstax.org/books/chemistry-2e/pages/preface";
type Subject="Matemática"|"Física"|"Química";
export const itaWrittenDrafts: (SeedMaterial&{subject:Subject})[]=[];
function add(subject:Subject,skill:string,slug:string,title:string,prompt:string,criteria:[string,string,string],source:string,topic:string){
 const family="ita-written-2027-"+slug;
 itaWrittenDrafts.push({subject,skill,slug:family,family,kind:"open_question",purpose:"institutional_written",title,
 level:"military_advanced",levelReason:"Problema autoral discursivo com múltiplas etapas de raciocínio e justificativa em "+topic+". Classificação editorial proposta; dificuldade e equivalência com o ITA não calibradas.",
 blocks:[{kind:"prompt",body:prompt},...criteria.map((body,i)=>({kind:"rubric",body,points:[30,35,35][i]})),
 {kind:"reference",body:"OpenStax — referência conceitual sobre "+topic+". Enunciado, parâmetros e resolução originais do Atlas.",url:source,rights:"LINK_ONLY — referência bibliográfica, sem reprodução do livro."}]});
}
const m=(n:string,slug:string,title:string,p:string,c:[string,string,string],topic:string)=>add("Matemática","ITA-MAT-"+n,slug,title,p,c,M,topic);
const f=(n:string,slug:string,title:string,p:string,c:[string,string,string],topic:string,source=F)=>add("Física","ITA-FIS-"+n,slug,title,p,c,source,topic);
const q=(n:string,slug:string,title:string,p:string,c:[string,string,string],topic:string)=>add("Química","ITA-QUI-"+n,slug,title,p,c,Q,topic);
m("01","restos-potencias","Periodicidade modular e contagem","Determine todos os inteiros positivos n≤500 para os quais 3ⁿ+2 é divisível por 7 e n é múltiplo de 5. Demonstre a periodicidade necessária e calcule a soma dos n admissíveis.",[
"Obtém o ciclo 3,2,6,4,5,1 módulo 7, com ordem 6 (nenhuma potência anterior é 1). A condição é 3ⁿ≡5, logo n≡5 mod 6.",
"Impondo n=5k, resulta 5k≡5 mod 6, então k≡1 mod 6; os valores são n=5+30j, j inteiro não negativo.",
"Maior j é 16; são 17 termos de 5 até 485. Soma 17(5+485)/2=4165. Justifica que não há outros termos."],"aritmética modular e progressões");
m("02","recorrencia-raizes","Recorrência de segunda ordem","Uma sequência real satisfaz a₀=2, a₁=5, aₙ₊₂=5aₙ₊₁−6aₙ. Encontre uma forma fechada, demonstre por indução, e calcule Σ de n=0 a 7 de aₙ.",[
"A equação característica r²−5r+6=0 tem raízes 2 e 3; propõe aₙ=A2ⁿ+B3ⁿ e impõe A+B=2, 2A+3B=5.",
"Obtém A=B=1. Verifica a₀ e a₁; a relação 5r−6=r² para ambas as raízes demonstra o passo indutivo.",
"Usa as duas somas geométricas: (2⁸−1)+(3⁸−1)/2=255+3280=3535."],"sequências e somas geométricas");
m("03","log-parametro","Equação logarítmica com parâmetro","Para a real, determine o número de soluções reais distintas de log₂(x−1)+log₂(5−x)=a; quando houver duas, determine sua soma e a distância entre elas.",[
"Domínio 1<x<5; reescreve (x−1)(5−x)=2ᵃ=4−(x−3)². O máximo do produto é 4 e é estritamente positivo no domínio.",
"Se a>2, nenhuma solução; a=2, uma (x=3); a<2, duas, x=3±√(4−2ᵃ). Mostra que o radical é menor que 2 e ambas estão no domínio.",
"Soma 6 e distância 2√(4−2ᵃ); explica a coalescência no limiar a=2 e não inclui extremos inválidos."],"domínio, funções quadráticas e logaritmos");
m("04","trig-quadratica","Extremos de combinação trigonométrica","Para θ real, determine máximo e mínimo globais de 2cos(2θ)+4cos θ−1 e todos os θ∈[0,2π) nos quais ocorrem. Em seguida resolva a desigualdade de que a expressão seja não negativa.",[
"Com t=cos θ∈[−1,1], expressão 4t²+4t−3=4(t+1/2)²−4. Mínimo −4 em t=−1/2.",
"Máximo é 5 em t=1 (valor em −1 é −3). Mínimos θ=2π/3,4π/3 e máximo θ=0 no intervalo dado.",
"Fatora 4t²+4t−3=(2t−1)(2t+3); segundo fator positivo no domínio, então cos θ≥1/2. Em [0,2π): [0,π/3]∪[5π/3,2π); para todos os reais, θ∈[−π/3+2kπ,π/3+2kπ]."],"identidades trigonométricas, quadráticas e intervalos");
m("05","complexos-poligono","Raízes complexas e área","As soluções de z⁴=−16 são vértices de um polígono convexo no plano complexo. Determine-as, demonstre a natureza do polígono e calcule a área. Determine ainda o produto das quatro raízes.",[
"Escreve −16=16 exp(i(π+2kπ)); raízes de módulo 2 e argumentos π/4+kπ/2, k=0,1,2,3, ou ±√2±i√2 com sinais independentes.",
"Ângulos consecutivos π/2, lados 2√2; diagonais 4 e perpendiculares. É um quadrado, área 8.",
"Produto das raízes é 16 pela constante de z⁴+16, ou módulo 16 e soma dos argumentos 4π. Não confunde com −16."],"forma polar de complexos e geometria");
m("06","polinomio-reciproco","Polinômio recíproco parametrizado","Determine para quais valores reais de a o polinômio P(x)=x⁴−5x³+ax²−5x+1 tem quatro raízes reais positivas distintas. Justifique os limites.",[
"x=0 não é raiz; divide por x² e substitui t=x+1/x. P/x²=t²−5t+a−2. Para x positivo distinto de 1, t>2 e a equação x²−tx+1=0 dá duas raízes positivas distintas.",
"Para dois valores distintos de t ambos maiores que 2, discriminante 25−4(a−2)=33−4a deve ser positivo, e a raiz menor (5−√(33−4a))/2>2.",
"Resulta 8<a<33/4. Em a=8 um t=2 dá raiz x=1 dupla; em a=33/4 dois t coincidem. Explica suficiência e necessidade."],"polinômios, substituições simétricas e discriminantes");
m("07","comissao-constrangida","Contagem condicionada em comissão","Seis estudantes de matemática e cinco de física disputam uma comissão de quatro membros. Dois estudantes específicos de matemática não podem integrar simultaneamente a comissão. Exige-se ao menos um de cada grupo. Conte as comissões válidas e calcule a probabilidade de a comissão ter exatamente dois de cada grupo, escolhida uniformemente entre as válidas.",[
"Sem incompatibilidade: C(11,4)−C(6,4)−C(5,4)=330−15−5=310.",
"Com ambos os incompatíveis, mais dois entre nove, exclui C(4,2)=6 escolhas sem física. Logo 36−6=30 inválidas e 280 válidas.",
"Exatamente dois de cada: C(6,2)C(5,2)−C(5,2)=150−10=140. Probabilidade 140/280=1/2."],"combinatória e probabilidade condicionada");
m("08","sistema-singular","Sistema linear dependente de parâmetro","Considere x+y+z=3, 2x+ay+2z=6 e x+2y+az=b. Classifique o sistema em função de a,b, quando houver solução única calcule-a, e descreva as famílias de soluções nos demais casos.",[
"Subtrai duas vezes a primeira da segunda: (a−2)y=0; subtrai primeira da terceira: y+(a−1)z=b−3. x=3−y−z.",
"Se a≠2 e a≠1, y=0, z=(b−3)/(a−1), x=3−z. Se a=1, y=0 e exige b=3; se sim, z livre e x=3−z; senão incompatível.",
"Se a=2, segunda é redundante, y+z=b−3, x=6−b, y livre e z=b−3−y para qualquer b. Classifica todos os casos."],"eliminação linear e singularidades");
m("10","elipse-tangente","Tangência e área em elipse","A reta y=mx+4 é tangente à elipse x²/9+y²/4=1. Encontre todos os valores de m, os pontos de tangência, e a área do triângulo formado pelos dois pontos e a origem.",[
"Substitui y=mx+4: (4+9m²)x²+72mx+108=0. Discriminante zero implica 5184m²−432(4+9m²)=0, logo m²=4/3 e m=±2/√3.",
"Raiz dupla x=−36m/(4+9m²)=−9m/4; y=mx+4=1. Pontos (±3√3/2,1).",
"Base horizontal de comprimento 3√3 e altura 1; área 3√3/2. Demonstra que os pontos realmente pertencem à elipse."],"cônicas, tangência e geometria analítica");
m("11","cone-inscrito","Volume máximo de cilindro em cone","Um cone circular reto tem altura 12 e raio da base 6. Um cilindro coaxial tem uma base no plano da base do cone e a outra circunferência inscrita na superfície lateral. Determine as dimensões de maior volume, sem utilizar cálculo diferencial, e a razão entre seu volume e o do cone.",[
"Por semelhança, r=6−h/2; volume V=π h(12−h)²/4, h∈[0,12].",
"Aplica AM-GM a h,(12−h)/2,(12−h)/2, cuja soma é 12: produto ≤4³. Igualdade quando h=(12−h)/2, logo h=4, r=4.",
"Volume máximo 64π; volume do cone π·36·12/3=144π. Razão 4/9; extremos dão volume zero e igualdade garante máximo global."],"semelhança, volumes e desigualdade AM-GM");

f("03","viga-cabo","Viga com cabo inclinado","Uma viga horizontal homogênea de 4 m e massa 20 kg está articulada a uma parede na extremidade esquerda. Uma carga de 30 kg pende a 3 m da articulação. Um cabo preso à ponta direita aponta para cima e para a esquerda, formando 30° com a horizontal. Com g=10 m/s², determine tensão e componentes da reação da articulação.",[
"Identifica pesos 200 N a 2 m e 300 N a 3 m; torque do cabo 4T sen30°. Equilíbrio: 2T=400+900.",
"T=650 N. Equilíbrio horizontal: Rₓ=Tcos30°=325√3 N para a direita.",
"Rᵧ=500−Tsen30°=175 N para cima. Verifica que a articulação não transmite momento no modelo."],"torques e equilíbrio estático");
f("04","atwood-polia","Dois blocos e polia com inércia","Massas 3 kg e 5 kg estão suspensas em fio leve sobre uma polia disco uniforme de massa 4 kg e raio 0,20 m. O fio não desliza e o eixo é sem atrito. Partindo do repouso, determine aceleração, tensões nos dois lados e energia cinética total após a massa maior descer 1,5 m. Use g=10.",[
"Equações: 50−T₂=5a, T₁−30=3a, (T₂−T₁)R=I a/R; I=MR²/2, logo T₂−T₁=2a.",
"20=(3+5+2)a, a=2 m/s²; T₁=36 N, T₂=40 N; não iguala tensões indevidamente.",
"v²=2a·1,5=6; energia cinética total ½(8+2)6=30 J, igual à diminuição líquida da energia potencial (5−3)g·1,5."],"dinâmica translacional e rotacional");
f("05","colisao-mola","Colisão inelástica e compressão","Um corpo de 2 kg a 6 m/s colide e adere a outro de 4 kg parado. Juntos percorrem superfície horizontal com μ cinético=0,10 e imediatamente comprimem mola de k=200 N/m. Sem perda adicional além da colisão e atrito, determine velocidade após o choque, energia perdida nele e compressão máxima. Use g=10.",[
"Conserva momento no choque: v=12/6=2 m/s. Energia inicial 36 J; após colisão 12 J.",
"Perda no choque 24 J; durante compressão, 12=100x²+6x, pois atrito 0,1·6·10=6 N.",
"Raiz física x=(−6+√4836)/200≈0,318 m; descarta raiz negativa e distingue perdas no choque e na compressão."],"momento, energia e atrito");
f("06","transferencia-orbital","Transferência entre órbitas circulares","Um satélite de massa m orbita um corpo de parâmetro gravitacional μ=GM em raio r. Um impulso tangencial o coloca em elipse com periastro r e apoastro 4r. Use energia orbital específica ε=−μ/(2a), com a semieixo maior. Calcule as velocidades nos extremos da elipse e os dois incrementos de velocidade tangenciais necessários para circularizar em 4r.",[
"a=(r+4r)/2=5r/2; ε=−μ/(5r). De v²/2−μ/R=ε: v_p=√(8μ/(5r)); v_a=√(μ/(10r)).",
"Verifica conservação do momento angular específico r v_p=4r v_a. Velocidades circulares inicial √(μ/r) e final ½√(μ/r).",
"Impulsos positivos Δv₁=(√(8/5)−1)√(μ/r), Δv₂=(1/2−1/√10)√(μ/r). Supõe manobras instantâneas e despreza perturbações."],"gravitação, órbitas e conservação de energia");
f("07","oscilador-vertical","Oscilador vertical com lançamento","Uma massa 0,5 kg está presa a mola vertical de constante 50 N/m e é mantida na posição de comprimento natural. É solta com velocidade vertical inicial para baixo de 0,6 m/s. Tome g=10. Determine posição de equilíbrio relativa ao comprimento natural, amplitude e velocidade máxima.",[
"Coordenada x para baixo; equilíbrio kx₀=mg, x₀=0,10 m; ω=√(k/m)=10 rad/s.",
"Deslocamento inicial em torno do equilíbrio y₀=−0,10 m; v₀=0,60 m/s. A=√(y₀²+(v₀/ω)²)=√0,0136≈0,1166 m.",
"v_max=ωA=√1,36≈1,166 m/s, alcançada em x=x₀; justifica pela conservação de ½mv²+½ky²."],"movimento harmônico e energia");
f("08","venturi-manometro","Escoamento e manômetro diferencial","Água de densidade 1000 kg/m³ escoa em tubo horizontal ideal. Na seção A área 12 cm²; em B, 4 cm². Um manômetro diferencial com líquido de densidade 13000 kg/m³ mostra diferença de níveis 0,08 m. Use g=10. Determine diferença de pressão, velocidades e vazão.",[
"Para tomadas na mesma altura, p_A−p_B=(13000−1000)g·0,08=9600 Pa.",
"Continuidade v_B=3v_A; Bernoulli p_A−p_B=½ρ(9−1)v_A²=4000v_A². v_A=√2,4≈1,55 m/s; v_B≈4,65 m/s.",
"Q=12×10⁻⁴√2,4≈1,86×10⁻³ m³/s; explica hipóteses de regime estacionário, incompressível, sem perdas."],"hidrostática, continuidade e Bernoulli");
f("09","ciclo-gas","Ciclo térmico com três transformações","Um mol de gás ideal monoatômico vai de A(T=300 K,V=V₀) a B(T=600 K,V=V₀) isocoricamente, de B a C por expansão isotérmica até V=2V₀, e de C a A por compressão isobárica. Determine trabalho e calor em cada etapa e rendimento do ciclo, mantendo R e ln2.",[
"AB: W=0, ΔU=Q=450R. BC: ΔU=0, W=Q=600R ln2. C tem pressão inicial A pela razão T/V.",
"CA: W=P_A(−V₀)=−300R; ΔU=−450R; Q=−750R. Convenção trabalho positivo pelo gás.",
"Trabalho líquido R(600ln2−300); calor absorvido R(450+600ln2); η=(600ln2−300)/(450+600ln2)≈0,134. Verifica primeira lei no ciclo."],"termodinâmica e ciclos de gás",E);
f("11","lentes-duplas","Sistema de duas lentes","Duas lentes delgadas convergentes de focos 10 cm e 15 cm estão separadas por 40 cm. Um objeto de altura 2 cm está a 15 cm à esquerda da primeira lente. Determine imagem intermediária, imagem final e ampliação total, indicando real ou virtual e orientação.",[
"Primeira lente: 1/10=1/15+1/q₁; q₁=30 cm à direita, m₁=−2, imagem real invertida de altura −4 cm.",
"Imagem intermediária a 10 cm à esquerda da segunda lente, p₂=10. 1/15=1/10+1/q₂ dá q₂=−30 cm (virtual à esquerda da segunda).",
"m₂=−q₂/p₂=+3; m_total=−6, altura −12 cm, invertida em relação ao objeto original; imagem final a 10 cm à direita da primeira lente."],"óptica geométrica e sinais",O);
f("13","capacitores-reconexao","Redistribuição em capacitores","Um capacitor 6 μF é carregado a 12 V e desconectado da bateria. Une-se em paralelo, com polaridades concordantes, a um capacitor inicialmente descarregado de 3 μF. Determine tensões e cargas finais, diferença de energia eletrostática, e explique seu destino no circuito real.",[
"Carga inicial total 72 μC e energia ½·6·12²=432 μJ. Sistema isolado conserva carga.",
"C_eq=9 μF; V_f=8 V, Q₁=48 μC, Q₂=24 μC; energia final ½·9·8²=288 μJ.",
"Redução 144 μJ é transferida principalmente a aquecimento resistivo e eventualmente radiação; não é perda de carga. O modelo de conexão ideal instantânea omite o transiente."],"capacitância e energia elétrica",E);
f("16","espira-inducao","Espira em campo variável","Uma bobina de 50 espiras de área 20 cm² e resistência total 5 Ω está perpendicular a campo magnético uniforme que cresce linearmente de 0,20 a 0,80 T em 0,30 s. Despreze autoindução. Determine fem, corrente, carga total transportada e calor dissipado no intervalo. Explique orientação da corrente.",[
"Fluxo por espira BA; A=0,002 m², dB/dt=2 T/s. |ε|=50·0,002·2=0,20 V.",
"I=ε/R=0,04 A, carga transportada 0,04·0,30=0,012 C.",
"Calor I²Rt=0,0024 J. Pela lei de Lenz, o campo induzido aponta contra o crescimento do campo externo; não especifica horário sem ponto de observação."],"Faraday, Lenz e efeito Joule",E);

q("05","isotopos-mistura","Composição isotópica em três populações","Um elemento hipotético possui três isótopos estáveis de massas 24, 25 e 26 u (use valores exatos do modelo). A massa média é 24,75 u e a abundância do isótopo 24 é o triplo da do 26. Determine as abundâncias e a massa média de uma segunda amostra obtida misturando quantidades iguais de átomos da primeira e de uma amostra pura de 26 u.",[
"Define frações x,y,z; x+y+z=1, x=3z, 24x+25y+26z=24,75.",
"Substituindo y=1−4z, média 25−2z=24,75, z=0,125; x=0,375; y=0,5. Verifica soma unitária.",
"Como há igual número de átomos, média da mistura (24,75+26)/2=25,375 u; distingue fração em número de fração de massa."],"isótopos e médias ponderadas");
q("06","mistura-carbonatos","Mistura de carbonatos e gás","Uma mistura seca de Na₂CO₃ e NaHCO₃ pesa 9,50 g. Reage completamente com excesso de ácido, gerando 0,100 mol de CO₂. Use massas molares 106 e 84 g/mol. Determine massas dos sais, consumo de H⁺ e volume ideal de gás a 300 K e 1 atm (R=0,082 L atm mol⁻¹ K⁻¹).",[
"Escreve CO₃²⁻+2H⁺→CO₂+H₂O e HCO₃⁻+H⁺→CO₂+H₂O; x+y=0,100 e 106x+84y=9,50.",
"x=y=0,050 mol; massas 5,30 g e 4,20 g. Consumo 2x+y=0,150 mol H⁺.",
"V=nRT/P=2,46 L CO₂ ideal seco; exige a hipótese de coleta sem perdas ou dissolução relevante."],"estequiometria, balanços e gases ideais");
q("07","geometria-polaridade","Geometria e polaridade de espécies","Represente estruturas de Lewis de CO₂, SO₂ e NH₃, incluindo pares livres e cargas formais quando aplicáveis. Preveja geometria eletrônica e molecular e explique por que somente uma das três é apolar apesar das ligações polares.",[
"CO₂ total 16 elétrons, O=C=O, cada O com dois pares livres, C sem par livre. Geometrias linear/linear e dipolos opostos cancelam.",
"SO₂ total 18 elétrons; representação por ressonância O=S⁺–O⁻ e inversa (ou modelo de valência expandida explicitado), S com par livre. Geometria eletrônica trigonal plana, molecular angular; dipolos não cancelam.",
"NH₃ total 8 elétrons de valência, três ligações N–H e par livre no N; eletrônica tetraédrica, molecular piramidal trigonal; dipolo resultante não nulo. Diferencia polaridade de ligação e molécula."],"Lewis, ressonância, VSEPR e vetores dipolares");
q("08","crioscopia-mistura","Determinação crioscópica de composição","Em 0,500 kg de água dissolvem-se 18,0 g de glicose (M=180 g/mol) e massa desconhecida de NaCl (M=58,5 g/mol). O abaixamento crioscópico é 1,116 °C. Admita comportamento ideal, i=1 para glicose, i=2 para sal e Kf=1,86 °C kg/mol. Calcule a massa de NaCl e a fração de partículas oriundas dele.",[
"ΔT/Kf=0,600 mol/kg efetivos, portanto 0,300 mol de partículas em 0,500 kg.",
"Glicose 0,100 mol de partículas. Restam 0,200 mol de partículas iônicas, correspondendo a 0,100 mol de NaCl ou 5,85 g.",
"Fração de partículas do sal 0,200/0,300=2/3. Explica que i=2 e aditividade são aproximações para solução diluída ideal."],"propriedades coligativas e dissociação");
q("10","equilibrio-dimerizacao","Dissociação em equilíbrio gasoso","Em recipiente de 2,0 L, há inicialmente 0,40 mol de N₂O₄ e nenhum NO₂. A certa temperatura, 50% do N₂O₄ dissocia: N₂O₄⇌2NO₂. Determine Kc (concentrações em mol/L). O volume é então instantaneamente duplicado à mesma temperatura. Determine o novo avanço de dissociação e as concentrações de equilíbrio.",[
"Equilíbrio inicial: n(N₂O₄)=0,20, n(NO₂)=0,40; concentrações 0,10 e 0,20; Kc=0,40 na convenção numérica dada.",
"Após expansão: concentrações 0,05 e 0,10, Qc=0,20<Kc; equilíbrio desloca à direita. Definindo avanço adicional ξ mol: (0,40+2ξ)²/[4(0,20−ξ)]=0,40.",
"Expande: 4ξ²+3,2ξ−0,16=0, ξ=(−0,8+√0,8)/2≈0,0472 mol; raiz negativa inválida. [N₂O₄]≈0,0382 e [NO₂]≈0,1236 mol/L."],"equilíbrio químico e perturbação de volume");
q("11","hess-formacao","Ciclo de Hess e energia de reação","Dados ΔHf° em kJ/mol: CO₂(g)=−394, H₂O(l)=−286, CH₃OH(l)=−239, O₂(g)=0; para CO(g), ΔHf°=−111. Determine a entalpia da combustão completa de um mol de metanol e da combustão que gera CO e água em vez de CO₂. Mostre a diferença pelo ciclo de Hess.",[
"Completa: CH₃OH(l)+3/2 O₂→CO₂+2H₂O(l). ΔH°=−394−572+239=−727 kJ/mol.",
"Incompleta: CH₃OH+O₂→CO+2H₂O. ΔH°=−111−572+239=−444 kJ/mol.",
"CO+½O₂→CO₂ tem ΔH°=−394+111=−283; somada à incompleta dá −727. Explica diferença de energia por estado final, sem confundir combustão incompleta com rendimento real."],"termoquímica e lei de Hess");
q("12","cinetica-ordens","Inferência de lei cinética","Em um modelo de reação A+B→produtos, velocidades iniciais em mol L⁻¹ s⁻¹ são: (0,10;0,10)→0,0020; (0,20;0,10)→0,0080; (0,20;0,30)→0,0240, com concentrações em mol/L. Determine ordens, constante cinética e velocidade ao diluir a terceira mistura até o dobro do volume. Explique o que não se pode inferir do mecanismo.",[
"Comparações controladas: duplicar A a B fixo quadruplica v, ordem A=2; triplicar B a A fixo triplica v, ordem B=1. Lei v=k[A]²[B].",
"k=0,0020/(0,10²·0,10)=2,0 L² mol⁻² s⁻¹. Confere a terceira condição.",
"Diluição divide ambas por dois, v cai por 2³=8: 0,0030 mol L⁻¹ s⁻¹. Ordem experimental total 3 não demonstra etapa elementar nem mecanismo único."],"cinética, ordens parciais e análise dimensional");
q("13","tampao-acetato","Capacidade de tampão ideal","Misturam-se 100 mL de ácido acético 0,20 mol/L e 100 mL de acetato de sódio 0,20 mol/L. Use pKa=4,76 e aproximação de Henderson–Hasselbalch. Calcule pH inicial, após adicionar 5,0 mL de HCl 1,0 mol/L, e quantos mols adicionais de HCl consumiriam formalmente todo o acetato restante.",[
"n ácido=0,020 mol e n acetato=0,020 mol. pH=4,76+log(1)=4,76.",
"HCl fornece 0,0050 mol H⁺ e protona acetato; n base=0,015, n ácido=0,025. pH=4,76+log(0,6)≈4,54.",
"Restam 0,015 mol de acetato neutralizável; a equação do tampão perde validade na equivalência (não há base formal restante). Não confunde capacidade com pH exato."],"equilíbrio ácido-base e soluções tampão");
q("14","pilha-diluicao","Pilha de zinco e cobre não padrão","Uma pilha Zn|Zn²⁺(0,10 M)||Cu²⁺(0,0010 M)|Cu funciona a 25 °C; E°(Cu²⁺/Cu)=+0,34 V, E°(Zn²⁺/Zn)=−0,76 V. Use E=E°−(0,0592/n)log Q e F=96500 C/mol. Determine reação, E inicial e massa de cobre depositada ao passar 965 C, supondo eficiência de 100% e reserva de Cu²⁺ suficiente. M(Cu)=63,5 g/mol.",[
"Ânodo Zn→Zn²⁺+2e⁻; cátodo Cu²⁺+2e⁻→Cu. Global Zn+Cu²⁺→Zn²⁺+Cu, E°=1,10 V, n=2.",
"Q=[Zn²⁺]/[Cu²⁺]=100; E=1,10−0,0592/2·2=1,0408 V. Aproxima atividades por concentrações.",
"n(e⁻)=965/96500=0,0100 mol; n(Cu)=0,00500 mol, m=0,3175 g. A tensão varia com composição durante a descarga; cálculo de massa usa carga."],"eletroquímica, Nernst e Faraday");
q("15","isomeros-c4h10o","Isomeria de álcoois e éteres","Enumere todos os isômeros constitucionais acíclicos saturados de fórmula C₄H₁₀O, classificando álcool ou éter. Identifique quais têm centro estereogênico e quantos estereoisômeros configuracionais há no total, sem contar conformações.",[
"Álcoois: butan-1-ol, butan-2-ol, 2-metilpropan-1-ol e 2-metilpropan-2-ol. Justifica esqueleto linear ou ramificado e posições não equivalentes.",
"Éteres: etoxietano (2+2), 1-metoxipropano e 2-metoxipropano (1+3). Não duplica por troca dos lados do oxigênio.",
"Somente butan-2-ol possui carbono ligado a quatro grupos distintos (H, OH, CH₃, C₂H₅); dois enantiômeros. Sete constituições, oito estereoisômeros contando os demais aquirais."],"isomeria constitucional e estereoquímica");
