import type {SeedBlock,SeedMaterial} from "./matematica-inicial.ts";
import type {ObjectiveRow} from "./objetivas-proporcao.ts";

export const numericValidationSource="https://download.inep.gov.br/download/enem/matriz_referencia.pdf";
const skill="ENEM-MT-04";
const reference:SeedBlock={
 kind:"reference",body:"INEP, Matriz de Referência do ENEM, Matemática, habilidade H4. Desenvolvimento original Atlas.",
 url:numericValidationSource,rights:"LINK_ONLY — referência curricular, sem reprodução de questões.",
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

export const numericValidationContent=[
 lesson("enem-numcheck-estimates","Estimativas, limites e contas inversas",[
  {kind:"theory",body:"Objetivos: testar plausibilidade por ordem de grandeza, construir intervalos que contenham uma resposta e conferir cálculos por inversão. Pré-requisitos: operações numéricas e desigualdades simples. Uma estimativa dá uma referência aproximada; um limite provado descarta valores impossíveis. Para fatores positivos, substituir ambos por valores menores produz limite inferior para o produto, e substituí-los por maiores produz limite superior. Ao dividir por um denominador positivo, aumentar o denominador reduz o quociente, mantido o numerador."},
  {kind:"example",body:"Uma compra de 47 caixas a R$ 19,80 tem total certo entre R$ 850 e R$ 1000: 47>45, 19,80>19, logo total>45·19=855; e 47<50, 19,80<20, logo total<1000. Um subtotal de R$ 93,06 é impossível por escala. Calcular como 47·20−47·0,20 dá R$ 930,60. Conferir pela divisão 930,60/47=19,80 testa a operação inversa e a posição da vírgula."},
  {kind:"theory",body:"Uma boa conferência usa a regra do problema e uma segunda representação. Na divisão inteira, reconstruir n=dq+r e testar 0≤r<d comprova o quociente e o resto. Em resultados de distribuição ou estoque, verifique conservação, viabilidade, sinal e limites. Uma contagem não pode ser negativa ou fracionária quando as unidades são indivisíveis. Alertas de plausibilidade não substituem o cálculo exato quando há várias respostas possíveis dentro do intervalo."},
  {kind:"example",body:"Um relatório afirma que 173 itens em caixas de 12 geram 13 caixas completas e 17 sobras. A identidade 13·12+17=173 confere o total, mas o resto 17 viola o limite, pois caberia outra caixa completa. Ajuste para 14·12+5=173. O outro erro possível seria usar 14 como número de caixas necessárias para levar tudo; nesse caso a sobra pede a 15ª caixa."},
  {kind:"example",body:"Prática resolvida: 495 unidades serão repartidas por 17 pessoas. Como 17·29=493 e 17·30=510, a divisão inteira dá 29 para cada, com sobra de 2. Nenhuma estimativa de 30 pode ser tratada como distribuição viável. Síntese: escreva limites explícitos, teste a operação inversa e confira cada critério do contexto após obter a resposta."}
 ]),
 lesson("enem-numcheck-units","Unidades, arredondamento e bases de comparação",[
  {kind:"theory",body:"Objetivos: validar cálculos com conversão de unidades, avaliar efeitos de arredondamento e verificar a referência de uma taxa. Pré-requisitos: frações, decimais, porcentagens e grandezas. Um valor dimensional não pode ser comparado numericamente a outro em unidade diferente sem conversão. Para áreas, uma conversão por fator linear k produz fator k²; para volumes, k³. Arredondar cedo pode causar uma decisão incorreta junto ao limite. Se o dado original foi arredondado, informe a tolerância em vez de inventar precisão."},
  {kind:"example",body:"Uma questão compara 0,032 m² com 230 cm². Como 1 m²=10.000 cm², o primeiro valor é 320 cm², maior que 230. Multiplicar por 100 daria 3,2, confundindo comprimento com área. Uma verificação visual usa um quadrado de 1 m de lado: ele tem 100 cm em cada lado e, portanto, 100×100 quadradinhos de 1 cm²."},
  {kind:"theory",body:"A base de uma porcentagem determina o denominador. Para comprovar uma taxa publicada, recalcule o numerador e a base na mesma população. Se duas mudanças usam bases diferentes, não some taxas como se tivessem referência comum. Em uma meta mínima de 95% de n unidades, calcule a quantidade mínima inteira por arredondamento para cima. Quando um indicador é exibido sem casas, um valor arredondado de 95% pode corresponder a taxa real abaixo de 95%; o critério precisa dizer se avalia a taxa real ou a exibida."},
  {kind:"example",body:"Uma turma envia 37 de 39 formulários. O percentual é cerca de 94,87%. Arredondado sem casas, lê-se 95%, mas um mínimo real de 95% não foi atingido. A prova sem arredondamento é 37·100=3700<39·95=3705. Seriam necessários 38 envios, pois 39·0,95=37,05 e a contagem é inteira."},
  {kind:"example",body:"Prática resolvida: um valor foi calculado como 5,025 L, mas precisa ser informado em mililitros inteiros para uma medição com resolução de 1 mL. A conversão exata da escrita é 5025 mL. Arredondar 5,025 L primeiro a décimos produziria 5,0 L ou 5000 mL, perdendo 25 mL. Síntese: declare a unidade de saída, valide a base e faça a comparação com precisão suficiente antes de arredondar para apresentar."}
 ]),
 exercise("enem-numcheck-open-cost","Limites para conferir uma nota","Uma nota cobra 36 peças a R$ 28,90 e indica subtotal R$ 104,04. Demonstre sem multiplicar os valores exatos que o subtotal publicado é impossível. Em seguida, obtenha o subtotal exato por decomposição e confira por outro método.",[
  ["Estabelecer limite inferior, por exemplo 36·28=1008>104,04.",35],
  ["Calcular 36·(29−0,10)=1040,40.",40],
  ["Conferir por divisão de 1040,40 por 36 ou multiplicação independente equivalente.",25]
 ]),
 exercise("enem-numcheck-open-div","Validação de divisão de estoque","Um sistema diz que 214 itens em grupos de 13 dão 15 grupos e 19 sobras. Verifique a identidade e explique por que o relatório ainda está incorreto. Determine grupos completos, sobra e caixas necessárias se a sobra deve ser guardada.",[
  ["Verificar 13·15+19=214, mas 19≥13 viola o limite do resto.",40],
  ["Reorganizar para 214=13·16+6 e obter 16 grupos e seis itens sobrando.",35],
  ["Concluir 17 caixas para guardar todos os itens.",25]
 ]),
 exercise("enem-numcheck-open-unit","Unidade de área e comparação coerente","Um relatório afirma que uma amostra com 0,014 m² é menor que outra com 90 cm², pois 0,014<90. Corrija a comparação e explique por que usar fator 100 não resolve.",[
  ["Converter 0,014 m² para 140 cm² usando 100².",40],
  ["Concluir que a primeira amostra é maior por 50 cm².",25],
  ["Explicar que duas dimensões lineares multiplicam por 100, exigindo fator de área 10000.",35]
 ]),
 exercise("enem-numcheck-open-percentage","Taxa real versus taxa exibida","Uma equipe concluiu 18 de 23 tarefas. A interface arredonda a porcentagem ao inteiro mais próximo e mostra 78%. A meta exige pelo menos 78,5% real. Determine se a meta foi atingida e quantas conclusões inteiras seriam necessárias. Use uma comparação sem arredondar nos passos decisórios.",[
  ["Comparar 18/23 com 0,785, por exemplo 18<23·0,785=18,055.",40],
  ["Concluir que 18 não atinge a meta real apesar da leitura arredondada.",25],
  ["Obter 19 como menor contagem inteira acima de 18,055.",35]
 ])
] satisfies SeedMaterial[];

type Question=[slug:string,prompt:string,answer:string,distractors:[string,string,string],solution:string];
function pool(purpose:ObjectiveRow["purpose"],questions:Question[]):ObjectiveRow[]{
 const diagnostic=purpose==="diagnostic";
 const bands=diagnostic?[1,2,3] as const:[1,1,2,2,3,3,2,3] as const;
 if(questions.length!==bands.length)throw new Error("ENEM numeric validation pool size mismatch");
 return questions.map(([slug,prompt,answer,distractors,solution],index)=>({
  purpose,slug,prompt,answer,distractors,solution,difficulty:bands[index],
  dimension:index>=(diagnostic?2:6)?"transfer":"application"
 }));
}
export const objectiveNumericValidation=[
 ...pool("diagnostic",[
  ["estimate-ticket","Qual valor é plausível para 29 ingressos que custam R$ 19,90 cada?","Cerca de R$ 580",["Cerca de R$ 60","Cerca de R$ 300","Cerca de R$ 5800"],"Com preço próximo de 20, a compra custa aproximadamente 29·20=580."],
  ["check-div","Uma pessoa afirma que 56 dividido por 7 vale 8. Qual teste inverso confirma o cálculo?","7·8=56",["8+7=15","56·7=392","56−7=49"],"O produto do divisor e do quociente reconstitui o dividendo quando não há resto."],
  ["plausibility","Uma caixa tem capacidade de 72 garrafas e todas são inteiras. Um sistema exibe 72,5 garrafas guardadas. Qual dado já basta para refutá-lo?","A contagem é fracionária e também supera a capacidade informada.",["O valor 72,5 tem exatamente três algarismos.","Uma caixa cheia jamais tem mais de 70 garrafas.","Números com vírgula sempre representam volumes."],"O resultado viola o domínio de contagem inteira e ultrapassa o teto de 72."]
 ]),
 ...pool("practice",[
  ["low-price","Dezoito peças custam R$ 11,50 cada. A nota informa R$ 20,70. Que limite refuta o subtotal?","Como cada peça custa mais de R$ 10, o subtotal passa de R$ 180.",["O preço deve ser menor que R$ 20 porque são 18 peças.","Toda compra de 18 itens custa pelo menos R$ 180.","O subtotal deve ser igual ao preço de uma peça."],"Dezoito vezes um valor acima de dez precisa passar de 180."],
  ["complement","Uma pesquisa exaustiva com respostas sim ou não apresenta 57% sim e 39% não. Qual verificação detecta o problema, assumindo percentuais exatos?","As duas categorias somam somente 96%.",["A categoria sim é maior.","Os números são diferentes.","Nenhum dos percentuais é zero."],"Duas categorias exclusivas e exaustivas precisam totalizar 100%."],
  ["decimal-place","Um cálculo converteu 450 cm em 45 m. Qual correção verifica as posições decimais?","450/100=4,5 m.",["450/10=45 m, que já está certo.","450·100=45000 m.","450/1000=0,45 m."],"Há 100 centímetros por metro, portanto é necessário dividir por 100."],
  ["zero-range","A soma do saldo inicial 13 com uma transação de −19 foi lançada como +6. Qual controle confere o sinal?","O pagamento excede o saldo inicial e deixa saldo −6.",["O módulo da transação é menor que 13.","Qualquer saldo após pagamento continua positivo.","O pagamento deve ser registrado como +19."],"Somar um débito de 19 a saldo 13 produz 13−19=−6."],
  ["remainder-bound","Uma pessoa escreve 98=9·9+17 para a divisão inteira por nove. Qual resultado obedece às condições?","Quociente 10 e resto 8.",["Quociente 9 e resto 17.","Quociente 11 e resto −1.","Quociente 8 e resto 26."],"O resto precisa estar de 0 a 8. Reagrupe nove dos 17 restantes em uma unidade de quociente."],
  ["reversal","Depois de aumentar 20%, um valor de 150 caiu 20% sobre o novo total. Uma pessoa o marcou como 150. Qual correção é sustentada?","144, pois os fatores 1,2 e 0,8 dão 0,96.",["150, porque as porcentagens se cancelam sempre.","156, porque ambos os percentuais são positivos.","120, porque somente a segunda alteração vale."],"A alta leva a 180. A queda é 36, obtendo 144; as bases diferem."],
  ["geometry-units","Uma solução multiplica 3 m por 50 cm e escreve 150 m². O que precisa ser corrigido?","Converter 50 cm a 0,50 m antes de multiplicar, obtendo 1,50 m².",["Dividir 150 por 10000 dando 0,015 m².","Trocar o resultado por 150 cm² imediatamente.","Somar os comprimentos em vez de multiplicar."],"É um produto de comprimentos em unidades distintas. Com ambos em metros, a área calculada é 1,50 m²."],
  ["bound-division","Uma divisão de número positivo por um valor entre 9 e 10 foi aproximada dividindo-se por 9. Como se compara essa estimativa com o valor exato?","É maior ou igual, por usar o menor denominador permitido.",["É menor ou igual, porque dividir por nove reduz mais.","É sempre igual, pois nove e dez são vizinhos.","Sem o numerador, o sentido não pode ser conhecido."],"Mantido o numerador positivo, diminuir o denominador positivo aumenta o quociente."]
 ]),
 ...pool("module_check",[
  ["sign-order","Uma diferença foi registrada como +11. O cálculo deveria ser 26−37. Qual é o sinal correto?","Negativo, −11.",["Positivo, +11.","Nulo.","Negativo, −63."],"O primeiro termo é menor que o segundo e 26−37=−11."],
  ["per-item-check","Um total de R$ 96 foi atribuído a oito peças idênticas. Qual preço unitário deve constar para que a conta feche?","R$ 12",["R$ 8","R$ 16","R$ 24"],"Faça a operação inversa: 96 dividido por oito é 12."],
  ["meters-square","Um lote mede 0,25 m². Qual conversão confirma o valor em cm²?","2500 cm²",["25 cm²","250 cm²","25000 cm²"],"A unidade de área multiplica por 100², dando 2500."],
  ["ceil-precision","Uma meta exige pelo menos 92% de 30 respostas. Alguém registra 27 como mínimo. Qual correção?","28, pois 0,92·30=27,6.",["27, por sempre arredondar para baixo.","30, porque qualquer meta exige o total.","26, porque 0,92 é menor que 1."],"O número inteiro precisa ser pelo menos 27,6. O menor possível é 28."],
  ["unit-price-fraction","Um orçamento diz que 1,25 kg a R$ 16/kg custa R$ 12,80. Qual cálculo revela o erro?","1,25·16=20 reais.",["16/1,25=12,80 reais, já correto.","1,25/16=0,078 reais.","16+1,25=17,25 reais."],"Custo por kg multiplicado pela massa em kg dá o custo, e uma massa maior que 1 kg custa mais de R$ 16."],
  ["estimate-middle","Qual intervalo contém com certeza 48·37?","Entre 1600 e 2000.",["Entre 1200 e 1500.","Entre 2000 e 2400.","Entre 150 e 200."],"48>45 e 37>36 dão produto>1620; 48<50 e 37<40 dão produto<2000."],
  ["compare-with-threshold","Uma meta real de pelo menos 70% é testada com 16 sucessos em 23. Qual argumento evita arredondamento prematuro?","Compare 16·100=1600 com 23·70=1610. Portanto, a taxa fica abaixo.",["Arredonde 16/23 a uma casa e trate como exatamente 70%.","Compare 16 a 70 diretamente.","Aproxime 23 por 20 e conclua que passou."],"A multiplicação cruzada conserva a comparação entre razões com denominadores positivos."],
  ["identify-base","Um aumento foi calculado como 20/80=25%, mas o valor passou de 100 para 120. Qual argumento corrige o erro?","A referência inicial é 100 e a taxa é 20/100=20%.",["A taxa é 20/120, pois sempre se usa o valor final.","O aumento absoluto é 25 unidades.","O valor 80 é a diferença entre os dois."],"A base da variação relativa é o valor inicial, não uma referência introduzida sem relação com o problema."]
 ]),
 ...pool("proficiency",[
  ["inverse-mass","Se 7 embalagens têm 21 kg ao todo e todas pesam o mesmo, qual peso unitário comprova o total?","3 kg",["7 kg","14 kg","147 kg"],"Divida 21 por sete para encontrar o peso por embalagem, e confira 7·3=21."],
  ["time-convert","Uma atividade leva 2,5 h. Alguém exibe 2 h e 5 min. Qual correção é válida?","2 h e 30 min.",["2 h e 50 min.","2 h e 25 min.","2 h e 15 min."],"A parte fracionária da hora vale 0,5·60=30 minutos."],
  ["integer-lower","Uma receita atende 9 pessoas por porção inteira. Para ao menos 41 pessoas, justifique a quantidade mínima de porções.","5, porque quatro servem 36 e cinco servem 45.",["4, porque 41/9 arredonda para 4 ao se desprezar a sobra.","6, porque 41 é maior que 9.","4,5, porque é permitido servir frações de porção inteira."],"O requisito é quantidade inteira com capacidade suficiente. Quatro ficam abaixo e cinco atingem."],
  ["face-units","Um cilindro contém 0,008 m³. Qual escrita em litro é coerente com a equivalência 1 m³=1000 L?","8 L",["0,8 L","80 L","800 L"],"Multiplique 0,008 por 1000. A conversão de unidade preserva o volume."],
  ["division-check-limit","Ao repartir 499 fichas em caixas de 17, o sistema informa 28 caixas completas. Qual prova invalida essa quantidade como máxima?","29 caixas usam 493 fichas, ainda dentro do total.",["17·28 é maior que 499.","29 caixas exigem 510 fichas.","499 não pode ser dividido por um inteiro."],"Existe uma quantidade inteira maior e viável, pois 17·29=493 e sobram seis fichas."],
  ["prediction-tolerance","Um relatório de volume mostra cada medida em litros inteiros, arredondada ao de unidade mais próximo. Duas leituras são 31 e 33. Qual diferença real poderia ser compatível?","1,4 L",["0,5 L","4 L","5 L"],"Escolha, por exemplo, 31,4 L e 32,8 L. Os valores arredondam a 31 e 33, e a diferença é 1,4."],
  ["verify-product","Um painel lista 294 como produto de 14 por 21. Qual método alternativo confirma?","14·20+14=280+14=294.",["14+21=35, então se multiplica por 8 para obter 294.","21²−14²=294.","14·20−14=294."],"Distribua 21 como 20+1 e some os produtos."],
  ["restrict-range","Uma fração de comparecimento foi registrada como 105% de pessoas distintas previstas, sem inscrições extras. Qual restrição detecta inconsistência?","O total comparecido não pode superar o total previsto no universo declarado.",["Toda porcentagem maior que 50% está errada.","Uma taxa nunca pode ser menor que 100%.","O numerador de uma taxa precisa ser zero."],"Sob a hipótese de subconjunto do grupo previsto, a razão está entre zero e um."]
 ]),
 ...pool("retention",[
  ["subtract-check","Para confirmar 83−29=54, qual operação recupera 83?","54+29",["54−29","54·29","54/29"],"Somar a diferença ao que foi subtraído recupera o valor inicial."],
  ["percent-piece","Uma participação de 12% foi convertida para 0,012. Qual decimal corresponde ao percentual?","0,12",["1,2","0,0012","12"],"Dividir 12 por 100 desloca a vírgula duas casas para a esquerda."],
  ["distance-sign","Um relatório afirma que viajar 48 km e voltar 60 km desloca 108 km para frente. Se a ida é positiva e o retorno negativo, qual é o deslocamento?","−12 km",["108 km","12 km","−108 km"],"O deslocamento soma posições orientadas: 48−60=−12. Já o percurso mede 108."],
  ["area-scale","Uma imagem quadrada de área 4 cm² tem cada lado multiplicado por 5. Uma tabela mostra área 20 cm². Qual valor corrige o erro?","100 cm²",["25 cm²","80 cm²","40 cm²"],"A área é multiplicada por 5², pois ambas as dimensões lineares variam."],
  ["batch-estimate","Com 51 itens a R$ 9,95, qual intervalo contém o total sem multiplicar exatamente?","Entre R$ 459 e R$ 510.",["Entre R$ 51 e R$ 100.","Entre R$ 510 e R$ 600.","Entre R$ 400 e R$ 450."],"O preço unitário fica entre 9 e 10. Multiplicar os limites por 51 dá 459 e 510."],
  ["minimum-fraction","Um requisito é ≥2/3 dos 31 equipamentos. Uma planilha calculou 20 como mínimo. Como verificar a contagem?","20·3=60<62; o mínimo é 21.",["20·2=40>31 e confirma 20.","31/3≈10, então o mínimo é 10.","Arredonde 31 para 30 e aceite 20."],"A condição é 3x≥2·31=62. O menor inteiro satisfazente é 21."],
  ["point-check","Foram listadas frequências de três categorias exclusivas, 9, 16 e 22, mas o universo tem 43 pessoas. Qual verificação é necessária antes de calcular percentuais?","Conferir erro de contagem ou sobreposição, pois 9+16+22=47 excede o universo.",["Descartar o menor número e usar as outras categorias.","Arredondar as três contagens para 10, 20 e 20.","Trocar o universo para 47 sem consultar a fonte."],"Categorias exclusivas não podem totalizar mais que o universo. A diferença indica problema de escopo ou registro."],
  ["mixed-time","Uma tarifa por hora foi aplicada a 45 min usando fator 0,45. Qual verificação corrige o valor?","45/60=0,75 hora, pois a base de uma hora são 60 min.",["45/100=0,45 hora está correto porque o preço é decimal.","45/6=7,5 horas.","60/45=1,33 hora."],"A fração temporal deve usar minutos por hora, não uma base decimal de cem."]
 ])
];
