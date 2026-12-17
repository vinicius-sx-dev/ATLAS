const el=id=>document.getElementById(id),endpoint='/api/v1/review-notices';
const node=(tag,text)=>{const n=document.createElement(tag);n.textContent=text;return n;};
async function request(body){const r=await fetch(endpoint,body?{method:'POST',body:new URLSearchParams(body)}:{});if(!r.ok)throw new Error('HTTP '+r.status);return r.json();}
function draw(s){
 el('email').checked=s.emailEnabled;el('notices').replaceChildren();
 if(!s.notices.length)el('notices').append(node('p','Nenhum aviso registrado.'));
 for(const n of s.notices){const article=node('article','');article.className='learning-module';
 article.append(node('h3','Revisão de '+new Date(n.due_at).toLocaleDateString('pt-BR')),node('p',n.status==='accepted'?'Disponível':n.status==='completed'?'Concluída':n.status==='skipped'?'Recusada':'Proposta'));
 const link=node('a','Abrir trilha');link.href='/trilha?'+new URLSearchParams({goal:n.goal_id});article.append(link);
 const calendar=node('a','Ver no calendário');calendar.href='/?'+new URLSearchParams({day:new Intl.DateTimeFormat('sv-SE').format(new Date(n.due_at))});article.append(document.createTextNode(' · '),calendar);
 if(!n.read_at){const b=node('button','Marcar como lido');b.onclick=async()=>{try{draw(await request({operation:'read',id:n.id}));}catch(e){el('status').textContent=e.message;}};article.append(b);}
 el('notices').append(article);}
}
el('preference').onsubmit=async e=>{e.preventDefault();try{draw(await request({operation:'preference',email:String(el('email').checked)}));el('status').textContent='Preferência salva.';}catch(e){el('status').textContent=e.message;}};
try{draw(await request());el('workspace').hidden=false;}catch(e){el('status').textContent='Entre no Atlas pelo calendário. '+e.message;}

let pushState=null;
async function pushRequest(body){
 const r=await fetch('/api/v1/review-push',body?{method:'POST',body:new URLSearchParams(body)}:{});if(!r.ok)throw new Error('HTTP '+r.status);return r.json();
}
async function renderPush(){
 pushState=await pushRequest();const supported='serviceWorker' in navigator&&'PushManager' in window&&'Notification' in window&&isSecureContext;
 el('push-description').textContent=pushState.enabled?(pushState.devices+' dispositivo(s) inscrito(s). Notificações não contêm seus dados de aprendizagem. ')+(!supported?'Navegador sem suporte a Web Push.':''):'Web Push não configurado nesta instalação.';
 const registration=supported?await navigator.serviceWorker.getRegistration('/'):null;
 const subscribed=registration?await registration.pushManager.getSubscription():null;
 const denied=supported&&Notification.permission==='denied';
 if(denied)el('push-description').textContent+=' Permissão de notificações bloqueada nas configurações do navegador.';
 el('push-enable').disabled=!pushState.enabled||!supported||denied;
 el('push-disable').disabled=!subscribed;
 el('push-all').disabled=pushState.devices===0;
}
function decodeKey(key){
 return Uint8Array.from(atob(key.replace(/-/g,'+').replace(/_/g,'/')+'='.repeat((4-key.length%4)%4)),c=>c.charCodeAt(0));
}
async function activePushWorker(){
 const registration=await navigator.serviceWorker.register('/review-push-sw.js',{scope:'/'});
 if(registration.active?.state==='activated')return registration;
 await new Promise((resolve,reject)=>{
  let timer,poll;
  const finish=error=>{clearTimeout(timer);clearInterval(poll);error?reject(error):resolve();};
  const check=()=>{if(registration.active?.state==='activated')finish();else if(!registration.installing&&!registration.waiting&&!registration.active)finish(new Error('Service Worker não instalado.'));};
  timer=setTimeout(()=>finish(new Error('Tempo de ativação excedido. Tente novamente.')),15000);
  poll=setInterval(check,100);check();
 });
 return registration;
}
async function pushAction(action){
 for(const id of ['push-enable','push-disable','push-all'])el(id).disabled=true;
 try{await action();await renderPush();}
 catch(e){el('push-status').textContent='Não foi possível concluir: '+e.message;await renderPush().catch(()=>{});}
}
el('push-enable').onclick=()=>pushAction(async()=>{
 if(!pushState?.enabled)throw new Error('Integração indisponível.');
 const permission=await Notification.requestPermission();if(permission!=='granted')throw new Error('Permissão não concedida.');
 const registration=await activePushWorker();
 let subscription=await registration.pushManager.getSubscription();
 if(!subscription)subscription=await registration.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:decodeKey(pushState.publicKey)});
 const json=subscription.toJSON();
 await pushRequest({operation:'subscribe',endpoint:json.endpoint,p256dh:json.keys.p256dh,auth:json.keys.auth});
 el('push-status').textContent='Inscrição salva para este navegador.';
});
el('push-disable').onclick=()=>pushAction(async()=>{
 const registration=await navigator.serviceWorker.getRegistration('/');
 const subscription=registration?await registration.pushManager.getSubscription():null;
 if(subscription){await pushRequest({operation:'unsubscribe',endpoint:subscription.endpoint});await subscription.unsubscribe();}
 el('push-status').textContent='Inscrição revogada neste navegador.';
});
el('push-all').onclick=()=>pushAction(async()=>{
 await pushRequest({operation:'revoke-all'});
 if('serviceWorker' in navigator){const r=await navigator.serviceWorker.getRegistration('/');const s=r?await r.pushManager.getSubscription():null;if(s)await s.unsubscribe();}
 el('push-status').textContent='Todos os dispositivos foram revogados.';
});
await renderPush().catch(()=>{el('push-description').textContent='Não foi possível consultar Web Push.';});
