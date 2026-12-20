import type {SeedBlock, SeedMaterial} from "./matematica-inicial.ts";
import type {ObjectiveRow} from "./objetivas-proporcao.ts";

export const dataArgumentSource = "https://download.inep.gov.br/download/enem/matriz_referencia.pdf";
const skill = "ENEM-MT-26";
const reference: SeedBlock = {
 kind:"reference",body:"INEP, Matriz de Referência do ENEM, Matemática, habilidade H26. Desenvolvimento original Atlas.",
 url:dataArgumentSource,rights:"LINK_ONLY — referência curricular, sem reprodução de questões."
};

function lesson(slug:string,title:string,blocks:SeedBlock[]):SeedMaterial{
 return {slug,skill,title,kind:"lesson",blocks:[...blocks,reference]};
}
function exercise(slug:string,title:string,prompt:string,criteria:[string,number][]):SeedMaterial{
 return {
  slug,skill,title,kind:"open_question",purpose:"independent_reasoning",family:slug,
  blocks:[{kind:"prompt",body:prompt},...criteria.map(([body,points])=>({kind:"rubric",body,points})),reference],
 };
}

export const dataArgumentContent=[
 lesson("enem-dataarg-claims","Da leitura à justificativa com dados",[
  {kind:"theory",body:"Objetivos: formular uma afirmação testável a partir de um gráfico, ligá-la a evidências e explicitar os limites da conclusão. Pré-requisitos: leitura tabular, proporções e variação percentual. Uma justificativa responde a três perguntas. O que se afirma? Quais valores são a evidência? Que operação ou comparação conecta os valores à afirmação? Especifique o intervalo, a unidade, o grupo e a base. Diferencie uma conclusão sobre os pontos observados de uma previsão ou afirmação sobre uma população mais ampla."},
  {kind:"example",body:"Painel de um museu: visitas de abril, maio e junho foram 180, 210 e 195. A afirmação 'as visitas cresceram de abril a junho' é verdadeira como comparação entre extremos: 195−180=15, ou 8,3% sobre abril. Como afirmação de crescimento em todos os meses, é falsa, pois houve queda de 15 entre maio e junho. Uma boa justificativa reescreve a frase para remover a ambiguidade, remete às três observações e separa tendência de saldo."},
  {kind:"theory",body:"Um valor por grupo pode ser contagem, proporção, média ou índice. Use denominadores iguais apenas quando as medidas correspondem à mesma população ou exposição. Para encontrar o maior volume de atendimento, compare contagens. Para comparar risco por operação, divida eventos por operações. Explicite também a direção da comparação: dizer que 150 é 50% maior que 100 não significa que 100 é 50% menor que 150. A passagem inversa usa base 150 e corresponde a redução de um terço."},
  {kind:"example",body:"Um quadro de consertos informa 12 retornos em 240 reparos no setor Sul e 9 retornos em 90 no Norte. Se o argumento é que o Sul registrou mais retornos, 12>9 sustenta. Se o argumento é que um reparo no Sul tem maior taxa observada de retorno, a evidência vai na direção oposta: 5% contra 10%. O quadro não identifica a causa: os serviços podem ter complexidades diferentes ou prazos de retorno desiguais."},
  {kind:"example",body:"Prática resolvida: a meta publicada é reduzir o tempo de espera mediano para no máximo 12 min, sem aumentar o número total de desistências. Antes havia mediana de 14 e 20 desistências; depois, 11 e 23. A primeira condição foi satisfeita; a segunda falhou. A frase 'a meta foi cumprida porque o tempo caiu' usa evidência verdadeira, mas ignora metade do critério. Síntese: escreva a regra de decisão antes de escolher os números e verifique todas as condições."}
 ]),
 lesson("enem-dataarg-scope","Comparabilidade, precisão e força da evidência",[
  {kind:"theory",body:"Objetivos: reconhecer quando duas medições são comparáveis, examinar valores arredondados e escolher dados que discriminem explicações concorrentes. Pré-requisitos: unidades, médias, intervalos e leitura de gráficos. Antes de atribuir uma diferença a uma intervenção, compare populações, calendário, definição do indicador, volume e modo de coleta. Se os valores foram arredondados, pequenas diferenças podem não sustentar uma afirmação precisa sobre a diferença real. Declare o que pode ser concluído com os registros disponíveis."},
  {kind:"example",body:"Uma escola publica a taxa de entrega arredondada ao percentual inteiro mais próximo. Turma A aparece com 74%, turma B com 74%. Isso informa igualdade no valor exibido. Taxas reais de 73,8% e 74,2% também produziriam esse painel, assim como a ordem inversa. Dados com mais casas ou as contagens e denominadores seriam necessários para ordenar as taxas reais. Empate na apresentação não estabelece empate exato."},
  {kind:"theory",body:"Comparações por ano podem esconder mudanças de composição. Estudar grupos comparáveis antes e depois ajuda a distinguir efeito de composição de mudança interna. Se um dado informa média, não se pode deduzir que todos os valores estejam próximos dela: conjuntos distintos podem compartilhar a mesma média. Medidas como amplitude ou distribuição em faixas acrescentam informação pertinente ao decidir sobre regularidade."},
  {kind:"example",body:"Os registros diários de duas oficinas são A=(9,9,9) e B=(5,9,13) peças. Ambas produzem média 9 e total 27. A oficina A, nesse recorte, oferece a menor oscilação, com amplitude zero contra oito. Se a meta é manter no mínimo 8 peças a cada dia, A atende nos três e B falha no primeiro. Para argumentar sobre regularidade, use os dados diários ou uma medida de dispersão, além da média."},
  {kind:"example",body:"Prática resolvida: um painel diz que o tempo médio de atendimento caiu de 18 para 15 min após instalar terminais. Na primeira coleta contabilizavam apenas atendimentos completos; na segunda, também triagens de curta duração. A frase 'os tempos observados no painel caíram 3 min' descreve o registro. Uma conclusão sobre melhoria dos atendimentos completos requer recalcular as duas médias com a mesma população e regra. Síntese: procure a medida que corresponde à conclusão e explique quais comparações adicionais tornariam o argumento mais forte."}
 ]),
 exercise("enem-dataarg-open-target","Condições conjuntas de uma meta","Uma associação tinha 80 participantes ativos, dos quais 20 faltaram pelo menos uma vez. No mês seguinte, tinha 120 ativos, dos quais 24 faltaram. O relatório afirma que a meta de reduzir a taxa de faltas sem aumentar a contagem de pessoas que faltam foi cumprida. Avalie o argumento.",[
  ["Calcular proporções de 25% e 20% e redução de 5 pontos percentuais.",40],
  ["Verificar aumento da contagem de 20 a 24, apesar da taxa menor.",35],
  ["Rejeitar o atendimento da meta conjunta e explicar a mudança de base.",25]
 ]),
 exercise("enem-dataarg-open-mean","Média e regularidade com a mesma produção total","Dois depósitos registram saídas em quatro dias. A: 10, 10, 10 e 10 caixas. B: 4, 12, 12 e 12. A meta exige pelo menos 8 caixas em cada dia. Compare média, amplitude e atendimento da meta. Use os resultados para julgar a afirmação de que médias iguais implicam desempenho equivalente.",[
  ["Calcular média 10 para ambos.",25],
  ["Calcular amplitudes 0 e 8, e reconhecer que B falha no primeiro dia.",45],
  ["Usar o requisito diário para justificar a superioridade de A no recorte.",30]
 ]),
 exercise("enem-dataarg-open-rounding","Incerteza criada pelo arredondamento","Dois indicadores, Q e R, aparecem como 61 em uma tabela que arredonda valores ao inteiro mais próximo. Construa dois pares de valores reais compatíveis com o painel, um com Q maior que R e outro com Q menor que R. Explique o que o painel permite afirmar.",[
  ["Identificar valores estritamente entre 60,5 e 61,5 como exemplos válidos.",25],
  ["Construir dois casos com ordenações opostas, por exemplo (61,2;60,9) e (60,8;61,4).",45],
  ["Concluir que há igualdade na resolução exibida, mas a ordenação real está indeterminada.",30]
 ]),
 exercise("enem-dataarg-open-comparable","Comparar medições sob a mesma regra","Um gráfico atribui à nova ciclovia a alta de 30 para 48 viagens diárias. O número anterior é média de dias úteis sem chuva; o posterior, média de fins de semana sem chuva. Calcule a alta percentual do painel. Indique o problema da comparação, proponha um recorte coerente e explique como uma rua comparável sem ciclovia ajudaria.",[
  ["Obter alta exibida de 18/30=60%.",25],
  ["Identificar a diferença de tipo de dia e propor comparar dias úteis ou fins de semana equivalentes nos dois períodos.",45],
  ["Explicar que uma rota comparável sem intervenção ajuda a verificar mudanças comuns, sem atribuir automaticamente causalidade.",30]
 ])
] satisfies SeedMaterial[];

