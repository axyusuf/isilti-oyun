# Işıltı — Ateşböceğinin gece yolculuğu

Telefonda oynanan, özgün bir 2D animasyonlu oyun (Expo SDK 58 + React Native Skia + Reanimated).

**Oynanış:** Gece ormanında küçük bir ateşböceğisin.
- Ekrana **basılı tut** → yükselirsin, **bırak** → alçalırsın.
- Işığın zamanla azalır. **Işık kürelerini** topla ki sönmesin.
  - Altın yıldızlar daha fazla puan verir.
  - Işık azaldıkça ekran kararır.
- Dikenli **dallara**, ağından sarkan **örümceklere** ve **yarasalara** çarpma. Yere de düşme.
- **Skor** = metre + ışık × 2 + altın × 10.
- Topladığın ışıklar (✦) birikir; **7 ateşböceği rengi** bunlarla açılır: Okyanus, Gül, Ateş, Ametist, Altın, Gökkuşağı.
- Rekor, bakiye, renkler ve ses/titreşim ayarları telefonda saklanır. İnternet gerekmez, hesap yok, reklam yok, veri toplanmaz.

## 1) Expo Go ile telefonda dene

1. Telefona Play Store'dan **Expo Go** uygulamasını kur.
2. Telefon ve bilgisayar **aynı Wi-Fi** ağında olsun.
3. Bu klasörde **`EXPO-GO-BASLAT.bat`** dosyasına çift tıkla.
   - Bu, `scripts/expo-go.ps1` dosyasını çalıştırır ve sunucuyu 8083 portunda başlatır.
4. Expo Go'yu aç → **Scan QR code** → terminaldeki QR'ı okut.
   - Terminal kaydıysa `expo-go-qr.png` dosyasını okutabilirsin.
   - Ya da adresi elle gir: `exp://<bilgisayarın-yerel-IP-adresi>:8083` (terminalde yazar).
5. İlk açılış 20–60 sn sürebilir (paket telefona iniyor).

> Bağlanmazsa:
> - Windows güvenlik duvarı Node'a izin istediyse "Özel ağ"a izin ver.
> - Modem misafir ağındaysan normal ağa geç.
> - Telefonda mobil veriyi kapatıp tekrar dene.

Komut satırından:

```powershell
. .\scripts\dev-env.ps1      # proje içi Node 22 (Expo 58 için şart)
npx expo start --lan --port 8083
```

## 2) Geliştirici komutları

```powershell
. .\scripts\dev-env.ps1
npm test                 # oyun motoru testleri
npx tsc --noEmit         # tip denetimi
npm run web              # tarayıcıda dene (Space / Yukarı ok ile oynanır)
npm run sesler           # ses efektlerini yeniden üret (assets/sesler)
python scripts/ikon-uret.py   # ikon + açılış + mağaza görsellerini yeniden üret
```

- **Motor testleri:** RNG belirlenimi, fizik, ışık, çarpışma ve ölüm sebepleri kontrol edilir.
  - Bir otomatik pilot 16 farklı haritada oynar ve oyunun ortalama ≥ 250 m'de çözülebilir olduğunu doğrular.

## 3) Google Play'de yayınlama

Paket adı: **`com.axyusuf.isilti`** (değiştirmek istersen `app.json` → `android.package`; ilk yüklemeden sonra değişmez).

1. **Expo hesabı:** `npx eas-cli login` (ücretsiz hesap yeterli).
2. **Test APK'sı** (telefona doğrudan kurulur):
   ```powershell
   . .\scripts\dev-env.ps1
   npx eas-cli build -p android --profile preview
   ```
3. **Mağaza paketi (AAB):**
   ```powershell
   npx eas-cli build -p android --profile production
   ```
   - İmza anahtarını EAS üretir ve saklar. "Generate a new keystore" sorusuna **Yes** de.
4. **Play Console:** https://play.google.com/console
   - Geliştirici hesabı tek seferlik **25 $**.
   - Uygulama oluştur → "Oyun" → Ücretsiz.
   - **Mağaza girişi:** metinler `store/magaza-metinleri.md`, görseller `store/` klasöründe.
     - `play-ikon-512.png`
     - `play-one-cikan-1024x500.png`
     - En az 2 telefon ekran görüntüsü (Expo Go'da oynarken al).
   - **Gizlilik politikası:** `store/gizlilik-politikasi.md`.
     - Bunu bir web sayfasında yayınla, örneğin GitHub Pages veya Google Sites, ve linkini gir.
   - **Veri güvenliği formu:** "Veri toplanmıyor / paylaşılmıyor" seçeneğini işaretle.
   - **İçerik derecelendirmesi:** anketi doldur. Şiddet yok, kumar yok → PEGI 3 / Herkes.
   - **Hedef kitle:** 13+ seç. Çocuklara yönelik seçersen "Aileler" politikası devreye girer.
   - **Reklam:** "Reklam içermiyor".
5. **Kapalı test şartı:** 2023 sonrası açılan **kişisel** geliştirici hesaplarında üretime çıkmadan önce **en az 12 test kullanıcısı 14 gün boyunca** kapalı testte olmalı.
   - Kapalı test kanalına AAB'yi yükle ve test kullanıcılarının e-postalarını ekle.
   - 14 gün sonra "Üretime erişim başvurusu" yap.
6. AAB'yi doğrudan gönderme (isteğe bağlı): `npx eas-cli submit -p android --profile production`.
   - Bunun için bir Google servis hesabı JSON'u gerekir. İlk yüklemeyi Play Console'dan elle yapmak daha kolay.

**Yeni sürüm:** `app.json` içindeki `version` değerini artır (ör. 1.0.1).
- `versionCode` değerini EAS kendisi artırır: `eas.json` içinde `autoIncrement` açık.

## Klasör yapısı

```
index.ts                 giriş → src/baslat.ts (telefon) / src/baslat.web.ts (web: önce Skia/CanvasKit yüklenir)
src/App.tsx              ekranlar: menü, oyun + HUD, duraklatma, oyun sonu, renk dükkânı
src/oyun/motor.ts        oyun motoru (fizik, desen üretimi, çarpışma) — UI thread worklet'leri
src/oyun/ciz.ts          Skia çizim katmanı (gökyüzü, ay, tepeler, ağaçlar, dallar, örümcek, yarasa, ateşböceği…)
src/oyun/OyunAlani.tsx   oyun döngüsü (useFrameCallback) + Skia Canvas
src/profil.ts            rekor / bakiye / renkler (AsyncStorage)
src/renkler.ts           ateşböceği renkleri ve fiyatları
src/sesler.ts            ses efektleri (expo-audio) + titreşim (expo-haptics)
scripts/                 ses üretici, ikon üretici, Expo Go başlatıcı, QR
store/                   Play Store görselleri, metinleri, gizlilik politikası
test/motor.test.mjs      motor testleri
```

- Oyun döngüsü ve çizim **UI thread** üzerinde çalışır (Reanimated worklet + Skia `createPicture`).
  - Bu yüzden JS tarafı meşgul olsa bile oyun akıcı kalır.
- Tüm grafikler kodla çizilir; dışarıdan görsel kullanılmaz.
- Ses efektleri `scripts/ses-uret.mjs` ile sentezlenir, yani tamamen özgündür (telif sorunu yok).
