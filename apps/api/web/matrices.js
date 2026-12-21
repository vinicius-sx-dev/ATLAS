const find = (id) => document.getElementById(id);
const endpoint = "/api/v1/editorial/matrices";
const form = find("matrix-form");
const dialog = find("matrix-dialog");
const container = find("matrix-skills");
const returnDialog = find("matrix-return-dialog");
const returnForm = find("matrix-return-form");
const labels = { draft: "Rascunho", submitted: "Em revisão", changes_requested: "Ajustes solicitados", published: "Publicada", retired: "Retirada" };
let account;
let catalog = [];
let returnTarget;
let transitionPending=false;

async function request(url, fields) {
  const response = await fetch(url, fields ? { method: "POST", body: new URLSearchParams(fields) } : {});
  if (!response.ok) {
    const body = await response.json();
    throw Object.assign(new Error(body.error), { status: response.status });
  }
  return response.status === 204 ? null : response.json();
}
function feedback(error) {
  if (error.status === 401) return "Entre no Atlas para continuar.";
  if (error.status === 403) return "Seu perfil não pode executar esta ação.";
  if (error.message === "MODULE_CYCLE") return "O agrupamento cria um ciclo entre módulos; revise as dependências.";
  if (error.message === "PREREQUISITE_CYCLE") return "Há um ciclo entre os pré-requisitos.";
  if (error.message === "OUTSIDE_MATRIX") return "Inclua os pré-requisitos na própria matriz.";
  if (error.message === "DUPLICATE_TOPIC") return "Selecione cada habilidade uma única vez.";
  if (error.message === "MATRIX_REVISION_ALREADY_CREATED") return "Já existe uma revisão vinculada a esta versão.";
  if (error.message === "MATRIX_REVISION_OUTSIDE_SERIES") return "A revisão deve manter o objetivo, a edição e a fase da versão anterior.";
  if (error.message === "MATRIX_RETURN_REASON_REQUIRED") return "Informe uma justificativa com pelo menos 20 caracteres.";
  if (error.message === "SOURCE_METADATA_CONFLICT") return "A fonte já existe com outros metadados.";
  return "Confira a matriz e o estado da versão antes de tentar novamente.";
}
function button(text, action) {
  const control = document.createElement("button");
  control.type = "button";
  control.textContent = text;
  control.addEventListener("click", action);
  return control;
}
function selectSkill(multiple) {
  const control = document.createElement("select");
  control.multiple = multiple;
  control.required = !multiple;
  if (!multiple) control.append(new Option("Selecione", ""));
  for (const skill of catalog) control.append(new Option(skill.code + " · " + skill.title, skill.id));
  return control;
}
function field(label, control) {
  const wrapper = document.createElement("label");
  wrapper.append(label, control);
  return wrapper;
}
function addSkill(value) {
  if (container.children.length >= 150) return;
  const group = document.createElement("fieldset");
  const legend = document.createElement("legend");
  legend.textContent = "Habilidade da matriz";
  const selected = selectSkill(false);
  const dependencies = selectSkill(true);
  const locator = document.createElement("input");
  locator.required = true;
  locator.maxLength = 300;
  const module=document.createElement("input");module.maxLength=120;module.dataset.field="module";
  const reasoning=document.createElement("input");reasoning.type="checkbox";reasoning.dataset.field="reasoning";
  group.append(legend,field("Exigir avaliação discursiva independente",reasoning), field("Habilidade", selected), field("Página ou seção", locator),field("Módulo curricular (opcional)",module),
    field("Pré-requisitos", dependencies), button("Remover habilidade", () => group.remove()));
  selected.dataset.field = "id";
  dependencies.dataset.field = "prerequisite";
  locator.dataset.field = "locator";
  if(value){
    selected.value=value.id;
    locator.value=value.locator;
    module.value=value.module??"";
    reasoning.checked=value.reasoningRequired;
    const selectedPrerequisites=new Set(value.prerequisiteIds);
    for(const option of dependencies.options)option.selected=selectedPrerequisites.has(option.value);
  }
  container.append(group);
}

