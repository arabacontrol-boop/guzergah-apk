// Coğrafi hesaplar: Nominatim geocode (önbellekli) + haversine + süre formatı.
const GEO_KEY = "guzergah-geo-v1";
let cache = {};
try{ cache = JSON.parse(localStorage.getItem(GEO_KEY)) || {}; }catch{}
function saveCache(){ try{ localStorage.setItem(GEO_KEY, JSON.stringify(cache)); }catch{} }

// Bilinen merkezler (önbellek ısınana kadar anlık harita için)
const KNOWN = {
  "istanbul": [41.0082,28.9784], "kadıköy": [40.9903,29.0270], "ankara": [39.9334,32.8597],
  "çankaya": [39.9179,32.8626], "izmir": [38.4237,27.1428], "konak": [38.4192,27.1287],
  "kocaeli": [40.8533,29.8815], "gebze": [40.8028,29.4307], "bolu": [40.7395,31.6117],
  "eskişehir": [39.7767,30.5206], "odunpazarı": [39.7654,30.4775], "bursa": [40.1950,29.0601],
  "nilüfer": [40.2147,28.9784], "adana": [36.9914,35.3308], "seyhan": [36.9931,35.3216],
  "antalya": [36.8841,30.7056], "muratpaşa": [36.8714,30.7231], "konya": [37.8720,32.4846],
  "meram": [37.8328,32.4767], "samsun": [41.2867,36.3320], "ilkadım": [41.2924,36.3315]
};
const kn = (s)=>KNOWN[s.toLocaleLowerCase("tr").trim()];

export async function geocode(il, ilce){
  const key = (ilce ? ilce+"|" : "") + il;
  if(cache[key]) return cache[key];
  const known = (ilce && kn(ilce)) || kn(il);
  try{
    const q = encodeURIComponent((ilce ? ilce+", " : "") + il + ", Türkiye");
    const r = await fetch(`https://nominatim.openstreetmap.org/search?q=${q}&format=json&limit=1&countrycodes=tr`, {headers:{Accept:"application/json"}});
    const j = await r.json();
    if(j && j[0]){ cache[key] = [parseFloat(j[0].lat), parseFloat(j[0].lon)]; saveCache(); return cache[key]; }
  }catch{}
  if(known){ cache[key] = known; saveCache(); return known; }
  return [39.0, 35.0];
}

export function haversineKm(a, b){
  const R = 6371, t = Math.PI/180;
  const dLa = (b[0]-a[0])*t, dLo = (b[1]-a[1])*t;
  const s = Math.sin(dLa/2)**2 + Math.cos(a[0]*t)*Math.cos(b[0]*t)*Math.sin(dLo/2)**2;
  return 2*R*Math.asin(Math.sqrt(s));
}

// Durak koordinatlarından toplam mesafe + mola dahil süre
export async function planRoute(stops){
  const pts = [];
  for(const s of stops) pts.push(await geocode(s.il, s.ilce));
  let km = 0;
  for(let i=1;i<pts.length;i++) km += haversineKm(pts[i-1], pts[i]);
  const molaDk = stops.reduce((a,s)=>a+(s.mola||0), 0);
  const dk = Math.round(km/85*60 + molaDk); // ort. 85 km/s
  return { pts, km: Math.round(km), dk, molaDk };
}

export function fmtSure(dk){
  if(dk < 60) return dk + " dakika";
  const g = Math.floor(dk/1440), h = Math.floor(dk%1440/60), m = dk%60;
  const parts = [];
  if(g) parts.push(g + " gün");
  if(h) parts.push(h + " saat");
  if(m && !g) parts.push(m + " dakika");
  return parts.join(" ") || "0 dakika";
}
export function fmtSaat(ts){ return new Date(ts).toLocaleString("tr-TR", {day:"2-digit", month:"2-digit", hour:"2-digit", minute:"2-digit"}); }
export function fmtTarih(ts){ return new Date(ts).toLocaleDateString("tr-TR", {day:"2-digit", month:"long", weekday:"long"}); }
