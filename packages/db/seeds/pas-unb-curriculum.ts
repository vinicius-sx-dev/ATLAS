import type {SeedSkill} from "./curriculum.ts";

export const pas1MatrixSource="https://cdn.cebraspe.org.br/pas/arquivos/05D3C40304B6A01CC99FA0D61E19F28CF67B10CE0E18C243CA39CAB1F4335219.pdf";

// The numbered objectives in the area matrix are preserved as locators.
// Labels describe Atlas study groupings and do not reproduce the source.
const areas=[
 {code:"CH",subject:"Humanidades",titles:[
  "Construção e avaliação de argumentos lógicos","Problematização filosófica da experiência cotidiana",
  "Epistemologias, culturas e senso comum","Métodos científicos e outras formas de conhecimento",
  "Cultura material, imaterial e identidades","Papéis sociais e desigualdades contemporâneas",
  "Participação indígena e negra na formação do Brasil","Formação histórica de desigualdades entre grupos",
  "Ocupação, fronteiras e representação dos territórios","Perspectivas decoloniais e produção de saberes",
  "Relativismo cultural e marcadores sociais","Relações de poder e evidência nas esferas pública e privada",
  "Cartografia e dinâmica do espaço geográfico","Distribuição da população e fatores físicos",
  "Economia contemporânea e consequências ambientais","Aplicação de conceitos da geografia",
  "Industrialização, mudança tecnológica e crescimento urbano","Articulação de discursos e métodos entre áreas",
  "Registros de memória e representação sociocultural","Rigor conceitual e pensamento crítico",
  "Limites de explicações reducionistas ou etnocêntricas","Tecnologias digitais e modos de pensar",
  "Fenômenos sociais à luz de perspectivas filosóficas e sociológicas","Construção contextual de discursos nas Humanidades",
  "Práticas sociais e transformação de discursos e valores",
 ]},
 {code:"LING",subject:"Linguagens",titles:[
  "Composição de produções artísticas","Práticas de arte e dimensões da sociedade","Arte, experiências e sentidos",
  "Circulação e recepção de expressões artísticas","Escolhas lexicais e tema em texto em inglês",
  "Progressão temática e estrutura textual","Recursos verbais e visuais e seus efeitos sobre o público",
  "Credibilidade da fonte e das afirmações","Estruturas e variação dos sistemas linguísticos",
  "Marcas sociais, regionais e de registro","Uso contextual da norma escrita do português",
  "Coesão temática entre gêneros e tipos","Argumentação, intenção, público e parcialidade",
  "Confiabilidade de declarações em gêneros diversos","Forma linguística e expressividade",
  "Comparação, contraste e hipótese no discurso","Inferências apoiadas em passagens textuais",
  "Modos discursivos da literatura","Produção e recepção de obras literárias","Relações entre tema, gênero e contexto literário",
 ]},
 {code:"MAT",subject:"Matemática",titles:[
  "Conceitos e axiomas da geometria euclidiana","Números reais, semelhança e trigonometria no plano",
  "Medição de perímetros e áreas","Ladrilhamento com polígonos",
  "Números reais e funções em problemas contextualizados","Domínio, imagem e variação em gráficos",
  "Modelos afins e quadráticos em tabelas, fórmulas e gráficos","Modelos lineares e padrões geométricos no plano cartesiano",
  "Parábolas, máximos e mínimos","Crescimento e decaimento exponenciais",
  "Logaritmo como função inversa e modelo","Domínio e variação em modelos exponenciais e logarítmicos",
  "Padrões aditivos em sequências","Progressões aritméticas e funções discretas afins",
  "Padrões multiplicativos em sequências","Progressões geométricas e funções discretas exponenciais",
 ]},
 {code:"CN",subject:"Ciências da Natureza",titles:[
  "Geração e fornecimento elétrico e impactos no ambiente","Fontes de energia, combustíveis e balanços de matéria",
  "Mecânica dos transportes e impactos da mobilidade","Automação, usos de materiais e impactos produtivos",
  "Exploração espacial, forças e energia em nível conceitual","Produção de alimentos, ecologia e distribuição",
  "Saúde pública, ambiente e distribuição de recursos","Saúde, sexualidade e diversidade",
  "Tecnologias de saúde e desigualdade de acesso","Segurança e condições de trabalho",
  "Desmatamento, monitoramento e conservação de biomas","Modelos de origem do universo e da vida",
  "Sustentabilidade, resíduos e dinâmica ambiental","História das ciências e mudança de explicações",
 ]},
];

export const pas1Skills:SeedSkill[]=areas.flatMap(({code,subject,titles})=>titles.map((title,i)=>({
 code:"PAS26-"+code+"-"+String(i+1).padStart(2,"0"),
 subject,title,locator:"Matriz PAS 1, objetivo PAS1 "+code+(i+1),prerequisites:[],
})));
