const get = (id) => document.getElementById(id);
const form = get("essay");
const endpoint = "/api/v1/essays";
let current;
let overview;
let busy = false;

function element(tag, text) {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  return node;
}
function action(text, handler) {
  const button = element("button",text);
  button.type = "button";
  button.addEventListener("click",() => void operate(handler,button));
  return button;
}
function status(message) { get("essay-status").textContent = message; }
async function operate(handler, control) {
  if (busy) return;
  busy = true;
  if (control) control.disabled = true;
  status("");
  try { await handler(); }
  catch (error) {
    status(error.status === 401 ? "Entre no Atlas para acessar seus temas e versões."
      : error.status === 502 || error.status === 503 ? "Correção indisponível. O texto continua salvo."
      : "Não foi possível concluir a operação. Confira a versão e tente novamente.");
  } finally {
    if (control) control.disabled = false;
    busy = false;
  }
}
async function request(url, fields) {
  const response = await fetch(url,fields ? {method:"POST",body:new URLSearchParams(fields)} : {});
  if (!response.ok) throw Object.assign(new Error("Falha no pedido"),{status:response.status});
  return response.json();
}
function write(theme,title,prompt,text = "",parent = "") {
  current = {entry:theme.entry_id,revision:theme.revision ?? theme.question_revision,parent};
  get("theme-title").textContent = title;
  get("theme-prompt").textContent = prompt;
  form.elements.text.value = text;
  get("essay-writing").hidden = false;
  form.elements.text.focus();
}
const drills = [
  "Releia um parágrafo e marque concordâncias, regências e pontuação. Reescreva as duas frases mais problemáticas.",
  "Reescreva a tese em uma frase que responda diretamente ao recorte temático, sem copiar o enunciado.",
  "Escolha um argumento e explicite sua relação com a tese. Acrescente um exemplo pertinente e explique por que ele sustenta o argumento.",
  "Marque a função de cada conectivo de um parágrafo. Substitua a transição menos precisa por outra que explicite a relação lógica.",
  "Reescreva a intervenção indicando agente, ação, meio e finalidade. Verifique vínculo com a discussão e respeito aos direitos humanos.",
];

function highlight(text, marks) {
  const pre = element("pre");
  pre.className = "answer-text";
  const anchored = marks.filter(({start,end}) => start !== null && end !== null);
  const points = [...new Set([0,text.length,...anchored.flatMap(({start,end}) => [start,end])])].sort((a,b) => a-b);
  for (let index = 1; index < points.length; index++) {
    const left = points[index-1];
    const right = points[index];
    const match = anchored.filter(({start,end}) => start <= left && end >= right);
    const section = text.slice(left,right);
    if (!match.length) pre.append(document.createTextNode(section));
    else {
      const marked = element("mark",section);
      marked.title = match.map(({label}) => label).join("; ");
      pre.append(marked);
    }
  }
  return pre;
}

function renderVersion(attempt, item) {
  get("essay-detail").hidden = false;
  get("version-title").textContent = attempt.title;
  const panel = get("essay-feedback");
  panel.replaceChildren(highlight(attempt.transcript,attempt.marks ?? []));
  if (attempt.state !== "graded") {
    if (overview.autoGrading) panel.append(action("Solicitar feedback da redação",async () => {
      const {attempt: updated} = await request("/api/v1/open-attempts",{id:attempt.id,operation:"grade"});
      await load();
      renderVersion(updated,overview.history.find(({id}) => id === attempt.id));
    }));
    else panel.append(element("p","A redação está salva. Correção automática indisponível."));
    return;
  }
  panel.append(element("h3","Estimativa formativa: " + attempt.score * 10 + "/1000"));
  for (const [index,mark] of (attempt.marks ?? []).entries()) {
    const group = element("section");
    group.append(element("h4",overview.competencies[index] + " · " + mark.score * 10 + "/200"),element("p",mark.rationale));
    if (mark.start !== null) group.append(element("blockquote",attempt.transcript.slice(mark.start,mark.end)));
    group.append(element("p","Exercício de reescrita: " + drills[index]));
    panel.append(group);
  }
  panel.append(action("Reescrever esta versão",async () => {
    const theme = overview.themes.find(({entry_id,revision}) => entry_id === item.entry_id && revision === item.question_revision);
    write(item,"Reescrita · " + item.title,theme?.prompt ?? "",attempt.transcript,item.id);
  }));
}

async function load() {
  overview = await request(endpoint);
  get("essay-themes").hidden = false;
  const themes = get("themes");
  themes.replaceChildren();
  if (!overview.themes.length) themes.append(element("li","Nenhum tema de redação publicado."));
  for (const theme of overview.themes) {
    const item = element("li");
    item.append(action(theme.title,async () => write(theme,theme.title,theme.prompt)));
    themes.append(item);
  }
  const versions = get("essay-versions");
  versions.replaceChildren();
  get("essay-history").hidden = !overview.history.length;
  for (const item of [...overview.history].reverse()) {
    const row = element("li");
    const kind = item.rewrite_of ? "Reescrita assistida" : item.repeated_theme ? "Treino no mesmo tema" : "Tema independente";
    row.append(action(new Date(item.created_at).toLocaleDateString("pt-BR") + " · " + item.title + " · " + kind,async () => {
      const {attempt} = await request("/api/v1/open-attempts?" + new URLSearchParams({id:item.id}));
      renderVersion(attempt,item);
    }));
    if (item.score !== null) {
      const meter = element("meter");
      meter.max = 1000;
      meter.value = item.score * 10;
      meter.setAttribute("aria-label","Estimativa formativa");
      row.append(" " + item.score * 10 + "/1000 ",meter);
    } else row.append(" · Aguardando feedback");
    versions.append(row);
  }
}

form.addEventListener("submit", (event) => {
  event.preventDefault();
  if (!current) return;
  void operate(async () => {
    const {id} = await request(endpoint,{
      entry:current.entry,revision:current.revision,rewriteOf:current.parent,text:form.elements.text.value,
    });
    form.reset();
    get("essay-writing").hidden = true;
    await load();
    const {attempt} = await request("/api/v1/open-attempts?" + new URLSearchParams({id}));
    renderVersion(attempt,overview.history.find((item) => item.id === id));
  },form.querySelector("button[type=submit]"));
});
void operate(load);
