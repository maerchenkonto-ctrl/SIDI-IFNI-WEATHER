/* تتبع الزوار والتثبيتات – كيسجل غير: معرّف عشوائي، الدولة، المدينة، الجهاز */
(function(){
 var DBG=/[?&#]dbg\b/.test(location.href);
 function log(m){if(DBG)try{alert("track: "+m)}catch(e){}}
 try{
  if(!window.FB_CONFIG||FB_CONFIG.apiKey==="PASTE_HERE"){log("no config");return}
  if(location.hostname==="localhost"||location.hostname==="127.0.0.1")return;
  var L=localStorage,id=L.getItem("sidi-did"),isNew=!id;
  if(!id){id=(crypto.randomUUID?crypto.randomUUID():String(Date.now())+Math.random().toString(36).slice(2)).replace(/[^a-z0-9]/gi,"").slice(0,32);L.setItem("sidi-did",id)}
  var V="10.12.2",BASES=["https://www.gstatic.com/firebasejs/"+V+"/","https://cdn.jsdelivr.net/npm/firebase@"+V+"/"];
  function ld(f){return new Promise(function(ok,ko){
   (function t(i){
    if(i>=BASES.length)return ko(new Error("load "+f));
    var s=document.createElement("script"),done=false;
    var to=setTimeout(function(){if(!done){done=true;s.onload=s.onerror=null;t(i+1)}},9000);
    s.onload=function(){if(!done){done=true;clearTimeout(to);ok()}};
    s.onerror=function(){if(!done){done=true;clearTimeout(to);t(i+1)}};
    s.src=BASES[i]+f;document.head.appendChild(s)})(0)})}
  var standalone=(window.matchMedia&&matchMedia("(display-mode: standalone)").matches)||navigator.standalone===true;
  function geo(){
   try{var g=JSON.parse(L.getItem("sidi-geo")||"null");if(g&&Date.now()-g.t<7*864e5)return Promise.resolve(g)}catch(e){}
   var empty={country:"",city:""};
   var req=fetch("https://ipwho.is/").then(function(r){return r.json()}).then(function(j){
    var g={t:Date.now(),country:String(j.country||"").slice(0,60),city:String(j.city||"").slice(0,60)};
    if(g.country)L.setItem("sidi-geo",JSON.stringify(g));return g}).catch(function(){return empty});
   var to=new Promise(function(r){setTimeout(function(){r(empty)},4000)});
   return Promise.race([req,to]);
  }
  function send(extra){
   return ld("firebase-app-compat.js").then(function(){return ld("firebase-firestore-compat.js")}).then(geo).then(function(g){
    if(!firebase.apps.length){firebase.initializeApp(FB_CONFIG);try{firebase.firestore().settings({experimentalAutoDetectLongPolling:true,merge:true})}catch(e){}}
    var F=firebase.firestore.FieldValue,ua=navigator.userAgent,d={
     last:F.serverTimestamp(),visits:F.increment(extra&&extra.noVisit?0:1),
     country:g.country,city:g.city,standalone:!!standalone,
     ua:(/Android/i.test(ua)?"Android":/iPhone|iPad/i.test(ua)?"iOS":"Desktop")};
    if(!(extra&&extra.noVisit)){d.dv={};d.dv[new Date().toISOString().slice(0,10)]=F.increment(1)}
    if(isNew)d.first=F.serverTimestamp();
    if(standalone||(extra&&extra.installed))d.installed=true;
    return firebase.firestore().collection("devices").doc(id).set(d,{merge:true});
   }).then(function(){isNew=false;log("OK ✓")});
  }
  window.addEventListener("appinstalled",function(){send({installed:true,noVisit:true}).catch(function(e){log("install: "+(e.code||e.message))})});
  setTimeout(function(){send().catch(function(e){log("خطأ: "+(e.code||e.message))})},1500);
 }catch(e){log("exc "+e.message)}
})();
