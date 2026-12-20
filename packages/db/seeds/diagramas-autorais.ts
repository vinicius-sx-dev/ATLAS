import manifest from "../../../docs/diagramas/manifesto.json" with {type:"json"};
import {mediaDraft} from "./midias-iniciais.ts";
import type {SeedMaterial} from "./matematica-inicial.ts";
const root="https://github.com/vinicius-sx-dev/ATLAS/blob/feat/atlas-mvp-rebuild/docs/diagramas/";
const map:Record<string,string>={
 "proporcao-inversa":"ENEM-MT-16","parabola-raizes":"ITA-MAT-03","seno-cosseno":"ITA-MAT-04",
 "exponencial-log":"ITA-MAT-03","sistema-linear":"ITA-MAT-08","progressao":"ITA-MAT-02",
 "movimento-acelerado":"ITA-FIS-02","posicao-acelerada":"ITA-FIS-02","impulso":"ITA-FIS-04",
 "atrito":"ITA-FIS-04","energia-mecanica":"ITA-FIS-05","oscilacao":"ITA-FIS-07","pressao":"ITA-FIS-08",
 "resistores":"ITA-FIS-14","carga-capacitor":"ITA-FIS-13","gas-isotermico":"ITA-FIS-09",
 "titulacao-acido-forte":"ITA-QUI-13","cinetica-primeira-ordem":"ITA-QUI-12"
};
export const originalDiagrams:SeedMaterial[]=manifest.map(m=>{
 const slug=m.file.replace(/\.svg$/,""),skill=map[slug];if(!skill)throw new Error("Unmapped diagram "+slug);
 return mediaDraft({slug:"diagram-atlas-"+slug,skill,kind:"diagram",title:m.title,
  author:"Atlas — elaboração autoral assistida por IA; responsável editorial vinculado à conta de importação",
  edition:"Edição 1, 17/12/2026",language:"Português / notação matemática",level:"Ensino médio avançado",
  description:m.description+" Confira escalas e unidades dos eixos, explique uma característica da curva e reconstrua os valores a partir das hipóteses indicadas.",
  locator:m.file+" — SHA-256 "+m.sha256,url:root+m.file,license:"ORIGINAL",proof:root+"manifesto.json",
  rights:"Diagrama original do projeto Atlas; fonte de geração versionada em docs/diagramas/gerar.py; nenhuma imagem de terceiros."});
});
