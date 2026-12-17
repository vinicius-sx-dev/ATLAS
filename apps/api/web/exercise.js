const get = (id) => document.getElementById(id);
const assignment=new URLSearchParams(location.search).get("assignment");
const question = new URLSearchParams(location.search).get("id");
const attemptsEndpoint = "/api/v1/open-attempts";
const form = get("submission");
const stateLabels = {
  awaiting_transcription:"Aguardando transcrição",confirm_transcription:"Confirme a transcrição",
  ready:"Resposta registrada",graded:"Feedback disponível",
};
let busy = false;

function status(message) { get("exercise-status").textContent = message; }
function element(tag, label) {
  const node = document.createElement(tag);
  if (label !== undefined) node.textContent = label;
  return node;
}
function action(label, handler) {
  const button = element("button", label);
  button.type = "button";
  button.disabled = busy;
  button.addEventListener("click", () => void guarded(handler, button));
  return button;
}
async function guarded(handler, button) {
  if (busy) return;
  busy = true;
  for(const control of document.querySelectorAll("#attempt-details button,#attempts button,#submission button[type=submit]"))control.disabled=true;
  if (button) button.disabled = true;
  status("");
  try { await handler(); }
  catch (error) {
    status(error.status === 503 ? "Correção automática indisponível. Sua resposta permanece registrada."
      : error.status === 409 ? "A tentativa mudou ou já está em processamento. Abra-a novamente."
      : error.status === 413 ? "O anexo excede 8 MB."
      : error.status === 401 ? "Entre no Atlas para acessar a atividade."
      : error.status === 502 ? "O serviço de IA não retornou uma resposta válida. Tente novamente."
      : "Confira os dados ou o formato do anexo.");
  } finally {
    if (button) button.disabled = false;
    busy = false;
    for(const control of document.querySelectorAll("#attempt-details button,#attempts button,#submission button[type=submit]"))control.disabled=false;
  }
}
async function request(url, options) {
  const response = await fetch(url, options);
  if (!response.ok) throw Object.assign(new Error("Falha no pedido"), {status:response.status});
  return response.json();
}
function post(url, fields) {
  return request(url,{method:"POST",body:new URLSearchParams(fields)});
}
async function showAttempt(id) {
  const { attempt, autoGrading } = await request(attemptsEndpoint + "?" + new URLSearchParams({id}));
  renderAttempt(attempt,autoGrading);
}
async function runAttempt(attempt, operation, text) {
  const { attempt: updated, autoGrading } = await post(attemptsEndpoint,{id:attempt.id,operation,text:text ?? ""});
  renderAttempt(updated,autoGrading);
  await history();
}

function renderAttempt(attempt, autoGrading) {
  const target = get("attempt-details");
  get("current-attempt").hidden = false;
  target.replaceChildren(element("p",stateLabels[attempt.state]));
  if (attempt.state === "awaiting_transcription" || attempt.state === "confirm_transcription") {
    if (attempt.state === "awaiting_transcription" && autoGrading) {
      target.append(action("Transcrever anexo", () => runAttempt(attempt,"transcribe")));
    }
    if (attempt.candidate?.uncertainPages?.length) {
      target.append(element("p","Confira os trechos ilegíveis nas páginas " + attempt.candidate.uncertainPages.join(", ") + "."));
    }
    if (attempt.candidate?.regions?.length) {
      const regions = element("ul");
      for (const region of attempt.candidate.regions) {
        regions.append(element("li","Localização sugerida na página " + region.page + ": " +
          Math.round(region.x / 10) + "% da esquerda, " + Math.round(region.y / 10) + "% do topo."));
      }
      target.append(regions);
    }
    const label = element("label","Transcrição conferida");
    const input = element("textarea");
    input.rows = 8;
    input.maxLength = 12000;
    input.value = attempt.candidate?.text ?? "";
    label.append(input);
    target.append(label,action("Confirmar transcrição", () => runAttempt(attempt,"confirm",input.value)));
    return;
  }
  const answer = element("pre",attempt.transcript);
  answer.className = "answer-text";
  target.append(answer);
  if (attempt.state === "ready") {
    if(attempt.independent_reasoning)target.append(element("p","Aguardando avaliação humana independente."));
    else if (autoGrading) target.append(action("Solicitar feedback por critério", () => runAttempt(attempt,"grade")));
    else target.append(element("p","Correção automática indisponível. Sua resposta está salva."));
    return;
  }
  target.append(element("h3",(attempt.independent_reasoning?"Avaliação discursiva revisada: ":"Avaliação formativa: ") + attempt.score + "/100"));
  for (const mark of attempt.marks ?? []) {
    const criterion = element("section");
    criterion.append(element("h4",mark.label + " · " + mark.score + "/" + mark.max),element("p",mark.rationale));
    if (mark.start !== null) criterion.append(element("blockquote",attempt.transcript.slice(mark.start,mark.end)));
    target.append(criterion);
  }
  if (attempt.appeal?.pending) {
    target.append(element("p","Contestação em análise."),element("p",attempt.appeal.request));
  } else {
    if (attempt.appeal?.response) target.append(element("p","Resposta da revisão: " + attempt.appeal.response));
    const label = element("label","Motivo da contestação");
    const input = element("textarea");
    input.rows = 3;
    input.maxLength = 2000;
    label.append(input);
    target.append(label,action("Contestar avaliação", () => runAttempt(attempt,"appeal",input.value)));
  }
}

