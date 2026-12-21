import {clearMaterialParticipation,materialParticipation} from "./material-participation.js";
const byId = (id) => document.getElementById(id);
const editorial = location.pathname === "/editorial";
const endpoint = editorial ? "/api/v1/editorial" : "/api/v1/materials";
const titles = {
  theory: "Explicação", formula: "Fórmula", example: "Exemplo resolvido", figure: "Figura",
  reference: "Referência", prompt: "Enunciado", rubric: "Critério da rubrica",
  description: "Contexto e utilidade", external_link: "Obra externa",
  resource_author:"Autoria",resource_edition:"Edição e editora",resource_language:"Idioma",resource_level:"Nível",resource_access:"Condições de acesso",resource_checked:"Data de verificação",media_license:"Licença ou autorização",media_locator:"Localização exata (figura, páginas ou minutagem)",
};
const resourceFields=["description","external_link","resource_author","resource_edition","resource_language","resource_level","resource_access","resource_checked"];
const mediaFields=[...resourceFields,"media_license","media_locator","reference"];
const mediaLicenses=["ORIGINAL","PUBLIC_DOMAIN","CC0-1.0","CC-BY-3.0","CC-BY-4.0","CC-BY-SA-3.0","CC-BY-SA-4.0","CC-BY-NC-SA-4.0","CC-BY-NC-SA-3.0","AUTHORIZED"];
const layouts = {
  lesson: ["theory", "formula", "example", "figure", "reference"],
  open_question: ["prompt", "rubric", "reference"],
  resource:resourceFields,diagram:mediaFields,video:mediaFields,reading:mediaFields,
};
const kinds = byId("kind");
const draft = byId("draft");
const dialog = byId("editor");
let selected = null;
let activeDraft = null;
let skills = [];
let actor;
let generation = 0,offset=0; const pageSize=50;

function status(message) { byId("status").textContent = message; }
function node(tag, content) {
  const element = document.createElement(tag);
  if (content !== undefined) element.textContent = content;
  return element;
}
function button(label, action) {
  const control = node("button", label);
  control.type = "button";
  control.addEventListener("click", action);
  return control;
}
function errorMessage(error) {
  if (error.status === 401) return "Entre no Atlas para acessar os materiais.";
  if (error.status === 403) return "Seu perfil não tem permissão para esta ação.";
  if (error.status === 409) return "O material mudou. Atualize a lista antes de tentar novamente.";
  return "Confira os campos e tente novamente.";
}
async function request(url, fields) {
  const response = await fetch(url, fields ? { method: "POST", body: new URLSearchParams(fields) } : {});
  if (!response.ok) throw Object.assign(new Error("request failed"), { status: response.status });
  return response.status === 204 ? null : response.json();
}

