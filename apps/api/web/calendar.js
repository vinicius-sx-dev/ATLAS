const get = (id) => document.getElementById(id);
const noteForm = get("note");
const editor = get("editor");
const noteEndpoint = "/api/v1/calendar/notes";
const dayLabel = new Intl.DateTimeFormat("pt-BR", { weekday: "short", day: "numeric", month: "numeric", timeZone: "UTC" });
const shortDate = new Intl.DateTimeFormat("pt-BR", { day: "numeric", month: "short", timeZone: "UTC" });
const localDay = () => new Intl.DateTimeFormat("sv-SE").format(new Date());
const iso = (day) => day.toISOString().slice(0, 10);
const plus = (day, amount) => new Date(day.getTime() + amount * 86_400_000);
function weekStart(day) {
  const date = new Date(day + "T00:00:00Z");
  return plus(date, -((date.getUTCDay() + 6) % 7));
}
const requestedDay=new URL(location.href).searchParams.get("day");
const validDay=requestedDay&&/^\d{4}-\d{2}-\d{2}$/.test(requestedDay)&&Number.isFinite(Date.parse(requestedDay))&&new Date(requestedDay).toISOString().slice(0,10)===requestedDay;
let week = weekStart(validDay?requestedDay:localDay());
let editing = null;
let deleted = null;
let generation = 0;
let busy = false;
let dragged = null;
let draggedSession = null;
let sessions = [];
let maintenance = [];
const studyDialog = get("study-editor");
const studyForm = get("study-form");
const sessionEndpoint = "/api/v1/calendar/sessions";
const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
const timeLabel = new Intl.DateTimeFormat("pt-BR", { hour: "2-digit", minute: "2-digit" });
const stateNames = {
  FUTURE: "Futuro", TODAY_PENDING: "Hoje", COMPLETE: "Concluída", PARTIAL: "Parcial",
  MISSED: "Perdida", CANCELED: "Cancelada",
};
let sessionEditing = null;
let pendingChange = null;
let studyBusy = false;
let lastSessionChange = null;
function offerSessionUndo(result) {
  lastSessionChange = result.changes[0]?.changeId ?? null;
  get("undo-session").hidden = !lastSessionChange;
}
get("undo-session").addEventListener("click", async () => {
  if (studyBusy || !lastSessionChange) return;
  studyBusy = true;
  get("undo-session").disabled = true;
  try {
    await request(sessionEndpoint, { operation: "undo", changeId: lastSessionChange });
    lastSessionChange = null;
    get("undo-session").hidden = true;
    status("Alteração de sessão desfeita.");
    await load();
  } catch (error) { status(feedback(error)); }
  finally {
    studyBusy = false;
    get("undo-session").disabled = false;
  }
});
let activeTimer = null;
let timerQueue = Promise.resolve();

function showTimer(timer) {
  activeTimer = { ...timer, sessionId: activeTimer.sessionId };
  get("study-time").textContent = "Tempo verificado: " + Math.floor(timer.verifiedMs / 60_000) +
    " min " + Math.floor((timer.verifiedMs % 60_000) / 1000) + " s";
  get("study-timer-toggle").textContent = timer.active ? "Pausar cronômetro" : "Iniciar cronômetro";
}

function timerRequest(operation, sessionId) {
  timerQueue = timerQueue.then(async () => {
    if (!sessionId) return;
    const current = activeTimer?.sessionId === sessionId ? activeTimer : null;
    // A read-only session or a just-completed lesson has no running timer.
    // Pausing revision zero is invalid and must never emit a request.
    if (operation === "pause" && (!current?.active || current.revision < 1)) return;
    if (operation === "heartbeat" && (!current?.active || document.hidden || !studyDialog.open)) return;
    const response = await request("/api/v1/calendar/timer", { operation, sessionId, revision: current?.revision ?? 0 });
    if (activeTimer?.sessionId === sessionId) showTimer(response);
  }).catch((error) => {
    if (studyDialog.open && activeTimer?.sessionId === sessionId) {
      get("study-error").textContent = error.status === 409
        ? "Pause o cronômetro de outra sessão antes de iniciar este."
        : feedback(error);
    }
  });
  return timerQueue;
}

