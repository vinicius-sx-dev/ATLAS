/** Official structure only. No copied exam questions, admissions prediction,
 * official TRI or assertion of empirical equivalence in difficulty. */
export const institutionalObjectiveFormats={
 "ita-2027-phase1":{
  objective:"ITA",edition:"2027",phase:"Primeira fase",seconds:18000,optionCount:5,
  sections:{"Matemática":12,"Física":12,"Química":12,"Inglês":12},
  source:"https://www.vestibular.ita.br/instrucoes/edital_2027.pdf",
  locator:"4.1.2, 4.2.1, 4.6.5",
  confirmation:"https://vestibular.ita.br/provas/gabarito_2027.pdf",
  checked:"2026-12-17",
  scoring:"Média orientativa: acertos de Matemática, Física e Química / 36 × 10. Inglês reportado separadamente."
 },
 "enem-2026-day2":{
  objective:"ENEM",edition:"2026",phase:"Prova objetiva — matriz de referência",seconds:18000,optionCount:5,
  sections:{"Ciências da Natureza":45,"Matemática":45},
  source:"https://www.gov.br/inep/pt-br/acesso-a-informacao/perguntas-frequentes/exame-nacional-do-ensino-medio-enem/no-dia-do-exame-orientacoes/em-que-horario-serao-aplicadas",
  locator:"Segundo dia",
  confirmation:"https://www.gov.br/inep/pt-br/centrais-de-conteudo/noticias/enem/resultados-do-enem-serao-divulgados-em-18-de-janeiro/",
  checked:"2026-12-21",
  scoring:"Acertos por área; não estima TRI oficial."
 },
 "ime-cfg-ativa-2026-2027-phase1-atlas":{
  objective:"IME — CFG/Ativa",edition:"2026/2027",phase:"Primeira fase — exame objetivo",seconds:18000,optionCount:5,
  sections:{"Matemática":15,"Física":15,"Química":10},
  source:"https://www.ime.eb.mil.br/images/arquivos/admissao/cfg/2026-2027/CFG%20ATIVA%202026.pdf",
  locator:"Art. 38, Anexo C e duração da primeira fase",
  confirmation:"https://inscricoes.ime.eb.br/cfg/",
  checked:"2026-12-20",
  scoring:"Acertos por disciplina na forma autoral Atlas. Cinco alternativas como decisão editorial da forma. Sem classificação, nota oficial ou previsão de aprovação."
 },
 "unicamp-2027-phase1-atlas":{
  objective:"Unicamp",edition:"2027",phase:"Primeira fase — prova objetiva",seconds:18000,optionCount:4,
  sections:{"Matemática":12,"Língua Portuguesa e Literaturas de Língua Portuguesa":12,"Inglês":7,"Biologia":7,"Física":7,"Química":7,"História":6,"Geografia":6,"Filosofia":4,"Sociologia":4},
  source:"https://www.comvest.unicamp.br/wp-content/uploads/2026/07/Manual-Programa_provas_VU2027.pdf",
  locator:"Programa, p. 1; instruções do caderno Q/Y",
  confirmation:"https://www.comvest.unicamp.br/vest2027/F1/F1_2027_Q_Y.pdf",
  checked:"2026-12-21",
  scoring:"Acertos por disciplina. A divisão interna de Ciências da Natureza e Ciências Humanas pertence à forma autoral Atlas. Pontuação de treino, sem equivalência de dificuldade, notas oficiais ou classificação."
 },
 "fuvest-2027-phase1-atlas":{
  objective:"FUVEST",edition:"2027",phase:"Primeira fase — conhecimentos gerais",seconds:18000,optionCount:5,
  sections:{"Matemática":12,"Português":12,"Inglês":6,"Artes":2,"Educação Física":2,"Física":8,"Química":8,"Biologia":8,"Geografia":8,"História":8,"Filosofia":3,"Sociologia":3},
  source:"https://fuvest.br/arquivos/vestibular/fuvest2027-resolucao-DOE.pdf",
  locator:"Artigos 4 e 11, Anexo II",
  confirmation:"https://www.fuvest.br/fuvest-2027-gabaritos-e-cadernos-de-provas-da-1a-fase-da-fuvest-ja-estao-disponiveis-para-consulta/",
  checked:"2026-12-20",
  scoring:"Acertos por disciplina, em distribuição editorial Atlas, não quotas oficiais FUVEST. Não representa nota oficial, classificação, previsão de aprovação ou equivalência de dificuldade."
 },
 "cpnu-2024-bloco8-afternoon":{
  objective:"CPNU — Bloco 8",edition:"2024 — retificação 21/11/2024",phase:"Primeira etapa — provas objetiva e redação",seconds:10800,optionCount:5,
  sections:{"Noções de Direito":15,"Matemática":15,"Realidade Brasileira":15},
  source:"https://www.gov.br/gestao/pt-br/concursonacional/editais/edital_bloco8_versaoretificada-21nov2024.pdf",
  locator:"7.1.1.1, 8.1.2 e Anexo IV",
  confirmation:"https://www.gov.br/gestao/pt-br/concursonacional/gabaritos-finais/cpnu2024_gabaritosoficiais_todos-os-blocos-tarde.pdf",
  checked:"2026-12-20",
  scoring:"Acertos por disciplina na sessão da tarde. Não é a nota oficial das 60 questões, não inclui Português, redação, títulos, pesos ou classificação do concurso histórico."
 }
} as const;
export type InstitutionalFormat=keyof typeof institutionalObjectiveFormats;
export function institutionalPolicy(value:unknown){
 return typeof value==="string"&&Object.hasOwn(institutionalObjectiveFormats,value)?institutionalObjectiveFormats[value as InstitutionalFormat]:null;
}
export function matchInstitutionalFormat(key:unknown,matrix:{objective:string;edition:string;phase:string},duration:number,options:number,counts:Record<string,number>){
 const p=institutionalPolicy(key);
 return !!p&&matrix.objective===p.objective&&matrix.edition===p.edition&&matrix.phase===p.phase&&duration===p.seconds&&options===p.optionCount
  &&Object.keys(counts).length===Object.keys(p.sections).length&&Object.entries(p.sections).every(([s,n])=>counts[s]===n);
}
export function institutionalResult(key:unknown,items:{subject:string;choice:number|null;correct_index:number}[]){
 const p=institutionalPolicy(key);
 if(!p)return null;
 const sections=Object.entries(p.sections).map(([subject,total])=>{
  const rows=items.filter(i=>i.subject===subject);
  return {subject,total,correct:rows.filter(i=>i.choice!==null&&i.choice===i.correct_index).length,blank:rows.filter(i=>i.choice===null).length};
 });
 const complete=sections.every(s=>items.filter(i=>i.subject===s.subject).length===s.total)&&items.length===sections.reduce((n,s)=>n+s.total,0);
 return {sections,complete,scoring:p.scoring,itaIndicativeMean:key==="ita-2027-phase1"&&complete?sections.filter(s=>s.subject!=="Inglês").reduce((n,s)=>n+s.correct,0)*10/36:null};
}
