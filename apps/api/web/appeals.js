const byId = (id) => document.getElementById(id);
const form = byId("appeal-form");
const endpoint = "/api/v1/editorial/appeals";
let current;
let generation = 0;

async function request(url, data) {
  const response = await fetch(url, data ? {method:"POST",body:new URLSearchParams(data)} : {});
  if (!response.ok) throw Object.assign(new Error("Falha no pedido"),{status:response.status});
  return response.status === 204 ? null : response.json();
}
function status(message) { byId("review-status").textContent = message; }
function feedback(error) {
  if (error.status === 403 || error.status === 401) return "A revisão exige um perfil autorizado.";
  if (error.status === 409) return "Esta contestação mudou. Atualize a lista.";
  return "Confira a pontuação, os intervalos e o parecer.";
}

function control(label, name, value, number = false) {
  const group = document.createElement("label");
  group.textContent = label;
  const input = document.createElement(number ? "input" : "textarea");
  if (number) { input.type = "number"; input.min = 0; }
  else { input.maxLength = 800; input.required = true; }
  input.name = name;
  input.value = value ?? "";
  group.append(input);
  return {group,input};
}
async function inspect(id) {
  const version = ++generation;
  try {
    const {appeal} = await request(endpoint + "?" + new URLSearchParams({id}));
    if (version !== generation) return;
    current = appeal;
    form.reset();
    byId("review-title").textContent = appeal.title;
    byId("review-request").textContent = appeal.request_note;
    byId("review-answer").textContent = appeal.transcript;
    const marks = byId("review-marks");
    marks.replaceChildren();
    for (const [index, mark] of appeal.marks.entries()) {
      const group = document.createElement("fieldset");
      const legend = document.createElement("legend");
      legend.textContent = mark.body + " · até " + mark.points;
      const score = control("Pontos","mark."+index+".score",mark.score,true);
      score.input.max = mark.points;
      score.input.required = true;
      group.append(legend,score.group,control("Justificativa","mark."+index+".rationale",mark.rationale).group,
        control("Início do trecho (UTF-16)","mark."+index+".start",mark.start,true).group,
        control("Fim exclusivo do trecho (UTF-16)","mark."+index+".end",mark.end,true).group);
      marks.append(group);
    }
    byId("review-panel").hidden = false;
  } catch (error) { if (version === generation) status(feedback(error)); }
}
async function list() {
  const revision = ++generation;
  byId("review-panel").hidden = true;
  const target = byId("entries");
  target.replaceChildren();
  const {appeals} = await request(endpoint);
  if (revision !== generation) return;
  status(appeals.length ? "" : "Nenhuma contestação pendente.");
  for (const appeal of appeals) {
    const row = document.createElement("li");
    const button = document.createElement("button");
    button.textContent = appeal.title;
    button.addEventListener("click",() => void inspect(appeal.id));
    row.append(button);
    target.append(row);
  }
}
form.addEventListener("submit",async (event) => {
  event.preventDefault();
  const button = form.querySelector("button[type=submit]");
  if (button.disabled || !current) return;
  button.disabled = true;
  try {
    const fields = new URLSearchParams(new FormData(form));
    fields.set("id", current.id);
    fields.set("count", current.marks.length);
    for (const [index,mark] of current.marks.entries()) fields.set("mark."+index+".criterion",mark.criterion);
    await request(endpoint,fields);
    await list();
    status("Revisão registrada.");
  } catch (error) { status(feedback(error)); }
  finally { button.disabled = false; }
});
try { await list(); } catch (error) { status(feedback(error)); }
