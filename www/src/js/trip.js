// Yolcu tarafı: 81 il + 973 ilçe otomatik tamamlama, filtreli arama, detay, profil, rezervasyon.
import { DB, persist, audit, nextId, fotoOf, selfieRozet } from "./store.js";
import { planRoute, fmtSure, fmtSaat, fmtTarih } from "./geo.js";

let ILLER = [];
try{
  const r = await fetch("src/data/iller.json");
  ILLER = await r.json();
}catch{ ILLER = []; }

function ilceList(il){
  const o = ILLER.find(x=>x.il.toLocaleLowerCase("tr")===String(il||"").toLocaleLowerCase("tr"));
  return o ? o.ilceler : [];
}
// "İstanbul - Kadıköy" metnini {il, ilce} olarak çöz
export function parseYer(txt){
  const t = String(txt||"").trim();
  if(!t) return null;
  const parts = t.split(/[-–—>/|]/).map(s=>s.trim()).filter(Boolean);
  let il = null, ilce = "";
  for(const p of parts){
    const f = ILLER.find(x=>x.il.toLocaleLowerCase("tr")===p.toLocaleLowerCase("tr"));
    if(f){ il = f.il; continue; }
    // ilçe adı her yerde aranır
    const hit = ILLER.find(x=>x.ilceler.some(c=>c.toLocaleLowerCase("tr")===p.toLocaleLowerCase("tr")));
    if(hit){ il = il || hit.il; ilce = p; }
  }
  if(!il && parts.length){
    const f = ILLER.find(x=>x.il.toLocaleLowerCase("tr").startsWith(parts[0].toLocaleLowerCase("tr")));
    if(f) il = f.il;
  }
  return il ? {il, ilce} : null;
}

function sugHTML(q){
  q = q.toLocaleLowerCase("tr").trim();
  if(q.length < 1) return "";
  const out = [];
  for(const o of ILLER){
    if(o.il.toLocaleLowerCase("tr").includes(q) && out.length < 4)
      out.push(`<div data-v="${o.il}"><b>${o.il}</b> <small>tümü (${o.ilceler.length} ilçe)</small></div>`);
    if(out.length >= 12) break;
  }
  if(out.length < 12){
    outer: for(const o of ILLER){
      for(const c of o.ilceler){
        if(c.toLocaleLowerCase("tr").includes(q)){
          out.push(`<div data-v="${o.il} - ${c}">${o.il} <b>— ${c}</b></div>`);
          if(out.length >= 12) break outer;
        }
      }
    }
  }
  return out.join("") || `<div><small>Sonuç yok — "İl" veya "İl — İlçe" yaz</small></div>`;
}
function wireSug(inpId, sugId){
  const inp = document.getElementById(inpId), sug = document.getElementById(sugId);
  const draw = ()=>{ sug.innerHTML = sugHTML(inp.value); };
  inp.addEventListener("input", draw);
  inp.addEventListener("focus", draw);
  sug.addEventListener("mousedown", (e)=>{
    const d = e.target.closest("div[data-v]");
    if(d){ inp.value = d.dataset.v; sug.innerHTML = ""; }
  });
  document.addEventListener("click", (e)=>{ if(!e.target.closest("#"+sugId) && e.target!==inp) sug.innerHTML = ""; });
}

function driverOf(t){ return DB.users.find(u=>u.id===t.surucu); }
function vehicleOf(t){ return DB.vehicles.find(v=>v.id===t.arac); }
function stars(p){ const f = Math.round(p); return "★".repeat(f)+"☆".repeat(5-f); }

