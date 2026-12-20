import {createHash} from "node:crypto";
import {Pool} from "pg";
import {itaCards} from "./seeds/cartoes-ita.ts";
const cards=[
 ["ENEM-MT-16","Como testar proporcionalidade direta e inversa em pares positivos?","Na direta y/x é constante; na inversa xy é constante. Crescimento simultâneo não basta para provar o modelo.","direct"],
 ["ENEM-MT-16","Se x triplica numa relação inversamente proporcional, o que ocorre com y?","y vira um terço do valor original, pois o produto xy deve permanecer constante.","direct"],
 ["ENEM-MT-16","Por que uma tarifa fixa mais preço por unidade não é diretamente proporcional ao total de unidades?","O intercepto é diferente de zero e o quociente custo/quantidade varia; só a parte variável é proporcional.","direct"],
 ["ENEM-MT-16","Qual hipótese permite usar trabalhadores × horas como invariante de produção?","Produção fixa, produtividade individual constante, sem gargalos nem mudanças de eficiência coletiva.","direct"],
 ["ENEM-MT-19","Como determinar a taxa de uma função afim usando dois pontos?","Divida a diferença das ordenadas pela diferença das abscissas, que deve ser não nula: a=(y₂−y₁)/(x₂−x₁).","linear"],
 ["ENEM-MT-19","O que significa o intercepto b de y=ax+b?","É a ordenada em x=0; possui a unidade de y. Pode ser extrapolação sem sentido se zero estiver fora do domínio físico.","linear"],
 ["ENEM-MT-19","Qual é o zero de uma função afim não constante?","Resolva ax+b=0: x=−b/a. O ponto pertence ao gráfico da reta, mas pode ficar fora do domínio do problema.","linear"],
 ["ENEM-MT-19","Quando o custo médio coincide com a taxa incremental de uma função afim de custo?","Quando a parcela fixa é zero (considerando quantidade positiva). Com taxa fixa, C(x)/x=a+b/x.","linear"],
 ["ENEM-MT-27","Como obter a mediana quando o número de observações é par?","Ordene os valores e faça a média aritmética dos dois centrais, contando suas multiplicidades.","stats"],
 ["ENEM-MT-27","Como calcular a média de dados representados por uma tabela de frequências?","Some cada valor multiplicado por sua frequência; divida pela soma das frequências, não pelo número de valores distintos.","stats"],
 ["ENEM-MT-27","O que acontece com média e desvio padrão ao somar uma constante a todos os valores?","A média aumenta pela constante; o desvio padrão não muda porque os desvios em relação à média são preservados.","stats"],
 ["ENEM-MT-27","Por que o desvio padrão tem unidade original dos dados, mas a variância não?","A variância é média dos quadrados dos desvios, com unidade ao quadrado. A raiz quadrada devolve a unidade original.","stats"]
,
 ["ENEM-MT-16","Ao alterar o comprimento de uma figura pelo fator k, como muda a área de uma figura semelhante?","A área é multiplicada por k²; existem duas dimensões lineares escaladas.","direct"],
 ["ENEM-MT-16","Como calcular a redução percentual de y quando x aumenta p em uma proporcionalidade inversa?","Com p em forma decimal, y é multiplicado por 1/(1+p). A redução relativa é p/(1+p).","direct"],
 ["ENEM-MT-16","Qual invariante descreve diluição sem perda de soluto?","Massa de soluto = concentração × volume da solução, com unidades compatíveis.","direct"],
 ["ENEM-MT-16","Qual teste gráfico caracteriza uma proporcionalidade direta entre variáveis reais?","O gráfico é uma reta que cruza a origem, restrita ao domínio físico do problema.","direct"],
 ["ENEM-MT-16","Em um mapa de escala 1:n, como converter distância do mapa para distância real?","Multiplique a distância medida por n e converta a unidade depois. A escala é uma razão de comprimentos.","direct"],
 ["ENEM-MT-16","Por que percentuais sucessivos não devem em geral ser somados?","As bases mudam após cada etapa; os fatores multiplicativos devem ser compostos. +20% e −20% resultam em 0,96 do inicial.","direct"],
 ["ENEM-MT-19","Como escrever a equação de uma reta conhecida por um ponto e inclinação?","y−y₀=a(x−x₀). Distribuir e isolar y produz a forma y=ax+b.","linear"],
 ["ENEM-MT-19","Quando duas retas não verticais distintas são paralelas?","Quando suas inclinações são iguais e seus interceptos verticais são diferentes.","linear"],
 ["ENEM-MT-19","Como obter a interseção de duas funções afins?","Iguale as duas expressões, resolva x e substitua em uma delas para encontrar y. Inclinações iguais exigem análise separada.","linear"],
 ["ENEM-MT-19","O que se deve fazer ao dividir uma inequação por um número negativo?","Inverta a direção da desigualdade, pois multiplicar por um número negativo reverte a ordem.","linear"],
 ["ENEM-MT-19","Qual a relação entre inclinação e crescimento de uma função afim?","Inclinação positiva: crescente; negativa: decrescente; zero: constante.","linear"],
 ["ENEM-MT-19","Como se altera y=ax+b quando a entrada muda para x+k?","A expressão passa a ax+(b+ak); a inclinação permanece igual.","linear"],
 ["ENEM-MT-27","Como distinguir frequência absoluta e relativa em uma tabela?","Absoluta é a contagem de ocorrências; relativa é essa contagem dividida pelo total de observações.","stats"],
 ["ENEM-MT-27","Qual a definição da amplitude de um conjunto numérico?","Maior valor menos menor valor. Sensível aos extremos, mantém a unidade original.","stats"],
 ["ENEM-MT-27","Quando a média de médias de grupos representa a média conjunta?","Se os grupos têm o mesmo tamanho ou, para dois grupos, a mesma média. Em geral use pesos iguais aos tamanhos.","stats"],
 ["ENEM-MT-27","Qual a diferença entre denominadores usuais de variância populacional e amostral corrigida?","A variância populacional usa N; a amostral corrigida usa n−1 para estimar a variância populacional na amostragem independente usual.","stats"],
 ["ENEM-MT-27","Por que a média de uma distribuição agrupada por intervalos é apenas estimada pelos pontos médios?","A tabela não informa a posição de cada observação dentro da classe; substituí-las pelo ponto médio perde informação.","stats"],
 ["ENEM-MT-27","Qual condição torna interpretável o coeficiente de variação para comparar dispersão relativa?","Use medidas em escala de razão com média positiva não próxima de zero; o coeficiente é desvio padrão dividido pela média.","stats"]
,
 ...itaCards
] as const;
const sources={
 direct:["https://openstax.org/books/elementary-algebra-2e/pages/8-9-use-direct-and-inverse-variation","Elementary Algebra 2e","§8.9"],
 linear:["https://openstax.org/books/college-algebra-2e/pages/4-2-modeling-with-linear-functions","College Algebra 2e","§4.2"],
 stats:["https://openstax.org/books/introductory-statistics-2e/pages/2-formula-review","Introductory Statistics 2e","§2"],
 discrete:["https://discrete.openmathbooks.org/dmoi4.html","Discrete Mathematics: An Open Introduction","4ª edição — consulta 17/12/2026","Oscar Levin"],
 precalc:["https://openstax.org/books/precalculus-2e/pages/preface","Precalculus 2e","2ª edição — consulta 17/12/2026"],
 phys1:["https://openstax.org/books/university-physics-volume-1/pages/preface","University Physics Volume 1","Volume 1 — consulta 17/12/2026"],
 phys2:["https://openstax.org/books/university-physics-volume-2/pages/preface","University Physics Volume 2","Volume 2 — consulta 17/12/2026"],
 phys3:["https://openstax.org/books/university-physics-volume-3/pages/preface","University Physics Volume 3","Volume 3 — consulta 17/12/2026"],
 chem:["https://openstax.org/books/chemistry-2e/pages/preface","Chemistry 2e","2ª edição — consulta 17/12/2026"]
};
function idFor(key:string){const h=createHash("sha256").update("atlas-card-seed-v1:"+key).digest("hex");return h.slice(0,8)+"-"+h.slice(8,12)+"-8"+h.slice(13,16)+"-a"+h.slice(17,20)+"-"+h.slice(20,32);}
export async function seedFlashcards(pool:Pool,email:string){
 const c=await pool.connect();try{
  await c.query("BEGIN");await c.query("SELECT pg_advisory_xact_lock(817126354)");
  const {rows:[author]}=await c.query("SELECT id FROM atlas_user WHERE email=$1 AND verified_at IS NOT NULL AND role IN ('editor','admin')",[email.trim().toLowerCase()]);
  if(!author)throw new Error("Verified editorial author required");
  let created=0;
  for(const [skill,prompt,answer,key] of cards){
   const [url,title,edition,publisher="OpenStax"]=sources[key],date=key==='direct'||key==='linear'||key==='stats'?'2026-12-16':'2026-12-17',rights="LINK_ONLY — referência conceitual; pergunta e resposta autorais Atlas.";
   await c.query("INSERT INTO curriculum_source(url,title,publisher,consulted_on,edition_label,rights_note) VALUES($1,$2,$6,$5,$3,$4) ON CONFLICT(url,edition_label) DO NOTHING",[url,title,edition,rights,date,publisher]);
   const {rows:[source]}=await c.query("SELECT id FROM curriculum_source WHERE url=$1 AND title=$2 AND publisher=$5 AND edition_label=$3 AND rights_note=$4",[url,title,edition,rights,publisher]);
   const {rows:[s]}=await c.query("SELECT id FROM curriculum_skill WHERE code=$1",[skill]);if(!source||!s)throw new Error("Seed card source or skill mismatch");
   const id=idFor(skill+":"+prompt);
   const inserted=await c.query("INSERT INTO flashcard(id,series_id,skill_id,source_id,prompt,answer,author_id) VALUES($1,$1,$2,$3,$4,$5,$6) ON CONFLICT(id) DO NOTHING",[id,s.id,source.id,prompt,answer,author.id]);
   if(inserted.rowCount)created++;
   else if(!(await c.query("SELECT 1 FROM flashcard WHERE id=$1 AND skill_id=$2 AND source_id=$3 AND prompt=$4 AND answer=$5",[id,s.id,source.id,prompt,answer])).rowCount)throw new Error("Seed card drift");
  }
  await c.query("COMMIT");return {created,cards:cards.length,publishedBySeed:0};
 }catch(e){await c.query("ROLLBACK");throw e;}finally{c.release();}
}
if(import.meta.main){const url=process.env.DATABASE_URL,email=process.env.ATLAS_SEED_AUTHOR_EMAIL;if(!url||!email)throw new Error("DATABASE_URL and ATLAS_SEED_AUTHOR_EMAIL required");const p=new Pool({connectionString:url});try{console.log(JSON.stringify(await seedFlashcards(p,email)));}finally{await p.end();}}
