const signout=document.getElementById("signout");
if(signout&&location.pathname!=="/"){
  signout.addEventListener("click",async()=>{
    const response=await fetch("/api/v1/logout",{method:"POST",body:new URLSearchParams()});
    if(response.ok||response.status===401)location.assign("/");
  });
}
const more=document.querySelector(".atlas-more");
if(more?.querySelector('[aria-current="page"]'))more.querySelector("summary").classList.add("current-area");
document.addEventListener("keydown",event=>{
  if(event.key==="Escape"&&more?.open){
    more.open=false;
    more.querySelector("summary").focus();
  }
});
document.addEventListener("pointerdown",event=>{
  if(more?.open&&!more.contains(event.target))more.open=false;
});