function matchTrip(t, q){
  if(t.durum === "bitmis") return false;
  if(q.from && !(eqYer(t.from, q.from))) {
    // kalkış eşleşmiyorsa: ara duraklardan biniş de kabul edilir
    if(!t.stops.some(s=>eqYer(s, q.from))) return false;
  }
  if(q.to && !(eqYer(t.to, q.to))) {
    if(!t.stops.some(s=>eqYer(s, q.to))) return false;
  }
  if(q.date){ const d = new Date(t.kalkis); const w = new Date(q.date);
    if(d.toDateString() !== w.toDateString()) return false; }
  if((t.koltuk - t.dolu) < (q.seat||1)) return false;
  const dr = driverOf(t);
  if((q.minRate||0) > 0 && (dr?.puan||0) < q.minRate) return false;
  if(q.woman && !t.kadinOncelikli) return false;
  if(q.pet && !t.evcil) return false;
  if(q.nosmoke && t.sigara) return false;
  if((q.bag||0) > 0 && (t.bagaj||0) < q.bag) return false;
  return true;
}
function eqYer(a, b){
  if(!a || !b) return false;
  const eq = (x,y)=>String(x||"").toLocaleLowerCase("tr")===String(y||"").toLocaleLowerCase("tr");
  if(!eq(a.il, b.il)) return false;
  if(b.ilce && !eq(a.ilce, b.ilce)) return false;
  return true;
}

async function renderList(found){
  const el = document.getElementById("tripList");
  if(!found.length){ el.innerHTML = `<div class="card">Sonuç yok. Filtreleri gevşetmeyi dene.</div>`; return; }
  el.innerHTML = "";
  for(const t of found){
    const dr = driverOf(t), v = vehicleOf(t);
    const r = await planRoute(t.stops);
    const bos = t.koltuk - t.dolu;
    const d = document.createElement("div");
    d.className = "trip";
    d.innerHTML = `<div class="route">${t.from.il}${t.from.ilce?" — "+t.from.ilce:""} → ${t.to.il}${t.to.ilce?" — "+t.to.ilce:""}</div>
      <div class="meta"><span>📅 ${fmtTarih(t.kalkis)} ${fmtSaat(t.kalkis).slice(-5)}</span>
      <span>💺 ${bos} boş</span><span>🛣 ${r.km} km • ⏱ ${fmtSure(r.dk)}</span>
      <span class="stars">${stars(dr.puan)} ${dr.puan}</span>
      <span>${t.durum==="canli" ? '<span class="badge live">● CANLI</span>' : '<span class="badge ok">'+t.kod+'</span>'}</span></div>
      <div class="meta"><span>👤 ${dr.ad}</span><span>🚐 ${v.marka} ${v.model}</span><span>💰 ${t.fiyat} ₺</span>
      ${t.kadinOncelikli?'<span class="badge">👩 kadın/aile öncelikli</span>':""}${t.evcil?'<span class="badge">🐾 evcil hayvan</span>':""}</div>`;
    d.onclick = ()=>showDetail(t.id);
    el.appendChild(d);
  }
}

async function routeLegsHTML(t){
  const r = await planRoute(t.stops);
  let acc = new Date(t.kalkis).getTime();
  const totalKm = r.km || 1;
  let html = `<div class="routeLeg"><div class="st">🟢 ${t.from.il}${t.from.ilce?" — "+t.from.ilce:""}</div><div class="sub">Kalkış: ${fmtSaat(acc)}</div></div>`;
  for(let i=1;i<t.stops.length;i++){
    const segKm = Math.round(r.km/(t.stops.length-1));
    acc += segKm/85*36e5;
    const s = t.stops[i];
    const son = i === t.stops.length-1;
    html += `<div class="routeLeg"><div class="st">${son?"🏁":"📍"} ${s.il}${s.ilce?" — "+s.ilce:""}</div>
      <div class="sub">Tahmini varış: ${fmtSaat(acc)}${s.mola?` • ☕ ${s.tesis||"mola"} (${s.mola} dk)`:""}</div></div>`;
    acc += (s.mola||0)*6e4;
  }
  return {html, r};
}

