// Editorial mapping of the published FUVEST 2027 first-phase programme.
// Group labels are original Atlas summaries, NOT official numbered skills.
// Source review and complete coverage by independent humans remain pending.
import type {SeedSkill} from "./curriculum.ts";
export const fuvestProgramSource="https://www.fuvest.br/wp-content/uploads/fuvest2027-programa-vestibular.pdf";
export const fuvestResolutionSource="https://fuvest.br/arquivos/vestibular/fuvest2027-resolucao-DOE.pdf";
export const fuvestActualFormatSource="https://www.fuvest.br/fuvest-2027-gabaritos-e-cadernos-de-provas-da-1a-fase-da-fuvest-ja-estao-disponiveis-para-consulta/";
const subjects=[
 ["MT","Matemática","Matemática e suas Tecnologias, pp. 19–23",[
  "Inteiros, divisibilidade, bases e representação numérica","Racionais, porcentagem e proporcionalidade","Medidas, estimativas, erros e notação científica","Sequências, progressões e juros","Geometria analítica e sistemas lineares","Funções polinomiais, racionais e modulares","Exponenciais, logaritmos e trigonometria funcional","Semelhança, ângulos, áreas e geometria plana","Geometria espacial, projeções e volumes","Combinatória e probabilidades","Estatística descritiva e distribuições"]],
 ["LP","Português","Linguagens e suas Tecnologias, componente Língua Portuguesa, pp. 3–18",[
  "Gêneros, contexto e interlocução","Leitura inferencial e argumentação","Intertextualidade e relações dialógicas","Semiose, imagens e mídia digital","Coerência, coesão e progressão","Sintaxe, pontuação e efeitos de sentido","Variação, registro e norma","Literatura, gêneros e recursos estéticos","Literatura e contexto histórico-cultural","Leituras obrigatórias da edição (estudo de obras, sem reprodução)"]],
 ["ING","Inglês","Linguagens e suas Tecnologias, componente Língua Inglesa, pp. 3–18",[
  "Compreensão global e finalidade","Inferência lexical e coesão textual","Perspectiva, opinião e evidência","Relações entre linguagens e culturas","Estruturas linguísticas em contexto"]],
 ["ART","Artes","Linguagens e suas Tecnologias, componente Arte, pp. 3–18",[
  "Linguagens artísticas, forma e composição","Patrimônio, matrizes culturais e legitimação","Arte, tecnologia e circulação social"]],
 ["EF","Educação Física","Linguagens e suas Tecnologias, componente Educação Física, pp. 3–18",[
  "Práticas corporais, história e regras","Corpo, diversidade e participação social","Práticas corporais, mídia e tecnologia"]],
 ["FIS","Física","Ciências da Natureza e suas Tecnologias, componente Física, pp. 24–29",[
  "Grandezas, vetores, movimento e forças","Trabalho, energia e momento linear","Gravitação e evolução do Universo","Termodinâmica, transferência de calor e clima","Ondas e radiações","Óptica e interação entre luz e matéria","Eletrostática, magnetismo e circuitos","Energia elétrica, materiais e física contemporânea"]],
 ["QUI","Química","Ciências da Natureza e suas Tecnologias, componente Química, pp. 24–29",[
  "Matéria, modelos atômicos e ligações","Quantidades, transformações e estequiometria","Energia química e termoquímica","Velocidade e equilíbrio de reações","Ácidos, bases, sais e soluções","Eletroquímica e produção de energia","Compostos orgânicos, materiais e propriedades","Ciclos ambientais, poluição e tratamento"]],
 ["BIO","Biologia","Ciências da Natureza e suas Tecnologias, componente Biologia, pp. 24–29",[
  "Organização celular e metabolismo","Divisão celular, genética e herança","Biologia molecular e biotecnologia","Evolução e diversidade biológica","Ecologia, cadeias e ciclos","Anatomia, fisiologia e regulação","Reprodução e desenvolvimento","Saúde, parasitologia e ambiente"]],
 ["GEO","Geografia","Ciências Humanas e Sociais Aplicadas, componente Geografia, pp. 30–48",[
  "Cartografia, escalas e representações","Dinâmica física, relevo, solos e águas","Clima, biomas e transformações ambientais","Populações e migrações","Urbanização e redes de cidades","Produção, território e questão agrária","Economia global e circulação de recursos","Geopolítica, Estados e fronteiras"]],
 ["HIS","História","Ciências Humanas e Sociais Aplicadas, componente História, pp. 30–48",[
  "Fontes, memória e temporalidades","Sociedades antigas e medievais","Estados modernos e expansão comercial","Colonização, trabalho e sociedades americanas","Revoluções e transformações políticas","Industrialização, imperialismo e conflitos","Brasil: Império, República e cidadania","História contemporânea, democracia e direitos"]],
 ["FIL","Filosofia","Ciências Humanas e Sociais Aplicadas, componente Filosofia, pp. 30–48",[
  "Pensamento filosófico e formas de conhecimento","Argumentação, lógica e método","Ética, política, justiça e direitos","Estética e interpretação de manifestações culturais"]],
 ["SOC","Sociologia","Ciências Humanas e Sociais Aplicadas, componente Sociologia, pp. 30–48",[
  "Socialização, cultura e identidade","Trabalho, classe e desigualdades","Estado, movimentos sociais e cidadania","Mídia, consumo e tecnologias","Sociedade brasileira, relações raciais e território"]]
] as const;
export const fuvestSkills:SeedSkill[]=subjects.flatMap(([prefix,subject,locator,titles])=>titles.map((title,index)=>({code:"FUVEST-"+prefix+"-"+String(index+1).padStart(2,"0"),subject,title,locator:locator+" — agrupamento Atlas "+(index+1),prerequisites:[]})));
