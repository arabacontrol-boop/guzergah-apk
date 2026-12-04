# Güzergâh — GitHub'dan APK üretme

Bu klasör, yolcu/sürücü uygulamasını telefona kurulabilir APK'ya çeviren Capacitor projesidir.
Sunucu (backend) telefonda çalışmaz; uygulama backend yokken demo verisiyle (tarayıcı hafızası) çalışır.
Harita ve il/ilçe araması internet ister.

## Adımlar (ücretsiz, ~10 dakika)

1. github.com/new adresinde yeni bir repo aç (örn. `guzergah-apk`, Public olması yeterli).
2. Bu zipten çıkan TÜM dosya/klasörleri repo ana dizinine yükle (Add file → Upload files, klasörleri sürükle-bırak).
3. Repo üstünde **Actions** sekmesine gir → soldan **APK üret** → **Run workflow** (push yaptıysan otomatik başlamış olabilir).
4. İş bitince (yeşil tik, ~5-8 dk) sayfanın altındaki **Artifacts → guzergah-apk** dosyasını indir.
5. İçindeki `app-debug.apk` dosyasını telefona kopyala/kur (kurulumda "bilinmeyen kaynak" izni ister).

## Notlar

- Bu **debug APK**'dır: kişisel kullanım/test içindir, Play Store'a konmaz.
  Play Store için release imza + AAB gerekir (ayrı iş).
- Uygulama adı: Güzergâh • Paket: com.guzergah.app (capacitor.config.json'dan değişir).
- Backend yayına girince uygulama yine çalışır; API adresi eklendiğinde kod tarafı güncellenir.
- Admin paneli (control.html) bu APK'da YOKTUR — bilerek ayrı tutuldu, Netlify'da kalır.
