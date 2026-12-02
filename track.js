/* تتبع الزوار والتثبيتات – كيسجل غير: معرّف عشوائي، الدولة، المدينة، الجهاز */
(function(){
 try{
  if(!window.FB_CONFIG||FB_CONFIG.apiKey==="PASTE_HERE")return;
  if(location.hostname==="localhost"||location.hostname==="127.0.0.1")return;
  var L=localStorage,id=L.getItem("sidi-did"),isNew=!id;
  if(!id){id=(crypto.randomUUID?crypto.randomUUID():String(Date.now())+Math.random().toString(36).slice(2)).replace(/[^a-z0-9]/gi,"").slice(0,32);L.setItem("sidi-did",id)}
  var V="10.12.2",B="https://www.gstatic.com/firebasejs/"+V+"/";
  function ld(s){return new Promise(function(ok,ko){var e=document.createElement("script");e.src=B+s;e.onload=ok;e.onerror=ko;document.head.appendChild(e)})}
  var standalone=(window.matchMedia&&matchMedia("(display-mode: standalone)").matches)||navigator.standalone===true;
  function geo(){
   try{var g=JSON.parse(L.getItem("sidi-geo")||"null");if(g&&Date.now()-g.t<7*864e5)return Promise.resolve(g)}catch(e){}
   return fetch("https://ipwho.is/").then(function(r){return r.json()}).then(function(j){
    var g={t:Date.now(),country:String(j.country||"").slice(0,60),city:String(j.city||"").slice(0,60)};
    L.setItem("sidi-geo",JSON.stringify(g));return g}).catch(function(){return {country:"",city:""}});
  }
  function send(extra){
   return Promise.all([ld("firebase-app-compat.js")]).then(function(){return ld("firebase-firestore-compat.js")}).then(geo).then(function(g){
    if(!firebase.apps.length)firebase.initializeApp(FB_CONFIG);
    var F=firebase.firestore.FieldValue,d={
     last:F.serverTimestamp(),visits:F.increment(extra&&extra.noVisit?0:1),
     country:g.country,city:g.city,standalone:!!standalone,
     ua:(/Android/i.test(navigator.userAgent)?"Android":/iPhone|iPad/i.test(navigator.userAgent)?"iOS":"Desktop")};
    if(isNew)d.first=F.serverTimestamp();
    if(standalone||(extra&&extra.installed))d.installed=true;
    return firebase.firestore().collection("devices").doc(id).set(d,{merge:true});
   });
  }
  window.addEventListener("appinstalled",function(){isNew=false;send({installed:true,noVisit:true}).catch(function(){})});
  if(navigator.onLine!==false)setTimeout(function(){send().catch(function(){})},1500);
 }catch(e){}
})();
