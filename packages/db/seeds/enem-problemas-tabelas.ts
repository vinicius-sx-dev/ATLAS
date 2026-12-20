import type {SeedBlock, SeedMaterial} from "./matematica-inicial.ts";
import type {ObjectiveRow} from "./objetivas-proporcao.ts";

export const tableProblemSource = "https://download.inep.gov.br/download/enem/matriz_referencia.pdf";
const skill = "ENEM-MT-25";
const reference: SeedBlock = {
 kind:"reference", body:"INEP, Matriz de Referência do ENEM, Matemática, habilidade H25. Material original Atlas.",
 url:tableProblemSource, rights:"LINK_ONLY — referência curricular, sem reprodução de questões."
};

function lesson(slug:string,title:string,blocks:SeedBlock[]):SeedMaterial {
 return {slug,skill,title,kind:"lesson",blocks:[...blocks,reference]};
}
function exercise(slug:string,title:string,prompt:string,criteria:[string,number][]):SeedMaterial {
 return {
  slug,skill,title,kind:"open_question",purpose:"independent_reasoning",family:slug,
  blocks:[{kind:"prompt",body:prompt},...criteria.map(([body,points])=>({kind:"rubric",body,points})),reference],
 };
}

export const tableProblemContent = [
 lesson("enem-tabprob-tariffs","Resolver problemas com tabelas de duas entradas",[
  {kind:"theory",body:"Objetivos: identificar linhas e colunas relevantes, combinar dados de duas dimensões e resolver problemas de custo e capacidade. Pré-requisitos: soma, multiplicação, porcentagens e interpretação de unidades. Comece registrando a pergunta e os filtros: qual faixa, categoria, data ou serviço? Leia as notas de fronteira ao escolher uma linha, em especial quando um valor coincide com o fim de uma faixa. Separe valor unitário de valor total e confirme se a tarifa se aplica ao total inteiro ou somente à parcela de cada intervalo."},
  {kind:"example",body:"Uma tabela de frete tem linhas por massa: até 2 kg e acima de 2 até 5 kg. Nas colunas local e intermunicipal, as tarifas são respectivamente 12 e 20 para a primeira linha, 18 e 31 para a segunda, em reais por pacote. Para três pacotes locais de 2 kg e dois intermunicipais de 4 kg, a despesa é 3·12+2·31=98. A expressão 5·18 confundiria faixa, destino e unidade da cobrança. Se houver um adicional de R$ 7 por pedido, acrescente 7 uma vez, total R$ 105, quando todos os pacotes forem do mesmo pedido."},
  {kind:"theory",body:"Ao combinar tabelas, identifique a chave de correspondência, como um código de produto, município ou período. Se a primeira tabela traz quantidades e a segunda, preços por categoria, multiplique na mesma categoria antes de somar. Um custo médio é custo total dividido pelo número total de unidades, com peso proporcional às quantidades. Se as categorias se sobrepõem, não some subtotais como se fossem disjuntos."},
  {kind:"example",body:"Uma tabela indica pedidos M=8, N=3 e P=5. Em outra, a ordem é P, M, N, com valores unitários de R$ 14, R$ 6 e R$ 18. Combine pelos códigos: M custa 48, N custa 54 e P custa 70. Total 172 e custo médio 172/16=R$ 10,75. Multiplicar linha a linha na ordem visível daria um resultado incorreto, pois as duas tabelas usam ordens diferentes."},
  {kind:"example",body:"Prática resolvida: um evento usa duas salas. Na tabela de capacidade, Sala A comporta 26 pessoas no formato circular e 36 em filas, Sala B comporta 20 e 24. Para 60 pessoas, somente ambas em filas satisfazem a demanda: 36+24=60. A + B circular é 46; as duas combinações mistas são 56 e 50. Conferir os quatro arranjos possíveis demonstra a decisão sem confundir capacidades de uma mesma sala em configurações mutuamente exclusivas."}
 ]),
 lesson("enem-tabprob-graphs","Transformar gráficos em cálculos e escolhas",[
  {kind:"theory",body:"Objetivos: calcular totais e diferenças a partir de gráficos, interpretar curvas acumuladas e comparar alternativas usando valores observáveis. Pré-requisitos: leitura de eixos, taxas e unidades. Em barras de frequência, a altura informa uma contagem de uma classe. Em barras de densidade de frequência, é a área que representa a contagem. Em uma curva acumulada, a quantidade que entra entre a e b é o valor acumulado em b menos o valor em a, respeitando os limites adotados. Confirme se um gráfico mostra dado instantâneo, média do intervalo ou total ao fim do intervalo."},
  {kind:"example",body:"Um gráfico de unidades acumuladas registra 15 às 9h, 39 às 11h e 51 às 12h. Entre 9h e 11h foram 24 unidades em 2 horas, taxa de 12/h. Entre 11h e 12h foram 12 unidades em 1 hora, também 12/h. Comparar apenas 24 com 12 faria os ritmos parecerem diferentes. Se a meta de estoque era ≥40 unidades ao meio-dia, o valor de 51 satisfaz a meta mesmo que haja incerteza sobre quando a unidade 40 foi produzida."},
  {kind:"theory",body:"Para gráficos com grandezas em unidades diferentes, converta antes de calcular. Um eixo marcado em milhares requer multiplicar o valor lido por mil. Em gráficos de taxa uniforme dentro de cada trecho, o total do trecho é taxa multiplicada pela duração. Se a taxa variou e somente as medidas das pontas são conhecidas, uma interpolação ou aproximação precisa ser explicitada. Se o gráfico apresenta valores arredondados, resultados de fronteira devem reconhecer a imprecisão."},
  {kind:"example",body:"Uma bomba funciona 20 min a 12 L/min e depois 30 min a 8 L/min, como em um gráfico em degraus. Calcula-se 240 L em cada trecho, total 480 L em 50 min. A média do período inteiro é 9,6 L/min. A média simples de 12 e 8 seria 10 e corresponderia a durações iguais. A área sob cada patamar do gráfico tem unidade (L/min)·min=L."},
  {kind:"example",body:"Prática resolvida: um gráfico mostra 42 pedidos em maio, 55 em junho e 48 em julho. A equipe pode atender até 45 por mês, sem transferir o excesso a outro mês. Os excessos são 0, 10 e 3: total 13. Subtrair 3·45 dos 145 pedidos daria 10, mas usaria três vagas ociosas de maio para compensar demandas de outros meses, contrariando a regra. Síntese: extraia valores, selecione a operação compatível com as restrições e confira se a agregação preserva a unidade e o período."}
 ]),
 exercise("enem-tabprob-open-reorder","Despesa a partir de tabelas ordenadas de formas diferentes","Tabela de materiais: códigos X, Y e Z com quantidades 16, 9 e 12. Tabela de preços, na ordem Y, Z e X: R$ 7, R$ 5 e R$ 4 por unidade. Um abatimento de 10% vale apenas para o subtotal de X. Calcule o valor final, com frete fixo de R$ 19 e justifique a associação das tabelas.",[
  ["Parear preços e quantidades pelos códigos, usando X=4, Y=7 e Z=5.",30],
  ["Calcular 64, 63 e 60; aplicar o desconto somente a X e obter R$ 57,60 para essa categoria.",40],
  ["Somar os subtotais e o frete, obtendo R$ 199,60.",30]
 ]),
 exercise("enem-tabprob-open-stock","Saldos e intervalos em uma curva acumulada","Um estoque acumulado de produção marca 27 peças às 8h, 57 às 10h e 66 às 11h. Calcule as taxas médias dos dois intervalos. O painel considera que cada intervalo com pelo menos 12 peças/h cumpre sua meta. Determine quais cumprem e calcule a taxa média de 8h a 11h.",[
  ["Obter incrementos 30 e 9, e taxas 15 e 9 por hora.",40],
  ["Identificar somente 8h–10h como intervalo que cumpre a meta.",25],
  ["Calcular (66−27)/3=13 por hora e explicar por que a média total pode cumprir a meta sem todos os trechos cumprirem.",35]
 ]),
 exercise("enem-tabprob-open-workshops","Interseção de horário, capacidade e orçamento","Uma semana oferece quatro oficinas: A na terça às 9h com 16 vagas e custo R$ 140, B na terça às 14h com 24 vagas e custo R$ 210, C na quarta às 14h com 21 vagas e custo R$ 172, D na quarta às 15h com 27 vagas e custo R$ 189. Um grupo de 20 pessoas só pode na quarta e não pode ultrapassar R$ 180. Escolha uma oficina e explique o resultado se o grupo aumentar em três pessoas.",[
  ["Filtrar quarta-feira e manter C e D para análise.",25],
  ["Selecionar C para 20 pessoas, por atender capacidade e teto.",35],
  ["Mostrar que C falha em capacidade para 23 e que D excede o teto, logo surge incompatibilidade.",40]
 ]),
 exercise("enem-tabprob-open-step","Total obtido a partir de faixas de uma taxa","Uma tabela representa três trechos consecutivos de uma impressora: 4 páginas/min por 12 min, 7 por 8 min e 3 por 10 min. Uma entrega exige 130 páginas. Determine se a entrega é viável ao fim dos 30 minutos e quando se completa a centésima página, assumindo páginas concluídas a intervalos regulares em cada trecho.",[
  ["Calcular as produções de 48, 56 e 30 páginas.",30],
  ["Obter 134 no total e confirmar quatro páginas de margem.",25],
  ["A centésima é a 52ª do segundo trecho; obter 12+52/7 minutos a partir do início.",45]
 ])
] satisfies SeedMaterial[];