get("study-timer-toggle").addEventListener("click", async () => {
  if (!activeTimer) return;
  get("study-timer-toggle").disabled = true;
  try { await timerRequest(activeTimer.active ? "pause" : "start", activeTimer.sessionId); }
  finally { get("study-timer-toggle").disabled = false; }
});
setInterval(() => { void timerRequest("heartbeat", activeTimer?.sessionId); }, 10000);
document.addEventListener("visibilitychange", () => {
  if (document.hidden && activeTimer) void timerRequest("pause", activeTimer.sessionId);
});
studyDialog.addEventListener("close", () => {
  if (!activeTimer) return;
  const id = activeTimer.sessionId;
  void timerRequest("pause", id).finally(() => {
    if (!studyDialog.open && activeTimer?.sessionId === id) activeTimer = null;
  });
});

const dayDialog = get("day-editor");
let dayChange = null;

async function openDayCancellation(day, sessionsForDay) {
  const fields = new URLSearchParams({ day, timezone: timeZone, operation: "preview-day" });
  for (const session of sessionsForDay) fields.append("session", session.id + ":" + session.revision);
  dayChange = null;
  get("day-impact").textContent = "";
  get("day-error").textContent = "";
  get("day-apply").disabled = true;
  dayDialog.showModal();
  try {
    const { changes } = await request(sessionEndpoint, fields);
    if (!dayDialog.open) return;
    dayChange = fields;
    get("day-impact").textContent = "Serão canceladas: " + changes.map((item) => item.title).join(", ") +
      ". Sessões iniciadas permanecerão no calendário.";
    get("day-apply").disabled = false;
  } catch (error) { get("day-error").textContent = feedback(error); }
}

get("day-close").addEventListener("click", () => dayDialog.close());
get("day-apply").addEventListener("click", async () => {
  if (!dayChange) return;
  get("day-apply").disabled = true;
  const fields = new URLSearchParams(dayChange);
  fields.set("operation", "cancel-day");
  try {
    offerSessionUndo(await request(sessionEndpoint, fields));
    dayDialog.close();
    status("Sessões do dia canceladas.");
    await load();
  } catch (error) { get("day-error").textContent = feedback(error); }
});

function localInstant(value) {
  const date = new Date(value);
  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
}

function openStudy(session, day) {
  sessionEditing = session;
  pendingChange = null;
  get("study-title").textContent = session?.title ?? "Planejar revisão";
  get("study-name-label").hidden = Boolean(session);
  studyForm.elements.title.required = !session;
  studyForm.elements.title.value = "";
  studyForm.elements.start.value = session ? localInstant(session.start) : day + "T18:00";
  studyForm.elements.end.value = session ? localInstant(session.end) : day + "T19:00";
  get("study-impact").textContent = "";
  get("study-error").textContent = "";
  get("study-options").replaceChildren();
  get("study-activities").replaceChildren();
  get("study-timer").hidden = !session || session.state === "CANCELED" || session.state === "COMPLETE";
  if (!get("study-timer").hidden) {
    activeTimer = { sessionId: session.id, active: false, revision: 0, verifiedMs: 0 };
    showTimer(activeTimer);
    void timerRequest("get", session.id);
  }

  get("study-apply").hidden = true;
  const editable = Boolean(session && !session.done && session.state !== "CANCELED");
  const swap = get("study-swap");
  swap.replaceChildren();
  if (editable) for (const candidate of sessions.filter((item) => item.id !== session.id && !item.done && item.state !== "CANCELED")) {
    const option = document.createElement("option");
    option.value = candidate.id;
    option.textContent = candidate.title + " · " + new Date(candidate.start).toLocaleString("pt-BR");
    swap.append(option);
  }
  get("study-swap-label").hidden = !swap.options.length;
  get("study-exchange").hidden = !swap.options.length;
  get("study-cancel").hidden = !editable;
  get("study-save").hidden = Boolean(session && !editable);
  get("study-save").disabled = false;
  get("study-save").textContent = session ? "Prévia da alteração" : "Salvar";
  studyForm.elements.start.disabled = studyForm.elements.end.disabled = Boolean(session && !editable);
  studyDialog.showModal();
}

