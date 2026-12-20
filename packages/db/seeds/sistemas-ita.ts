import type {SeedBlock, SeedMaterial} from "./matematica-inicial.ts";

const skill = "ITA-MAT-08";
const reference: SeedBlock = {
 kind: "reference",
 body: "ITA, edital 2027, Anexo D, Matemática. Material original Atlas, sujeito a revisão independente.",
 url: "https://www.vestibular.ita.br/instrucoes/edital_2027.pdf",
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

export const systemsContent = [
 lesson("ita-systems-matrix", "Matrizes, composições e inversas", [
  {kind: "theory", body: "Objetivos: construir matrizes de transformações lineares, compor operações e distinguir inversibilidade de mera compatibilidade de dimensões. Pré-requisitos: vetores de coordenadas, equações lineares e aritmética algébrica. Uma matriz A de ordem m×n recebe uma coluna com n entradas e devolve uma coluna com m entradas. A coluna j de A é a imagem do j-ésimo vetor da base canônica. Assim, cada resultado Ax é a combinação das colunas de A com coeficientes dados por x."},
  {kind: "example", body: "A transformação T(x,y)=(2x−y,3y) tem colunas (2,0) e (−1,3). A transformação S(x,y)=(y,x) troca as coordenadas. Aplicar T e depois S dá S(T(x,y))=(3y,2x−y). Na ordem inversa, T(S(x,y))=(2y−x,3x). Para (1,0), os resultados são (0,2) e (−1,3). Esse contraexemplo mostra que produtos de matrizes quadradas de mesma ordem podem depender da ordem."},
  {kind: "theory", body: "Se A é m×n e B é n×p, AB é m×p e sua entrada (i,j) é a linha i de A multiplicada pela coluna j de B. A composição aplica B primeiro aos vetores-coluna. Para matrizes quadradas, a identidade I mantém cada vetor. Uma inversa B satisfaz simultaneamente AB=BA=I. A inversa de AB, quando ambas existem, é B⁻¹A⁻¹: as operações são desfeitas na ordem oposta. Não há inversa quadrada quando dois vetores distintos têm a mesma imagem, pois a mesma saída não pode determinar duas entradas."},
  {kind: "example", body: "Para A com linhas (2,1) e (3,2), det A=4−3=1. Para desfazer Ax=y com saída (u,v), elimine x ou y nas equações 2x+y=u e 3x+2y=v: x=2u−v e y=−3u+2v. Logo a inversa tem linhas (2,−1) e (−3,2). Confira aplicando a inversa à saída de (1,2): A(1,2)=(4,7), e (8−7,−12+14)=(1,2). Essa verificação testa as contas para uma entrada; multiplicar as matrizes e obter I prova a identidade para todas."},
  {kind: "example", body: "Prática resolvida: a matriz C com linhas (1,2) e (2,4) leva (2,−1) e (0,0) a zero. Não é invertível. Se a segunda coordenada da saída não for o dobro da primeira, nenhuma entrada é compatível. Se for, basta resolver uma equação, com infinitas entradas. Síntese: confira dimensões, interprete as colunas e use um produto com I ou a unicidade da solução para justificar inversibilidade."}
 ]),
 lesson("ita-systems-elimination", "Escalonamento e classificação de sistemas lineares", [
  {kind: "theory", body: "Objetivos: escalonar sistemas, classificar sua solução e examinar valores excepcionais de parâmetros. Pré-requisitos: equações lineares, matrizes e eliminação algébrica. A matriz aumentada guarda coeficientes e termos independentes. Trocar linhas, multiplicar uma linha por escalar não nulo ou somar a ela um múltiplo de outra preserva as soluções, pois cada operação tem inversa. Aplique a operação também à coluna dos termos independentes. Uma linha de coeficientes nulos com termo independente não nulo é uma contradição."},
  {kind: "example", body: "Resolva x+y+z=6, 2x−y+z=3, x+2y−z=2. Subtrair duas vezes a primeira da segunda produz −3y−z=−9. Subtrair a primeira da terceira dá y−2z=−4. Substitua y=2z−4: −7z+12=−9, logo z=3, y=2 e x=1. Verifique as equações originais: 1+2+3=6, 2−2+3=3 e 1+4−3=2."},
  {kind: "theory", body: "O posto da matriz de coeficientes é o número de pivôs após escalonamento. O sistema é compatível quando esse posto coincide com o da matriz aumentada. Se o posto comum iguala o número de incógnitas, há uma solução. Se for menor, cada variável sem pivô pode variar livremente sobre os reais. Em um sistema homogêneo, a solução zero sempre existe; qualquer variável livre produz também soluções não nulas. Para matrizes quadradas, determinante não nulo implica solução única para todo termo independente. Determinante zero requer examinar a compatibilidade do sistema particular."},
  {kind: "example", body: "Considere x+y=2 e x+ay=b. A segunda menos a primeira resulta em (a−1)y=b−2. Para a≠1, y=(b−2)/(a−1) e x=2−y. Se a=1 e b=2, y é livre e o conjunto é {(2−t,t): t real}. Se a=1 e b≠2, não há solução. Dividir por a−1 antes de separar casos apaga os dois resultados excepcionais."},
  {kind: "example", body: "Prática resolvida: classifique x+y+z=4, 2x+2y+2z=8 e y−z=1. A segunda equação é redundante. Tome z=t, y=1+t, x=3−2t. Se o 8 for substituído por 9, a eliminação da segunda linha produz 0=1; a terceira equação não pode corrigir a contradição. Síntese: procure pivôs, preserve os termos independentes e trate separadamente os parâmetros que anulam um divisor."}
 ]),
 exercise("ita-systems-open-parameters", "Classificação com dois parâmetros", "Classifique em função dos reais p e q o sistema x+y+z=1, 2x+3y+z=4 e x+2y+pz=q. Parametrize as soluções quando houver infinitas.", [
  ["Eliminar x e obter y−z=2 e y+(p−1)z=q−1.", 30],
  ["Deduzir pz=q−3 e resolver o caso p≠0 por substituição.", 30],
  ["Para p=0, distinguir q≠3 de q=3 e parametrizar (−1−2t,2+t,t).", 40]
 ]),
 exercise("ita-systems-open-transformation", "Reconstrução de uma transformação", "Uma transformação linear T envia (1,1) para (3,2) e (1,−1) para (1,4). Determine sua matriz na base canônica e a única entrada que produz (5,1). Justifique a unicidade.", [
  ["Somar e subtrair os vetores originais e as imagens, identificando as colunas (2,3) e (1,−1).", 40],
  ["Demonstrar a unicidade pelo determinante −5 ou eliminação equivalente.", 25],
  ["Resolver 2x+y=5 e 3x−y=1, obtendo (6/5,13/5), e verificar.", 35]
 ]),
 exercise("ita-systems-open-composition", "Produtos com posto diferente", "Seja A a projeção de R² no eixo x e B a transformação B(x,y)=(y,0). Calcule AB e BA sobre uma entrada geral. Justifique seus postos e determine se B pode ser invertível.", [
  ["Obter AB(x,y)=(y,0) e BA(x,y)=(0,0).", 40],
  ["Identificar as imagens como eixo x e conjunto nulo, com postos 1 e 0.", 30],
  ["Provar que B tem núcleo não trivial, usando por exemplo (1,0), logo não é invertível.", 30]
 ]),
 exercise("ita-systems-open-balance", "Balanço de misturas", "Três soluções custam respectivamente 2, 4 e 6 unidades monetárias por litro e contêm 10%, 20% e 40% de soluto em volume. Admitindo aditividade dos volumes, formule e resolva o sistema para produzir 10 L por 42 unidades monetárias com 2,6 L de soluto. Justifique se o resultado é fisicamente viável.", [
  ["Formar as equações x+y+z=10, 2x+4y+6z=42 e x+2y+4z=26.", 35],
  ["Eliminar para obter x+2y+3z=21, daí z=5, y=1 e x=4.", 40],
  ["Verificar as três restrições e que os volumes são não negativos.", 25]
 ])
] satisfies SeedMaterial[];
