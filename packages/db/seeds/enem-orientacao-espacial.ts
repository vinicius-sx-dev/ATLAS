import type {SeedBlock,SeedMaterial} from "./matematica-inicial.ts";
import type {ObjectiveRow} from "./objetivas-proporcao.ts";

export const spatialOrientationSource="https://download.inep.gov.br/download/enem/matriz_referencia.pdf";
const skill="ENEM-MT-06";
const reference:SeedBlock={
 kind:"reference",body:"INEP, Matriz de Referência do ENEM, Matemática, habilidade H6. Desenvolvimento original Atlas.",
 url:spatialOrientationSource,rights:"LINK_ONLY — referência curricular, sem reprodução de questões.",
};
function lesson(slug:string,title:string,blocks:SeedBlock[]):SeedMaterial{
 return {slug,skill,title,kind:"lesson",blocks:[...blocks,reference]};
}
function exercise(slug:string,title:string,prompt:string,criteria:[string,number][]):SeedMaterial{
 return {slug,skill,title,kind:"open_question",purpose:"independent_reasoning",family:slug,
  blocks:[{kind:"prompt",body:prompt},...criteria.map(([body,points])=>({kind:"rubric",body,points})),reference]};
}

export const spatialOrientationContent=[
 lesson("enem-spatial-map","Orientação em mapas, trajetos e pontos de vista",[
  {kind:"theory",body:"Objetivos: descrever localizações, acompanhar mudanças de direção e reconstruir percursos a partir de instruções. Pré-requisitos: ordem dos números inteiros e soma com sinais. Num mapa com o norte para cima e o leste à direita, use coordenadas (x,y) com x crescendo a leste e y a norte. Sul e oeste diminuem, respectivamente, y e x. Direita e esquerda de uma pessoa dependem de como ela está virada; pontos cardeais permanecem fixos no mapa. Voltar ao ponto inicial exige anular as duas componentes do deslocamento."},
  {kind:"example",body:"Um carrinho inicia em (2,−1) voltado ao norte. Segue três quadras até (2,2), vira à direita e avança duas até (4,2). Faz meia-volta e segue uma quadra até (3,2), agora para oeste. No total percorreu seis quadras, mas o deslocamento em linha reta foi uma unidade a leste e três ao norte em relação à origem do percurso."},
  {kind:"theory",body:"Em uma malha que só permite passos horizontais e verticais, a menor distância sem bloqueios é a soma das diferenças absolutas das coordenadas. Cada passo altera apenas uma componente. Uma barreira pode obrigar um desvio, então conhecer o deslocamento não basta para reconstruir a distância percorrida. Observe também a legenda: em um mapa rotacionado, a seta de norte pode apontar para outra borda da página."},
  {kind:"example",body:"De (1,5) a (4,3), a distância mínima em quadras é |4−1|+|3−5|=5. Uma rota possível segue sul duas quadras e leste três. Se o segmento de (1,5) a (1,4) está fechado, uma alternativa com a mesma extensão começa em direção leste. A distância só aumenta se todos os caminhos de cinco passos ficarem bloqueados."},
  {kind:"example",body:"Prática resolvida: no mapa de um armazém com a seta norte apontando para a esquerda da folha, uma pessoa caminha na direção leste. Como o leste fica 90° no sentido horário a partir do norte, seu trajeto aponta para o topo da folha. Um giro à direita enquanto segue a leste faz o trajeto apontar para o sul, à direita da folha."}
 ]),
 lesson("enem-spatial-projections","Vistas ortogonais e reconstrução de pilhas",[
  {kind:"theory",body:"Objetivos: relacionar uma estrutura de cubos às vistas de cima, de frente e de lado, e identificar quais informações se perdem em cada vista. Pré-requisitos: leitura de malhas e comparação de inteiros. Considere pilhas verticais sem lacunas. A projeção superior marca células ocupadas sem registrar alturas. Uma vista frontal ortogonal projeta as pilhas de cada coluna no mesmo plano; aparece a altura máxima da coluna. A vista lateral faz o mesmo com as linhas. Aqui, o sentido de leitura é sempre declarado nas questões."},
  {kind:"example",body:"As alturas na linha da frente são (1,0,2), e na linha do fundo são (2,3,1), da esquerda para a direita. Vista de cima: apenas o centro da frente está vazio. A frente exibe máximos de coluna (2,3,2). A lateral, lida da frente para o fundo, exibe (2,3). O total da maquete é 1+2+2+3+1=9, que não se obtém somando os máximos das vistas."},
  {kind:"theory",body:"Perfis de vistas impõem limites. Se a frente tem altura 2 em uma coluna, todas as pilhas naquela coluna medem no máximo 2 e ao menos uma tem altura exatamente 2. Uma pilha na interseção de uma coluna com limite 2 e uma linha com limite 3 mede no máximo 2. Mesmo conhecendo o contorno de cima, duas maquetes podem ter perfis iguais e totais diferentes, pois um cúmulo abaixo do máximo pode crescer sem alterar o contorno."},
  {kind:"example",body:"Em uma base 2×2 totalmente ocupada, uma maquete tem linhas (2,1) e (1,2), outra tem (2,2) e (2,2). As duas mostram máximos (2,2) de frente e de lado, com os mesmos quatro quadrados na vista superior. Contudo, a primeira usa seis cubos e a segunda, oito. Registrar a altura em cada célula tira essa ambiguidade."},
  {kind:"example",body:"Prática resolvida: há quatro pilhas em duas linhas. O máximo frontal é (3,1), e o lateral da frente para o fundo é (2,3). A altura 3 precisa estar na coluna da esquerda, na linha do fundo: a frente só admite até 2. Para realizar a altura lateral 2 à frente, a pilha da esquerda da frente vale 2. A direita fica com uma unidade em cada linha, pois ambas estão ocupadas e o máximo daquela coluna é 1."}
 ]),
 exercise("enem-spatial-open-rotated","Interpretar rota em planta rotacionada","Uma planta tem a seta norte apontando para a direita da folha. Um mensageiro dá três passos para o norte, gira à esquerda, dá dois passos e gira à direita para dar mais um. Descreva em que bordas da folha apontam os três trechos, o deslocamento final em relação à origem e a direção final.",[
  ["Determinar que o oeste aponta para cima da folha quando o norte aponta à direita.",35],
  ["Representar a rota como 3 para a direita, 2 para cima e 1 para a direita, com deslocamento de 4 para a direita e 2 para cima.",40],
  ["Concluir que o mensageiro termina voltado ao norte, na direção da direita da folha.",25]
 ]),
 exercise("enem-spatial-open-detour","Trajeto na malha com bloqueios","Na malha de 0 a 4 em cada eixo, uma pessoa vai de (1,1) a (3,1). Ela só segue arestas horizontais e verticais. As duas arestas em y=1 ligando (1,1) a (2,1) e (2,1) a (3,1) estão fechadas. Encontre um trajeto mínimo e justifique sua extensão.",[
  ["Propor rota com quatro passos pela linha y=0 ou y=2, ou outra rota válida com mesma extensão.",40],
  ["Justificar que são necessários ao menos dois passos horizontais pelo deslocamento em x.",25],
  ["Justificar que sair da linha y=1 e retornar demanda pelo menos dois passos verticais para evitar os bloqueios.",35]
 ]),
 exercise("enem-spatial-open-profiles","Ler ocupação e dois perfis","Em uma maquete de cubos, as alturas das três pilhas da frente são (2,0,1) e as três do fundo são (1,3,2), todas na ordem esquerda-direita. Dê a ocupação vista de cima, as alturas na vista frontal, a vista lateral da frente para o fundo e a quantidade total de cubos.",[
  ["Descrever a vista superior com cinco células ocupadas e o centro da frente vazio.",25],
  ["Obter perfil frontal (2,3,2) pelos máximos das colunas.",30],
  ["Obter perfil lateral (2,3) e quantidade total de nove cubos.",45]
 ]),
 exercise("enem-spatial-open-bounds","Reconstruir alturas de maquetes possíveis","A base 2×2 está toda ocupada. O perfil frontal da esquerda para a direita é (3,2); o lateral da frente para o fundo é (3,2). Determine o menor e o maior total de cubos que respeitam ambos os perfis. Dê uma maquete para cada extremo.",[
  ["Deduzir que a pilha da esquerda na frente tem altura 3; cada outra pilha tem altura entre 1 e 2.",35],
  ["Obter mínimo 7 com linhas (3,1) e (1,2), justificando que a direita e o fundo exigem pelo menos uma altura 2, que pode coincidir.",35],
  ["Obter máximo 9 com linhas (3,2) e (2,2), saturando os limites de todas as posições.",30]
 ])
] satisfies SeedMaterial[];

