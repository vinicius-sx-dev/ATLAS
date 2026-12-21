import type {SeedSkill} from "./curriculum.ts";

export const ufpr2027Program="https://servicos.nc.ufpr.br/PortalNC/obterDocumento?pub=9161";
export const ufpr2027Portal="https://servicos.nc.ufpr.br/PortalNC/Concurso?concurso=PS2027";

// Atlas study groupings; the locator always points to the official programme.
// The objective component uses English within the optional language block.
type Group=[code:string,subject:string,section:number,entries:[title:string,pages:string][]];
const groups:Group[]=[
 ["LIT","Literatura Brasileira",1,[
  ["Romance social, economia e gênero em A falência","1"],
  ["Materialidade e finitude nos poemas de Eu, edição de 1912","1"],
  ["Enquadramento narrativo e motivos do fantástico em Noite na Taverna","1"],
  ["Comédia e relações sociais em O Demônio Familiar","1"],
  ["Memória, narração e futebol em O drible","1"],
  ["Seca, deslocamento e ponto de vista em O Quinze","1"],
  ["Variação e foco narrativo nos contos de O sol na cabeça","1"],
  ["Memória, cidade e ritmo em Poema sujo","1"],
 ]],
 ["LP","Língua Portuguesa",2,[
  ["Gêneros, modalidades e variação de registro","1–2"],["Leitura de linguagens verbais e visuais","1"],
  ["Hierarquia informativa e relações de sentido","2"],["Tese, argumento e inferência","2"],
  ["Vozes, avaliação e ponto de vista","2"],["Comparação, continuidade, paráfrase e síntese","2"],
  ["Sentido contextual, referência e conexões","2"],["Norma escrita e estrutura da frase","2"],
 ]],
 ["CPT","Compreensão e Produção de Textos",3,[
  ["Ler a coletânea e atender ao recorte da proposta","2"],["Compor segundo gênero e situação de circulação","2"],
  ["Organizar informações com coesão e coerência","2"],["Revisar sintaxe, vocabulário, pontuação e ortografia","2"],
 ]],
 ["ING","Inglês",4,[
  ["Localizar tema e informações específicas em inglês","2"],["Inferir relações entre passagens, texto e contexto","2"],
  ["Distinguir perspectivas e usar a gramática na compreensão","2"],
 ]],
 ["BIO","Biologia",5,[
  ["Estruturas celulares e metabolismo","4"],["Diversidade e evolução dos organismos","4"],
  ["Genética, reprodução e dinâmica de populações","4"],["Fluxos ecológicos, biomas e desequilíbrios","4"],
  ["Bem-estar, higiene, nutrição e imunidade em nível conceitual","4"],
 ]],
 ["FIL","Filosofia",6,[
  ["Relações entre mito e investigação filosófica","5"],["Conhecimento, verdade, método e lógica","5"],
  ["Ética, liberdade e autonomia","5"],["Cidadania, poder e política","5"],
  ["Ciência, método e limites","5"],["Arte, categorias estéticas e sociedade","5"],
 ]],
 ["FIS","Física",7,[
  ["Grandezas, unidades, análise dimensional e vetores","6"],
  ["Cinemática e descrição de movimentos","6"],["Forças, equilíbrio, energia e momento","6"],
  ["Gravitação e mecânica de fluidos","6"],["Termometria, gases e transformações térmicas","6"],
  ["Oscilações, ondas e som","6"],["Eletricidade, circuitos e magnetismo","6"],
  ["Formação de imagens e óptica geométrica","6"],["Quantização, radiação e física moderna","6"],
 ]],
 ["GEO","Geografia",8,[
  ["Estrutura da Terra, relevo e solo","7"],["Atmosfera, água e domínio vegetal","7"],
  ["Recursos naturais e gestão ambiental","7"],["População, migração e direitos","7"],
  ["Economia, trabalho e redes técnicas","7–8"],["Campo, cidade, urbanização e escala regional","8"],
  ["Fronteiras, ordem mundial e fluxos","8"],["Cartografia, coordenadas, projeções e fusos","8"],
 ]],
 ["HIS","História",9,[
  ["Leitura de fontes, temporalidades e comparação histórica","8"],
  ["Mundo antigo no Mediterrâneo e na África","8–9"],["Ordens medievais e conexões afro-eurasiáticas","9"],
  ["Modernidade, circulação atlântica e América portuguesa","9"],["Revoluções, escravidão e industrialização","9"],
  ["Estado, ideologias, guerras e descolonização","9"],["Sociedade, cultura e globalização após 1968","9"],
 ]],
 ["MAT","Matemática",10,[
  ["Funções, domínio, composição e inversas","9–10"],["Gráficos, variações e funções elementares","9–10"],
  ["Sequências, progressões e aproximação ao limite","10"],["Figuras, seções, simetrias e planificações","10"],
  ["Semelhança, congruência e relações métricas","10"],["Comprimentos, áreas e volumes","10"],
  ["Conjuntos, divisibilidade e números reais","10"],["Números complexos e representação no plano","10"],
  ["Equações, inequações e polinômios","10"],["Trigonometria, exponenciais e logaritmos","10"],
  ["Sistemas lineares, matrizes e determinantes","10"],["Retas, circunferências e coordenadas","10"],
  ["Porcentagem, descontos e juros","11"],["Contagem e probabilidade elementar","11"],
  ["Estatística descritiva e interpretação de informações","11"],
 ]],
 ["QUI","Química",11,[
  ["Materiais, substâncias e transformações observáveis","11"],["Estrutura atômica e sistema periódico","11"],
  ["Ligações e funções inorgânicas","11"],["Estequiometria, unidades e grandezas","11–12"],
  ["Misturas em solução e interações intermoleculares","12"],["Energia e espontaneidade","12"],
  ["Equilíbrio químico e cinética","12"],["Reações de oxidação e eletroquímica","12"],
  ["Estrutura, funções e isomeria orgânica","12"],["Obtenção, propriedades e usos de compostos orgânicos","12"],
 ]],
 ["SOC","Sociologia",12,[
  ["Constituição da sociologia e relação sociedade–natureza","13"],
  ["Estratificação, desigualdade e instituições","13"],["Identidades, socialização e diferenças","13"],
  ["Mudança social, ação coletiva e movimentos","13"],["Cultura, meios e indústria cultural","13"],
 ]],
];

export const ufpr2027Skills:SeedSkill[]=groups.flatMap(([code,subject,section,entries])=>entries.map(([title,pages],index)=>({
 code:"UFPR27-"+code+"-"+String(index+1).padStart(2,"0"),
 subject,title,locator:"Programa Oficial de Prova, §"+section+", p. "+pages,prerequisites:[],
})));
