import type {SeedSkill} from "./curriculum.ts";

export const unicamp2027Program="https://www.comvest.unicamp.br/wp-content/uploads/2026/07/Manual-Programa_provas_VU2027.pdf";
export const unicamp2027Portal="https://www.comvest.unicamp.br/ingresso-2027/vestibular-2027/";

type Group=[code:string,subject:string,entries:[title:string,pages:string][]];
// First-phase groupings from the programme. Written and course-specific
// second-phase work are intentionally outside this matrix's identity.
const groups:Group[]=[
 ["LP","Língua Portuguesa e Literaturas de Língua Portuguesa",[
  ["Inferência, gêneros e contexto da enunciação","3"],["Relações semânticas e organização de textos","3"],
  ["Variação linguística e usos sociais","3"],["Forma, sentido e recurso expressivo","3"],
  ["Estrutura, gênero e contexto de obras literárias","4"],
  ["Linguagem poética em Prosas seguidas de odes mínimas","5"],["Letra, voz e contexto nas canções de Paulo César Pinheiro","5"],
  ["Sátira, poder e narração em Os funerais da Mamãe Grande","5"],["Perspectiva e interlocução na seleção de Morangos mofados","5"],
  ["Memória, vozes e desigualdade em Olhos d’água","5"],["Deslocamento e pertencimento em No seu pescoço","5"],
  ["Cidade e representação em Vida e morte de M.J. Gonzaga de Sá","5"],
  ["Autonomia do narrador em Memórias Póstumas de Brás Cubas","5"],["Relações sociedade–natureza em A vida não é útil","5"],
 ]],
 ["ING","Inglês",[
  ["Leitura de textos, gráficos e imagens em inglês","10–11"],["Vocabulário, gramática e pistas discursivas","10–11"],
  ["Interpretação intercultural e relações interdisciplinares","10–11"],
 ]],
 ["MAT","Matemática",[
  ["Conjuntos, números e operações","5"],["Funções e representação de relações","5–6"],
  ["Progressões e aplicações de funções elementares","6"],["Polinômios, raízes e fatoração","6"],
  ["Combinatória, binômio e probabilidade","6"],["Sistemas, inequações lineares e matrizes","6"],
  ["Congruência, semelhança e métricas no plano","6"],["Quadriláteros, polígonos e círculos","6"],
  ["Retas, planos, superfícies e volumes espaciais","6"],["Trigonometria em triângulos e no ciclo","6"],
  ["Coordenadas, distância, retas e circunferências","6–7"],["Funções e equações exponenciais e logarítmicas","7"],
 ]],
 ["GEO","Geografia",[
  ["Conceitos espaciais, escalas e fronteiras","7"],["Orientação, coordenadas e cartografia","7"],
  ["Processos geológicos, relevo e solos","7"],["Clima, águas, oceanos e criosfera","7"],
  ["Biomas, conservação e mudanças ambientais","7–8"],["Geopolítica, regionalização mundial e energia","8"],
  ["Dinâmica populacional e urbanização global","8"],["Circuitos produtivos, trabalho e redes globais","8"],
  ["Organização territorial e regionalização do Brasil","8"],["Economia, sociedade e ambiente brasileiros","8"],
 ]],
 ["HIS","História",[
  ["Fontes, temporalidades e interpretação de processos","8–9"],
  ["Grécia e Roma antigas","9"],["Sociedades e culturas medievais","9"],
  ["Renascimento, Reformas e organização do poder moderno","9"],["Expansão atlântica, colonização e resistências","9"],
  ["Crise do Antigo Regime e revoluções atlânticas","9"],["Independências e formação dos Estados americanos","9"],
  ["Industrialização, escravidão, imperialismo e Brasil oitocentista","9"],
  ["Brasil republicano até 1964 e revoluções do século XX","9"],["Crise de 1929, autoritarismo e guerras mundiais","9"],
  ["Descolonização, ditaduras e redemocratizações","9"],["Globalização e conflitos no tempo presente","9"],
 ]],
 ["SOC","Sociologia",[
  ["Socialização, grupos e organização das relações sociais","10"],["Poder, direitos e participação política","10"],
  ["Trabalho, tecnologias e desigualdade","10"],["Cultura, comunicação e estilos de vida","10"],
  ["Conflitos socioambientais, violência e autoritarismo","10"],
 ]],
 ["FIL","Filosofia",[
  ["Contexto, teses e argumentos de textos filosóficos","10"],["Ética, autonomia e formação moral","10"],
  ["Teorias políticas, justiça, direitos e participação","10"],
 ]],
 ["BIO","Biologia",[
  ["Estrutura, metabolismo e divisão celular","11"],["Hereditariedade e expressão da informação genética","11"],
  ["Origem da vida, seleção e diversificação","11"],["Ecologia, energia e conservação","11–12"],
  ["Classificação dos seres vivos e diversidade","12"],["Princípios de saúde humana e fisiologia","12"],
 ]],
 ["FIS","Física",[
  ["Grandezas, medidas e interpretação de modelos","12"],["Movimento, forças e equilíbrio","12"],
  ["Trabalho, energia e conservação de momento","12"],["Fluidos, gravitação e astronomia","12"],
  ["Calor, gases e termodinâmica","12"],["Ondas, interferência e óptica","13"],
  ["Eletricidade, magnetismo e circuitos","13"],
 ]],
 ["QUI","Química",[
  ["Estados da matéria, gases e misturas","13"],["Soluções, concentrações e propriedades coligativas","13"],
  ["Estrutura atômica e propriedades periódicas","13"],["Ligações químicas e interações intermoleculares","14"],
  ["Balanço de matéria e estequiometria","14"],["Cinética e energia das transformações","14"],
  ["Equilíbrio, ácido-base e solubilidade","14"],["Oxirredução, pilhas e eletrólise","14"],
  ["Estruturas, funções e reatividade orgânica","14"],
 ]],
];

export const unicamp2027Skills:SeedSkill[]=groups.flatMap(([code,subject,entries])=>entries.map(([title,pages],index)=>({
 code:"UNICAMP27-"+code+"-"+String(index+1).padStart(2,"0"),
 subject,title,locator:"Programa das Provas, p. "+pages,prerequisites:[],
})));
