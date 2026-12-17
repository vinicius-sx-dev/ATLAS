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
  button.disabled = busy;
  button.dataset.essayAction="true";
  button.addEventListener("click",() => void operate(handler,button));
  return button;
}
function status(message) { get("essay-status").textContent = message; }
async function operate(handler, control) {
  if (busy) return;
  busy = true;
  for(const b of document.querySelectorAll("[data-essay-action]"))b.disabled=true;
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
    for(const b of document.querySelectorAll("[data-essay-action]"))b.disabled=false;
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
  const official=theme.rubric_version==="ita-2027-atlas2";
  const enem=theme.rubric_version==="enem-2026-v1";
  get("theme-guidance").hidden=!official&&!enem;
  get("theme-guidance").textContent=official?"ITA 2027: inclua título e respeite 25 a 35 linhas na folha oficial. A extensão manuscrita não é verificável neste campo digital; a estimativa formativa não decide desclassificação.":enem?"ENEM 2026: texto dissertativo-argumentativo com até 30 linhas na folha oficial. O campo digital não verifica a extensão manuscrita.":"";
  if(official||enem){const source=element("a","Consultar orientações oficiais");source.href=overview.policies[theme.rubric_version].sourcePrefix;source.target="_blank";source.rel="noopener noreferrer";get("theme-guidance").append(" ",source);}
  form.elements.text.value = text;
  get("essay-writing").hidden = false;
  form.elements.text.focus();
}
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
  const policy=overview.policies[item.rubric_version];
  panel.append(element("h3","Estimativa formativa: " + attempt.score * policy.factor + "/"+policy.scale));
  if(policy.bank==="ITA") panel.append(element("p","Escala interna Atlas; não é nota oficial ITA."));
  for (const [index,mark] of (attempt.marks ?? []).entries()) {
    const group = element("section");
    group.append(element("h4",policy.competencies[index] + " · " + mark.score * policy.factor + "/"+20*policy.factor),element("p",mark.rationale));
    if (mark.start !== null) group.append(element("blockquote",attempt.transcript.slice(mark.start,mark.end)));
    if(mark.score<20){
      const practice=element("form");
      const label=element("label","Exercício: "+policy.drills[index]);
      const input=element("textarea");input.required=true;input.maxLength=4000;
      label.append(input);const submit=element("button","Salvar exercício");submit.type="submit";
      practice.append(label,submit);
      practice.addEventListener("submit",event=>{event.preventDefault();void operate(async ()=>{
        await request("/api/v1/essay-practice",{attempt:attempt.id,version:attempt.assessment_version,criterion:mark.criterion,response:input.value});
        await load();renderVersion(attempt,overview.history.find(({id})=>id===attempt.id)); status("Exercício salvo separadamente da nota.");
      },submit);});
      group.append(practice);
    }
    for(const response of overview.practices.filter(p=>p.attempt_id===attempt.id&&p.criterion===mark.criterion&&p.assessment_version===attempt.assessment_version)){
      group.append(element("p","Exercício realizado: "+response.response));
    }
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
    item.append(action(theme.title,async () => write(theme,theme.title,theme.prompt)), " · "+overview.policies[theme.rubric_version].bank);
    themes.append(item);
  }
  const versions = get("essay-versions");
  versions.replaceChildren();
  get("essay-history").hidden = !overview.history.length;
  const series=new Map();
  for (const item of [...overview.history].reverse()) {
    const policy=overview.policies[item.rubric_version];
    if(!series.has(item.rubric_version)){
      const group=element("section");
      group.append(element("h3",policy.bank+" · evolução de estimativas, escala "+policy.scale+" ("+item.rubric_version+")"));
      const list=element("ol");group.append(list);versions.append(group);series.set(item.rubric_version,list);
    }
    const row = element("li");
    const kind = item.rewrite_of ? "Reescrita assistida" : item.repeated_theme ? "Treino no mesmo tema" : "Tema independente";
    row.append(action(new Date(item.created_at).toLocaleDateString("pt-BR") + " · " + item.title + " · " + kind,async () => {
      const {attempt} = await request("/api/v1/open-attempts?" + new URLSearchParams({id:item.id}));
      renderVersion(attempt,item);
    }));
    if (item.score !== null) {
      const meter = element("meter");
      meter.max = policy.scale;
      meter.value = item.score * policy.factor;
      meter.setAttribute("aria-label",policy.bank+" · "+new Date(item.created_at).toLocaleDateString("pt-BR")+" · "+item.score*policy.factor+" de "+policy.scale);
      row.append(" · "+policy.bank+" "+item.score * policy.factor + "/"+policy.scale+" ",meter);
    } else row.append(" · Aguardando feedback");
    series.get(item.rubric_version).append(row);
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
