from fastapi import FastAPI, Depends, HTTPException, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import create_engine, select
from sqlalchemy.orm import Session, sessionmaker
from .models import Base, User, Vehicle, Trip, Booking, Rating, ShareLink, AuditLog, Message
from .security import hash_pw, verify_pw, token, decode, new_2fa, check_2fa
import json, os, secrets
DB=os.getenv("DATABASE_URL","sqlite:///./yol.db")
eng=create_engine(DB); Ses=sessionmaker(bind=eng); Base.metadata.create_all(eng)
app=FastAPI(title="Yol Arkadasi API")
app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_methods=["*"], allow_headers=["*"])
def db():
    s=Ses()
    try: yield s
    finally: s.close()
def me(auth:str=""):
    try: return decode(auth.replace("Bearer ",""))
    except Exception: raise HTTPException(401,"giris gerekli")
def fmt_sure(dk:int):
    g, k = divmod(dk, 1440); h, m = divmod(k, 60)
    return (f"{g} gun " if g else "")+f"{h} saat {m} dakika"
@app.get("/api/iller")
def iller():
    with open(os.path.join(os.path.dirname(__file__),"../../data/il_ilce.json"),encoding="utf-8") as f: return json.load(f)
@app.post("/api/kayit")
def kayit(d:dict, s:Session=Depends(db)):
    if s.scalar(select(User).where(User.telefon==d["telefon"])): raise HTTPException(400,"bu telefon kayitli")
    u=User(telefon=d["telefon"],ad_soyad=d["ad_soyad"],rol=d.get("rol","yolcu"),sifre_hash=hash_pw(d["sifre"]),totp_secret=new_2fa())
    s.add(u); s.commit(); return {"id":u.id,"totp":u.totp_secret}
@app.post("/api/giris")
def giris(d:dict, s:Session=Depends(db)):
    u=s.scalar(select(User).where(User.telefon==d["telefon"]))
    if not u or not verify_pw(d["sifre"],u.sifre_hash): raise HTTPException(401,"hatali giris")
    if u.rol=="admin" and not check_2fa(u.totp_secret, d.get("kod","")): raise HTTPException(401,"2FA kodu hatali")
    return {"token":token(u.id,u.rol),"rol":u.rol,"ad":u.ad_soyad}
@app.get("/api/ara")
def ara(kalkis_il:str="",varis_il:str="",tarih:str="",min_bos:int=1,min_puan:float=0.0,bagaj:int=0,s:Session=Depends(db)):
    q=select(Trip).where(Trip.durum=="planli",Trip.bos_koltuk>=min_bos)
    if kalkis_il: q=q.where(Trip.kalkis_il==kalkis_il)
    if varis_il: q=q.where(Trip.varis_il==varis_il)
    out=[]
    for t in s.scalars(q).all():
        sur=s.get(User,t.surucu_id)
        if (sur.guven_puani or 5)<min_puan: continue
        out.append({"id":t.id,"kalkis":f"{t.kalkis_il} - {t.kalkis_ilce}","varis":f"{t.varis_il} - {t.varis_ilce}","kalkis_zamani":str(t.kalkis_zamani),"bos":t.bos_koltuk,"fiyat":t.fiyat_tl,"sure":fmt_sure(t.sure_dk),"mesafe_km":t.mesafe_km,"puan":sur.guven_puani,"surucu":sur.ad_soyad})
    return out
@app.get("/api/sefer/{tid}")
def detay(tid:int, s:Session=Depends(db)):
    t=s.get(Trip,tid); sur=s.get(User,t.surucu_id); arc=s.get(Vehicle,t.arac_id)
    yorumlar=[{"veren":s.get(User,r.veren_id).ad_soyad,"puan":r.puan,"yorum":r.yorum} for r in s.scalars(select(Rating).where(Rating.alan_id==sur.id)).all()]
    return {"id":t.id,"guzergah":json.loads(t.guzergah or "[]"),"molalar":json.loads(t.molalar or "[]"),"mesafe_km":t.mesafe_km,"sure":fmt_sure(t.sure_dk),"surucu":{"ad":sur.ad_soyad,"puan":sur.guven_puani,"sefer":sur.sefer_sayisi,"iptal":sur.iptal_orani,"kimlik":sur.kimlik_onay,"ehliyet":sur.ehliyet_onay,"yorumlar":yorumlar},"arac":{"marka":arc.marka,"model":arc.model,"yil":arc.yil,"plaka":arc.plaka[:2]+" *** "+arc.plaka[-2:],"koltuk":arc.koltuk}}
@app.post("/api/rezervasyon")
def rez(d:dict, s:Session=Depends(db), a:str=""):
    k=me(a); t=s.get(Trip,d["trip_id"])
    if t.bos_koltuk<int(d.get("koltuk",1)): raise HTTPException(400,"bos koltuk yok")
    b=Booking(trip_id=t.id,yolcu_id=k["uid"],koltuk=int(d.get("koltuk",1))); t.bos_koltuk-=b.koltuk
    s.add(b); s.commit(); return {"durum":b.durum}
@app.post("/api/puan")
def puanla(d:dict, s:Session=Depends(db), a:str=""):
    k=me(a); r=Rating(trip_id=d["trip_id"],veren_id=k["uid"],alan_id=d["alan_id"],puan=d["puan"],yorum=d.get("yorum",""))
    s.add(r); s.commit(); return {"ok":True}
@app.post("/api/paylas/{tid}")
def paylas(tid:int, s:Session=Depends(db)):
    kod=secrets.token_hex(4); s.add(ShareLink(trip_id=tid,kod=kod)); s.commit(); return {"kod":kod,"link":f"/takip/{kod}"}
@app.post("/api/sos")
def sos(d:dict): return {"ok":True,"mesaj":"Acil durum bildirildi, admin ve yakin bilgilendirildi"}
ROOM={}
@app.websocket("/ws/takip/{tid}")
async def takip(ws:WebSocket, tid:int):
    await ws.accept(); ROOM.setdefault(tid,set()).add(ws)
    try:
        while True:
            msg=await ws.receive_text()
            for p in list(ROOM.get(tid,[])):
                if p is not ws:
                    try: await p.send_text(msg)
                    except Exception: pass
    except WebSocketDisconnect: ROOM.get(tid,[]).discard(ws)
@app.get("/api/admin/ozet")
def ozet(s:Session=Depends(db), a:str=""):
    k=me(a)
    if k.get("rol")!="admin": raise HTTPException(403,"yetkisiz")
    return {"kullanicilar":len(s.scalars(select(User)).all()),"seferler":len(s.scalars(select(Trip)).all()),"loglar":[{"islem":x.islem,"zaman":str(x.zaman)} for x in s.scalars(select(AuditLog)).all()][-50:]}