async function showDetail(id){
  const t = DB.trips.find(x=>x.id===id);
  const dr = driverOf(t), v = vehicleOf(t);
  const el = document.getElementById("tripDetail");
  el.hidden = false;
  el.innerHTML = `<div class="muted">hesaplanıyor…</div>`;
  el.scrollIntoView({behavior:"smooth"});
  const {html, r} = await routeLegsHTML(t);
  const bos = t.koltuk - t.dolu;
  const rozet = [dr.dogrulama.kimlik?"🪪":"", dr.dogrulama.ehliyet?"🚗":"", dr.dogrulama.ruhsat?"📄":""].join(" ");
  el.innerHTML = `
    <h2>${t.from.il}${t.from.ilce?" — "+t.from.ilce:""} → ${t.to.il}${t.to.ilce?" — "+t.to.ilce:""}</h2>
    <div class="meta"><span>📅 ${fmtTarih(t.kalkis)} ${fmtSaat(t.kalkis).slice(-5)}</span>
    <span>🛣 ${r.km} km</span><span>⏱ Toplam: <b>${fmtSure(r.dk)}</b> (molalar dahil ${r.molaDk} dk)</span>
    <span>💺 ${bos} boş / ${t.koltuk}</span><span>🧳 bagaj: ${t.bagaj}</span><span>💰 ${t.fiyat} ₺</span></div>
    <h3>Güzergâh ve molalar</h3>${html}
    <h3>Sürücü ${dr.dogrulama?.selfie==="onayli"?'<span class="badge ok">🔒 çift doğrulamalı sefer</span>':""}</h3>
    <div class="prow"><img src="${fotoOf(dr)}" style="width:44px;height:44px;border-radius:50%;object-fit:cover" /><div><b>${dr.ad}</b> ${rozet} ${selfieRozet(dr)}<br/>
    <span class="stars">${stars(dr.puan)} ${dr.puan}</span> <span class="muted small">• ${dr.sefer} sefer • iptal %${dr.iptalOran}</span></div>
    <button class="small" id="drvProf">Profili gör</button></div>
    <h3>Araç</h3>
    <div class="prow"><div class="avatar">${v.fotograflar[0]||"🚐"}</div><div><b>${v.marka} ${v.model} ${v.yil}</b> • ${v.plaka}<br/>
    <span class="muted small">🧼 ${v.temizlik} • 🛋 ${v.konfor} • 🛡 ${v.guvenlik} • ${v.koltuk} koltuk</span></div>
    <button class="small" id="vehProf">Aracı gör</button></div>
    <div class="chiprow">
      <button class="primary" id="bookBtn">Koltuk Ayırt (${bos} boş)</button>
      ${t.durum==="canli"?`<button class="small" id="watchBtn">📍 Canlı izle (${t.kod})</button>`:""}
    </div>
    <div class="muted small">Sürücü rezervasyonu onaylamadan önce senin yolcu profilini görecek; sen de binmeden önce sürücü+araç profilini gördün. Puanlama iki yönlüdür.</div>`;
  document.getElementById("drvProf").onclick = ()=>profilModal("surucu", dr);
  document.getElementById("vehProf").onclick = ()=>profilModal("arac", v);
  const wb = document.getElementById("watchBtn");
  if(wb) wb.onclick = ()=>{ window.GZ.goLive(t.kod); };
  document.getElementById("bookBtn").onclick = ()=>book(t);
}

function profilModal(tip, o){
  const m = document.getElementById("modal"), b = document.getElementById("modalBody");
  const foto = `<img src="${fotoOf(o)}" style="width:76px;height:76px;border-radius:50%;object-fit:cover" />`;
  let h = "";
  if(tip==="surucu"){
    h = `<div class="prow">${foto}<div><h3 style="margin:0">${o.ad}</h3>${selfieRozet(o)}</div></div><div class="muted small">🪪 kimlik ${o.dogrulama.kimlik?"✅":"❌"} • 🚗 ehliyet ${o.dogrulama.ehliyet?"✅":"❌"} • 📄 ruhsat ${o.dogrulama.ruhsat?"✅":"❌"}</div>
    <p><span class="stars">${stars(o.puan)} ${o.puan}</span> • ${o.sefer} sefer • iptal %${o.iptalOran}</p>
    <h4>Yolcu yorumları</h4>${(o.yorumlar||[]).map(y=>`<p>⭐${y.puan} <b>${y.kim}</b> — ${y.text}</p>`).join("")||"<p class=muted>Henüz yorum yok.</p>"}`;
  } else if(tip==="arac"){
    h = `<h3>${o.marka} ${o.model} ${o.yil}</h3><p>Plaka: ${o.plaka} • ${o.koltuk} koltuk</p>
    <p>🧼 Temizlik ${o.temizlik} • 🛋 Konfor ${o.konfor} • 🛡 Güvenlik ${o.guvenlik}</p>`;
  } else {
    h = `<div class="prow">${foto}<div><h3 style="margin:0">${o.ad} (yolcu)</h3>${selfieRozet(o)}</div></div><p>${o.yolculuk||0} yolculuk • güven <span class="stars">${stars(o.guven||0)} ${o.guven||"-"}</span></p>
    <h4>Sürücü yorumları</h4>${(o.yorumlar||[]).map(y=>`<p>⭐${y.puan} <b>${y.kim}</b> — ${y.text}</p>`).join("")||"<p class=muted>Henüz yorum yok.</p>"}`;
  }
  b.innerHTML = h; m.hidden = false;
}

