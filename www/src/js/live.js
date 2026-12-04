// Canlı harita: sefer ilerlemesi, hız, kalan mesafe, ETA, sapma uyarısı, SOS, takip kodu paylaşımı.
import { DB, persist, audit } from "./store.js";
import { geocode, haversineKm, fmtSure, fmtSaat } from "./geo.js";

let map = null, marker = null, line = null, timer = null, cur = null, stopPts = [];

function ensureMap(){
  if(map) return map;
  map = L.map("liveMap").setView([39.0, 35.0], 6);
  L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {maxZoom: 18, attribution:"© OpenStreetMap"}).addTo(map);
  return map;
}
function curve(a, b, k=0.12){
  // hafif kavisli ara nokta
  const mx = [(a[0]+b[0])/2, (a[1]+b[1])/2];
  const dx = b[0]-a[0], dy = b[1]-a[1];
  return [mx[0]-dy*k, mx[1]+dx*k];
}
async function buildRoute(t){
  stopPts = [];
  for(const s of t.stops) stopPts.push(await geocode(s.il, s.ilce));
  const latlngs = [];
  for(let i=0;i<stopPts.length-1;i++){
    latlngs.push(stopPts[i], curve(stopPts[i], stopPts[i+1]));
  }
  latlngs.push(stopPts[stopPts.length-1]);
  if(line) line.remove();
  line = L.polyline(latlngs, {color:"#37b26c", weight:4}).addTo(map);
  t.stops.forEach((s, i)=>{
    L.marker(stopPts[i]).addTo(map).bindPopup(`${s.il}${s.ilce?" — "+s.ilce:""}${s.mola?`<br>☕ ${s.tesis||"mola"} (${s.mola} dk)`:""}`);
  });
  map.fitBounds(line.getBounds().pad(0.15));
  // toplam km
  let km = 0;
  for(let i=1;i<stopPts.length;i++) km += haversineKm(stopPts[i-1], stopPts[i]);
  return km;
}
function posAt(t, p){
  // ilerlemeye göre enterpolasyon
  const n = stopPts.length-1, x = Math.min(0.9999, Math.max(0, p))*n;
  const i = Math.floor(x), f = x-i;
  const a = stopPts[i], b = stopPts[Math.min(n, i+1)];
  return [a[0]+(b[0]-a[0])*f, a[1]+(b[1]-a[1])*f];
}

async function watch(kod){
  ensureMap();
  const t = DB.trips.find(x=>x.kod.toUpperCase()===String(kod||"").toUpperCase());
  const info = document.getElementById("trackInfo");
  if(!t){ info.textContent = "Böyle bir takip kodu bulunamadı."; return; }
  cur = t;
  if(t.durum !== "canli"){ info.textContent = `${t.kod} şu an canlı değil (durum: ${t.durum}). Kalkış: ${fmtSaat(t.kalkis)}`; }
  else info.innerHTML = `İzleniyor: <b>${t.from.il} → ${t.to.il}</b> • ${t.kod}`;
  const benim = DB.bookings.find(b=>b.trip===t.id && b.yolcu===window.GZ.me.id);
  if(benim){
    const link = window.GZ.shareCode(t.kod);
    info.innerHTML += `<br><span class="small">Ebeveyn/yakınların için takip linkin: <b>${link}</b></span> <button class="small" id="copyLink">Kopyala</button>`;
    setTimeout(()=>{ const c = document.getElementById("copyLink"); if(c) c.onclick = ()=>{ navigator.clipboard?.writeText(link); alert("Takip linki kopyalandı — ebeveynine gönder."); }; }, 0);
  }
  const km = await buildRoute(t);
  document.getElementById("sosBtn").hidden = t.durum !== "canli" || window.GZ.me.rol === "ebeveyn";
  document.getElementById("devBtn").hidden = !(window.GZ.me.rol === "surucu" && t.durum === "canli");
  tick(km);
  clearInterval(timer);
  if(t.durum === "canli") timer = setInterval(async ()=>{
    t.ilerleme = Math.min(1, (t.ilerleme||0) + 0.004);
    if(t.ilerleme >= 1){ t.durum = "bitmis"; clearInterval(timer); audit("sefer-bitis", t.kod+" tamamlandı"); alert("Sefer tamamlandı 🏁 Puanlamayı unutma!"); }
    persist(); tick(km);
  }, 2000);
}
async function tick(totalKm){
  const t = cur; if(!t) return;
  const dev = t.sapma ? 0.35 : 0;
  let p = posAt(t, t.ilerleme||0);
  if(dev) p = [p[0]+dev, p[1]+dev];
  if(marker) marker.remove();
  marker = L.marker(p).addTo(map).bindPopup(`🚐 ${t.kod}<br>Hız: ${72+Math.round(Math.random()*18)} km/s`);
  const kalan = Math.round(totalKm*(1-(t.ilerleme||0)));
  const etaDk = Math.round(kalan/85*60);
  const varis = new Date(Date.now() + etaDk*6e4);
  document.getElementById("liveStats").innerHTML =
    `<span>Hız <b>${72+Math.round(Math.random()*18)} km/s</b></span>
     <span>Kalan <b>${kalan} km</b></span>
     <span>ETA <b>${fmtSure(etaDk)}</b> (${fmtSaat(varis).slice(-5)})</span>
     <span>İlerleme <b>%${Math.round((t.ilerleme||0)*100)}</b></span>
     <span>Durum <b>${t.durum==="canli"?"🟢 seferde":t.durum}</b></span>`;
  const w = document.getElementById("liveWarn");
  if(t.sapma){ w.hidden = false; w.textContent = "⚠ Rota dışına sapma tespit edildi! Sürücüye ve takipçilere bildirim gönderildi."; }
  else w.hidden = true;
}