async function startNewStudy() {
  if (studyDialog.open) return;
  openStudy(null, iso(week) === iso(weekStart(localDay())) ? localDay() : iso(week));
  get("study-save").disabled = true;
  const { options } = await request("/api/v1/calendar/session-options");
  if (!studyDialog.open || sessionEditing) return;
  const groups = Map.groupBy(options, (item) => item.goal_id);
  const container = get("study-options");
  if (!groups.size) {
    container.textContent = "Seu plano ainda não tem cartões publicados para revisão.";
    return;
  }
  const goal = document.createElement("select");
  goal.name = "goalId";
  const cards = document.createElement("fieldset");
  const label = document.createElement("label");
  label.append("Objetivo", goal);
  const choose = () => {
    const legend = document.createElement("legend");
    legend.textContent = "Cartões de revisão";
    cards.replaceChildren(legend);
    for (const card of groups.get(goal.value) ?? []) {
      const line = document.createElement("label");
      line.className = "study-card-option";
      const box = document.createElement("input");
      box.type = "checkbox";
      box.name = "flashcardId";
      box.value = card.id;
      line.append(box, card.title);
      cards.append(line);
    }
  };
  for (const [id, list] of groups) {
    const option = document.createElement("option");
    option.value = id;
    option.textContent = list[0].objective;
    goal.append(option);
  }
  goal.addEventListener("change", choose);
  choose();
  container.append(label, cards);
  get("study-save").disabled = false;
}

async function showActivities(session) {
  if (session.state === "CANCELED") return;
  const result = await request("/api/v1/calendar/activities?" + new URLSearchParams({sessionId: session.id}));
  if (!studyDialog.open || sessionEditing?.id !== session.id) return;
  const container = get("study-activities");
  for (const card of result.activities) {
    if(card.kind==="assessment"){
      const entry=document.createElement("article"),title=document.createElement("h3"),link=document.createElement("a");
      title.textContent=(card.complete?"✓ ":"")+card.prompt;
      const q=new URLSearchParams({goal:card.goal_id,plannedSession:card.id,kind:card.assessment_kind});
      if(card.skill_id)q.set("skill",card.skill_id);if(card.maintenance_id)q.set("task",card.maintenance_id);
      link.href="/trilha?"+q;link.textContent=card.complete?"Consultar trilha":"Abrir avaliação";
      entry.append(title,link);container.append(entry);continue;
    }
    if(card.kind==="lesson"){
      const entry=document.createElement("article"),title=document.createElement("h3"),link=document.createElement("a");
      title.textContent=(card.complete?"✓ ":"")+card.prompt;link.textContent="Abrir lição";link.href="/materiais?"+new URLSearchParams({id:card.id});entry.append(title,link);
      if(!card.complete)entry.append(button("Registrar leitura realizada",async()=>{
        if(studyBusy)return;studyBusy=true;
        try{await request("/api/v1/calendar/lesson",{session:session.id,entry:card.id,revision:card.revision});
          session.done++;entry.replaceChildren(title,link);title.textContent="✓ "+card.prompt;
          if(session.done>=session.total&&activeTimer?.sessionId===session.id){void timerRequest("pause",session.id);get("study-timer").hidden=true;}
          get("study-save").hidden=get("study-cancel").hidden=get("study-exchange").hidden=get("study-swap-label").hidden=get("study-apply").hidden=true;
          await load();
        }catch(error){get("study-error").textContent=feedback(error);}finally{studyBusy=false;}
      }));
      container.append(entry);continue;
    }
    const entry = document.createElement("details");
    const title = document.createElement("summary");
    title.textContent = card.complete ? "✓ " + card.prompt : card.prompt;
    const answer = document.createElement("p");
    answer.textContent = card.answer;
    entry.append(title, answer);
    if (!card.complete) {
      const ratings = document.createElement("div");
      ratings.className = "toolbar";
      const requestId = crypto.randomUUID();
      for (const [rating, label] of [["again", "Repetir"], ["hard", "Difícil"], ["good", "Bom"], ["easy", "Fácil"]]) {
        ratings.append(button(label, async () => {
          if (studyBusy) return;
          studyBusy = true;
          for (const control of ratings.querySelectorAll("button")) control.disabled = true;
          try {
            await request("/api/v1/flashcard-review", {sessionId: session.id, flashcardId: card.id, rating, requestId});
            title.textContent = "✓ " + card.prompt;
            ratings.remove();
            session.done++;
            if (session.done >= session.total && activeTimer?.sessionId === session.id) {
              void timerRequest("pause", session.id);
              get("study-timer").hidden = true;
            }
            get("study-save").hidden = get("study-cancel").hidden = get("study-exchange").hidden =
              get("study-swap-label").hidden = get("study-apply").hidden = true;
            pendingChange = null;
            get("study-impact").textContent = "";
            await load();
          } catch (error) {
            get("study-error").textContent = feedback(error);
            for (const control of ratings.querySelectorAll("button")) control.disabled = false;
          } finally { studyBusy = false; }
        }));
      }
      entry.append(ratings);
    }
    container.append(entry);
  }
}

