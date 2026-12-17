export const essayPolicies = {
 "enem-2025-v1": {
  bank:"ENEM", scale:1000, factor:10,
  competencies:["Modalidade escrita formal","Compreensão do tema e do gênero","Organização e defesa do ponto de vista","Coesão e mecanismos linguísticos","Proposta de intervenção e direitos humanos"],
  drills:[
   "Releia um parágrafo e marque concordâncias, regências e pontuação. Reescreva duas frases problemáticas.",
   "Reescreva a tese em uma frase que responda ao recorte temático, sem copiar o enunciado.",
   "Escolha um argumento, acrescente exemplo pertinente e explicite por que ele sustenta a tese.",
   "Marque a função dos conectivos e substitua uma transição imprecisa por outra que explicite a relação lógica.",
   "Reescreva a intervenção indicando agente, ação, meio e finalidade, respeitando direitos humanos."
  ],
  sourcePrefix:"https://www.gov.br/inep/",
  instruction:"Avalie as cinco competências ENEM, por ordem: registro formal; tema e gênero; organização e defesa; coesão; intervenção com direitos humanos. Use somente 0, 4, 8, 12, 16 ou 20 por competência; cada ponto interno corresponde a 10 pontos na escala ENEM. Não impute evasão de tema sem apontar trechos."
 },
 "enem-2026-v1": {
  bank:"ENEM",scale:1000,factor:10,
  competencies:["Modalidade escrita formal","Compreensão do tema e do gênero","Organização e defesa do ponto de vista","Coesão e mecanismos linguísticos","Proposta de intervenção e direitos humanos"],
  drills:[
   "Reescreva duas frases do seu texto corrigindo concordância, regência, ortografia e pontuação.",
   "Explique o recorte temático e reformule a tese; conecte um repertório legítimo e pertinente ao argumento, em vez de referência decorada.",
   "Reorganize um argumento em premissa, evidência contextualizada e conclusão que sustente a tese.",
   "Reescreva um trecho com conectivos e referências pronominais coerentes com a relação lógica que deseja expressar.",
   "Complete uma proposta de intervenção pertinente, com ação, agente, meio, finalidade e detalhamento, respeitando direitos humanos."
  ],
  sourcePrefix:"https://www.gov.br/inep/pt-br/centrais-de-conteudo/acervo-linha-editorial/publicacoes-institucionais/avaliacoes-e-exames-da-educacao-basica/a-redacao-do-enem-2026-cartilha-do-a-participante",
  instruction:"Avalie as cinco competências ENEM 2026: escrita formal, recorte temático e tipo dissertativo-argumentativo, seleção e organização de argumentos, mecanismos coesivos, intervenção pertinente e respeitosa dos direitos humanos. Use 0,4,8,12,16,20 por competência (fator 10 na escala 1000). Não premie repertório genérico ou decorado sem conexão com a tese. Indique problemas de fuga ao tema ou gênero incompatível com justificativa; trate regras de anulação como alerta formativo, não decisão oficial. O limite físico de 30 linhas não pode ser inferido do texto digital."
 },
 "ita-2027-atlas1": {
  bank:"ITA", scale:100, factor:1,
  competencies:["Aderência ao tema","Tipo dissertativo-argumentativo","Coerência e desenvolvimento","Coesão textual","Modalidade linguística"],
  drills:[
   "Delimite o recorte temático, explicite o problema em uma frase e associe uma evidência pertinente.",
   "Reescreva a tese e um parágrafo de defesa, evitando lista de argumentos sem desenvolvimento.",
   "Identifique uma premissa e uma conclusão do seu texto. Reescreva a justificativa que conecta ambas.",
   "Escolha duas transições entre ideias e explicite a relação semântica que cada uma estabelece.",
   "Revise um parágrafo, corrigindo ambiguidade, pontuação e adequação à escrita padrão."
  ],
  sourcePrefix:"https://www.vestibular.ita.br/instrucoes/edital_2027.pdf",
  instruction:"Avalie cinco dimensões descritas no Anexo D do edital ITA: aderência ao tema, tipo dissertativo-argumentativo, coerência, coesão e modalidade. Use apenas 0, 4, 8, 12, 16 ou 20 por dimensão, em escala interna Atlas de 100, não escala oficial ITA. Considere originalidade argumentativa. Não exija proposta de intervenção ENEM."
 },
 "ita-2027-atlas2": {
  bank:"ITA", scale:100, factor:1,
  competencies:["Aderência ao tema","Tipo dissertativo-argumentativo","Coerência e desenvolvimento","Coesão textual","Modalidade linguística"],
  drills:[
   "Delimite a proposta em uma frase, depois relacione dois argumentos ao recorte temático e explique por que não são intercambiáveis com outro tema.",
   "Crie um título pertinente, formule a tese e desenvolva um parágrafo com tópico, evidência e análise, sem fórmula pronta.",
   "Identifique uma premissa e a conclusão. Verifique a ligação entre elas e reescreva com repertório pertinente e contextualizado.",
   "Revise referências pronominais e transições, explicitando relação de causa, concessão ou consequência onde pertinente.",
   "Reescreva um parágrafo corrigindo ortografia, regência, concordância, pontuação e escolhas lexicais que prejudiquem a clareza."
  ],
  sourcePrefix:"https://www.vestibular.ita.br/orientacoes_redacao_2027.pdf",
  instruction:"Use as orientações oficiais ITA 2027: aderência ao recorte temático; estrutura dissertativo-argumentativa, título e desenvolvimento; coerência, repertório pertinente e autoria; coesão lógica dentro e entre parágrafos; registro escrito padrão. Argumentos genéricos, decorados ou desconectados podem afetar mais de uma dimensão: fundamente cada marca. Não imponha intervenção ENEM. Oriente sobre o limite oficial de 25 a 35 linhas manuscritas e a desclassificação por fuga total de tema, mas não infira a quantidade de linhas físicas a partir de texto digital; não emita decisão oficial de desclassificação. Use somente 0,4,8,12,16,20 por dimensão, escala pedagógica Atlas 0–100, não nota oficial."
 }
} as const;
export type EssayPolicy=keyof typeof essayPolicies;
export function isEssayPolicy(value:string):value is EssayPolicy{return Object.hasOwn(essayPolicies,value);}