function draw(entry) {
  selected = entry;
  byId("title").textContent = entry.title;
  byId("preview").hidden = false;
  showReturnReason("material-return-reason",editorial?entry.return_reason:null);
  const content = byId("blocks");
  content.replaceChildren();
  if(editorial&&entry.kind==="open_question")content.append(node("p","Nível: "+entry.academic_level+" · "+(entry.level_reason??"")));
  for (const block of entry.blocks ?? []) {
    const group = node("section");
    group.append(node("h3", titles[block.kind]));
    group.append(node(block.kind === "formula" ? "pre" : "p",
      block.points ? block.body + " · " + block.points + " pontos" : block.body));
    if (block.url) {
      const link = node("a", block.kind === "figure" ? "Abrir figura na fonte" : "Abrir fonte");
      link.href = block.url;
      link.rel = "noreferrer noopener";
      if(!editorial&&["reading","video"].includes(entry.kind))link.target="_blank";
      if(!editorial&&entry.kind==="video"&&block.kind==="external_link"&&/\.(?:mp4|webm|ogv)$/i.test(new URL(block.url).pathname)){
        const video=node("video");
        video.src=block.url;
        video.controls=true;
        video.preload="metadata";
        video.setAttribute("aria-label",entry.title);
        group.append(video);
      }
      group.append(link, node("p", block.rights));
    }
    content.append(group);
  }
  const actions = byId("actions");
  actions.replaceChildren();
  byId("review-label").hidden = true;
  if (!editorial && entry.kind === "open_question") {
    const link = node("a", "Resolver questão");
    link.href = "/questao?" + new URLSearchParams({id:entry.id});
    actions.append(link);
  }
  if(!editorial&&actor?.role==="student")materialParticipation(byId("material-participation"),entry);
  if (!editorial || entry.retired_at) return;
  const author = actor.role === "editor" || actor.role === "admin";
  const reviewer = actor.role === "reviewer" || actor.role === "admin";
  if (author && (entry.state === "draft" || entry.state === "published")) {
    actions.append(button(entry.state === "draft" ? "Editar rascunho" : "Criar nova versão", () => openDraft(entry)));
    if (entry.state === "draft") actions.append(button("Enviar para revisão", () => void transition("submit")));
    if (entry.state === "published") actions.append(button("Retirar publicação", () => void transition("retire")));
  }
  if (reviewer && entry.state === "published" && entry.kind === "open_question" && entry.assessment_purpose==="formative" &&
      entry.blocks.filter((block) => block.kind === "rubric").length === 5) {
    for(const [bank,policy] of [["ENEM 2026","enem-2026-v1"],["ITA 2027","ita-2027-atlas2"]]) actions.append(button("Disponibilizar como tema "+bank, async () => {
      try {
        await request("/api/v1/editorial/essay-themes",{entry:entry.id,revision:entry.revision,policy});
        status("Tema disponibilizado em Redação.");
      } catch (error) { status(errorMessage(error)); }
    }));
  }
  if (reviewer && entry.state === "submitted") {
    byId("review-label").hidden = false;
    actions.append(button("Publicar", () => void transition("publish")), button("Devolver", () => void transition("return")));
  }
}

async function inspect(id,pinned,focus=false) {
  const revision = ++generation;
  try {
    const { entry } = await request(endpoint + "?" + new URLSearchParams({ id,...(pinned?{revision:pinned}:{}) }));
    if (revision === generation) {
      draw(entry);
      if(focus){
        byId("title").tabIndex=-1;
        byId("title").focus();
        if(!editorial){
          const url=new URL(location.href);
          url.searchParams.set("id",entry.id);url.searchParams.set("kind",entry.kind);
          history.replaceState(null,"",url);
        }
      }
    }
  } catch (error) { if (revision === generation) status(errorMessage(error)); }
}

function showReturnReason(id,reason){
  const field=byId(id);
  field.hidden=!reason;
  field.textContent=reason?"Ajustes solicitados: "+reason:"";
}

function addReviewQueue(container,skills,title){
  if(!skills.length)return;
  const queue=document.createElement("details"),list=document.createElement("ul");
  queue.append(node("summary",title),list);
  for(const skill of skills){
    const work=skill.editorialWork,row=node("li",skill.code+" — "+skill.title);
    const filters=[
      ["Objetivas em revisão",work.objectivePending,"/editorial/diagnostico",{state:"pending"}],
      ["Objetivas devolvidas",work.objectiveReturned,"/editorial/diagnostico",{state:"returned"}],
      ["Lições em rascunho",work.lessonDraft,"/editorial",{kind:"lesson",state:"draft"}],
      ["Lições em revisão",work.lessonSubmitted,"/editorial",{kind:"lesson",state:"submitted"}],
      ["Lições devolvidas",work.lessonReturned,"/editorial",{kind:"lesson",state:"returned"}],
      ["Abertas em rascunho",work.openDraft,"/editorial",{kind:"open_question",state:"draft"}],
      ["Abertas em revisão",work.openSubmitted,"/editorial",{kind:"open_question",state:"submitted"}],
      ["Abertas devolvidas",work.openReturned,"/editorial",{kind:"open_question",state:"returned"}],
    ];
    for(const [label,count,path,params] of filters){
      if(!count)continue;
      const link=node("a",label+" de "+skill.code+" ("+count+")");
      link.href=path+"?"+new URLSearchParams({skillCode:skill.code,...params});
      row.append(document.createTextNode(" · "),link);
    }
    list.append(row);
  }
  container.append(queue);
}

