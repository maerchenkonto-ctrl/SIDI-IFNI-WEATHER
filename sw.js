/* SIDI IFNI Outdoor – Service Worker v110
   - الصفحة: من الكاش فورا والتحديث فالخلفية
   - assets/: كاش أولا (الأسماء ثابتة) + دعم Range للفيديو (iOS/Safari)
   - Leaflet والخطوط: stale-while-revalidate باش يخدمو حتى بلا إنترنت */
const C="sidi-ifni-v110",X="sidi-ext-v1";
const CORE=["./","manifest.json","version.json","icons/icon-192.png","icons/icon-512.png"];
const HOME=["assets/i_pray_emblem.webp","assets/v_pray_emblem.mp4","assets/i_store.webp","assets/v_store.mp4", "assets/i_a68b670720.webp", "assets/i_c485e594ac.webp", "assets/i_logo3.webp","assets/v_logo3.mp4", "assets/i_f8324fbb7f.webp", "assets/i_fbd3d45cc0.webp", "assets/i_7b0fff0782.webp", "assets/v_1e989e2777.mp4", "assets/v_61466eae5c.mp4", "assets/v_619f0eb20d.mp4", "assets/v_92b5777c96.mp4", "assets/Fajer.mp3", "assets/Adan.mp3", "assets/i_wgbg.webp","assets/i_wgbg2.webp","assets/i_wgbg3.webp","assets/i_hero_white.webp","assets/i_hero_takomba.webp","assets/i_compass.png","assets/info_fish.png","assets/info_wind.png","assets/tides.json","assets/south_tides.json","assets/mirleft_tides.json","assets/tides-agadir.json","assets/tides_tan-tan.json","assets/tides_tanger.json","assets/tides_rabat.json","assets/tides_casa.json","assets/places.json","assets/t_fish.webp","assets/t_tide.webp","assets/t_wave.webp","assets/t_wind.webp","assets/t_fog.webp","assets/t_temp.webp","assets/flag_splash.mp4","assets/flag_poster.webp","assets/i_0dc9a817ab.webp","assets/i_8e3943c26c.webp","assets/i_cc6e4783f5.webp","assets/quotes/q1.webp","assets/quotes/q2.webp","assets/quotes/q3.webp","assets/quotes/q4.webp","assets/quotes/q5.webp","assets/quotes/q6.webp","assets/quotes/q7.webp","assets/quotes/q8.webp","assets/quotes/q9.webp","assets/quotes/q10.webp","assets/quotes/q11.webp","assets/quotes/q12.webp","assets/ban_bomersal.webp","assets/ban_lakrima.webp","assets/ban_sidi_warzek.webp","assets/ban_arksis.webp","assets/ban_chaab.webp","assets/ban_takhtira.webp","assets/ban_aska.webp","assets/ban_takomba.webp","assets/ban_lamhroud.webp","assets/ban_krizima.webp","assets/ban_mirleft.webp"];
const EXT=/^https:\/\/(cdnjs\.cloudflare\.com|fonts\.googleapis\.com|fonts\.gstatic\.com)\//;
const sig=r=>r.headers.get("etag")||r.headers.get("last-modified")||r.headers.get("content-length")||"";
const busy=new Set();

self.addEventListener("install",e=>{e.waitUntil((async()=>{
 const c=await caches.open(C);
 await c.add(new Request("index.html",{cache:"reload"}));            /* ضروري */
 await Promise.allSettled(CORE.concat(HOME).map(u=>c.add(u)));       /* الباقي ما كيوقفش التثبيت */
 await self.skipWaiting()})())});

self.addEventListener("activate",e=>{e.waitUntil((async()=>{
 const ks=await caches.keys(),old=ks.filter(k=>k!==C&&k!==X);
 await Promise.all(old.map(k=>caches.delete(k)));
 await self.clients.claim();
 if(old.length){const cl=await self.clients.matchAll();cl.forEach(x=>x.postMessage("sidi-updated"))}})())});

/* فحص يدوي: الصفحة كتطلب منا نتأكدو واش كاين index.html جديد */
async function chk(){
 try{
  const c=await caches.open(C),cached=await c.match("index.html");
  const res=await fetch("index.html",{cache:"no-cache"});
  if(res&&res.ok){
   const old=cached?sig(cached):"";
   await Promise.all([c.put("index.html",res.clone()),c.put(self.registration.scope,res.clone())]);
   if(cached&&old&&old!==sig(res)){const cl=await self.clients.matchAll();cl.forEach(x=>x.postMessage("sidi-updated"))}
  }
 }catch(_){}
}
self.addEventListener("message",e=>{if(e.data==="sidi-check")e.waitUntil(chk())});