async function list() {
  const { matrices } = await request(endpoint);
  const target = find("entries");
  target.replaceChildren();
  for (const row of matrices) {
    const item = document.createElement("li");
    item.textContent = row.objective + " · " + row.edition + " · " + row.phase + " · v" + row.version + " · " + labels[row.state] + " ";
    if (row.can_author && row.state === "draft") item.append(button("Enviar para revisão", () => void transition(row.id, "submit")));
    if (row.can_review && row.state === "submitted") {
      item.append(button("Publicar", () => void transition(row.id, "publish")));
      item.append(button("Devolver para ajustes", () => openReturn(row)));
    }
    if (row.can_author && row.state === "published") item.append(button("Retirar", () => void transition(row.id, "retire")));
    if (row.can_author && row.can_revise) item.append(button("Criar versão revisada", () => openDraft(row)));
    if (row.previous_version !== null || row.return_reason) {
      const note=document.createElement("p");
      note.textContent=[row.previous_version!==null?"Revisão da versão "+row.previous_version:"",row.return_reason??""].filter(Boolean).join(" · ");
      item.append(note);
    }
    const details=document.createElement("details");
    const summary=document.createElement("summary");
    summary.textContent="Conferir fonte e "+(row.skills?.length??0)+" habilidades";
    const source=document.createElement("a");source.href=row.source_url;source.rel="noreferrer";source.textContent=row.source_title+" · "+row.source_edition;
    const rights=document.createElement("p");rights.textContent=row.rights;
    const skills=document.createElement("ul");
    for(const skill of row.skills??[]){
      const line=document.createElement("li");
      line.textContent=skill.code+" · "+skill.subject+" · "+skill.title+" · "+(skill.module?skill.module+" · ":"")+skill.locator+(skill.reasoningRequired?" · Discursiva obrigatória":"")+(skill.prerequisites.length?" · Pré-requisitos propostos: "+skill.prerequisites.join(", "):"");
      skills.append(line);
    }
    details.append(summary,source,rights,skills);item.append(details);
    target.append(item);
  }
  if (!matrices.length) find("matrix-status").textContent = "Nenhuma matriz editorial cadastrada.";
}

async function transition(id, operation) {
  if(transitionPending)return;
  transitionPending=true;
  try {
    await request(endpoint, { id, operation });
    await list();
    find("matrix-status").textContent = "Ação registrada.";
  } catch (error) { find("matrix-status").textContent = feedback(error); }
  finally { transitionPending=false; }
}

function openReturn(row) {
  if(transitionPending)return;
  returnTarget=row.id;
  returnForm.reset();
  find("matrix-return-error").textContent="";
  find("matrix-return-target").textContent=row.objective+" · "+row.edition+" · "+row.phase+" · v"+row.version;
  returnDialog.showModal();
}
returnForm.addEventListener("submit",async event=>{
  event.preventDefault();
  if(transitionPending)return;
  transitionPending=true;
  const save=returnForm.querySelector("button[type=submit]");
  save.disabled=true;
  try{
    await request(endpoint,{id:returnTarget,operation:"return",reason:returnForm.elements.reason.value});
    returnDialog.close();
    await list();
    find("matrix-status").textContent="Devolução registrada.";
  }catch(error){find("matrix-return-error").textContent=feedback(error);}
  finally{transitionPending=false;save.disabled=false;}
});
find("matrix-return-close").addEventListener("click",()=>returnDialog.close());

function openDraft(row) {
  form.reset();
  container.replaceChildren();
  find("matrix-error").textContent = "";
  find("matrix-dialog-title").textContent=row?"Criar versão revisada":"Nova versão de matriz";
  const note=find("matrix-revision-note");
  note.hidden=!row?.return_reason;
  note.textContent=row?.return_reason??"";
  form.elements.revisionOf.value=row?.id??"";
  for(const key of ["objective","edition","phase"]){
    form.elements[key].value=row?.[key]??"";
    form.elements[key].readOnly=!!row;
  }
  if(row){
    for(const [field,key] of Object.entries({sourceTitle:"source_title",sourcePublisher:"source_publisher",sourceEdition:"source_edition",sourceUrl:"source_url",sourceRights:"rights"})){
      form.elements[field].value=row[key];
    }
    for(const skill of row.skills??[])addSkill(skill);
  }else addSkill();
  dialog.showModal();
}
find("new-matrix").addEventListener("click", () => openDraft());
find("add-skill").addEventListener("click", () => addSkill());
find("matrix-close").addEventListener("click", () => dialog.close());
form.addEventListener("submit", async (event) => {
  event.preventDefault();
  const save = form.querySelector("button[type=submit]");
  if (save.disabled) return;
  save.disabled = true;
  const data = new URLSearchParams(new FormData(form));
  data.set("operation", "create");
  data.set("count", container.children.length);
  for (const [index, group] of [...container.children].entries()) {
    data.set(`skill.${index}.id`, group.querySelector("[data-field=id]").value);
    data.set(`skill.${index}.locator`, group.querySelector("[data-field=locator]").value);
    data.set(`skill.${index}.module`,group.querySelector("[data-field=module]").value);
    data.set(`skill.${index}.reasoning`,String(group.querySelector("[data-field=reasoning]").checked));
    for (const option of group.querySelector("[data-field=prerequisite]").selectedOptions) {
      data.append(`skill.${index}.prerequisite`, option.value);
    }
  }
  try {
    await request(endpoint, data);
    dialog.close();
    await list();
    find("matrix-status").textContent = "Rascunho salvo.";
  } catch (error) { find("matrix-error").textContent = feedback(error); }
  finally { save.disabled = false; }
});

try {
  account = await request("/api/v1/session");
  if (account.role === "editor" || account.role === "admin") {
    ({ skills: catalog } = await request("/api/v1/editorial/skills"));
    find("new-matrix").hidden = !catalog.length;
  }
  await list();
} catch (error) { find("matrix-status").textContent = feedback(error); }
