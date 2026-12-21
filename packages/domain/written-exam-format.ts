import {itaWrittenFormat} from "./ita-written-format.ts";
import type {InstitutionalFormat} from "./institutional-exam.ts";
import {institutionalObjectiveFormats} from "./institutional-exam.ts";

export const cpnuMorningSubject="Língua Portuguesa";
const cpnuAfternoon=institutionalObjectiveFormats["cpnu-2024-bloco8-afternoon" satisfies InstitutionalFormat];
export const cpnuMorningFormat={
 objective:cpnuAfternoon.objective,
 edition:cpnuAfternoon.edition,
 phase:cpnuAfternoon.phase,
 source:cpnuAfternoon.source,
 locator:"7.1.1.1, 7.1.2.4–8, 8.1.1 e Anexo IV",
 session:{subject:cpnuMorningSubject,seconds:9000,objective:15,written:0,essay:1},
 scoring:"Treino autoral da sessão matutina de 2024. Acertos de Língua Portuguesa e redação Atlas de 0 a 100, sem nota final, pesos por cargo ou classificação.",
} as const;

export function writtenSessionFormat(subject:string){
 const cpnu=subject===cpnuMorningSubject;
 const matrix=cpnu?cpnuMorningFormat:itaWrittenFormat;
 const session=cpnu?cpnuMorningFormat.session:itaWrittenFormat.sessions.find(s=>s.subject===subject);
 return session?{
  ...session,objectiveName:matrix.objective,edition:matrix.edition,phase:matrix.phase,source:matrix.source,
  writtenSubject:session.essay?"Redação":session.subject,
  scoring:cpnu?cpnuMorningFormat.scoring:null,
 }:null;
}
