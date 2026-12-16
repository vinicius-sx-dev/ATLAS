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
let week = weekStart(localDay());
let editing = null;
let deleted = null;
let generation = 0;
let busy = false;
let dragged = null;
const status = (message) => { get("status").textContent = message; };

function signedIn(active) {
  get("signin").hidden = active;
  get("calendar").hidden = !active;
  get("signout").hidden = !active;
  if (!active) {
    generation++;
    deleted = null;
    get("undo").hidden = true;
    get("days").replaceChildren();
    if (editor.open) editor.close();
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
    const add = button("Adicionar", () => openEditor(null, day));
    add.setAttribute("aria-label", "Adicionar anotação em " + title.textContent);
    column.append(title, add);
    for (const note of notes.filter((item) => item.day === day)) {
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
      if (!dragged || dragged.day === day) return;
      event.preventDefault();
      column.dataset.dragOver = "";
    });
    column.addEventListener("dragleave", (event) => {
      if (!column.contains(event.relatedTarget)) delete column.dataset.dragOver;
    });
    column.addEventListener("drop", (event) => {
      event.preventDefault();
      delete column.dataset.dragOver;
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
    const result = await request(noteEndpoint + "?" + new URLSearchParams({ start: iso(start), end: iso(end) }));
    if (revision === generation) render(result.notes, start);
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
    signedIn(true);
    status("");
    await load();
  } catch {
    status("Confira seu e-mail e senha, ou verifique seu cadastro.");
  }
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
