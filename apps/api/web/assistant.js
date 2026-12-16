const get = (id) => document.getElementById(id);
const form = get("chat");
const endpoint = "/api/v1/assistant";
const locationUrl = new URL(location.href);
let conversation = locationUrl.searchParams.get("conversa") ?? "";
function status(message) { get("chat-status").textContent = message; }
function append(role, body, links = []) {
  const item = document.createElement("li");
  const name = document.createElement("strong");
  name.textContent = role === "user" ? "Você" : "Assistente";
  const message = document.createElement("p");
  message.className = "answer-text";
  message.textContent = body;
  item.append(name,message);
  for (const link of links) {
    const anchor = document.createElement("a");
    anchor.href = link.path;
    anchor.textContent = link.title;
    item.append(anchor,document.createElement("br"));
  }
  get("messages").append(item);
}
async function request(path, fields) {
  const response = await fetch(path,fields ? {method:"POST",body:new URLSearchParams(fields)} : {});
  if (!response.ok) throw Object.assign(new Error("Falha no pedido"),{status:response.status});
  return response.json();
}
function updateUrl(id) {
  if (id) locationUrl.searchParams.set("conversa",id);
  else locationUrl.searchParams.delete("conversa");
  window.history.replaceState(null,"",locationUrl);
}
get("new-chat").addEventListener("click",() => {
  conversation = "";
  updateUrl("");
  get("messages").replaceChildren();
  form.reset();
  status("");
});
form.addEventListener("submit",async (event) => {
  event.preventDefault();
  const send = form.querySelector("button[type=submit]");
  if (send.disabled) return;
  const text = form.elements.message.value.trim();
  if (!text) return;
  send.disabled = true;
  get("new-chat").disabled = true;
  status("Consultando o Atlas…");
  try {
    const result = await request(endpoint,{conversation,message:text});
    conversation = result.conversation;
    updateUrl(conversation);
    append("user",text);
    append("assistant",result.answer,result.links);
    form.reset();
    status("");
  } catch { status("Não foi possível obter uma resposta. Revise a mensagem ou tente novamente."); }
  finally { send.disabled = false; get("new-chat").disabled = false; }
});
try {
  const result = await request(endpoint + "?" + new URLSearchParams({conversation}));
  for (const message of result.messages) append(message.role,message.body);
  form.hidden = !result.available;
  if (!result.available) status("O assistente está indisponível neste ambiente.");
} catch (error) {
  status(error.status === 401 ? "Entre no Atlas para usar o assistente." : "Não foi possível abrir a conversa.");
}