async function refreshCoverage() {
  if (!editorial) return;
  const { totals, subjects,audit,candidates } = await request("/api/v1/editorial/coverage");
  byId("coverage").hidden = false;
  byId("coverage-totals").textContent = totals.lessons + " lições, " + totals.questions +
    " questões em " + totals.question_families + " famílias, " + totals.resources +
    " obras externas e " + totals.documented + " materiais com fonte registrada.";
  byId("coverage-subjects").replaceChildren(...subjects.map((subject) => node("li",
    subject.subject + ": " + subject.skills + " habilidades, " + subject.lessons +
    " lições, " + subject.questions + " questões.")));
  const labels={published_canonical_skills:"Habilidades em matrizes publicadas",reviewed_lesson_candidates:"Lições candidatas revisadas",question_groups_after_exact_dedupe:"Famílias de questões após deduplicação",higher_education_questions_verified:"Questões nível superior",advanced_military_questions_verified:"Questões avançadas/militares",civil_service_questions_verified:"Questões de concurso",reviewed_flashcards_verified:"Flashcards revisados",licensed_diagrams_verified:"Diagramas licenciados",licensed_videos_verified:"Vídeos licenciados",licensed_readings_verified:"Leituras autorizadas",verified_process_families:"Famílias de processos",verified_exam_blueprints:"Templates de provas verificados",verified_ita_written_sessions:"Sessões discursivas ITA por disciplina",verified_ita_mixed_sessions:"Sessão ITA Português e Redação",authorized_historical_exams:"Provas históricas autorizadas",reviewed_external_resources_verified:"Recursos externos revisados"};
  byId("coverage-metrics").replaceChildren(...audit.metrics.map(m=>node("li",labels[m.metric]+": "+(m.actual===null?"Não verificável":m.actual)+" / "+m.target)));
  byId("coverage-matrices").replaceChildren(...audit.matrices.map(m=>node("li",m.objective+" · "+m.edition+" · "+m.phase+": "+m.skillsWithLesson+"/"+m.skills+" habilidades com lição candidata; "+m.skillsWithOperationalPools+"/"+m.skills+" com pools mínimos; "+m.skillsWithIndependentWrittenPool+"/"+m.reasoningRequiredSkills+" com pool discursivo independente (mín. 2 famílias).")));
  byId("coverage-audit").textContent="Questões publicadas brutas: "+audit.rawPublishedQuestions+" · excluídas do cálculo por proveniência: "+audit.excludedQuestions.length+" · duplicatas exatas: "+audit.exactDuplicates.length+" · grupos potencialmente variantes numéricas: "+audit.possibleNumericVariants.length+". "+(audit.releaseApproved?"Corpus aprovado neste snapshot.":"Revisão humana independente continua obrigatória.");
  byId("coverage-snapshot").textContent="SHA-256 do acervo publicado: "+audit.snapshotSha256;
  byId("coverage-blockers").replaceChildren(...audit.blockers.map(b=>node("li",b.startsWith("MINIMUM:")?"Meta não atingida: "+(labels[b.slice(8)]??b.slice(8)):b)));
  byId("candidate-totals").textContent=candidates.qualifiedCandidateGroups+" famílias candidatas com estrutura e fonte registradas · "+candidates.lessonsWithTheoryExampleAndSource+" lições candidatas. Inclui rascunhos: não é publicação, revisão independente nem aprovação.";
  byId("candidate-matrices").replaceChildren(...candidates.matrices.map(m=>{
    const item=document.createElement("li"),details=document.createElement("details"),summary=document.createElement("summary"),gaps=document.createElement("ul");
    const matrixState={draft:"Rascunho",submitted:"Em revisão",changes_requested:"Ajustes solicitados",published:"Publicada"};
    summary.textContent=m.objective+" · "+m.edition+" · "+m.phase+" · v"+m.version+(matrixState[m.state]?" · "+matrixState[m.state]:"")+": "+m.withMinimum+"/"+m.total+" habilidades com pools e lição mínimos";
    const closure=node("p",m.prerequisiteGraphVerified?m.withPrerequisiteClosure+"/"+m.total+" habilidades com mínimo candidato também em todos os pré-requisitos (não é domínio do aluno).":"Grafo de pré-requisitos não verificável; corrija a matriz antes de estimar a continuidade.");
    const deficitLabels={lesson:"lição",diagnostic:"diagnóstico",practice:"prática",module_check:"verificação de módulo",proficiency:"proficiência",retention:"retenção",independent_reasoning:"raciocínio independente"};
    const priority=new Map((m.priority??[]).map((p,i)=>[p.id,{...p,rank:i}]));
    const pending=m.skills.filter(s=>s.deficits.length||s.blockedBy?.length);
    pending.sort((a,b)=>(priority.get(a.code)?.rank??Infinity)-(priority.get(b.code)?.rank??Infinity)||a.code.localeCompare(b.code));
    gaps.replaceChildren(...pending.map(s=>{
      const row=node("li",s.code+" — "+s.title+": "+[s.deficits.length?"Falta: "+s.deficits.map(d=>deficitLabels[d]??d).join(", "):"Mínimo local disponível",s.blockedBy?.length?"Pré-requisitos sem mínimo: "+s.blockedBy.join(", "):""].filter(Boolean).join(". "));
      const impact=priority.get(s.code);
      if(impact){
        const count=impact.newlyReady.length;
        row.append(document.createTextNode(" · Se todas as lacunas locais forem preenchidas, "+count+" "+(count===1?"habilidade chegaria":"habilidades chegariam")+" ao mínimo da cadeia; "+impact.affectedDownstream.length+" dependentes ainda afetados por esta lacuna. Estimativa de rascunhos, não aprovação."));
      }
      const targets = [
        ["Lições", "/editorial", {skillCode:s.code, kind:"lesson"}],
        ["Questões abertas", "/editorial", {skillCode:s.code, kind:"open_question"}],
        ["Questões objetivas", "/editorial/diagnostico", {skillCode:s.code}],
      ];
      for (const [label, path, params] of targets) {
        const link = node("a", label + " de " + s.code);
        link.href = path + "?" + new URLSearchParams(params);
        row.append(document.createTextNode(" · "), link);
      }
      return row;
    }));
    details.append(summary,closure,gaps);
    if(["reviewer","admin"].includes(actor?.role)){
      const ready=m.skills.filter(s=>s.editorialWork&&!s.deficits.length&&!s.blockedBy?.length);
      const incomplete=pending.filter(s=>s.editorialWork);
      addReviewQueue(details,ready,`Curadoria de ${ready.length} ${ready.length===1?"habilidade":"habilidades"} com mínimo candidato`);
      addReviewQueue(details,incomplete,`Curadoria de ${incomplete.length} ${incomplete.length===1?"habilidade":"habilidades"} com lacunas`);
    }
    item.append(details);return item;
  }));
  const f=byId("corpus-review"),allowed=["reviewer","admin"].includes(actor?.role)&&audit.eligibleForReview;
  f.hidden=!allowed;f.elements.snapshot.value=audit.snapshotSha256;
  byId("corpus-decision").textContent=audit.releaseApproved?"Revogar aprovação editorial":"Registrar aprovação editorial";
  f.dataset.decision=audit.releaseApproved?"revoke":"approve";

}

