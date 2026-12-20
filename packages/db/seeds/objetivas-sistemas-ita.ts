import type {ObjectiveRow} from "./objetivas-proporcao.ts";

type Question = [slug: string, prompt: string, answer: string, distractors: [string,string,string], solution: string];

function pool(purpose: ObjectiveRow["purpose"], questions: Question[], diagnostic = false): ObjectiveRow[] {
 const bands = diagnostic ? [1,2,3] as const : [1,1,2,2,3,3,2,3] as const;
 if (questions.length !== bands.length) throw new Error("ITA systems question pool size mismatch");
 return questions.map(([slug,prompt,answer,distractors,solution], i) => ({
  purpose, slug, prompt, answer, distractors, solution, difficulty: bands[i],
  dimension: i >= (diagnostic ? 2 : 6) ? "transfer" : "application"
 }));
}

export const objectiveSystems = [
 ...pool("diagnostic", [
  ["shape","Uma matriz tem quatro linhas e duas colunas. Qual é sua ordem?","4×2",["2×4","4×4","2×2"],"A ordem lista primeiro as linhas e depois as colunas."],
  ["graph","As retas y=2x e y=x+7 têm qual interseção?","(7,14)",["(14,7)","(0,7)","(7,7)"],"Igualar as ordenadas dá x=7 e então y=14."],
  ["zero-row","No escalonamento apareceu 0x+0y=5. O que se conclui?","O sistema é incompatível.",["Uma variável é livre.","Há exatamente uma solução.","As soluções são todas as duplas."],"Nenhum par satisfaz a equação 0=5, e o escalonamento preserva soluções."]
 ], true),
 ...pool("practice", [
  ["entry","Uma matriz tem linhas (1,8,3) e (6,0,2). Qual é a entrada a₂₃?","2",["3","0","6"],"Na segunda linha, a terceira entrada vale 2."],
  ["identity","I é a identidade 3×3 e v=(2,−3,5) é um vetor-coluna. Quanto vale Iv?","(2,−3,5)",["(1,1,1)","(5,−3,2)","(0,0,0)"],"As linhas da identidade selecionam, em ordem, as componentes de v."],
  ["det","Qual é o determinante da matriz de linhas (5,2) e (3,4)?","14",["26","20","−14"],"O determinante é 5·4−2·3=14."],
  ["transpose","Uma matriz A tem ordem 2×5 e A₁₄=9. Em que entrada de A transposta aparece esse 9 por transposição?","(4,1)",["(1,4)","(4,2)","(5,1)"],"A transposição troca os índices de linha e coluna."],
  ["free","Qual descrição representa as soluções de x−2y=3 e 3x−6y=9?","(3+2t,t), t real",["(3+t,t), t real","(t,3+2t), t real","Somente (3,0)"],"A segunda equação é triplo da primeira; y=t e x=3+2t."],
  ["swap-det","Uma matriz quadrada de determinante 11 tem duas linhas trocadas e, depois, uma linha multiplicada por 3. Qual o determinante final?","−33",["33","−11","−8"],"Trocar linhas multiplica o determinante por −1; multiplicar uma linha por 3 acrescenta fator 3."],
  ["kernel","Se Au=Av para u≠v, qual vetor não nulo necessariamente pertence ao núcleo?","u−v",["u+v","2u","2v"],"Pela linearidade, A(u−v)=Au−Av=0 e u−v≠0."],
  ["equivalence","Um estudante substitui simultaneamente as duas equações de um sistema por duas cópias da soma delas. O que pode acontecer?","O novo sistema pode admitir soluções adicionais.",["O novo sistema sempre fica incompatível.","A substituição é sempre invertível.","O conjunto de soluções sempre encolhe."],"A soma é consequência das duas equações. Repeti-la apaga a restrição independente quando as equações originais eram independentes."]
 ]),
 ...pool("module_check", [
  ["diagonal","Qual é o produto de diag(3,−2) pelo vetor-coluna (4,5)?","(12,−10)",["(7,3)","(−8,15)","(12,10)"],"A diagonal multiplica as componentes pelos fatores 3 e −2."],
  ["add","A tem primeira linha (3,5), e B, também 2×2, tem primeira linha (−1,4). Qual é a primeira linha de A+B?","(2,9)",["(4,1)","(3,20)","(−3,20)"],"A soma é entrada a entrada: 3−1=2 e 5+4=9."],
  ["row-col","Qual é o produto da linha (2,−1,4) pela coluna (3,2,−1)?","0",["8","12","4"],"O produto escalar vale 6−2−4=0."],
  ["unique","Para x+y=9 e x−y=3, quanto vale xy?","18",["27","36","12"],"Somar dá x=6, seguir com y=3 e multiplicar dá 18."],
  ["singular","A matriz de linhas (k,2) e (8,k) é singular para quais k reais?","−4 ou 4",["Somente 4","−16 ou 16","Somente 0"],"O determinante é k²−16, que zera para k=±4."],
  ["chain","A receita de um produto usa 2 peças do tipo A e 3 de B. Cada A consome 4 minutos e cada B, 5 minutos. Qual é o produto matricial que calcula o tempo de um produto?","(2,3)·(4,5)ᵀ=23",["(2,3)·(5,4)ᵀ=22","(2+3)(4+5)=45","(2+4)+(3+5)=14"],"O total soma os tempos ponderados pelas quantidades de cada tipo: 8+15."],
  ["noncommute","Se A e B são quadradas, por que (A+B)² nem sempre vale A²+2AB+B²?","Os termos cruzados são AB e BA.",["O quadrado de uma soma elimina os produtos cruzados.","A distributividade falha para matrizes.","A igualdade exige apenas que A e B tenham mesma ordem."],"Expandir pela distributividade dá A²+AB+BA+B². A expressão proposta exige BA=AB."],
  ["consistency","Uma aplicação linear T de R² para R³ tem imagem de dimensão 2. O que se sabe de Tx=b?","É único quando b pertence à imagem; pode ser incompatível.",["É compatível para todo b.","Sempre tem uma variável livre.","Sempre tem exatamente duas soluções."],"O posto ocupa toda a dimensão do domínio, dando núcleo nulo. A imagem é um plano, e vetores fora dele não têm preimagem."]
 ]),
 ...pool("proficiency", [
  ["product-shape","A é 3×2 e B é 2×7. Qual é a ordem de AB?","3×7",["2×2","7×3","3×2"],"As dimensões internas coincidem; as externas são 3 e 7."],
  ["reading","Sabendo que Ax=0 para a coluna x=(1,−1), o que se conclui sobre as duas colunas de A?","São iguais.",["São opostas.","São ambas nulas.","São linearmente independentes."],"O produto Ax é a primeira coluna menos a segunda."],
  ["weighted","Há 17 caixas, algumas com 3 livros e as restantes com 8. Ao todo são 91 livros. Quantas caixas têm 8 livros?","8",["9","5","11"],"Se todas tivessem 3 livros, seriam 51. Cada caixa maior adiciona 5, e (91−51)/5=8."],
  ["det-product","A e B são quadradas, com determinantes −2 e 7. Qual é det(AB)?","−14",["5","14","−9"],"O determinante do produto é o produto dos determinantes."],
  ["triangular","Resolva z=−2, y−3z=1 e 2x+y=7. Qual é x?","6",["1","3","−6"],"A segunda equação dá y=−5. A terceira dá 2x=12."],
  ["one-entry","Uma matriz de linhas (a,1) e (4,2) tem inversa de determinante 1/6. Qual é a?","5",["3","−1","7"],"O determinante da matriz é 6, recíproco do da inversa. Logo 2a−4=6."],
  ["reverse","Uma transformação multiplica ambas as coordenadas por 3 e, em seguida, troca seus sinais. Como se desfaz a composição?","Trocar os sinais e dividir as coordenadas por 3.",["Multiplicar por 3 e trocar os sinais.","Somar 3 às coordenadas.","Trocar a ordem das coordenadas e dividir por 3."],"A inversa desfaz cada etapa na ordem contrária, recuperando as coordenadas iniciais."],
  ["augmented","Em três incógnitas, a matriz de coeficientes tem posto 2. Um aumento no posto ao anexar a coluna de constantes implica o quê?","Nenhuma solução.",["Uma solução.","Uma reta de soluções.","Um plano de soluções."],"O aumento introduz um pivô na coluna dos termos independentes, que corresponde a uma contradição."]
 ]),
 ...pool("retention", [
  ["zero-column","Uma matriz quadrada 2×2 tem segunda coluna totalmente nula. Qual é seu determinante?","0",["1","−1","Depende da primeira coluna."],"Ambos os produtos da fórmula do determinante contêm uma entrada da coluna nula."],
  ["scalar","Multiplica-se por −2 a matriz de linhas (3,−4) e (2,1). Qual é sua nova segunda linha?","(−4,−2)",["(4,2)","(−6,8)","(0,−1)"],"Multiplique cada entrada da segunda linha pelo mesmo escalar."],
  ["symmetry","Uma matriz simétrica tem A₃₂=−5. Quanto vale A₂₃?","−5",["5","0","Não é possível saber."],"A transposta coincide com A, portanto as entradas com índices trocados são iguais."],
  ["mean","Dois números x e y têm média 12 e diferença x−y=8. Quanto vale y?","8",["4","12","16"],"O sistema é x+y=24 e x−y=8. Subtrair dá 2y=16."],
  ["inverse-column","A matriz com linhas (1,2) e (0,1) é invertível. Qual a segunda coluna de sua inversa?","(−2,1)",["(2,1)","(0,1)","(1,−2)"],"A coluna é a solução de Ax=(0,1): y=1 e x+2y=0."],
  ["skew","Para quais valores reais de t as equações tx+y=1 e x+ty=1 têm solução única?","t≠−1 e t≠1",["t≠0","Somente t=1","Todo t real"],"O determinante t²−1 é não nulo precisamente fora de −1 e 1."],
  ["same-output","Qual condição assegura que substituir a última linha pela soma dela com a primeira linha preserva as soluções de um sistema com duas linhas distintas em posição?","A operação pode ser invertida subtraindo a primeira linha.",["A última e a primeira linha têm os mesmos coeficientes.","A primeira linha é apagada depois da soma.","A nova linha precisa ter termo independente zero."],"A primeira linha é mantida. Subtraí-la da nova última linha recupera a equação original."],
  ["homogeneous","Um sistema homogêneo de duas equações e quatro incógnitas reais pode ter somente a solução nula?","Não, pois há pelo menos duas variáveis livres.",["Sim, se suas duas linhas forem independentes.","Sim, se os termos independentes forem todos zero.","Não, porque a solução nula não é permitida."],"O posto é no máximo 2, deixando pelo menos duas variáveis sem pivô. Atribuições não nulas a elas geram soluções não nulas."]
 ])
];