function book(t){
  const me = window.GZ.me;
  if(me.rol !== "yolcu"){ alert("Demo: rezervasyon için üstten Yolcu rolünü seç."); return; }
  if((me.dogrulama?.selfie) !== "onayli"){
    alert("Önce biyometrik selfie doğrulamanı tamamlaman gerekiyor. Yukarıdaki karttan hemen doğrulayabilirsin.");
    document.querySelector(".verifySlot")?.scrollIntoView({behavior:"smooth"});
    return;
  }
  const dr = driverOf(t);
  if((dr.dogrulama?.selfie) !== "onayli"){ alert("Bu sürücünün selfie doğrulaması yok — güvenliğin için rezervasyon kapalı."); return; }
  if(t.koltuk - t.dolu < 1){ alert("Boş koltuk kalmadı."); return; }
  const b = {id: nextId("b"), trip: t.id, yolcu: me.id, koltukSayi: 1, durum:"bekliyor", puanToSurucu:0, yorumToSurucu:"", puanToYolcu:0};
  DB.bookings.push(b); t.dolu += 1; persist();
  audit("rezervasyon", `${me.ad} → ${t.from.il}-${t.to.il} (${t.kod}) bekliyor`);
  alert("Talebin sürücüye iletildi. Sürücü senin profilini inceleyip onaylayacak (demo: otomatik onay).");
  // demo: sürücü 3 sn sonra onaylar
  setTimeout(()=>{
    const bb = DB.bookings.find(x=>x.id===b.id);
    if(bb && bb.durum==="bekliyor"){ bb.durum = "onayli"; persist(); audit("rezervasyon-onay", `${t.kod} onaylandı`); alert("Sürücü rezervasyonunu onayladı ✅ Takip kodun: " + t.kod); }
  }, 3000);
  showDetail(t.id);
}

function doSearch(){
  const q = {
    from: parseYer(document.getElementById("fromInp").value),
    to: parseYer(document.getElementById("toInp").value),
    date: document.getElementById("dateInp").value,
    seat: +document.getElementById("seatInp").value || 1,
    minRate: +document.getElementById("rateInp").value || 0,
    woman: document.getElementById("fWoman").checked,
    pet: document.getElementById("fPet").checked,
    nosmoke: document.getElementById("fSmoke").checked,
    bag: +document.getElementById("fBag").value || 0
  };
  const found = DB.trips.filter(t=>matchTrip(t, q)).sort((a,b)=>a.kalkis-b.kalkis);
  renderList(found);
}

export function initTrip(){
  wireSug("fromInp","fromSug"); wireSug("toInp","toSug");
  document.getElementById("searchBtn").onclick = doSearch;
  document.getElementById("swapBtn").onclick = ()=>{
    const a = document.getElementById("fromInp"), b = document.getElementById("toInp");
    [a.value, b.value] = [b.value, a.value]; doSearch();
  };
  document.getElementById("modalX").onclick = ()=>{ document.getElementById("modal").hidden = true; };
  doSearch();
}
export { profilModal, showDetail };
