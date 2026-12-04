// Sürücü tarafı: SADECE kendi seferlerindeki yolcuları görür.
// Yolcu tarafı sürücüyü görür; diğer yolcuları asla görmez (bu kural trip.js detayında zaten uygulanır).
import { DB, persist, audit, fotoOf, selfieRozet } from "./store.js";
import { profilModal } from "./trip.js";
import { fmtSaat } from "./geo.js";

function stars(p){ const f = Math.round(p||0); return "★".repeat(f)+"☆".repeat(5-f); }

export function renderDriver(){
  const me = window.GZ.me;
  const el = document.getElementById("driverTrips");
  if(me.rol !== "surucu"){ el.innerHTML = `<div class="muted">Bu ekran sürücülere özeldir. Üstten Sürücü rolünü seç.</div>`; return; }
  if((me.dogrulama?.selfie) !== "onayli"){
    el.innerHTML = `<div class="warn">🤳 Sefer başlatmak ve rezervasyon onaylamak için önce selfie doğrulamanı tamamla. (Yukarıdaki kart)</div>`;
  } else el.innerHTML = "";
  const trips = DB.trips.filter(t=>t.surucu===me.id).sort((a,b)=>a.kalkis-b.kalkis);
  if(!trips.length){ el.innerHTML = `<div class="muted">Henüz seferin yok.</div>`; return; }
  el.innerHTML = "";
  for(const t of trips){
    const bs = DB.bookings.filter(b=>b.trip===t.id);
    const bekleyen = bs.filter(b=>b.durum==="bekliyor").length;
    const selfOk = (me.dogrulama?.selfie) === "onayli";
    const card = document.createElement("div");
    card.className = "trip";
    card.innerHTML = `<div class="route">${t.from.il}${t.from.ilce?" — "+t.from.ilce:""} → ${t.to.il}${t.to.ilce?" — "+t.to.ilce:""}</div>
      <div class="meta"><span>📅 ${fmtSaat(t.kalkis).slice(-5)} • ${fmtSaat(t.kalkis).slice(0,5)}</span>
      <span>💺 ${t.dolu}/${t.koltuk}</span><span class="badge">${t.kod}</span>
      <span>${t.durum==="canli"?'<span class="badge live">● CANLI</span>':durumTr(t.durum)}</span>
      ${bekleyen?`<span class="badge warnb">${bekleyen} onay bekliyor</span>`:""}</div>
      <div class="trow">${t.durum==="planli"?`<button class="primary" data-start="${t.id}" ${selfOk?"":"disabled"}>▶ Seferi başlat</button>`:""}</div>
      <div class="plist"></div>`;
    card.querySelectorAll("[data-start]").forEach(b=>b.onclick=()=>{
      t.durum = "canli"; t.ilerleme = 0.01; persist(); audit("sefer-baslat", t.kod); renderDriver();
    });
    const pl = card.querySelector(".plist");
    if(!bs.length) pl.innerHTML = `<div class="muted small">Henüz yolcu talebi yok.</div>`;
    for(const b of bs){
      const u = DB.users.find(x=>x.id===b.yolcu) || {ad:"(silinmiş)", yolculuk:0, guven:"-"};
      const row = document.createElement("div");
      row.className = "prow";
      row.innerHTML = `<img src="${fotoOf(u)}" style="width:44px;height:44px;border-radius:50%;object-fit:cover" /><div><b>${u.ad}</b> <span class="muted small">• ${b.koltukSayi} koltuk</span> ${selfieRozet(u)}<br/>
        <span class="muted small">${u.yolculuk||0} yolculuk • güven ${u.guven||"-"} • <b>${durumTr(b.durum)}</b></span></div>`;
      const pb = document.createElement("button"); pb.className = "small"; pb.textContent = "Profili gör";
      pb.onclick = ()=>profilModal("yolcu", u);
      row.appendChild(pb);
      if(b.durum === "bekliyor"){
        const ok = document.createElement("button"); ok.className = "small"; ok.textContent = "✓ Onayla";
        ok.onclick = ()=>karar(b, "onayli");
        const no = document.createElement("button"); no.className = "small"; no.textContent = "✕ Reddet";
        no.onclick = ()=>karar(b, "red");
        row.appendChild(ok); row.appendChild(no);
      }
      pl.appendChild(row);
    }
    el.appendChild(card);
  }
}
function durumTr(d){ return {bekliyor:"bekliyor", onayli:"onaylı", red:"reddedildi", planli:"planlı", canli:"canlı", bitmis:"bitmiş", aktif:"aktif"}[d]||d; }
function karar(b, durum){
  if(durum === "onayli" && (window.GZ.me.dogrulama?.selfie) !== "onayli"){
    alert("Önce kendi selfie doğrulamanı tamamla."); return;
  }
  b.durum = durum;
  const t = DB.trips.find(x=>x.id===b.trip);
  if(durum === "red" && t) t.dolu = Math.max(0, t.dolu - b.koltukSayi);
  persist(); audit("rezervasyon-"+durum, b.id+" ("+(t?.kod||"")+")");
  renderDriver();
}
export function initDriver(){ /* sekmeye girince renderDriver çağrılır */ }
