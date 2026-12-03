# Yol Arkadasi (81 il/ilce yolculuk + canli takip + Super Admin)

## ZIP icindekiler
- mobile_flutter : Flutter mobil uygulama (arama, sefer detay, canli harita, SOS, profil/puan)
- backend_fastapi : FastAPI + SQLAlchemy + WebSocket canli konum (PostgreSQL+PostGIS, Redis)
- admin_web : Super Admin paneli (React, 2FA giris, canli harita, onay/askiya alma, audit log)
- data/il_ilce.json : 81 il + tum ilceler
- .github/workflows/build-apk.yml : GitHub'a push edince otomatik APK uretir

## GitHub'a yukleyip APK indirme (5 dakika)
1. github.com'da yeni bos repo ac (ornek: yol-arkadasi)
2. Bu ZIP'i ac, tum dosyalari repo'ya yukle (webden Add file > Upload files)
3. Actions sekmesine gir > "APK Uret" > Run workflow (ilk push'ta otomatik calisir)
4. 5-10 dk sonra ilgili calismaya gir > Artifacts > yol-arkadasi-apk > app-release.apk indir
5. Telefona gonderip kur (Bilinmeyen uygulamalara izin ver)

## Yerel calistirma
Backend: cd backend_fastapi && pip install -r requirements.txt && uvicorn app.main:app --reload
Mobil: cd mobile_flutter && flutter pub get && flutter run
Admin: cd admin_web && npm install && npm run dev (veya index.html'i dogrudan ac)