type Question = [slug:string,prompt:string,answer:string,distractors:[string,string,string],solution:string];
function pool(purpose:ObjectiveRow["purpose"],questions:Question[]):ObjectiveRow[]{
 const diagnostic=purpose==="diagnostic";
 const bands=diagnostic?[1,2,3] as const:[1,1,2,2,3,3,2,3] as const;
 if(questions.length!==bands.length)throw new Error("ENEM data argument pool size mismatch");
 return questions.map(([slug,prompt,answer,distractors,solution],index)=>({
  purpose,slug,prompt,answer,distractors,solution,difficulty:bands[index],
  dimension:index>=(diagnostic?2:6)?"transfer":"application"
 }));
}

export const objectiveDataArgument=[
 ...pool("diagnostic",[
  ["promise","A promessa era chegar a pelo menos 70 inscrições. A tabela final registra 68. Qual conclusão é sustentada?","A meta ficou dois abaixo do necessário, considerando as inscrições registradas.",["A meta foi atingida por oito inscrições.","Chegaram exatamente a 70.","A diferença é de 68 inscrições."],"O total observado é menor que o mínimo exigido: 70−68=2."],
  ["swings","Uma coluna de resultados anuais tem 50, 43 e 58. Qual afirmação é compatível com os três pontos?","O último valor é maior que o primeiro, embora haja uma queda intermediária.",["Houve crescimento em todos os intervalos.","O maior valor foi o inicial.","O saldo final em relação ao primeiro foi negativo."],"O valor cai de 50 a 43 e depois sobe a 58, oito acima do início."],
  ["controls","Um painel de bicicletas registra maior utilização após um novo horário. Qual dado ajudaria a separar o efeito do horário de uma melhora climática comum?","Contagens de uma rota comparável sem mudança de horário nos mesmos dias.",["O nome do responsável pela tabela.","A contagem da rota apenas no último dia.","A cor de cada bicicleta."],"Uma comparação simultânea sem a alteração permite estimar a tendência em condições climáticas semelhantes."]
 ]),
 ...pool("practice",[
  ["criterion","Um critério exige menos de 20 atrasos; o painel mostra 20. O que se pode defender?","A exigência estrita não foi cumprida.",["O número supera 20.","O número é menor que 20.","A aprovação é garantida pelo empate."],"A desigualdade é estrita. Igualdade com 20 fica fora da condição."],
  ["denominator","Um gráfico informa 9 defeitos entre 150 itens. Qual taxa se pode usar no argumento?","6%",["9%","15%","60%"],"A taxa usa todos os itens verificados: 9/150=0,06."],
  ["common-unit","Um gráfico mostra 1,2 mil registros em junho e 950 em julho. Qual frase é válida?","Houve queda de 250 registros.",["Houve aumento de 948,8.","As duas quantidades são iguais.","Houve queda de 25 registros."],"Converta a unidade do primeiro valor: 1,2 mil=1200. A diferença é 1200−950=250."],
  ["rate-target","De 140 pedidos, 119 foram resolvidos. A meta era pelo menos 80% resolvidos. Qual argumento verifica a meta?","119/140=85%, acima do mínimo.",["119 é maior que 80% sem normalização.","119/140=70%, abaixo do mínimo.","A meta exige 80 pedidos exatamente."],"O percentual mede a fração dos pedidos encerrados, 119 dividido por 140."],
  ["dual-goal","Um centro quer menos de 12 minutos de espera média e, no mínimo, 100 atendimentos. A tabela indica 11 min e 96. Qual decisão segue do critério?","A meta conjunta falhou por atendimento abaixo do mínimo.",["Foi atingida porque a espera é menor que 12.","Foi atingida porque há mais de 90 atendimentos.","Ambas as condições falharam."],"A condição de tempo passou, mas 96<100 impede aprovação da meta conjunta."],
  ["risk-count","A unidade U tem 28 atrasos em 400 entregas; V tem 21 em 210. Qual argumentação usa incidência por entrega?","V tem taxa maior: 10%, contra 7% em U.",["U tem taxa maior, pois 28>21.","As duas têm a mesma taxa.","V tem taxa de 21%."],"Normalize as contagens pelos totais: 21/210=10% e 28/400=7%."],
  ["graph-baseline","Duas barras aparecem duas vezes diferentes em altura. O eixo começa em 200, e as pontas estão em 212 e 224. Qual argumento é correto?","As alturas são 12 e 24, mas o segundo valor é cerca de 5,7% maior que o primeiro.",["O valor maior é duas vezes o menor.","Os dados reais são 12 e 24.","O valor menor excede o maior em 12."],"A variação relativa dos valores é 12/212, não a razão entre alturas acima da origem truncada."],
  ["sampling-window","Um argumento compara chegadas de transporte às 7h com as de um sábado às 23h para avaliar melhora após uma mudança. Qual revisão torna a comparação mais informativa?","Usar os mesmos horários e tipos de dia antes e depois.",["Misturar outros horários apenas no período posterior.","Substituir o valor menor por zero.","Comparar a soma com a média do horário oposto."],"A demanda depende do dia e da hora. Recortes equivalentes reduzem diferenças de composição."]
 ]),
 ...pool("module_check",[
  ["sign-delta","Uma série mostra níveis de 44 e 39 na primeira e segunda leitura. Qual a variação com sinal?","−5",["+5","−39","+83"],"A variação com sinal é final menos inicial: 39−44=−5."],
  ["percent-base","Um indicador passa de 40% para 50%. Qual argumento expressa a mudança absoluta entre percentuais?","Aumento de 10 pontos percentuais.",["Aumento de 10% relativo.","Aumento de 50 pontos percentuais.","Queda de 10 pontos percentuais."],"Subtraia as participações para obter pontos percentuais: 50−40=10."],
  ["matched-count","Um posto promete atender mais de 120 pessoas por turno. Dois turnos registram 117 e 125. Qual afirmação é defensável?","Apenas o segundo turno cumpriu o requisito.",["Os dois cumpriram porque seu total supera 120.","Apenas o primeiro cumpriu.","Nenhum cumpriu."],"Compare cada turno isoladamente com a condição >120."],
  ["range-claim","Os valores observados são 12, 16, 19 e 21. Qual afirmação sobre estar entre 12 e 21 é demonstrada?","Todas as quatro observações estão nesse intervalo, incluindo os limites.",["Qualquer medição futura estará no intervalo.","O próximo valor será 21.","A média tem de ser 21."],"Os dados observados ficam entre o mínimo e máximo; essa evidência não fixa valores futuros."],
  ["rounding-nearest","Uma tabela arredonda ao décimo e mostra 3,8 em duas medições. Qual par confirma que a diferença real pode ser positiva da primeira para a segunda?","(3,76; 3,83)",["(3,71; 3,86)","(3,83; 3,76)","(3,65; 3,82)"],"Ambos arredondam a 3,8, e 3,83−3,76>0."],
  ["share-v-total","Um quadro informa participação de 22% de 300 pessoas antes e 30% de 200 depois. Qual veredito para a frase 'mais pessoas participaram'?","Falsa: a contagem caiu de 66 para 60.",["Verdadeira: a contagem subiu oito.","Falsa: a proporção caiu.","Verdadeira: a contagem subiu de 22 a 30."],"Converta as frações em contagens usando a base de cada fase."],
  ["rank","Um ranking por receita pode divergir de um ranking por receita por pessoa. O que explica a diferença?","O segundo divide pela população de cada grupo, que pode variar.",["As duas medidas são numericamente iguais sempre.","A receita total usa necessariamente logaritmos.","A população não tem relação com o segundo indicador."],"Se os denominadores diferem, a normalização pode inverter a ordem de dois totais."],
  ["dispersion","Duas turmas têm mesma média. Um relatório afirma que as notas têm a mesma variabilidade. Qual dado permitiria testar essa afirmação?","As distribuições de notas por faixa para cada turma.",["O nome do professor de cada turma.","A média arredondada sem dados adicionais.","O número de cadeiras da sala."],"As distribuições mostram a concentração e a dispersão; uma média sozinha não as determina."]
 ]),
 ...pool("proficiency",[
  ["change-object","Na tabela, a mediana de atraso cai de 9 para 7 min. Qual é a queda registrada dessa medida?","2 min",["7 min","9 min","16 min"],"Compare as duas medianas, sem trocar essa medida pela média."],
  ["standards","Um programa tem limite máximo de 4 erros diários. O gráfico mostra 3, 3 e 5. Quantas observações excederam o limite?","1",["0","2","3"],"Somente a observação com cinco erros é maior que quatro."],
  ["relative-denom","Uma equipe volta de 90 para 120 peças. Qual percentual de aumento usa a base correta?","33,3% aproximadamente.",["25%","30%","75%"],"Use 30/90; a fração 30/120 usaria o valor final como base."],
  ["composition","Num painel, 18 de 90 casos de A e 21 de 70 casos de B são graves. Qual setor tem maior proporção?","B, com 30% contra 20%.",["A, porque avaliou mais casos.","Ambos com 25%.","B, com 21% contra 18%."],"As taxas observadas são 18/90 e 21/70, em bases diferentes."],
  ["mean-does-not-guarantee","Tempos de três entregas foram 3, 4 e 8 dias. A promessa é entregar todas em até 5 dias. Qual veredito é fundamentado?","A média é 5, mas uma entrega de 8 dias viola a regra individual.",["A promessa foi cumprida porque a média é 5.","Nenhuma entrega cumpriu a promessa.","A mediana de 4 torna impossível um atraso."],"Uma condição sobre todos os pedidos usa o maior prazo, não a média. O valor 8 ultrapassa 5."],
  ["totals-v-slices","A região A registrou taxas 60% de 50 no centro e 80% de 10 na periferia. B registrou 50% de 10 e 70% de 50. Qual frase descreve o ranking?","A vence em cada subgrupo e B vence no total.",["B vence em cada subgrupo e empata no total.","A vence em cada subgrupo e tem total maior.","A perde na periferia e tem total maior."],"A tem 30+8=38 em 60; B tem 5+35=40 em 60. Embora A lidere nos dois subgrupos, B lidera no total pela composição."],
  ["conditional-mean","Um serviço diz que o tempo caiu ao comparar todos os chamados antigos com apenas os novos chamados automáticos. Que recálculo favorece uma conclusão comparável?","Comparar chamados automáticos nos dois períodos ou todos os chamados nos dois com as mesmas regras.",["Excluir todos os chamados mais lentos do período antigo.","Combinar a média antiga com o mínimo do novo período.","Repetir a comparação em um gráfico de cores diferentes."],"A comparação precisa manter a mesma definição de grupo; a amostra posterior exclui categorias presentes na anterior."],
  ["chart-choice","Para sustentar que o tempo de espera ficou mais previsível, qual tabela é mais útil se a média permaneceu igual?","Quantidades em faixas de espera, com os mesmos limites e mesma base de comparação.",["Somente a média dos dois períodos.","As datas em ordem alfabética.","A lista de atendentes sem tempos."],"As faixas mostram se os tempos se concentram ou se espalham, algo que a média comum não revela."]
 ]),
 ...pool("retention",[
  ["delta-count","Uma coluna passa de 45 a 51 pedidos. Qual aumento absoluto sustenta o texto?","6 pedidos",["6%","51 pedidos","96 pedidos"],"Calcule a diferença na unidade original: 51−45=6."],
  ["target-more","A meta era até 2 falhas. Os dias A e B registraram 2 e 3. Qual dia cumpre a meta?","Somente A.",["Somente B.","Os dois.","Nenhum."],"O limite é inclusivo. Dois atende ao teto, três excede."],
  ["unequal-periods","O painel compara 20 reclamações em cinco dias com 24 em oito dias. Qual argumento compara taxas diárias?","A taxa caiu de 4 para 3 por dia.",["A taxa subiu de 20 para 24 por dia.","As taxas foram 5 e 8 por dia.","As duas taxas foram 4 por dia."],"Divida cada total pela duração respectiva: 20/5 e 24/8."],
  ["equivalent-index","Uma tabela usa índice 100 como base e mostra 124 no novo período. Qual mudança relativa é sustentada?","Aumento de 24%.",["Aumento de 124%.","Aumento de 1,24%.","Queda de 24%."],"A mudança é 24 em relação à base 100, portanto 24%."],
  ["each-category","Uma campanha recebeu 62 doações em dinheiro e 38 em produtos. A meta exige pelo menos 45 de cada tipo. Qual afirmação vale?","A meta falhou na categoria produtos.",["A meta passou porque o total é 100.","A meta falhou somente em dinheiro.","A meta passou em produtos."],"A categoria dinheiro passa, mas 38 está abaixo de 45 em produtos."],
  ["no-visit","Um gráfico de taxa de retorno informa 15% entre 200 casos numa semana e 12% entre 300 na seguinte. Qual descrição das ocorrências é correta?","Subiram de 30 para 36.",["Caíram de 30 para 24.","Caíram de 45 para 36.","Ficaram em 30."],"As contagens são 0,15·200=30 e 0,12·300=36."],
  ["temporal-claim","A série de 4 meses mostra 23, 26, 26 e 27 unidades. Qual afirmação diferencia crescimento estrito de não decréscimo?","A série não decresce, mas tem empate entre segundo e terceiro meses.",["A série cresce estritamente todo mês.","Há queda entre os meses centrais.","Os quatro valores são iguais."],"Para crescimento estrito seria necessário 26<26 no trecho central, o que é falso."],
  ["uncertainty-gap","Um relatório estima que duas opções reduzirão custos entre 9% e 14% e entre 11% e 16%, respectivamente. A segunda sempre reduz mais?","A tabela não garante; a primeira pode alcançar 14% quando a segunda fica em 11%.",["Sim, porque as duas pontas da segunda são maiores.","Sim, pois 16>14.","Não, porque os dois intervalos são idênticos."],"Os intervalos se sobrepõem e admitem ordenações diferentes. Seria preciso conhecer a relação entre cenários para garantir a afirmação."]
 ])
];