async function previewStudy(change) {
  pendingChange = null;
  get("study-apply").hidden = true;
  get("study-impact").textContent = "";
  const { changes } = await request(sessionEndpoint, { ...change, operation: "preview" });
  if (!studyDialog.open || sessionEditing?.id !== change.id) return;
  pendingChange = change;
  get("study-impact").textContent = changes.map((item) => {
    if (item.cancel) return item.title + " será cancelada. As atividades permanecerão no histórico.";
    return item.title + " passará para " + new Date(item.start).toLocaleString("pt-BR") + ".";
  }).join(" ");
  get("study-apply").hidden = false;
}

function studyAction(action) {
  return async () => {
    if (studyBusy) return;
    studyBusy = true;
    get("study-error").textContent = "";
    try { await action(); }
    catch (error) {
      get("study-error").textContent = error.status === 409
        ? "O horário está ocupado ou a sessão mudou. Feche e atualize a semana."
        : feedback(error);
    } finally { studyBusy = false; }
  };
}

get("new-session").addEventListener("click", studyAction(startNewStudy));
get("study-close").addEventListener("click", () => studyDialog.close());
studyDialog.addEventListener("cancel", (event) => { if (studyBusy) event.preventDefault(); });
studyForm.addEventListener("input", () => {
  pendingChange = null;
  get("study-apply").hidden = true;
  get("study-impact").textContent = "";
});
studyForm.addEventListener("submit", (event) => {
  event.preventDefault();
  void studyAction(async () => {
    const fields = new URLSearchParams(new FormData(studyForm));
    for (const field of ["start", "end"]) fields.set(field, new Date(fields.get(field)).toISOString());
    if (sessionEditing) {
      await previewStudy({kind: "move", id: sessionEditing.id, revision: sessionEditing.revision, start: fields.get("start"), end: fields.get("end")});
    } else {
      fields.set("operation", "create");
      await request(sessionEndpoint, fields);
      week = weekStart(studyForm.elements.start.value.slice(0, 10));
      studyDialog.close();
      status("Sessão agendada.");
      await load();
    }
  })();
});
get("study-exchange").addEventListener("click", studyAction(async () => {
  const other = sessions.find((session) => session.id === get("study-swap").value);
  if (!other) return;
  await previewStudy({kind: "swap", id: sessionEditing.id, revision: sessionEditing.revision, otherId: other.id, otherRevision: other.revision});
}));
get("study-cancel").addEventListener("click", studyAction(async () => {
  await previewStudy({kind: "cancel", id: sessionEditing.id, revision: sessionEditing.revision});
}));
get("study-apply").addEventListener("click", studyAction(async () => {
  if (!pendingChange) return;
  offerSessionUndo(await request(sessionEndpoint, {...pendingChange, operation: "apply"}));
  studyDialog.close();
  status("Calendário atualizado.");
  await load();
}));
const status = (message) => { get("status").textContent = message; };

