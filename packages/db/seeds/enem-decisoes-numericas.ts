import type {SeedBlock,SeedMaterial} from "./matematica-inicial.ts";
import type {ObjectiveRow} from "./objetivas-proporcao.ts";

export const numericDecisionSource="https://download.inep.gov.br/download/enem/matriz_referencia.pdf";
const skill="ENEM-MT-05";
const reference:SeedBlock={
 kind:"reference",body:"INEP, Matriz de Referência do ENEM, Matemática, habilidade H5. Desenvolvimento original Atlas.",
 url:numericDecisionSource,rights:"LINK_ONLY — referência curricular, sem reprodução de questões.",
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

export const numericDecisionContent=[
 lesson("enem-numdec-budgets","Planejar uma compra com recursos e quantidades inteiras",[
  {kind:"theory",body:"Objetivos: demonstrar se uma proposta é viável com um orçamento, usar regras de arredondamento coerentes e comparar opções pelo critério solicitado. Pré-requisitos: operações com inteiros, decimais e desigualdade. Em uma escolha, separe condições obrigatórias, como quantidade mínima ou gasto máximo, da preferência, como menor despesa ou menor sobra. Para comprar pacotes indivisíveis com quantidade mínima, arredonde para cima. Para limitar quantos cabem no orçamento, arredonde para baixo. Quando as duas restrições se cruzam, precisa existir pelo menos um inteiro entre o mínimo necessário e o máximo permitido."},
  {kind:"example",body:"Uma escola precisa de pelo menos 74 placas e pode gastar R$ 270. Um lote de 12 custa R$ 41. Seis lotes dão 72 e custam R$ 246, mas não atendem à quantidade. Sete dão 84 e custam R$ 287, acima do orçamento. A proposta de lotes é inviável, mesmo com seis próximo de 74. Uma oferta unitária de R$ 3,60 permitiria comprar 74 por R$ 266,40, mantendo as duas condições."},
  {kind:"theory",body:"Valores unitários permitem comparar eficiência, mas nem sempre determinam o menor custo total. Compare opções admissíveis sob a mesma demanda e unidades. Se pacotes indivisíveis geram sobras, o preço por item pode favorecer o pacote maior sem ele ser mais barato para pequenas quantidades. Para uma compra mista, compare os candidatos que respeitam as regras, calculando quantidades, gastos e sobras. Se a preferência é menor desperdício, um empate de custo ainda pode exigir desempate por quantidade excedente."},
  {kind:"example",body:"Um kit de 10 filtros custa R$ 34; avulsos custam R$ 4. Para comprar exatamente sete filtros, somente os avulsos cabem na regra, total R$ 28. Para obter pelo menos onze permitindo sobras, compare um kit e um avulso por R$ 38, onze avulsos por R$ 44 e dois kits por R$ 68. O custo unitário menor do kit ajuda, mas não autoriza comprar dois kits sem comparar alternativas."},
  {kind:"example",body:"Prática resolvida: um município distribui 98 kits em oito escolas com alocação igual e reserva os que sobrarem. Cada escola recebe 12 e dois kits ficam em reserva. Se a política estipular pelo menos 13 em cada escola, faltam 8·13−98=6 kits. A proposta deve indicar quantas unidades adicionais viabilizam a regra, além de constatar que a distribuição inicial falha."}
 ]),
 lesson("enem-numdec-distribution","Distribuição, prioridades e condições de decisão",[
  {kind:"theory",body:"Objetivos: usar razões e indicadores de utilização para defender uma distribuição, distinguir atendimento absoluto de atendimento proporcional e explicitar prioridades de escolha. Pré-requisitos: frações, soma de quantidades e comparação de decimais. Uma política que distribui quantidades iguais pode tratar do mesmo modo grupos de tamanhos diferentes; uma regra proporcional divide conforme o tamanho dos grupos. As duas podem ser defensáveis em objetivos distintos. Com unidades inteiras, declare como resolver restos, empates e limites mínimos."},
  {kind:"example",body:"Dois grupos têm 20 e 30 participantes e há 35 materiais. A regra proporcional oferece 35·20/50=14 ao primeiro e 35·30/50=21 ao segundo. Cada um fica com 70% de cobertura. Distribuir 17 e 18 reduziria a diferença absoluta de lotes, mas cobriria 85% e 60% dos grupos, respectivamente. Se o objetivo é igualar a cobertura proporcional, o primeiro arranjo é justificável e já usa todos os materiais."},
  {kind:"theory",body:"Uma escolha com mais de um critério precisa de ordem explícita. Por exemplo, primeiro garanta a quantidade mínima, depois minimize gasto, depois prefira menor sobra. Se a política usa cobertura mínima proporcional, converta a exigência em número inteiro adequado a cada grupo. Evite confundir o total geral suficiente com a satisfação de limites específicos por grupo; mesmo com total viável, uma distribuição mal escolhida pode violar os mínimos."},
  {kind:"example",body:"Três salas com 11, 17 e 28 participantes precisam atender pelo menos 40% de cada grupo. As quantidades mínimas são 5, 7 e 12, total 24. Multiplicar a população de 56 por 40% e arredondar dá 23, mas não garante mínimos separados, pois cada sala exige seu próprio arredondamento. Se só existem 23 materiais, a regra precisa ser revista ou a oferta aumentada em um."},
  {kind:"example",body:"Prática resolvida: uma cooperativa quer reduzir desperdício sem ultrapassar R$ 240 para entregar pelo menos 52 peças. A oferece caixas de 15 por R$ 57, B caixas de 13 por R$ 62, sem misturar fornecedores. A precisa de quatro caixas e custa 228, com oito sobras. B entrega exatamente 52 com quatro caixas, mas custa 248. Pelo teto obrigatório, A é a única viável. Se o teto subir para R$ 250 e a prioridade for menor sobra, B torna-se a escolha."}
 ]),
 exercise("enem-numdec-open-order","Balancear orçamento e descarte","Uma oficina precisa de 43 unidades com teto de R$ 170. A entrega pacotes de 12 por R$ 41 e B entrega pacotes de 9 por R$ 33. Sem misturar, indique opções viáveis e escolha a que minimiza sobras. Se a prioridade passar a ser menor gasto, qual opção deve ser escolhida?",[
  ["Obter quatro pacotes de A, com 48 unidades, R$ 164 e cinco sobras.",35],
  ["Obter cinco pacotes de B, com 45 unidades, R$ 165 e duas sobras.",35],
  ["Demonstrar que ambas cabem, B minimiza sobras e A minimiza gasto.",30]
 ]),
 exercise("enem-numdec-open-equal","Política de cobertura e bases distintas","Há 42 inscrições de uma comunidade e 28 de outra. Um projeto oferece 35 lugares adicionais e quer igualar a proporção de contemplados em ambas. Proponha uma distribuição inteira que use todos os lugares e compare com distribuir 17 à primeira e 18 à segunda.",[
  ["Determinar taxa comum 35/70=1/2.",35],
  ["Propor 21 e 14, usando o total com porcentagens idênticas.",35],
  ["Mostrar que 17/42 e 18/28 são diferentes e não atendem à igualdade proporcional.",30]
 ]),
 exercise("enem-numdec-open-caps","Cobertura mínima em unidades inteiras","Dois grupos de 19 e 24 precisam receber materiais para pelo menos 55% dos integrantes em cada grupo. Há 24 materiais. Determine o mínimo por grupo e avalie se a oferta basta. Justifique por que usar 55% do total pode dar conclusão incorreta.",[
  ["Obter mínimos integrais 11 e 14, a partir de 10,45 e 13,2.",40],
  ["Concluir que são necessários 25 materiais e falta um.",35],
  ["Mostrar que a meta total isolada arredondaria 23,65 para 24 e ocultaria o arredondamento por grupo.",25]
 ]),
 exercise("enem-numdec-open-mixed","Escolha exata com pacote e avulsos","Uma escola precisa de exatamente 29 pastas. Um lote de 8 custa R$ 23 e cada pasta avulsa custa R$ 3,40. Quantos lotes e avulsas minimizam o custo? Prove que usar um lote admissível a mais melhora o total.",[
  ["Notar que substituir oito avulsas por um lote economiza 8·3,40−23=R$ 4,20.",40],
  ["Usar o maior número de lotes sem exceder 29: três, deixando cinco avulsas.",35],
  ["Obter custo R$ 86 e explicar por que quatro lotes são inviáveis.",25]
 ])
] satisfies SeedMaterial[];

type Question=[slug:string,prompt:string,answer:string,distractors:[string,string,string],solution:string];
function pool(purpose:ObjectiveRow["purpose"],questions:Question[]):ObjectiveRow[]{
 const diagnostic=purpose==="diagnostic";
 const bands=diagnostic?[1,2,3] as const:[1,1,2,2,3,3,2,3] as const;
 if(questions.length!==bands.length)throw new Error("ENEM numeric decision pool size mismatch");
 return questions.map(([slug,prompt,answer,distractors,solution],index)=>({
  purpose,slug,prompt,answer,distractors,solution,difficulty:bands[index],
  dimension:index>=(diagnostic?2:6)?"transfer":"application"
 }));
}
export const objectiveNumericDecision=[
 ...pool("diagnostic",[
  ["viability","Um clube tem R$ 80 e considera uma despesa de R$ 92. Qual a menor redução que tornaria o gasto viável?","R$ 12",["R$ 8","R$ 18","R$ 20"],"Para ficar dentro dos R$ 80, é necessário retirar pelo menos 92−80=12."],
  ["minimum","Um grupo de 31 pessoas reservará carros de 5 lugares, sem limite de carros. Qual proposta é suficiente com a menor quantidade?","Sete carros.",["Seis carros.","Cinco carros.","Oito carros."],"Seis carros acomodam 30 e faltaria um lugar. Sete dão 35."],
  ["constraints","Um fornecedor cobra menos, mas entrega 25 unidades e o pedido exige ao menos 28. Qual argumento é decisivo se o pedido não pode ser complementado?","O fornecedor mais barato é inviável pela quantidade entregue.",["O fornecedor é viável só por cobrar menos.","O pedido mínimo deve arredondar para 25.","Pagar menos é equivalente a receber mais unidades."],"A escolha por preço só se aplica entre fornecedores que satisfazem o mínimo de 28."]
 ]),
 ...pool("practice",[
  ["total-budget","Uma oficina tem R$ 150, gasta R$ 47 em ferramentas e precisa de R$ 96 em material. Qual é a margem do orçamento?","R$ 7",["R$ 3","R$ 49","R$ 54"],"O gasto total é 47+96=143. Sobram sete reais."],
  ["allocate","Doze monitores se dividem igualmente em três equipes. Quantos monitores por equipe realizam essa regra?","4",["3","5","9"],"A alocação igual usa toda a disponibilidade, 12/3=4."],
  ["unit-cost","A opção A oferece 6 peças por R$ 27 e B, 8 peças por R$ 32. Qual tem menor custo unitário?","B, com R$ 4 por peça.",["A, com R$ 4 por peça.","A, porque o pacote é mais barato.","Ambas a R$ 4,50 por peça."],"A tem custo unitário 27/6=4,50. B tem 32/8=4."],
  ["surplus","É preciso exatamente 14 baterias. Um pacote traz 10 e não pode ser aberto na venda. Existem avulsas. Quantos pacotes são admissíveis no máximo sem comprar excedente?","1",["2","3","0"],"Dois pacotes seriam 20. Um pode ser combinado com quatro avulsas para totalizar 14."],
  ["separate-thresholds","Um programa distribui pelo menos 25% dos integrantes de cada equipe de 9 e 14 pessoas. Quantos materiais são necessários no mínimo?","7",["6","5","8"],"Uma equipe exige ⌈2,25⌉=3 e a outra ⌈3,5⌉=4; mínimos somam sete."],
  ["joint","Uma associação tem 36 e 54 membros em dois núcleos. Distribui 45 ingressos de forma proporcional. Qual divisão deve adotar?","18 e 27",["22 e 23","20 e 25","15 e 30"],"A razão de contemplação é 45/90=1/2; dê metade de cada grupo."],
  ["cheapest-package","Um pacote contém 25 fichas e custa menos por ficha que as avulsas. São necessárias exatamente 18 e a compra de fichas excedentes é proibida. Qual decisão é viável?","Usar 18 avulsas.",["Comprar o pacote, pois tem melhor custo unitário.","Comprar o pacote e descartar sete fichas na loja.","Comprar 18 pacotes."],"O pacote inteiro excederia a demanda, contrariando a restrição. As avulsas permitem a quantidade exata."],
  ["criteria-priority","Duas opções viáveis custam igualmente R$ 57. A deixa quatro sobras e B deixa uma. Se a sobra é o desempate seguinte ao custo, qual decisão se sustenta?","Escolher B pela menor sobra.",["Escolher A por deixar mais resíduos.","Declarar que custo igual impede qualquer desempate.","Escolher A porque seu custo é menor."],"O custo empata e a regra usa a menor sobra como próximo critério, favorecendo B."]
 ]),
 ...pool("module_check",[
  ["minimum-funds","Há R$ 126 para comprar exatamente quatro materiais idênticos. Qual é o maior preço unitário viável?","R$ 31,50",["R$ 30","R$ 32","R$ 35"],"Divida o orçamento total pelas quatro unidades: 126/4=31,50."],
  ["exact-division","Em uma distribuição igual, 32 caixas devem ser repartidas entre 8 entidades. Quantas por entidade?","4",["2","6","8"],"32/8=4 e não sobra nenhuma caixa."],
  ["unit-bundle","Um lote com quatro custa R$ 23. A unidade avulsa custa R$ 6. Para exatamente cinco, qual compra custa menos?","Um lote e uma avulsa, por R$ 29.",["Cinco avulsas, por R$ 30.","Dois lotes, por R$ 46.","Um lote, por R$ 23."],"O lote mais uma avulsa dá cinco por 29. Cinco avulsas custam 30; as outras alternativas não atendem à quantidade exata."],
  ["weight-budget","Uma equipe dispõe de 15 kg de material e cada kit leva 1,8 kg. Quantos kits completos podem ser garantidos?","8",["7","9","10"],"Oito kits usam 14,4 kg; nove exigem 16,2 kg. O máximo inteiro é oito."],
  ["lower-than","Um grupo precisa de 42 vagas e o espaço de A comporta 40 e custa R$ 300; B comporta 45 e custa R$ 390. O teto é R$ 370. Qual parecer é correto?","Nenhuma opção respeita quantidade e teto.",["A é viável pelo custo.","B é viável pela capacidade.","As duas são viáveis."],"A falha em capacidade. B atende quantidade, mas excede orçamento."],
  ["reallocation","Um grupo de 32 recebeu 12 kits, e outro de 16 recebeu 6. O alvo é 50% de cobertura em ambos. Quantos kits extras são necessários no total?","6",["4","8","10"],"Os alvos são 16 e 8. Os déficits são 4 e 2, total seis."],
  ["rounding-total","Duas salas de 11 e 17 pessoas precisam receber pelo menos 50% cada. Há 14 convites. Por que a proposta de 14 convites não basta?","Os limites integrais separados são 6 e 9, somando 15.",["14 é maior que metade de 28.","A sala de 11 exige exatamente 5,5 convites.","As exigências permitem repartir convites em metades."],"O total geral de 50% ignora que cada sala precisa arredondar o próprio mínimo para cima."],
  ["complement-budget","Um projeto pode usar dois fornecedores. A só vende lotes de 20; B vende avulso. Para 47 unidades, por que se deve comparar o custo total com complemento B?","O menor preço por unidade de A pode vir com excedente se todos os lotes forem inteiros.",["O excedente sempre tem custo zero.","O fornecedor B não tem preço por unidade.","Já é certo que três lotes de A custam menos."],"A exige arredondar a quantidade de lotes. O avulso pode cobrir só o resto e reduzir o custo total."]
 ]),
 ...pool("proficiency",[
  ["deposit","Um clube precisa arrecadar R$ 240 com 16 participantes em contribuição igual. Qual valor por participante fecha a meta?","R$ 15",["R$ 12","R$ 16","R$ 18"],"Divida a meta 240 por 16 e confira 16·15=240."],
  ["unused","Uma programação usa 35 de 48 lugares. Quantos lugares livres podem receber inscrições novas sem ultrapassar o limite?","13",["12","35","48"],"Subtraia os lugares ocupados da capacidade: 48−35=13."],
  ["in-kind","Para seis equipes com direito a 3 unidades cada, já há 14. Qual menor compra unitária permite completar a entrega?","4",["3","5","6"],"A necessidade total é 18. O déficit é 18−14=4."],
  ["order-cost","O lote de 5 custa R$ 14 e a unidade avulsa R$ 3. Com R$ 46, qual maior número de itens comprando apenas lotes inteiros?","15",["16","17","20"],"Três lotes custam 42 e entregam 15. Quatro lotes custariam 56, fora do orçamento."],
  ["choose-packages","Para obter pelo menos 34 peças, A vende 8 por R$ 24 e B vende 12 por R$ 34. Sem misturar, qual compra minimiza custo total?","Três pacotes B, por R$ 102.",["Quatro pacotes A, por R$ 96.","Cinco pacotes A, por R$ 120.","Dois pacotes B, por R$ 68."],"A exige cinco pacotes para chegar a 34; B exige três, entrega 36 e custa 102."],
  ["limit-reserve","Há 96 equipamentos e 11 grupos. É obrigatório manter pelo menos 15 equipamentos em reserva. Se cada grupo recebe a mesma quantidade inteira, qual máximo por grupo?","7",["6","8","9"],"Podem-se distribuir até 81. Como 11·7=77 e 11·8=88, o máximo igual é sete."],
  ["allocation-target","Dois setores têm 30 e 45 participantes. O primeiro será atendido com 18 kits. Quantos kits o segundo precisa para obter a mesma taxa de cobertura?","27",["18","30","33"],"A taxa de A é 18/30=60%. Aplicar a mesma taxa a 45 dá 27."],
  ["coverage-first","Para maximizar atendimento no orçamento de R$ 400, compare A com 90 vagas por R$ 405 e B com 82 vagas por R$ 392. Qual justificativa deve orientar a decisão?","Escolher B, pois A viola o teto e a comparação de cobertura é entre as opções viáveis.",["Escolher A, pois 90 é maior que 82, mesmo sem cobertura orçamentária.","Escolher A, porque seu custo por vaga é menor.","Escolher qualquer opção, pois custos diferentes não podem ser comparados."],"A opção A tem maior capacidade, mas excede orçamento obrigatório. B fica dentro do teto."]
 ]),
 ...pool("retention",[
  ["difference-budget","Uma ação pede R$ 91 e tem apenas R$ 78. Qual aporte mínimo resolve a restrição financeira?","R$ 13",["R$ 3","R$ 9","R$ 21"],"O déficit é a diferença entre a despesa e o valor disponível: 91−78=13."],
  ["piece-equivalence","Um desconto de R$ 5 é concedido no total de R$ 65 para uma meta de gasto de no máximo R$ 60. Qual avaliação?","A proposta atinge exatamente o teto.",["Continua acima do teto em R$ 5.","Fica abaixo do teto em R$ 5.","O total vira R$ 70."],"Após o abatimento, o pagamento é R$ 60, admitido pelo limite inclusivo."],
  ["allocate-base","Um depósito tem 53 peças. Reserva 8 e divide o restante entre cinco locais. Qual a quantidade por local?","9",["10","8","7"],"Primeiro retire a reserva, ficando com 45. Cada local recebe 45/5=9."],
  ["count-budget","Com R$ 107 e preço de R$ 12 por unidade, quantos itens podem ser comprados no máximo?","8",["7","9","10"],"Oito custam R$ 96 e nove custam R$ 108, acima do orçamento."],
  ["split-price","Três caixas de nove custam R$ 48 no total. Outra loja oferece 27 avulsos por R$ 1,90 cada. Qual economiza, com a mesma quantidade?","As caixas, com economia de R$ 3,30.",["As avulsas, com economia de R$ 3,30.","As caixas, com economia de R$ 1,90.","Empate em R$ 48."],"Os avulsos somam 27·1,90=51,30. Subtraia 48 para obter a diferença."],
  ["pack-minimum","Um projeto recebe 64 peças. O requisito subiu de 4 para 5 por equipe, para 15 equipes. Quantas peças extras são necessárias na nova situação?","11",["4","10","15"],"O novo mínimo é 15·5=75. Com 64, faltam 11."],
  ["same-cost-different","Bolsas A e B custam R$ 30 cada e contêm 4 e 6 itens úteis respectivamente. Que evidência sustenta escolher B se não há outros critérios e o objetivo é maximizar itens úteis no mesmo gasto?","O custo é igual e B entrega duas unidades a mais por bolsa.",["A tem preço unitário menor, pois traz menos unidades.","O gasto igual impede comparar quantidades.","A é mais vantajosa sempre que a quantidade for menor."],"A preferência se decide pelo total de itens no mesmo custo: 6>4."],
  ["cap-then-hold","A meta exige pelo menos 52 itens e o estoque só pode acomodar até 54. Um fornecedor vende caixas de 8 e outro de 9. Qual opção atende sem misturar nem abrir caixas?","Somente seis caixas de 9.",["Somente sete caixas de 8.","Ambas, com sete de 8 e seis de 9.","Nenhuma, porque 52 não é múltiplo de 8 nem de 9."],"Múltiplos de oito próximos são 48 e 56, fora da faixa. Seis vezes nove é 54, dentro do intervalo."]
 ])
];
