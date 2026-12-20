const status=document.querySelector("#status");
const controls=document.querySelector("#controls");
const form=document.querySelector("#delete-account");
async function init(){
  const response=await fetch("/api/v1/session");
  if(!response.ok){status.textContent="Entre no Atlas para gerenciar seus dados.";return;}
  const account=await response.json();
  if(account.role!=="student"){status.textContent="Contas editoriais devem solicitar tratamento de dados à administração.";return;}
  status.textContent="Conta de aluno autenticada.";
  const research=await fetch("/api/v1/privacy/research");
  if(!research.ok)throw new Error("Pesquisa indisponível");
  document.querySelector("#research-opt-in").checked=(await research.json()).optedIn;
  controls.hidden=false;
}
init().catch(()=>{status.textContent="Não foi possível verificar a sessão.";});
form.addEventListener("submit",async event=>{
  event.preventDefault();
  const button=form.querySelector("button");
  button.disabled=true;
  try{
    const response=await fetch("/api/v1/privacy/delete",{method:"POST",body:new URLSearchParams(new FormData(form))});
    if(response.status===204){
      form.reset();controls.hidden=true;status.textContent="Conta excluída do banco ativo.";
    }else{status.textContent=response.status===429?"Limite temporário de tentativas. Tente mais tarde.":"Não foi possível excluir a conta. Confira sua senha e a confirmação.";}
  }catch{status.textContent="Falha de conexão. Verifique sua sessão antes de tentar novamente.";}
  finally{button.disabled=false;}
});

document.querySelector("#research").addEventListener("submit",async event=>{
 event.preventDefault();const button=event.currentTarget.querySelector("button");button.disabled=true;
 const text=document.querySelector("#research-status");
 try{
 const response=await fetch("/api/v1/privacy/research",{method:"POST",body:new URLSearchParams({optedIn:String(document.querySelector("#research-opt-in").checked)})});
 if(!response.ok)throw new Error("Falha");
 text.textContent=(await response.json()).optedIn?"Preferência registrada; autorização adicional ainda necessária.":"Participação desativada.";
 }catch{text.textContent="Não foi possível salvar. Tente novamente.";}finally{button.disabled=false;}
});