function signedIn(active) {
  get("signin").hidden = active;
  get("calendar").hidden = !active;
  get("account-tools").hidden = !active;
  get("app-nav").hidden = !active;
  if(active){
    void request("/api/v1/student-profile").then(({points})=>{
      get("calendar-points-total").textContent=points.total.toLocaleString("pt-BR");
      get("calendar-points").hidden=get("calendar").hidden;
    }).catch(()=>{});
    void request("/api/v1/goals").then(({goals})=>{
      get("first-goal").hidden=get("calendar").hidden||goals.length>0;
    }).catch(()=>{});
  }else{
    get("calendar-points").hidden=true;
    get("first-goal").hidden=true;
  }
  if (!active) {
    generation++;
    deleted = null;
    get("undo").hidden = true;
    lastSessionChange = null;
    get("undo-session").hidden = true;
    get("days").replaceChildren();
    if (editor.open) editor.close();
    if (studyDialog.open) studyDialog.close();
    if (dayDialog.open) dayDialog.close();
  }
}

async function request(url, fields) {
  const response = await fetch(url, fields ? { method: "POST", body: new URLSearchParams(fields) } : {});
  if (!response.ok) throw Object.assign(new Error("request failed"), { status: response.status });
  return response.status === 204 ? null : response.json();
}

function feedback(error) {
  if (error.status === 401) {
    signedIn(false);
    return "Sua sessão expirou. Entre novamente.";
  }
  return error.status === 409 ? "A anotação mudou em outra sessão. Atualize e tente novamente." : "Não foi possível concluir. Tente novamente.";
}

function openEditor(note, day) {
  editing = note;
  get("editor-title").textContent = note ? "Editar anotação" : "Nova anotação";
  get("editor-error").textContent = "";
  get("remove").hidden = !note;
  noteForm.elements.day.value = day;
  noteForm.elements.body.value = note?.body ?? "";
  noteForm.elements.color.value = note?.color ?? "sand";
  editor.showModal();
  noteForm.elements.body.focus();
}

function button(label, action) {
  const element = document.createElement("button");
  element.type = "button";
  element.textContent = label;
  element.addEventListener("click", action);
  return element;
}

async function mutate(payload, success) {
  if (busy) return;
  busy = true;
  const controls = noteForm.querySelectorAll("button");
  for (const control of controls) control.disabled = true;
  try {
    const result = await request(noteEndpoint, payload);
    success(result);
    if (editor.open) editor.close();
    await load();
  } catch (error) {
    const message = feedback(error);
    if (editor.open) get("editor-error").textContent = message;
    else status(message);
    if (error.status === 409) await load();
  } finally {
    busy = false;
    for (const control of controls) control.disabled = false;
  }
}

