self.addEventListener('install',event=>event.waitUntil(self.skipWaiting()));
self.addEventListener('activate',event=>event.waitUntil(self.clients.claim()));
self.addEventListener('push',event=>{
 let data;try{data=event.data.json();}catch{return;}
 if(data.kind!=='review'||typeof data.notice!=='string'||!(/^[a-f0-9-]{36}$/).test(data.notice))return;
 event.waitUntil(self.registration.showNotification('Revisão opcional disponível no Atlas',{
  body:'Abra o Atlas para consultar seus avisos.',tag:'atlas-review-'+data.notice,data:{path:'/avisos'}
 }));
});
self.addEventListener('notificationclick',event=>{
 event.notification.close();
 event.waitUntil((async()=>{
  const url=new URL('/avisos',self.location.origin).href;
  const windows=await self.clients.matchAll({type:'window',includeUncontrolled:true});
  const existing=windows.find(w=>w.url===url);
  if(existing)await existing.focus();else await self.clients.openWindow(url);
 })());
});