type Question=[slug:string,prompt:string,answer:string,distractors:[string,string,string],solution:string];
function pool(purpose:ObjectiveRow["purpose"],questions:Question[]):ObjectiveRow[]{
 const diagnostic=purpose==="diagnostic";
 const bands=diagnostic?[1,2,3] as const:[1,1,2,2,3,3,2,3] as const;
 if(questions.length!==bands.length)throw new Error("ENEM table problem pool size mismatch");
 return questions.map(([slug,prompt,answer,distractors,solution],index)=>({
  purpose,slug,prompt,answer,distractors,solution,difficulty:bands[index],
  dimension:index>=(diagnostic?2:6)?"transfer":"application"
 }));
}

export const objectiveTableProblem=[
 ...pool("diagnostic",[
  ["cell","Uma tabela de horários tem manhã e tarde nas linhas, e terça e quarta nas colunas. Os números por linha são (5,8) e (3,9). Quantas vagas há na quarta de manhã?","8",["5","3","9"],"A linha da manhã é a primeira, e quarta é a segunda coluna."],
  ["water-meter","Um hidrômetro mostra 127 m³ na primeira leitura e 142 m³ na segunda. Qual consumo consta no intervalo?","15 m³",["127 m³","142 m³","269 m³"],"A leitura é acumulada. Calcule 142−127 para obter o consumo no intervalo."],
  ["pricing-rules","Uma tabela tem faixas até 10 e de 11 a 20 unidades, com preços unitários diferentes. Para calcular o preço de 14 unidades, o que é necessário saber além dos valores?","Se a tarifa de cada faixa incide sobre todo o pedido ou apenas sobre parte das unidades.",["Se 14 é maior que 11.","Se preços unitários podem ser multiplicados por quantidades.","Qual coluna vem primeiro na impressão."],"A regra de aplicação distingue preço único por faixa de cobrança progressiva e pode alterar o valor final."]
 ]),
 ...pool("practice",[
  ["two-products","Uma tabela mostra R$ 3 por bloco e R$ 8 por pasta. Qual total para dois blocos e três pastas?","R$ 30",["R$ 22","R$ 33","R$ 55"],"Multiplique cada preço por sua própria quantidade: 2·3+3·8=30."],
  ["days","Os valores em um gráfico de barras de pedidos são 16 na terça e 21 na quarta. Quantos pedidos nesses dois dias?","37",["5","21","42"],"Some as duas contagens diárias: 16+21=37."],
  ["capacity","Uma tabela mostra que a sala Azul comporta 16 em círculo e 22 em fileiras; Verde comporta 18 e 25. Um grupo circular de 18 deve ficar todo junto. Que sala serve?","Somente Verde.",["Somente Azul.","As duas.","Nenhuma."],"Compare a capacidade da coluna de círculo com 18. Só Verde alcança 18 nessa configuração."],
  ["join","Tabela de quantidades, na ordem L, M, N: 3, 5, 2. Tabela de tarifas, na ordem N, L, M: R$ 9, R$ 4, R$ 7. Qual é o custo total?","R$ 65",["R$ 61","R$ 54","R$ 73"],"Associe por código: L=3·4, M=5·7 e N=2·9. A soma é 65."],
  ["tiered","Uma tabela progressiva cobra R$ 2/kg pelos primeiros 5 kg e R$ 3/kg pelo excedente. A compra foi de 9 kg. Quanto custa?","R$ 22",["R$ 18","R$ 27","R$ 25"],"Cinco quilos custam 10 e quatro excedentes custam 12."],
  ["step-sum","Um gráfico de vazão indica 5 L/min por 8 min, seguido de 3 L/min por 12 min. Qual o volume total?","76 L",["80 L","40 L","60 L"],"Cada duração multiplica sua vazão: 5·8+3·12=76."],
  ["zero-table","Uma tabela indica venda de quatro produtos e uma linha em branco. Qual procedimento é válido para calcular o total observado?","Somar os registros presentes e indicar que a linha sem dado ficou fora.",["Atribuir 1 à linha em branco.","Duplicar a maior venda registrada.","Usar zero e declarar que ficou comprovada ausência de vendas."],"A falta de registro deixa a quantidade desconhecida. O subtotal observado não precisa imputar um valor."],
  ["monthly-excess","Um ambulatório tem capacidade mensal de 38 e recebeu 43, 34 e 45 pedidos em três meses. Sem transferir pedidos ou vagas entre meses, quantos excederam a capacidade local?","12",["8","4","0"],"Some apenas os excessos mês a mês: 5+0+7=12. A folga de 4 em um mês não atende outros meses."]
 ]),
 ...pool("module_check",[
  ["inventory","O gráfico de barras indica 32 camisas P e 49 camisas M. Quantas M há a mais que P?","17",["81","32","49"],"A diferença entre as barras é 49−32=17."],
  ["table-column","Uma tabela com colunas normal e expresso traz, na linha urbana, 15 e 24 reais. Com dois serviços expressos urbanos, qual o gasto?","R$ 48",["R$ 30","R$ 24","R$ 39"],"Selecione a coluna expresso para a linha urbana e multiplique 24 por dois."],
  ["slope-from-cumulative","A curva acumulada vai de 19 para 43 kg entre 8h e 12h. Qual a taxa média no intervalo?","6 kg/h",["24 kg/h","10,75 kg/h","4 kg/h"],"Divida 43−19=24 kg pelas quatro horas decorridas."],
  ["thousand-revenue","Uma tabela informa 1,6 mil unidades de um kit e preço de R$ 3,50 por unidade. Qual a receita?","R$ 5.600",["R$ 560","R$ 5,60","R$ 56.000"],"O gráfico registra 1600 unidades; multiplicar por 3,50 dá 5600."],
  ["nondecreasing","Uma tabela acumulada registra 22 aos 5 min, 63 aos 15 min e 88 aos 25 min. A meta é 75. Em qual intervalo a marca foi atingida, se o acumulado é não decrescente?","Após 15 min e até 25 min.",["Até 5 min.","Após 5 e até 15 min.","Exatamente aos 20 min."],"A meta supera 63 e fica abaixo de 88. Sem dados internos não se obtém o instante exato."],
  ["package","Um serviço A oferece pacote de 5 por R$ 40 e unidade por R$ 10; B oferece pacote de 8 por R$ 60 e unidade por R$ 12. Para exatamente 9 atendimentos, qual o menor preço entre os dois?","R$ 72 em B.",["R$ 80 em A.","R$ 60 em B.","R$ 90 em A."],"Em A, um pacote mais quatro unidades custa 80. Em B, pacote mais unidade custa 72."],
  ["header","Uma tabela diz que P recebeu 25% de 300 votos e Q recebeu 30% de 200, em consultas diferentes. Qual comparação de contagens é correta?","P recebeu 75 votos e Q recebeu 60.",["Q recebeu 5 votos a mais.","P recebeu 25 votos e Q recebeu 30.","Q recebeu 90 votos."],"Use o total da consulta associada a cada porcentagem."],
  ["aggregation","Uma linha marca velocidade de 20 km/h ao começo e ao fim de uma hora de percurso. Por que a distância não decorre apenas desses dois pontos?","A velocidade pode ter variado entre as duas medições.",["O tempo de uma hora é insuficiente.","A distância é sempre a soma das duas velocidades.","A unidade km/h não pode ser usada para distância."],"A distância é determinada pela velocidade durante o percurso, e os extremos não provam que ela foi constante."]
 ]),
 ...pool("proficiency",[
  ["stock-balance","Uma tabela registra entrada de 31 e saída de 12 peças no turno. O estoque inicial era 29. Qual o estoque ao fim?","48",["19","60","72"],"Combine estoque inicial e fluxos: 29+31−12=48."],
  ["legend","Um gráfico marca volume em centenas de litros. A barra do setor A chega a 3,2. Quantos litros indica?","320 L",["32 L","3,2 L","3200 L"],"Cada unidade do eixo equivale a 100 L; 3,2·100=320."],
  ["group-means","O grupo C tem 12 alunos e média 8; D tem 18 e média 6. Qual a média conjunta?","6,8",["7,0","7,2","14,0"],"Reconstrua a soma das notas e divida por 30: (12·8+18·6)/30=6,8."],
  ["boundary-inclusive","Uma tabela cobra R$ 14 por até 3 kg e R$ 20 acima de 3 até 6 kg. Duas encomendas pesam 3 kg e 3,1 kg. Qual o total?","R$ 34",["R$ 28","R$ 40","R$ 20"],"A fronteira de 3 kg ainda pertence à primeira faixa; 3,1 kg aciona a segunda."],
  ["interval-match","Um relatório mostra consumo mensal acumulado de 18, 29, 53 e 70 kWh ao fim de quatro dias. Qual dia teve maior consumo incremental?","O terceiro, com 24 kWh.",["O quarto, com 70 kWh.","O segundo, com 29 kWh.","O primeiro, com 18 kWh."],"Partindo de zero, as diferenças diárias são 18, 11, 24 e 17."],
  ["unit-conversion","Uma tabela de escoamento indica 2,4 m³/h por 15 min e 1,8 m³/h por 40 min. Qual o volume em litros?","1800 L",["4200 L","2400 L","180 L"],"Os trechos produzem 2,4·1/4=0,6 e 1,8·2/3=1,2 m³, somando 1800 L."],
  ["overlap","Uma tabela lista 140 famílias atendidas no posto A e 95 no B. Uma lista de 20 famílias recebeu atendimento nos dois. Quantas famílias distintas foram atendidas?","215",["235","255","120"],"A soma 140+95 conta cada família na interseção duas vezes. Subtraia 20."],
  ["classify","Uma tabela lista prazos (dias) e preços: X=(2,80), Y=(3,62), Z=(4,51). Qual é a escolha de menor custo com entrega até 3 dias?","Y, por R$ 62.",["Z, por R$ 51.","X, por R$ 80.","Nenhuma satisfaz."],"A restrição elimina Z. Entre X e Y, Y tem o menor preço e atende exatamente ao prazo."]
 ]),
 ...pool("retention",[
  ["table-entry","Uma tabela de sessões registra 14 inscrições na primeira faixa e 22 na segunda. Quantas na segunda?","22",["14","8","36"],"A contagem da segunda faixa é lida diretamente na sua célula."],
  ["net-flow","Uma linha de saldo registra +6 no começo do trecho e −5 no fim. Qual a mudança?","−11",["−1","+1","+11"],"Subtraia o saldo inicial do final: −5−6=−11."],
  ["receipts","Três categorias em um gráfico são 7, 12 e 10 caixas. As duas últimas pertencem ao mesmo distribuidor. Qual fração do total é desse distribuidor?","22/29",["22/19","12/29","7/22"],"As categorias somam 22 caixas de um total de 29."],
  ["per-hour","Uma tabela mostra que a máquina A produz 48 em 4 h e B produz 54 em 6 h. Em duas horas com seus ritmos médios, qual produz mais e por quanto?","A, por 6 unidades.",["B, por 6 unidades.","A, por 3 unidades.","As duas empatam."],"As taxas são 12/h e 9/h. Em duas horas, o diferencial é 2·3=6."],
  ["histogram","Um histograma tem densidades 3 e 5 ocorrências por unidade, com larguras de classe 4 e 2. Qual o total de ocorrências?","22",["8","24","27"],"As frequências são áreas dos retângulos: 3·4=12 e 5·2=10."],
  ["operational-limit","Uma tabela de receitas brutas em três turnos indica R$ 120, R$ 200 e R$ 260. A taxa de 20% incide somente sobre o valor acima de R$ 150 em cada turno. Qual a taxa total?","R$ 32",["R$ 26","R$ 86","R$ 116"],"As bases são 0, 50 e 110. Somar e multiplicar 160 por 0,20 dá 32."],
  ["daily-cutoff","Uma tabela de produção acumulada sobe de 60 a 110 entre 13h e 15h. Se um lote começa logo após 13h e exige 46 novas peças, que conclusão é defensável?","Há peças suficientes às 15h; o instante de conclusão requer observações dentro do intervalo.",["O lote existia inteiro às 13h.","Só foram fabricadas 110 peças depois das 13h.","O lote ficou pronto exatamente às 14h."],"O incremento de 50 cobre as 46 peças necessárias, mas a curva entre os pontos é desconhecida."],
  ["unequal-bins","Duas barras de um histograma de densidade têm a mesma altura. Uma classe tem largura 6 e outra largura 2. Qual conclusão vale sobre contagens?","A classe mais larga tem três vezes a contagem da estreita.",["As classes têm exatamente a mesma contagem.","A classe estreita conta três vezes mais.","A contagem depende apenas das alturas."],"A frequência é proporcional à área. Com mesma altura positiva, a razão de áreas é 6/2=3."]
 ])
];
