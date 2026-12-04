// Açılış: sekmeler, demo rol, takip-link yönlendirme.
// Görünürlük kuralı: sürücü → kendi yolcularını görür (Seferlerim);
// yolcu → yalnızca sürücüyü görür; ebeveyn → yalnızca bağlı yolcunun seferlerini.
// Admin bu uygulamada YOKTUR — ayrı sitedir: src/admin-panel/ (aynı backend API).
import { DB } from "./store.js";
import { initTrip } from "./trip.js";
import { initLive, checkHash, parentList, refreshLive } from "./live.js";
import { renderDriver } from "./driver.js";
import { renderVerifyCard } from "./verify.js";

const ME = {
  yolcu: ()=>DB.users.find(u=>u.rol==="yolcu"),
  surucu: ()=>DB.users.find(u=>u.rol==="surucu" && u.durum==="aktif") || DB.users.find(u=>u.rol==="surucu"),
  ebeveyn: ()=>DB.users.find(u=>u.rol==="ebeveyn")
};
window.GZ = { me: ME.yolcu(), DB };

function paintVerify(){ document.querySelectorAll(".verifySlot").forEach(el=>renderVerifyCard(el)); }
function tab(name){
  document.querySelectorAll(".tabs button").forEach(b=>b.classList.toggle("on", b.dataset.tab===name));
  document.querySelectorAll(".tab").forEach(t=>t.classList.toggle("on", t.id==="tab-"+name));
  if(name==="takip") setTimeout(refreshLive, 60);
  if(name==="sofor") renderDriver();
  paintVerify();
}
document.querySelectorAll(".tabs button").forEach(b=>b.onclick=()=>{ tab(b.dataset.tab); if(b.dataset.tab==="takip") parentList(); });

function applyRole(){
  const r = window.GZ.me.rol;
  document.getElementById("soforTab").hidden = (r !== "surucu");
  if(r === "surucu") tab("sofor");
  else if(document.getElementById("tab-sofor").classList.contains("on")) tab("yolcu");
  parentList();
}
document.getElementById("roleSel").onchange = (e)=>{
  window.GZ.me = ME[e.target.value]();
  applyRole(); paintVerify();
};

initTrip(); initLive(); checkHash(); applyRole(); paintVerify();