function render(notes, start) {
  const container = get("days");
  container.replaceChildren();
  for (let offset = 0; offset < 7; offset++) {
    const date = plus(start, offset);
    const day = iso(date);
    const column = document.createElement("section");
    column.className = "day";
    column.dataset.day = day;
    if (day === localDay()) column.setAttribute("aria-current", "date");
    const title = document.createElement("h3");
    title.textContent = dayLabel.format(date);
    const dayHeading=document.createElement("div");
    dayHeading.className="day-heading";
    const add = button("+", () => openEditor(null, day));
    add.className="add-note";
    add.setAttribute("aria-label", "Adicionar anotação em " + title.textContent);
    dayHeading.append(title,add);
    column.append(dayHeading);
    const daySessions = sessions.filter((session) => session.day === day);
    const dayNotes=notes.filter(note=>note.day===day);
    const dueReviews=maintenance.filter(review=>review.day===day);
    for(const review of dueReviews){
      const anchor=document.createElement("a");anchor.className="review-deadline";
      anchor.href="/trilha?"+new URLSearchParams({goal:review.goal_id})+"#review-"+review.id;
      anchor.textContent="Revisão opcional · "+review.label;
      column.append(anchor);
    }
    const cancellable = daySessions.filter((session) => !session.done && session.state !== "CANCELED");
    if (cancellable.length) {
      const cancelDay=button("Cancelar dia", () => void openDayCancellation(day,cancellable));
      cancelDay.className="cancel-day";
      column.append(cancelDay);
    }
    if (!daySessions.length && !dueReviews.length && !dayNotes.length) {
      const rest = document.createElement("p");
      rest.className = "day-rest";
      rest.textContent = "Descanso";
      column.append(rest);
    }
    for (const session of daySessions) {
      const label = timeLabel.format(new Date(session.start)) + " " + session.title + " · " +
        stateNames[session.state] + " " + session.done + "/" + session.total +
        " (" + (session.total ? Math.floor(100 * session.done / session.total) : 0) + "%)" +
        (session.late && session.state !== "MISSED" ? " · atrasada" : "");
      const item = button(label, () => {
        openStudy(session, day);
        void studyAction(() => showActivities(session))();
      });
      item.className = "study-session";
      item.dataset.state = session.state;
      item.draggable = !session.done && session.state !== "CANCELED";
      item.addEventListener("dragstart", (event) => {
        draggedSession = session;
        event.dataTransfer.setData("text/plain", session.id);
        event.dataTransfer.effectAllowed = "move";
      });
      item.addEventListener("dragend", () => { draggedSession = null; });
      column.append(item);
    }
    for (const note of dayNotes) {
      const item = button(note.body, () => openEditor(note, day));
      item.className = "note";
      item.dataset.color = note.color;
      item.draggable = true;
      item.addEventListener("dragstart", (event) => {
        dragged = note;
        event.dataTransfer.setData("text/plain", note.id);
        event.dataTransfer.effectAllowed = "move";
      });
      item.addEventListener("dragend", () => { dragged = null; });
      column.append(item);
    }
    column.addEventListener("dragover", (event) => {
      const source = dragged ?? draggedSession;
      if (!source || source.day === day) return;
      event.preventDefault();
      column.dataset.dragOver = "";
    });
    column.addEventListener("dragleave", (event) => {
      if (!column.contains(event.relatedTarget)) delete column.dataset.dragOver;
    });
    column.addEventListener("drop", (event) => {
      event.preventDefault();
      delete column.dataset.dragOver;
      if (draggedSession && draggedSession.day !== day) {
        const session = draggedSession;
        const start = new Date(day + "T" + localInstant(session.start).slice(11));
        const end = new Date(start.getTime() + Date.parse(session.end) - Date.parse(session.start));
        openStudy(session, day);
        studyForm.elements.start.value = localInstant(start);
        studyForm.elements.end.value = localInstant(end);
        void studyAction(() => previewStudy({
          kind: "move", id: session.id, revision: session.revision, start: start.toISOString(), end: end.toISOString(),
        }))();
      }
      if (dragged && dragged.day !== day) {
        void mutate({ ...dragged, day, operation: "replace" }, () => status("Anotação movida."));
      }
    });
    container.append(column);
  }
}

async function load() {
  const revision = ++generation;
  const start = week;
  const end = plus(start, 6);
  get("week").textContent = shortDate.formatRange(start, end);
  get("days").setAttribute("aria-busy", "true");
  get("days").inert = true;
  try {
    const range = { start: iso(start), end: iso(end) };
    const [result, scheduled] = await Promise.all([
      request(noteEndpoint + "?" + new URLSearchParams(range)),
      request(sessionEndpoint + "?" + new URLSearchParams({ ...range, timezone: timeZone })),
    ]);
    if (revision === generation) {
      sessions = scheduled.sessions;
      maintenance = scheduled.maintenance;
      render(result.notes, start);
    }
  } catch (error) {
    if (revision === generation) {
      get("days").replaceChildren();
      status(feedback(error));
    }
  } finally {
    if (revision === generation) {
      get("days").inert = false;
      get("days").setAttribute("aria-busy", "false");
    }
  }
}

