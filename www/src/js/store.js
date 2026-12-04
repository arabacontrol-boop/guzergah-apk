// Kalıcı depo: seed verisi + localStorage. Gerçek kurulumda PostgreSQL+PostGIS (src/server/schema.sql).
const KEY = "guzergah-v3";
// İsimden örnek avatar (gerçek selfie çekilene kadar yer tutucu)
function avatar(ad){
  const h = (ad||"?").trim().charAt(0).toLocaleUpperCase("tr");
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='96' height='96'><rect width='96' height='96' rx='48' fill='#23405f'/><text x='48' y='64' font-size='48' text-anchor='middle' fill='#fff' font-family='sans-serif'>${h}</text></svg>`;
  return "data:image/svg+xml;utf8," + encodeURIComponent(svg);
}
const S = {
  load(){ try{ const j = JSON.parse(localStorage.getItem(KEY)); if(j && j.users) return j; }catch{} return null; },
  save(d){ try{ localStorage.setItem(KEY, JSON.stringify(d)); }catch{} },
  reset(){ localStorage.removeItem(KEY); location.reload(); }
};

function seed(){
  const now = Date.now();
  const d = {
    seq: 100,
    users: [
      {id:"u1", rol:"surucu", ad:"Mehmet Yılmaz", tel:"0532 111 22 33", foto:null, dogrulama:{kimlik:true, ehliyet:true, ruhsat:true, selfie:"onayli"}, sefer:124, iptalOran:2, puan:4.8, yorumlar:[{kim:"Elif K.", puan:5, text:"Dakik ve güvenli sürüş."},{kim:"Can D.", puan:4, text:"Mola yeri güzeldi."}], kayit: now-400*864e5, durum:"aktif"},
      {id:"u2", rol:"surucu", ad:"Hasan Demir", tel:"0533 222 33 44", foto:null, dogrulama:{kimlik:true, ehliyet:true, ruhsat:false, selfie:"yok"}, sefer:12, iptalOran:9, puan:4.1, yorumlar:[{kim:"Elif K.", puan:4, text:"Biraz hızlıydı."}], kayit: now-40*864e5, durum:"onay-bekliyor"},
      {id:"u3", rol:"yolcu", ad:"Elif Kaya", tel:"0535 333 44 55", foto:null, dogrulama:{kimlik:true, selfie:"onayli"}, yolculuk:18, guven:4.9, yorumlar:[{kim:"Mehmet Y.", puan:5, text:"Saygılı yolcu."}], kayit: now-200*864e5, durum:"aktif"},
      {id:"u4", rol:"ebeveyn", ad:"Ayşe Kaya", tel:"0535 333 44 56", foto:null, dogrulama:{kimlik:true, selfie:"yok"}, bagliYolcu:"u3", kayit: now-150*864e5, durum:"aktif"},
      {id:"u5", rol:"yolcu", ad:"Can Demir", tel:"0536 444 55 66", foto:null, dogrulama:{kimlik:true, selfie:"bekliyor"}, yolculuk:3, guven:4.6, yorumlar:[{kim:"Hasan Demir", puan:5, text:"Sorunsuz yolculuk."}], kayit: now-60*864e5, durum:"aktif"},
      {id:"u0", rol:"superadmin", ad:"Sistem Sahibi", mail:"sahip@guzergah.local", pass:"Sahip!2026", kayit: now-500*864e5, durum:"aktif"}
    ],
    vehicles: [
      {id:"v1", surucu:"u1", marka:"Mercedes", model:"Sprinter", yil:2021, plaka:"34 GZ 1234", koltuk:14, temizlik:4.9, konfor:4.7, guvenlik:4.9, fotograflar:["🚐"], durum:"aktif"},
      {id:"v2", surucu:"u2", marka:"Volkswagen", model:"Crafter", yil:2018, plaka:"06 HD 5678", koltuk:12, temizlik:4.0, konfor:3.9, guvenlik:4.2, fotograflar:["🚐"], durum:"incelemede"}
    ],
    trips: [
      {id:"t1", surucu:"u1", arac:"v1", from:{il:"İstanbul", ilce:"Kadıköy"}, to:{il:"Ankara", ilce:"Çankaya"},
       kalkis: now+2*36e5, koltuk:14, dolu:9, bagaj:2, kadinOncelikli:true, evcil:false, sigara:false,
       stops:[{il:"İstanbul", ilce:"Kadıköy", mola:0},{il:"Kocaeli", ilce:"Gebze", mola:0},{il:"Bolu", ilce:"Merkez", mola:25, tesis:"Bolu Dağı Tesisi"},{il:"Ankara", ilce:"Çankaya", mola:0}],
       kod:"GZ-7X2K9P", durum:"canli", ilerleme:0.32, paylasim:["u4"], fiyat:450},
      {id:"t2", surucu:"u1", arac:"v1", from:{il:"Ankara", ilce:"Çankaya"}, to:{il:"İzmir", ilce:"Konak"},
       kalkis: now+26*36e5, koltuk:14, dolu:3, bagaj:3, kadinOncelikli:true, evcil:true, sigara:false,
       stops:[{il:"Ankara", ilce:"Çankaya", mola:0},{il:"Eskişehir", ilce:"Odunpazarı", mola:0},{il:"Bursa", ilce:"Nilüfer", mola:20, tesis:"Bursa Otoban Tesisi"},{il:"İzmir", ilce:"Konak", mola:0}]
       , kod:"GZ-3M8Q2A", durum:"planli", ilerleme:0, paylasim:[], fiyat:520},
      {id:"t3", surucu:"u2", arac:"v2", from:{il:"Adana", ilce:"Seyhan"}, to:{il:"Antalya", ilce:"Muratpaşa"},
       kalkis: now+50*36e5, koltuk:12, dolu:1, bagaj:1, kadinOncelikli:false, evcil:false, sigara:false,
       stops:[{il:"Adana", ilce:"Seyhan", mola:0},{il:"Konya", ilce:"Meram", mola:15, tesis:"Konya Yol Tesisi"},{il:"Antalya", ilce:"Muratpaşa", mola:0}]
       , kod:"GZ-9P4R7T", durum:"planli", ilerleme:0, paylasim:[], fiyat:380},
      {id:"t0", surucu:"u1", arac:"v1", from:{il:"İstanbul", ilce:"Kadıköy"}, to:{il:"Samsun", ilce:"İlkadım"},
       kalkis: now-30*864e5, koltuk:14, dolu:14, bagaj:2, kadinOncelikli:true, evcil:false, sigara:false,
       stops:[{il:"İstanbul", ilce:"Kadıköy", mola:0},{il:"Samsun", ilce:"İlkadım", mola:0}], kod:"GZ-1A2B3C", durum:"bitmis", ilerleme:1, paylasim:[], fiyat:600},
    ],
    bookings: [
      {id:"b1", trip:"t1", yolcu:"u3", koltukSayi:1, durum:"onayli", puanToSurucu:5, yorumToSurucu:"Çok memnun kaldım.", puanToYolcu:5},
      {id:"b2", trip:"t1", yolcu:"u5", koltukSayi:2, durum:"bekliyor", puanToSurucu:0, yorumToSurucu:"", puanToYolcu:0}
    ],
    complaints: [
      {id:"c1", trip:"t0", from:"u3", about:"u2", konu:"Kaba dil", detay:"Mola dönüşü acele ettirildi.", durum:"acik", zaman: now-5*864e5}
    ],
    messages: [
      {id:"m1", trip:"t1", from:"u3", to:"u1", text:"Bagajımda bir valiz olacak, sorun olur mu?", zaman: now-864e5}
    ],
    audit: [{zaman: now-864e5, aktor:"sistem", islem:"seed-verisi-yuklendi", detay:"demo başlatıldı"}],
    settings: {komisyon: 8, minSurucuPuan: 3.5, sosTel:"112", bakimModu:false}
  };
  return d;
}

let DB = S.load() || seed();
function persist(){ S.save(DB); }
function audit(islem, detay){
  DB.audit.unshift({zaman: Date.now(), aktor: (window.GZ?.me||{}).id || "ziyaretci", islem, detay});
  DB.audit = DB.audit.slice(0, 500); persist();
}
const nextId = (p)=>p + (DB.seq++);
export { DB, persist, audit, nextId, S, avatar };
export function fotoOf(u){ return (u && u.foto) || avatar(u ? u.ad : "?"); }
export function selfieRozet(u){
  const s = u?.dogrulama?.selfie || "yok";
  return s==="onayli" ? '<span class="badge ok">🤳 selfie onaylı</span>'
    : s==="bekliyor" ? '<span class="badge warnb">🤳 incelemede</span>'
    : s==="red" ? '<span class="badge">🤳 reddedildi</span>'
    : '<span class="badge">🤳 selfie yok</span>';
}
