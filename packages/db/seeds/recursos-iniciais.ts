import type {SeedMaterial} from "./matematica-inicial.ts";
function resource(slug:string,skill:string,title:string,author:string,edition:string,level:string,description:string,url:string):SeedMaterial{
 return {slug,skill,kind:"resource",title,blocks:[
  {kind:"description",body:description},
  {kind:"external_link",body:"Livro digital e metadados no site oficial da editora.",url,rights:"LINK_ONLY; OpenStax, CC BY-NC-SA 4.0 segundo prefácio consultado; Atlas não reproduz o livro ou suas figuras."},
  {kind:"resource_author",body:author},{kind:"resource_edition",body:edition},{kind:"resource_language",body:"Inglês"},{kind:"resource_level",body:level},
  {kind:"resource_access",body:"Leitura digital gratuita na plataforma oficial; edição impressa e recursos complementares podem ter outros custos."},{kind:"resource_checked",body:"2026-12-17"}]};
}
// Publisher's prefaces consulted on 2026-12-17; no redistribution.
export const resourcesMath=[
 resource("resource-openstax-elementary-algebra-2e","ENEM-MT-16","Elementary Algebra 2e","Lynn Marecek; MaryAnne Anthony-Smith; Andrea Honeycutt Mathis","2ª edição, OpenStax, 22/04/2020","Fundamental final / revisão de álgebra","O capítulo de variação direta e inversa é indicado para quem precisa consolidar a relação entre taxas, produto constante e modelagem. Leia os exemplos e explique por que cada modelo mantém uma razão ou produto, antes de realizar exercícios independentes no Atlas.","https://openstax.org/books/elementary-algebra-2e/pages/preface"),
 resource("resource-openstax-college-algebra-2e","ENEM-MT-19","College Algebra 2e","Jay Abramson","2ª edição, OpenStax, 21/12/2021","Ensino médio avançado / pré-cálculo","Use a seção de modelagem por funções lineares para aprofundar interpretação de inclinação e intercepto em unidades reais, distinguir ajuste e lei física e examinar domínio de modelos. A obra complementa, não substitui, a trilha de estudo.","https://openstax.org/books/college-algebra-2e/pages/preface"),
 resource("resource-openstax-introductory-statistics-2e","ENEM-MT-27","Introductory Statistics 2e","Barbara Illowsky; Susan Dean","2ª edição, OpenStax, 13/12/2023","Ensino médio avançado / graduação introdutória","O capítulo de estatística descritiva permite comparar centro e dispersão, interpretar tabelas e compreender o denominador da variância amostral. Priorize gráficos e conjuntos de dados com explicação de unidades; não confunda o desvio típico com um limite absoluto.","https://openstax.org/books/introductory-statistics-2e/pages/preface")
];