function parentList(){
  const me = window.GZ.me;
  const el = document.getElementById("parentTrips");
  let trips = [];
  if(me.rol === "ebeveyn"){
    const yolcuId = me.bagliYolcu;
    const kodlar = DB.bookings.filter(b=>b.yolcu===yolcuId).map(b=>DB.trips.find(t=>t.id===b.trip)?.kod).filter(Boolean);
    trips = DB.trips.filter(t=>kodlar.includes(t.kod) || (t.paylasim||[]).includes(me.id));
  } else {
    trips = DB.trips.filter(t=>t.durum==="canli");
  }
  el.innerHTML = trips.length ? "" : `<div class="muted small">İzlenecek sefer yok.</div>`;
  for(const t of trips){
    const d = document.createElement("div");
    d.className = "trip";
    d.innerHTML = `<div class="route">${t.from.il} → ${t.to.il}</div><div class="meta"><span class="badge">${t.kod}</span><span>${t.durum==="canli"?'<span class="badge live">● CANLI</span>':t.durum}</span></div>`;
    d.onclick = ()=>{ document.getElementById("trackCode").value = t.kod; watch(t.kod); };
    el.appendChild(d);
  }
}

export function initLive(){
  ensureMap();
  document.getElementById("trackBtn").onclick = ()=>watch(document.getElementById("trackCode").value.trim());
  document.getElementById("devBtn").onclick = ()=>{
    if(!cur) return; cur.sapma = !cur.sapma; persist();
    audit("rota-sapma", cur.kod + (cur.sapma ? " rota dışına çıktı" : " rotaya döndü"));
    tick(1);
  };
  document.getElementById("sosBtn").onclick = ()=>{
    if(!cur) return;
    DB.sos = DB.sos || [];
    DB.sos.unshift({zaman: Date.now(), trip: cur.id, yolcu: window.GZ.me.id, kod: cur.kod});
    audit("SOS", `ACİL DURUM ${cur.kod} — yolcu ${window.GZ.me.ad}`);
    persist(); alert(`🆘 SOS gönderildi! Konumun (${cur.kod}) acil durum hattına ve takipçilerine iletildi: ${DB.settings.sosTel}`);
  };
  parentList();
  // sürücü canlı başlatma kısayolu
  window.GZ.goLive = (kod)=>{ goTab("takip"); document.getElementById("trackCode").value = kod; watch(kod); };
  window.GZ.shareCode = (kod)=>`${location.origin}${location.pathname}#takip=${kod}`;
}
export function refreshLive(){
  if(map){ map.invalidateSize(); if(line){ try{ map.fitBounds(line.getBounds().pad(0.15)); }catch{} } }
}
function goTab(name){ document.querySelector(`.tabs button[data-tab="${name}"]`).click(); }
// URL ile gelen takip linki: #takip=GZ-XXXXXX
export function checkHash(){
  const m = location.hash.match(/takip=([A-Za-z0-9-]+)/);
  if(m){ goTab("takip"); document.getElementById("trackCode").value = m[1]; watch(m[1]); }
}
export { parentList };