get("login").addEventListener("submit", async (event) => {
  event.preventDefault();
  try {
    await request("/api/v1/login", new FormData(event.currentTarget));
    event.target.reset();
    const next=new URLSearchParams(location.search).get("next");
    if(next&&/^\/(?![\/\\])/.test(next)&&new URL(next,location.href).origin===location.origin){
      location.assign(next);
      return;
    }
    signedIn(true);
    get("auth-status").textContent="";
    status("");
    await load();
  } catch {
    get("auth-status").textContent="Confira seu e-mail, senha e a confirmação do cadastro.";
  }
});
const authStatus=message=>{get("auth-status").textContent=message;};
for(const name of ["register","recovery"]){
  const panel=get(name),toggle=get(name+"-toggle");
  toggle.setAttribute("aria-controls",name);
  toggle.setAttribute("aria-expanded","false");
  toggle.addEventListener("click",()=>{
    const open=panel.hidden;
    for(const item of ["register","recovery"]){
      get(item).hidden=!open||item!==name;
      get(item+"-toggle").setAttribute("aria-expanded",String(!get(item).hidden));
    }
    if(open)panel.elements.email.focus();
    authStatus("");
  });
}
async function accountMail(form,path,message){
  const fields=new FormData(form);
  try{
    await request(path,fields);
    authStatus(message);
  }catch(error){
    authStatus(error.status===429?"Aguarde antes de solicitar outro e-mail.":"Confira os dados e tente novamente.");
  }
}
get("register").addEventListener("submit",event=>{
  event.preventDefault();
  void accountMail(event.currentTarget,"/api/v1/register","Se o cadastro estiver disponível, enviaremos um e-mail de confirmação.");
});
get("recovery").addEventListener("submit",event=>{
  event.preventDefault();
  void accountMail(event.currentTarget,"/api/v1/request-password-reset","Se a conta existir, enviaremos o link de recuperação.");
});
get("resend-email").addEventListener("click",()=>{
  const form=get("recovery");
  if(form.reportValidity())void accountMail(form,"/api/v1/resend-verification","Se o cadastro estiver pendente, enviaremos outra confirmação.");
});
get("signout").addEventListener("click", async () => {
  try {
    await request("/api/v1/logout", {});
    signedIn(false);
    status("");
  } catch (error) { status(feedback(error)); }
});
get("previous").addEventListener("click", () => { week = plus(week, -7); void load(); });
get("next").addEventListener("click", () => { week = plus(week, 7); void load(); });
get("today").addEventListener("click", () => { week = weekStart(localDay()); void load(); });
get("cancel").addEventListener("click", () => editor.close());
editor.addEventListener("cancel", (event) => { if (busy) event.preventDefault(); });
noteForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const fields = Object.fromEntries(new FormData(noteForm));
  const operation = editing ? { id: editing.id, revision: editing.revision, operation: "replace" } : { operation: "create" };
  void mutate({ ...fields, ...operation }, () => {
    week = weekStart(fields.day);
    status("Anotação salva.");
  });
});
get("remove").addEventListener("click", () => {
  const id = editing.id;
  void mutate({ id, revision: editing.revision, operation: "remove" }, (result) => {
    deleted = { id, revision: result.revision };
    get("undo").hidden = false;
    status("Anotação excluída.");
  });
});
get("undo").addEventListener("click", () => {
  if (!deleted) return;
  void mutate({ ...deleted, operation: "restore" }, () => {
    deleted = null;
    get("undo").hidden = true;
    status("Anotação restaurada.");
  });
});
try {
  await request("/api/v1/session");
  signedIn(true);
  await load();
} catch (error) {
  signedIn(false);
  if (error.status !== 401) status(feedback(error));
}
