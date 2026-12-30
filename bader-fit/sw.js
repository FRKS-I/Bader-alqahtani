/* FIIT: fresh app navigation and push delivery; no health-data interception. */
const HOME="https://frks-i.github.io/Bader-alqahtani/bader-fit/index.html";
self.addEventListener("install",()=>self.skipWaiting());
self.addEventListener("activate",event=>event.waitUntil(self.clients.claim()));
self.addEventListener("push",event=>{
  let payload={title:"FIIT",body:"لديك تحديث جديد في رحلتك اليومية.",data:{url:HOME}};
  try{
    if(event.data){
      const parsed=event.data.json();
      if(parsed&&typeof parsed==="object")payload={...payload,...parsed};
    }
  }catch{ /* never drop an incoming push without showing a notification */ }
  const safeUrl=typeof payload.data?.url==="string"&&payload.data.url.startsWith("https://frks-i.github.io/Bader-alqahtani/bader-fit/")?payload.data.url:HOME;
  event.waitUntil(self.registration.showNotification(String(payload.title||"FIIT").replace(/\u0645\u062f\u0627\u0631|MADAR/gi,"FIIT").slice(0,100),{
    body:String(payload.body||"").slice(0,240),
    icon:new URL("./fiit-192.png",self.registration.scope).href,
    badge:new URL("./fiit-192.png",self.registration.scope).href,
    tag:String(payload.tag||"formone-update").slice(0,120),
    timestamp:Number(payload.timestamp)||Date.now(),
    data:{url:safeUrl},
    renotify:false
  }));
});
self.addEventListener("notificationclick",event=>{
  event.notification.close();
  const target=typeof event.notification.data?.url==="string"?event.notification.data.url:HOME;
  event.waitUntil((async()=>{
    const windows=await self.clients.matchAll({type:"window",includeUncontrolled:true});
    for(const client of windows){
      if(client.url.startsWith("https://frks-i.github.io/Bader-alqahtani/bader-fit/")){
        await client.focus();
        client.postMessage({type:"FORMONE_PUSH_OPEN",url:target});
        return;
      }
    }
    await self.clients.openWindow(target);
  })());
});

// Revalidate only the app document; leave APIs and user records untouched.
self.addEventListener("fetch",event=>{
 const request=event.request,url=new URL(request.url),base=new URL(self.registration.scope);
 if(request.method!=="GET"||request.mode!=="navigate"||url.origin!==base.origin||
    ![base.pathname,base.pathname+"index.html"].includes(url.pathname))return;
 url.pathname=base.pathname+"index.html";
 url.searchParams.set("fiit_release","20261230-sunday4");
 event.respondWith(fetch(url.href,{cache:"no-store",credentials:"same-origin"}).then(response=>{
  return response.ok?response:fetch(request);
 }).catch(()=>fetch(request)));
});
