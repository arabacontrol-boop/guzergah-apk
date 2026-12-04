// Biyometrik selfie doğrulaması (Martı TAG mantığı):
// - Kural: kameradan çekilen selfie → cihazda yüz kontrolü → otomatik onay.
// - Dosya yükleme → yüz kontrolünden geçse bile admin incelemesine gider.
// - Selfie onaysız: yolcu rezervasyon yapamaz, sürücü sefer başlatamaz.
import { persist, audit, selfieRozet } from "./store.js";

let stream = null, faceApiOk = null;

async function loadFaceApi(){
  if(faceApiOk !== null) return faceApiOk;
  try{
    if(!window.faceapi){
      await new Promise((res, rej)=>{
        const s = document.createElement("script");
        s.src = "https://cdn.jsdelivr.net/npm/face-api.js@0.22.2/dist/face-api.min.js";
        s.onload = res; s.onerror = rej; document.head.appendChild(s);
      });
    }
    if(!window.faceapi.__gzLoaded){
      await window.faceapi.nets.tinyFaceDetector.loadFromUri("https://cdn.jsdelivr.net/npm/face-api.js@0.22.2/weights");
      window.faceapi.__gzLoaded = true;
    }
    faceApiOk = true;
  }catch{ faceApiOk = false; }
  return faceApiOk;
}
async function yuzVarMi(img){
  try{
    if(!(await loadFaceApi())) return "bilinmiyor";
    const det = await window.faceapi.detectSingleFace(img, new window.faceapi.TinyFaceDetectorOptions({ inputSize: 224 }));
    return det ? "var" : "yok";
  }catch{ return "bilinmiyor"; }
}
function durAkis(){
  try{ (stream||[]).forEach?.(t=>t.stop?.()); }catch{}
  stream = null;
  const v = document.getElementById("vfVideo");
  if(v) v.srcObject = null;
}

export function renderVerifyCard(el){
  const me = window.GZ.me;
  if(me.rol === "ebeveyn"){ el.innerHTML = ""; return; }
  const s = me.dogrulama?.selfie || "yok";
  const note = s === "onayli" ? "Rezervasyon ve seferlere açıksın."
    : s === "bekliyor" ? "İnceleniyor — sonuçlanmadan rezervasyon/sefer açılmaz."
    : "Zorunlu: rezervasyon yapmak veya sefer başlatmak için selfie doğrulaması şart.";
  el.innerHTML = `<div class="card verify ${s}">
    <b>🤳 Biyometrik doğrulama</b> ${selfieRozet(me)}<br>
    <span class="muted small">${note}</span><br>
    <button class="small" id="vfOpen" style="margin-top:6px">${s==="onayli"?"Selfie'yi yenile":"Hemen doğrula"}</button></div>`;
  document.getElementById("vfOpen").onclick = openVerify;
}

export function openVerify(){
  const me = window.GZ.me;
  const m = document.getElementById("modal"), b = document.getElementById("modalBody");
  b.innerHTML = `<h3>🤳 Selfie doğrulaması</h3>
    <p class="small">Yüzün net görünecek şekilde kameraya bak ve <b>Çek</b>'e bas.
    Kameradan çekimde yüz bulunursa anında onaylanır; galeriden yüklenen fotoğraf admin incelemesine gider.</p>
    <div class="trow"><button class="primary" id="vfCam">📷 Kamerayı aç</button>
    <label class="small" style="align-self:center">veya <input type="file" id="vfFile" accept="image/*" /></label></div>
    <video id="vfVideo" playsinline muted style="width:100%;border-radius:10px;background:#000" hidden></video>
    <div class="trow"><button class="primary" id="vfShoot" hidden>Çek ve kontrol et</button></div>
    <canvas id="vfCanvas" hidden></canvas>
    <div id="vfOut"></div>`;
  m.hidden = false;
  document.getElementById("vfCam").onclick = async ()=>{
    const out = document.getElementById("vfOut");
    try{
      stream = (await navigator.mediaDevices.getUserMedia({ video:{ facingMode:"user", width:640 }, audio:false })).getVideoTracks();
      const v = document.getElementById("vfVideo");
      v.srcObject = new MediaStream(stream); v.hidden = false; await v.play();
      document.getElementById("vfShoot").hidden = false;
    }catch{ out.innerHTML = `<div class="warn">Kamera açılamadı — galeriden fotoğraf yükleyebilirsin (admin incelemesine gider).</div>`; }
  };
  document.getElementById("vfShoot").onclick = async ()=>{
    const v = document.getElementById("vfVideo"), c = document.getElementById("vfCanvas");
    const w = Math.min(480, v.videoWidth || 480), h = Math.round(w * (v.videoHeight||640) / (v.videoWidth||480));
    c.width = w; c.height = h;
    c.getContext("2d").drawImage(v, 0, 0, w, h);
    durAkis(); v.hidden = true;
    await kaydet(c.toDataURL("image/jpeg", 0.82), "kamera");
  };
  document.getElementById("vfFile").onchange = (e)=>{
    const f = e.target.files[0]; if(!f) return;
    const img = new Image();
    img.onload = ()=>{
      const c = document.getElementById("vfCanvas");
      const w = Math.min(480, img.width), h = Math.round(w * img.height / img.width);
      c.width = w; c.height = h;
      c.getContext("2d").drawImage(img, 0, 0, w, h);
      kaydet(c.toDataURL("image/jpeg", 0.82), "yukleme");
    };
    img.src = URL.createObjectURL(f);
  };
  async function kaydet(dataUrl, kaynak){
    const out = document.getElementById("vfOut");
    out.innerHTML = `<div class="muted">Yüz kontrol ediliyor…</div>`;
    const yuz = await yuzVarMi(dataUrlToImg(dataUrl));
    if(yuz === "yok"){
      out.innerHTML = `<div class="warn">Yüz bulunamadı — ışığı artırıp tekrar dene. (Fotoğraf kaydedilmedi)</div>`;
      return;
    }
    me.foto = dataUrl;
    if(kaynak === "kamera" && yuz === "var"){
      me.dogrulama.selfie = "onayli";
      out.innerHTML = `<div class="badge ok">✅ Yüz doğrulandı — hesabın onaylandı.</div><br><img src="${dataUrl}" style="width:120px;border-radius:10px;margin-top:6px" />`;
      audit("selfie-onay", "otomatik yüz kontrolü geçti");
    } else {
      me.dogrulama.selfie = "bekliyor";
      out.innerHTML = `<div class="badge warnb">İncelemeye gönderildi.</div><div class="muted small">Otomatik kontrol çalışmadı; admin fotoğrafını inceleyip onaylayacak.</div><br><img src="${dataUrl}" style="width:120px;border-radius:10px;margin-top:6px" />`;
      audit("selfie-inceleme", "kaynak=" + kaynak);
    }
    persist(); refreshCards();
  }
}
function dataUrlToImg(url){
  const img = new Image();
  img.src = url;
  return img;
}
function refreshCards(){
  document.querySelectorAll(".verifySlot").forEach(el=>renderVerifyCard(el));
  document.getElementById("modal").hidden = true;
}
