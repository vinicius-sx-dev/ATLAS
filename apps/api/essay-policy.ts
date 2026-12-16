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
 }
} as const;
export type EssayPolicy=keyof typeof essayPolicies;
export function isEssayPolicy(value:string):value is EssayPolicy{return Object.hasOwn(essayPolicies,value);}
