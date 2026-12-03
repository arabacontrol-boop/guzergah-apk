from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column
from sqlalchemy import String, Integer, Float, Boolean, DateTime, ForeignKey, Text
from datetime import datetime
class Base(DeclarativeBase): pass
class User(Base):
    __tablename__ = "users"
    id: Mapped[int] = mapped_column(primary_key=True)
    telefon: Mapped[str] = mapped_column(String(20), unique=True)
    ad_soyad: Mapped[str] = mapped_column(String(120))
    rol: Mapped[str] = mapped_column(String(20), default="yolcu")
    sifre_hash: Mapped[str] = mapped_column(String(255))
    totp_secret: Mapped[str] = mapped_column(String(64), default="")
    kimlik_onay: Mapped[bool] = mapped_column(default=False)
    ehliyet_onay: Mapped[bool] = mapped_column(default=False)
    ruhsat_onay: Mapped[bool] = mapped_column(default=False)
    guven_puani: Mapped[float] = mapped_column(default=5.0)
    sefer_sayisi: Mapped[int] = mapped_column(default=0)
    iptal_orani: Mapped[float] = mapped_column(default=0.0)
    aktif: Mapped[bool] = mapped_column(default=True)
class Vehicle(Base):
    __tablename__ = "vehicles"
    id: Mapped[int] = mapped_column(primary_key=True)
    surucu_id: Mapped[int] = mapped_column(ForeignKey("users.id"))
    marka: Mapped[str] = mapped_column(String(60)); model: Mapped[str] = mapped_column(String(60))
    yil: Mapped[int] = mapped_column(Integer); plaka: Mapped[str] = mapped_column(String(20))
    koltuk: Mapped[int] = mapped_column(Integer); temizlik: Mapped[float] = mapped_column(default=5.0)
    konfor: Mapped[float] = mapped_column(default=5.0); guvenlik: Mapped[float] = mapped_column(default=5.0)
    foto_url: Mapped[str] = mapped_column(Text, default="")
class Trip(Base):
    __tablename__ = "trips"
    id: Mapped[int] = mapped_column(primary_key=True)
    surucu_id: Mapped[int] = mapped_column(ForeignKey("users.id"))
    arac_id: Mapped[int] = mapped_column(ForeignKey("vehicles.id"))
    kalkis_il: Mapped[str] = mapped_column(String(40)); kalkis_ilce: Mapped[str] = mapped_column(String(60))
    varis_il: Mapped[str] = mapped_column(String(40)); varis_ilce: Mapped[str] = mapped_column(String(60))
    kalkis_zamani: Mapped[datetime] = mapped_column(DateTime)
    bos_koltuk: Mapped[int] = mapped_column(Integer); bagaj_kg: Mapped[int] = mapped_column(default=20)
    kadin_aile_oncelik: Mapped[bool] = mapped_column(default=False)
    evcil_izin: Mapped[bool] = mapped_column(default=False); sigara_izin: Mapped[bool] = mapped_column(default=False)
    min_puan: Mapped[float] = mapped_column(default=0.0); fiyat_tl: Mapped[float] = mapped_column(default=0.0)
    guzergah: Mapped[str] = mapped_column(Text, default="[]")
    molalar: Mapped[str] = mapped_column(Text, default="[]")
    mesafe_km: Mapped[float] = mapped_column(default=0.0); sure_dk: Mapped[int] = mapped_column(default=0)
    durum: Mapped[str] = mapped_column(String(20), default="planli")
class Booking(Base):
    __tablename__ = "bookings"
    id: Mapped[int] = mapped_column(primary_key=True)
    trip_id: Mapped[int] = mapped_column(ForeignKey("trips.id"))
    yolcu_id: Mapped[int] = mapped_column(ForeignKey("users.id"))
    koltuk: Mapped[int] = mapped_column(default=1); durum: Mapped[str] = mapped_column(String(20), default="bekliyor")
class Rating(Base):
    __tablename__ = "ratings"
    id: Mapped[int] = mapped_column(primary_key=True)
    trip_id: Mapped[int] = mapped_column(ForeignKey("trips.id"))
    veren_id: Mapped[int] = mapped_column(ForeignKey("users.id"))
    alan_id: Mapped[int] = mapped_column(ForeignKey("users.id"))
    puan: Mapped[int] = mapped_column(Integer); yorum: Mapped[str] = mapped_column(Text, default="")
class ShareLink(Base):
    __tablename__ = "share_links"
    id: Mapped[int] = mapped_column(primary_key=True)
    trip_id: Mapped[int] = mapped_column(ForeignKey("trips.id"))
    kod: Mapped[str] = mapped_column(String(16), unique=True)
class AuditLog(Base):
    __tablename__ = "audit_logs"
    id: Mapped[int] = mapped_column(primary_key=True)
    admin_id: Mapped[int] = mapped_column(Integer); islem: Mapped[str] = mapped_column(String(200))
    zaman: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)
class Message(Base):
    __tablename__ = "messages"
    id: Mapped[int] = mapped_column(primary_key=True)
    trip_id: Mapped[int] = mapped_column(ForeignKey("trips.id"))
    gonderen: Mapped[int] = mapped_column(Integer); metin: Mapped[str] = mapped_column(Text)