type Question=[slug:string,prompt:string,answer:string,distractors:[string,string,string],solution:string];
function pool(purpose:ObjectiveRow["purpose"],questions:Question[]):ObjectiveRow[]{
 const diagnostic=purpose==="diagnostic";
 const bands=diagnostic?[1,2,3] as const:[1,1,2,2,3,3,2,3] as const;
 if(questions.length!==bands.length)throw new Error("ENEM spatial orientation pool size mismatch");
 return questions.map(([slug,prompt,answer,distractors,solution],index)=>({
  purpose,slug,prompt,answer,distractors,solution,difficulty:bands[index],
  dimension:index>=(diagnostic?2:6)?"transfer":"application"
 }));
}
export const objectiveSpatialOrientation=[
 ...pool("diagnostic",[
  ["cardinal","No mapa com norte para cima, o abrigo fica uma quadra abaixo e três à direita do ponto de ônibus. Em que direção fica do ponto?","Sudeste",["Nordeste","Sudoeste","Noroeste"],"A posição combina sul, para baixo, com leste, para a direita."],
  ["turn-south","Uma pessoa voltada para o sul faz um giro de 90° à sua esquerda. Para onde passa a olhar?","Leste",["Oeste","Norte","Sul"],"O lado esquerdo de quem olha para o sul aponta para o leste."],
  ["visible-overlap","Duas pilhas de cubos estão na mesma coluna vista de frente, com alturas 2 e 5. O que se vê da frente, em projeção ortogonal?","Uma coluna de altura 5.",["Uma coluna de altura 7.","Uma coluna de altura 2.","Duas colunas de alturas 2 e 5."],"A projeção reúne as pilhas alinhadas e mostra o máximo das alturas."]
 ]),
 ...pool("practice",[
  ["map-horizontal","Na malha, x aumenta a leste e y aumenta ao norte. A partir de (−2,4), uma pessoa anda três unidades para leste. Onde chega?","(1,4)",["(−5,4)","(−2,7)","(1,7)"],"Somente x muda e passa de −2 para −2+3=1."],
  ["position-equality","A biblioteca fica em (3,1) e a quadra em (3,5), com norte no sentido de y crescente. Onde fica a quadra em relação à biblioteca?","Quatro unidades ao norte.",["Cinco unidades ao norte.","Quatro unidades a leste.","Quatro unidades ao sul."],"As abscissas são iguais e y da quadra supera o da biblioteca por quatro."],
  ["two-turns","Um robô segue para oeste. Ele gira à direita uma vez e à esquerda duas vezes, cada vez 90°. Para onde fica voltado?","Sul",["Norte","Leste","Oeste"],"De oeste, a direita conduz a norte. Os dois giros à esquerda levam a oeste e depois a sul."],
  ["ceiling-layout","Uma base 2×3 tem pilhas, sem lacunas. Suas linhas de alturas são (1,3,0) e (0,2,2). Quantas células ocupadas aparecem na vista superior?","4",["3","5","8"],"A vista superior conta posições de altura positiva. São duas em cada linha."],
  ["profile-missing","Uma coluna frontal tem altura 4 e apenas duas pilhas, uma de altura 2. Qual altura a outra precisa ter?","4",["2","3","6"],"A altura frontal é o maior valor, e a pilha de altura 2 não realiza o máximo 4."],
  ["return-components","No quadriculado, um caminho parte de (1,1), passa por (5,1), (5,4) e (3,4), com norte no sentido positivo de y. Quais direções e quantidades devolvem ao começo em dois trechos retilíneos?","Duas a oeste e três ao sul.",["Três ao oeste e duas ao sul.","Duas a leste e três ao norte.","Quatro a oeste e três ao sul."],"De (3,4) a (1,1), x diminui duas unidades e y diminui três."],
  ["rotate-west","O norte aponta para a parte de baixo de uma planta. Uma rota sai para leste. Qual direção tem no papel?","Para a esquerda.",["Para cima.","Para a direita.","Para baixo."],"O leste fica a 90° no sentido horário a partir da seta norte. Com norte para baixo, aponta à esquerda."],
  ["possible-cell","Uma maquete tem perfil frontal (2,4) e lateral (3,4), este lido da frente para o fundo. Qual é a maior altura possível da pilha da direita na frente?","3",["2","4","7"],"A pilha está limitada a 4 pela coluna e a 3 pela linha. A altura 3 é realizável com a pilha de 4 no fundo à direita."]
 ]),
 ...pool("module_check",[
  ["negative-y","Em uma planta com x a leste e y ao norte, qual ponto fica duas unidades ao sul de (4,−1)?","(4,−3)",["(2,−1)","(4,1)","(6,−3)"],"Avançar ao sul reduz somente a segunda coordenada em duas unidades."],
  ["westward-arrows","No mapa usual, um caminhante percorre dois trechos, para cima e para a esquerda. Que direções tomou?","Norte e oeste.",["Sul e oeste.","Norte e leste.","Oeste e norte."],"No mapa usual com norte acima, a borda esquerda aponta a oeste."],
  ["sightline","Uma pilha de três cubos está atrás de uma de cinco na mesma coluna. A quais alturas corresponde o contorno frontal dessas pilhas?","Altura 5",["Altura 8","Altura 3","Altura 2"],"A pilha mais alta determina o contorno ortogonal da coluna alinhada."],
  ["lateral-columns","De frente para o fundo, três fileiras de pilhas têm alturas (2,0), (1,3) e (4,2). Qual perfil lateral segue essa ordem?","(2,3,4)",["(4,3,2)","(2,1,4)","(2,4,6)"],"Compare dentro de cada linha e mantenha a ordem da frente para o fundo."],
  ["short-grid","Em uma malha retangular sem obstáculos, quantos passos unitários horizontais ou verticais são necessários no mínimo de (−2,5) a (2,2)?","7",["5","4","9"],"A rota precisa de quatro passos a leste e três ao sul, totalizando sete."],
  ["two-view-inference","A vista de cima de uma base com duas posições lado a lado mostra ambas ocupadas. A vista frontal tem alturas (2,4). Quantos cubos a maquete tem, sem lacunas?","6",["4","2","8"],"Só há uma pilha por coluna na base descrita. Os máximos frontais são suas alturas e somam seis."],
  ["turn-map-left","Uma planta tem norte apontando à esquerda do papel. Uma aluna voltada ao sul vira 90° à esquerda. Para qual borda fica voltada?","Para a de cima.",["Para a de baixo.","Para a esquerda.","Para a direita."],"À esquerda de quem olha ao sul está o leste. Nessa planta o leste aponta para cima."],
  ["nonunique-depth","Uma projeção superior mostra duas pilhas na mesma coluna, frente e fundo, e a projeção frontal indica altura 3. Sem lacunas, por que só essas duas vistas não determinam o total?","Uma pilha pode variar de 1 a 3 mantendo a outra com altura 3.",["Nenhuma pilha pode ter menos de 3.","A projeção superior já mede altura 2 por ter duas células.","A soma precisa ser 3, embora as alturas possam variar."],"A ocupação exige alturas positivas, e o perfil frontal observa apenas o maior valor."]
 ]),
 ...pool("proficiency",[
  ["east-facing","De frente para leste, um ciclista vira 90° para a direita. Em que direção aponta?","Sul",["Norte","Oeste","Leste"],"O sentido horário a partir do leste aponta para o sul."],
  ["relative-building","A escola está em (0,0) e a praça em (−4,−1), com x para leste e y para norte. Em qual quadrante cardinal relativo está a praça?","Sudoeste",["Noroeste","Sudeste","Nordeste"],"Ambas as coordenadas diminuem. Isso indica oeste e sul juntos."],
  ["front-profile","Uma maquete tem fileira da frente (0,4,2), e a do fundo (3,1,1), da esquerda para a direita. Qual é o perfil frontal?","(3,4,2)",["(0,4,2)","(3,5,3)","(4,3,1)"],"A projeção frontal conserva a ordem e toma o máximo de cada coluna."],
  ["vertical-shift","Uma caixa percorre (3,2) → (1,2) → (1,−2) → (3,−2), com y para norte. Qual é o deslocamento líquido?","Quatro unidades ao sul.",["Oito unidades ao sul.","Duas unidades a leste.","Duas unidades ao oeste."],"O x final coincide com o inicial e o y caiu de 2 para −2."],
  ["turn-sequence","Um carrinho parte de (0,0) voltado ao norte. Avança duas, vira à esquerda e avança uma, vira novamente à esquerda e avança três. Com x a leste e y a norte, em que ponto termina?","(−1,−1)",["(1,−1)","(−1,5)","(−3,1)"],"Os pontos após os trechos são (0,2), (−1,2) e (−1,−1)."],
  ["empty-target","A vista superior de uma base 2×2 mostra vazia só a célula do fundo à esquerda. O perfil frontal é (3,2) e o lateral da frente ao fundo é (3,2). Qual altura deve ter a pilha do fundo à direita?","2",["0","1","3"],"A direita do fundo é a única pilha naquela linha e precisa realizar o máximo 2 do fundo."],
  ["opposite-north","Em um palco, duas pessoas em extremos opostos se encaram, uma voltada ao norte e a outra ao sul. Ambas apontam para a própria direita. Como descrevem os gestos em pontos cardeais?","A primeira aponta a leste e a segunda a oeste.",["Ambas apontam a leste.","A primeira aponta a oeste e a segunda a leste.","A primeira aponta ao sul e a segunda ao norte."],"Direitas relativas a orientações opostas também têm sentidos opostos."],
  ["max-disagrees","Uma base de pilhas sem lacunas tem contorno frontal (2,4) e lateral (1,3). Por que não existe maquete assim?","A pilha de altura 4 exigiria também um máximo lateral de pelo menos 4.",["É obrigatório que os perfis sejam (2,4) em ambas as vistas.","Duas fileiras sempre devem ter máximos iguais.","A soma 6 das alturas frontais precisa ser o número de pilhas."],"A altura máxima de toda a maquete é a mesma nas duas projeções ortogonais."]
 ]),
 ...pool("retention",[
  ["x-axis","Em um mapa em que x cresce para leste, de (5,2) até (2,2) há um único trecho retilíneo. Qual é o sentido?","Oeste",["Leste","Norte","Sul"],"A coordenada x diminui, e y se mantém constante."],
  ["half-turn","Uma pessoa olha para sudeste. Após meia-volta, para onde fica voltada?","Noroeste",["Nordeste","Sudoeste","Sul"],"A meia-volta inverte ambas as componentes: sul vira norte e leste vira oeste."],
  ["top-differences","Duas maquetes têm ocupação superior idêntica. A primeira utiliza uma pilha de dois cubos; a segunda usa uma de quatro no mesmo lugar. O que a vista de cima revela sobre essa diferença?","Mantém a célula ocupada e não mostra a diferença de altura.",["Dobra a área ocupada pela segunda pilha.","Mostra duas células extras na segunda.","Mostra a diferença de altura como dois níveis de profundidade."],"A projeção superior é no plano horizontal e colapsa as alturas na mesma célula."],
  ["northward-leg","Partindo de (0,0), um estudante chega a (2,−3) em dois trechos cardeais, primeiro vertical. Com y para norte, qual foi o primeiro trecho?","Três unidades ao sul.",["Três unidades ao norte.","Duas unidades a leste.","Duas unidades ao sul."],"O trecho vertical explica a variação −3 na coordenada y."],
  ["map-rotated-right","O norte aponta para a direita da página. Um ponto está dois centímetros acima e um centímetro à esquerda do observador. Qual é o deslocamento em direções cardeais?","Dois a oeste e um ao sul.",["Dois a leste e um ao sul.","Dois a oeste e um ao norte.","Dois ao norte e um a oeste."],"Nessa rotação, acima é oeste e esquerda é sul."],
  ["minimum-two-stacks","Duas pilhas na mesma coluna estão ocupadas. A vista frontal tem altura 5. Qual é o menor total possível nessa coluna?","6 cubos",["5 cubos","7 cubos","10 cubos"],"A altura máxima exige cinco numa pilha e a ocupação exige ao menos um na outra."],
  ["blocked-route","Entre (0,0) e (2,0), a aresta de (0,0) a (1,0) está fechada. A malha admite y=1 e só permite passos cardeais. Qual comprimento mínimo?", "4 passos",["2 passos","3 passos","5 passos"],"Subir, caminhar duas vezes a leste e descer dá quatro. O retorno vertical exige dois passos além dos dois a leste."],
  ["orthogonal-missing","Em uma base de três colunas, o perfil frontal é (1,0,3). O que deve acontecer na vista superior?","A coluna central fica inteiramente vazia.",["A vista superior tem exatamente quatro células ocupadas.","A coluna direita tem exatamente três células ocupadas.","A coluna esquerda está vazia no fundo."],"O máximo nulo exige altura zero em todas as posições daquela coluna."]
 ])
];