async function nav(e){
 const r=e.request,c=await caches.open(C);
 const cached=(await c.match(r,{ignoreSearch:true}))||(await c.match("index.html"));
 const net=fetch(r).then(async res=>{
  if(res&&res.ok){
   await Promise.all([c.put(r,res.clone()),c.put("index.html",res.clone())]);
   if(cached&&sig(cached)&&sig(cached)!==sig(res)){const cl=await self.clients.matchAll();cl.forEach(x=>x.postMessage("sidi-updated"))}
  }
  return res}).catch(()=>null);
 if(cached){e.waitUntil(net);return cached}
 return (await net)||new Response("offline",{status:503,headers:{"Content-Type":"text/plain;charset=utf-8"}});
}

async function slice(res,h){
 const m=/^bytes=(\d*)-(\d*)$/.exec(h||"");if(!m||(m[1]===""&&m[2]===""))return res;
 const b=await res.blob(),n=b.size;let s=m[1]===""?NaN:+m[1],t=m[2]===""?NaN:+m[2];
 if(isNaN(s)){s=Math.max(0,n-t);t=n-1}else if(isNaN(t)||t>=n)t=n-1;
 if(s>t||s>=n)return new Response(null,{status:416,headers:{"Content-Range":"bytes */"+n}});
 return new Response(b.slice(s,t+1),{status:206,statusText:"Partial Content",headers:{
  "Content-Type":res.headers.get("Content-Type")||"video/mp4","Content-Length":String(t-s+1),"Content-Range":"bytes "+s+"-"+t+"/"+n,"Accept-Ranges":"bytes"}});
}

async function asset(e){
 const r=e.request,u=r.url.split("#")[0].split("?")[0],c=await caches.open(C);
 const hit=await c.match(u);
 if(hit)return r.headers.has("range")?slice(hit,r.headers.get("range")):hit;
 try{
  const res=await fetch(r);
  if(res.status===200)e.waitUntil(c.put(u,res.clone()));
  else if(res.status===206&&!busy.has(u)){busy.add(u);e.waitUntil(c.add(u).catch(()=>{}).then(()=>busy.delete(u)))}  /* الفيديو: نخزنو نسخة كاملة مرة وحدة */
  return res;
 }catch(_){return Response.error()}
}

async function ext(e){
 const r=e.request,c=await caches.open(X),hit=await c.match(r);
 const net=fetch(r).then(res=>{if(res&&(res.ok||res.type==="opaque"))c.put(r,res.clone());return res}).catch(()=>null);
 if(hit){e.waitUntil(net);return hit}
 return (await net)||Response.error();
}

async function netFirst(e){
 const r=e.request;
 try{const res=await fetch(r);if(res&&res.status===200){const c=await caches.open(C);e.waitUntil(c.put(r,res.clone()))}return res}
 catch(_){return (await caches.match(r))||Response.error()}
}

self.addEventListener("fetch",e=>{
 const r=e.request;if(r.method!=="GET")return;
 const u=new URL(r.url);
 if(u.origin!==location.origin){if(EXT.test(r.url))e.respondWith(ext(e));return}
 if(/\/Store(\/|$)/.test(u.pathname))return;   /* المتجر (مجلد Store) ديما من النت، ما كيدخلش فكاش الطقس ولا كيبدل index.html */
 if(u.pathname.endsWith("/settings.js"))return e.respondWith(fetch(new Request(r,{cache:"no-store"})).then(res=>{if(res&&res.status===200){const cl=res.clone();caches.open(C).then(c=>c.put(r,cl))}return res}).catch(async()=>(await caches.match(r))||new Response("window.SIDI_SETTINGS={};",{headers:{"Content-Type":"text/javascript"}})));   /* الإعدادات ديما من النت */
 if(u.pathname.endsWith("/admin.html"))return;   /* الأدمن ديما من النت، ماشي من كاش الصفحة الرئيسية */
 if(r.mode==="navigate")return e.respondWith(nav(e));
 if(/\/assets\/[^\/]*tides[^\/]*\.json$/.test(decodeURIComponent(u.pathname))||u.pathname.endsWith("/assets/places.json"))return e.respondWith(netFirst(e));
 if(u.pathname.indexOf("/assets/")>-1)return e.respondWith(asset(e));
 e.respondWith(netFirst(e));
});