async function history() {
  if(assignment)return;
  const {attempts} = await request(attemptsEndpoint + "?" + new URLSearchParams({question}));
  const list = get("attempts");
  list.replaceChildren();
  get("attempt-history").hidden = !attempts.length;
  for (const item of attempts) {
    const row = element("li");
    row.append(action(new Date(item.created_at).toLocaleString("pt-BR") + " · " + stateLabels[item.state], () => showAttempt(item.id)));
    list.append(row);
  }
}

for (const button of document.querySelectorAll("[data-symbol]")) {
  button.addEventListener("click", () => {
    const input = form.elements.text;
    input.setRangeText(button.dataset.symbol,input.selectionStart,input.selectionEnd,"end");
    input.focus();
  });
}
form.addEventListener("submit",(event) => {
  event.preventDefault();
  void guarded(async () => {
    const text = form.elements.text.value.trim();
    const file = form.elements.file.files[0];
    if (Boolean(text) === Boolean(file)) {
      status("Envie uma resposta escrita ou um arquivo por tentativa.");
      return;
    }
    let artifact = "";
    if (file) {
      if (file.size > 8_388_608) { status("O anexo excede 8 MB."); return; }
      const saved = await request("/api/v1/answer-artifacts",{method:"POST",headers:{"content-type":file.type},body:file});
      artifact = saved.id;
    }
    const {id} = assignment?await post("/api/v1/reasoning",{id:assignment,text,artifact}):await post(attemptsEndpoint,{operation:"create",question,text,artifact});
    if(assignment)form.hidden=true;
    await showAttempt(id);
    await history();
    form.reset();
  },form.querySelector("button[type=submit]"));
});
void guarded(async () => {
  if(assignment){const info=await request("/api/v1/reasoning?"+new URLSearchParams({id:assignment}));
    get("question-title").textContent=info.title;
    for(const prompt of info.prompts??[])get("prompt").append(element("p",prompt));
    if(info.attempt_id){await showAttempt(info.attempt_id);return;}
    if(!info.prompts){status("Prazo encerrado. Reserve uma nova questão na trilha.");return;}
    get("prompt").append(element("p","Prazo de envio: "+new Date(info.deadline_at).toLocaleString("pt-BR")+". Avaliação humana independente."));
    form.hidden=false;return;
  }
  if (!question) return;
  const {entry} = await request("/api/v1/materials?" + new URLSearchParams({id:question}));
  if (entry.kind !== "open_question") { status("Questão indisponível."); return; }
  get("question-title").textContent = entry.title;
  for (const block of entry.blocks.filter(({kind}) => kind === "prompt")) get("prompt").append(element("p",block.body));
  form.hidden = false;
  await history();
});