async function list() {
  const revision = ++generation;
  byId("preview").hidden = true;
  clearMaterialParticipation();
  if(!editorial&&selected){
    const url=new URL(location.href);
    url.searchParams.delete("id");url.searchParams.set("kind",kinds.value);
    history.replaceState(null,"",url);
    selected=null;
  }
  const collection = byId("entries");
  collection.replaceChildren();
  try {
    const filters = new URLSearchParams({
      kind:kinds.value, offset, limit:pageSize, query:byId("search-query").value,
      skillCode:byId("material-skill-code").value,
    });
    if (editorial) filters.set("state", byId("material-state").value);
    const { entries,hasMore } = await request(endpoint + "?" + filters);
    if (revision !== generation) return;
    byId("previous-page").disabled=offset===0; byId("next-page").disabled=!hasMore; byId("page-info").textContent=entries.length? "Itens "+(offset+1)+"–"+(offset+entries.length):"Nenhum item";
    status(entries.length ? "" : "Nenhum material nesta seleção.");
    for (const entry of entries) {
      const item = node("li");
      const label = entry.title + " · " + entry.skill + (editorial ? " · v" + entry.revision + " · " +
        (entry.retired_at ? "Retirado" : entry.return_reason ? "Devolvido" : ({ draft: "Rascunho", submitted: "Em revisão", published: "Publicado" })[entry.state]) : "");
      item.append(button(label, () => void inspect(entry.id,undefined,true)));
      collection.append(item);
    }
  } catch (error) { if (revision === generation) status(errorMessage(error)); }
}

function makeOption(value, label) {
  const option = node("option", label);
  option.value = value;
  return option;
}

function blockInput(group, name, label, type, value, max) {
  const wrapper = node("label", label);
  const control = node(type === "textarea" ? "textarea" : "input");
  if (type !== "textarea") control.type = type;
  control.name = name;
  control.required = true;
  control.value = value ?? "";
  if (max) control.maxLength = max;
  wrapper.append(control);
  group.append(wrapper);
  return control;
}

function addBlock(kind, existing = {}) {
  const group = node("fieldset");
  group.dataset.kind = kind;
  group.append(node("legend", titles[kind]));
  if(kind==="media_license"){
    const label=node("label","Licença");const control=node("select");control.name="body";control.required=true;control.setAttribute("aria-label","Licença");
    control.append(makeOption("","Selecione uma licença comprovada"),...mediaLicenses.map(v=>makeOption(v,v)));control.value=existing.body??"";label.append(control);group.append(label);
  }else blockInput(group, "body", "Conteúdo", kind==="resource_checked"?"date":"textarea", existing.body, 8000);
  if (["figure", "reference", "external_link"].includes(kind)) {
    blockInput(group, "url", "URL da fonte", "url", existing.url, 2048);
    blockInput(group, "rights", "Crédito e licença", "text", existing.rights, 1000);
  }
  if (kind === "rubric") {
    const points = blockInput(group, "points", "Pontos", "number", existing.points);
    points.min = 1;
    points.max = 100;
  }
  group.append(button("Remover seção", () => group.remove()));
  byId("draft-blocks").append(group);
}

function openDraft(entry) {
  showReturnReason("draft-return-reason",entry?.return_reason);
  activeDraft = entry;
  const kind = entry?.kind ?? kinds.value;
  draft.elements.title.value = entry?.title ?? "";
  draft.elements.skill.replaceChildren(...skills.map((skill) => makeOption(skill.id, skill.code + " · " + skill.title)));
  if (entry) draft.elements.skill.value = entry.skill_id;
  draft.elements.skill.disabled = Boolean(entry);
  const isQuestion = kind === "open_question";
  byId("question-level-field").hidden=!isQuestion;draft.elements.level.value=entry?.academic_level??"unclassified";draft.elements.levelReason.value=entry?.level_reason??"";
  byId("family-field").hidden = !isQuestion;
  byId("purpose-field").hidden=!isQuestion;draft.elements.purpose.value=entry?.assessment_purpose??"formative";draft.elements.purpose.disabled=Boolean(entry);
  draft.elements.family.required = isQuestion;
  draft.elements.family.value = entry?.family ?? "";
  draft.elements.family.disabled = Boolean(entry);
  byId("block-type").replaceChildren(...layouts[kind].map((type) => makeOption(type, titles[type])));
  byId("draft-blocks").replaceChildren();
  const optionalLessonBlocks = ["formula", "figure"];
  const initialBlocks = kind === "lesson" ? layouts[kind].filter(type => !optionalLessonBlocks.includes(type)) : layouts[kind];
  const blocks = entry?.blocks ? [...entry.blocks] : initialBlocks.map(kind => ({kind}));
  if (entry?.blocks && ["resource","diagram","video","reading"].includes(kind)) {
    blocks.push(...layouts[kind].filter(type => !blocks.some(block => block.kind === type)).map(kind => ({kind})));
  }
  for (const block of blocks) addBlock(block.kind, block);
  byId("draft-error").textContent = "";
  dialog.showModal();
}

async function transition(operation) {
  if (!selected) return;
  const { id, revision } = selected;
  const reviewNote = byId("review-note").value;
  if (operation === "return" && !reviewNote.trim()) {
    status("Informe o motivo da devolução.");
    return;
  }
  try {
    await request(endpoint, { id, revision, operation, reviewNote });
    byId("review-note").value = "";
    await list();
    await refreshCoverage();
    status("Ação registrada.");
  } catch (error) { status(errorMessage(error)); }
}

byId("new-entry").addEventListener("click", () => openDraft(null));
byId("close").addEventListener("click", () => dialog.close());
byId("add-block").addEventListener("click", () => {
  if (byId("draft-blocks").children.length < 30) addBlock(byId("block-type").value);
});
kinds.addEventListener("change", () => {offset=0;void list();});
byId("catalog-search").onsubmit=e=>{e.preventDefault();offset=0;void list();};
byId("previous-page").onclick=()=>{offset=Math.max(0,offset-pageSize);void list();};
byId("next-page").onclick=()=>{offset+=pageSize;void list();};
draft.addEventListener("submit", async (event) => {
  event.preventDefault();
  const save = draft.querySelector("button[type=submit]");
  if (save.disabled) return;
  save.disabled = true;
  try {
    const groups = Array.from(byId("draft-blocks").children);
    const fields = new URLSearchParams({
      operation: "save", id: activeDraft?.id ?? "", kind: activeDraft?.kind ?? kinds.value,
      title: draft.elements.title.value, skill: activeDraft?.skill_id ?? draft.elements.skill.value,
      family: activeDraft?.family ?? draft.elements.family.value, purpose:activeDraft?.assessment_purpose??draft.elements.purpose.value,count: groups.length,level:draft.elements.level.value,levelReason:draft.elements.levelReason.value,
    });
    for (const [index, group] of groups.entries()) {
      fields.set("block." + index + ".kind", group.dataset.kind);
      for (const field of group.querySelectorAll("[name]")) fields.set("block." + index + "." + field.name, field.value);
    }
    const result = await request(endpoint, fields);
    dialog.close();
    await list();
    await inspect(result.id);
    status("Rascunho salvo.");
  } catch (error) { byId("draft-error").textContent = errorMessage(error); }
  finally { save.disabled = false; }
});

try {
  actor = await request("/api/v1/session");
  const staff = ["editor", "reviewer", "admin"].includes(actor.role);
  byId("editorial-link").hidden = !staff;
  byId("written-blueprint-link").hidden = !staff;
  byId("written-correction-link").hidden = !["reviewer","admin"].includes(actor.role);
  byId("matrices-link").hidden = !staff;
  byId("diagnostic-link").hidden = !staff;
  byId("cards-link").hidden = !staff;
  byId("reasoning-link").hidden = !["reviewer","admin"].includes(actor?.role);
  byId("appeals-link").hidden = actor.role !== "reviewer" && actor.role !== "admin";
  if (editorial) {
    if (!staff) throw Object.assign(new Error("Forbidden"), { status: 403 });
    byId("heading").textContent = "Editorial";
    if (actor.role !== "reviewer") {
      ({ skills } = await request("/api/v1/editorial/skills"));
      byId("new-entry").hidden = !skills.length;
    }
  }
  const params = new URLSearchParams(location.search);
  const requestedKind = params.get("kind");
  if (Object.hasOwn(layouts, requestedKind)) kinds.value = requestedKind;
  byId("material-skill-code").value = (params.get("skillCode") ?? "").slice(0, 160);
  if (editorial) {
    byId("material-state-field").hidden = false;
    const state = params.get("state");
    if (Array.from(byId("material-state").options).some(option => option.value === state)) byId("material-state").value = state;
  }
  await list();
  const id = params.get("id");
  if (id) await inspect(id,editorial ? params.get("revision") : undefined);
  await refreshCoverage();
} catch (error) { status(errorMessage(error)); }

byId("corpus-review").onsubmit=async event=>{
 event.preventDefault();const f=event.currentTarget,b=byId("corpus-decision");b.disabled=true;
 try{const body=new URLSearchParams(new FormData(f));body.set("decision",f.dataset.decision);await request("/api/v1/editorial/content-release",body);f.reset();await refreshCoverage();status("Decisão editorial registrada.");}
 catch(e){status(e.message);await refreshCoverage().catch(()=>{});}
 finally{b.disabled=false;}
};
