# Popeye 2 (Phaser 4 Mobile Remake)

1991 yapımı **Popeye 2** (Alternative Software) platform oyununun **Phaser 4.2.1** ve **Capacitor Android** ile hazırlanmış modern, renkli ve akıcı mobil yeniden yapımı.

- **Paket Adı:** `com.jawk.popeye2`
- **Oyun Klasörü:** `www/` (saf JavaScript ES modülleri, build aracı yok)
- **Hedef:** Android (APK / AAB), 60 FPS, yatay gerçek immersive tam ekran

---

## 1) Yerel Web Testi (Tarayıcıda Deneme)

Build aracı yoktur; `www/` klasörünü herhangi bir statik sunucuyla açmanız yeterlidir:

```bash
# Node.js ile
npx http-server www -p 8080 -c-1

# veya Python 3 ile
python3 -m http.server 8080 --directory www
```

Ardından tarayıcıda `http://localhost:8080/` adresini açın.

### PC Kontrolleri
- **Ok Tuşları (veya WASD):** Hareket, eğilme (Aşağı), merdiven/halat tırmanma (Yukarı)
- **Space:** Zıplama (kısa bas = alçak, uzun bas = yüksek)
- **J (veya Z / X):** Yumruk (2 vuruşluk kombo, eğik yumruk, havada tekme)
- **Esc / P:** Duraklat
- **Dokunmatik Butonlar:** PC ekranında da görünür ve fare/dokunmatikle doğrudan test edilebilir.
- **Gamepad:** `gamepadconnected` olayı tetiklendikten sonra otomatik çalışır.

---

## 2) Sözdizimi Kontrolü

Tüm JS modüllerini doğrulamak için:

```bash
npm run check
# veya doğrudan:
find www/js -name '*.js' -print0 | xargs -0 -n1 node --check
```

---

## 3) AdMob Gerçek Reklam Kimliklerini Girme

Yayın öncesi Google Test ID'lerini kendi canlı AdMob kimliklerinizle değiştirin:
1. **`www/js/config.js`** → `CONFIG.admob.ids` (tek nokta):
   - `androidAppId`, `bannerMenu`, `interstitialLevel`, `rewardedContinue` ve `testing: false`
2. **`android/app/src/main/AndroidManifest.xml`** → `com.google.android.gms.ads.APPLICATION_ID` meta-data değeri.

---

## 4) Capacitor Android (APK ve Play Store AAB) Derleme Adımları

Önkoşullar: **Node.js 20+**, **JDK 17**, **Android Studio / Android SDK 35**.

```bash
# 1. Capacitor bağımlılıklarını kur
npm install

# 2. Android platformunu senkronize et (ilk kez ekliyorsanız önce: npx cap add android)
npx cap sync android

# 3. android/ klasöründeki özel ayarların korunduğunu doğrulayın:
#    - com.jawk.popeye2
#    - MainActivity.java (gerçek immersive fullscreen + shortEdges notch)
#    - AndroidManifest.xml (sensorLandscape + tüm donanım uses-feature required="false")
#    - build.gradle (minifyEnabled true, shrinkResources true — R8)
#    - proguard-rules.pro (Capacitor & AdMob keep kuralları)
```

### Debug APK Alma
```bash
cd android
./gradlew assembleDebug
# Çıktı: android/app/build/outputs/apk/debug/app-debug.apk
```

### Play Store Release AAB Alma (İmzalı, R8 Küçültmeli)
1. Release keystore oluşturun (ilk kez):
   ```bash
   keytool -genkey -v -keystore popeye2-release.jks -keyalg RSA -keysize 2048 -validity 10000 -alias popeye2
   ```
2. `android/app/build.gradle` içine `signingConfigs { release { ... } }` bloğunu ekleyin (keystore dosyasını git'e **eklemeyin**).
3. Release AAB paketini derleyin:
   ```bash
   cd android
   ./gradlew bundleRelease
   # Çıktı: android/app/build/outputs/bundle/release/app-release.aab
   ```

---

## 5) Yapay Zekâ GIF / Sprite Paketi Değiştirme (İsteğe Bağlı)

`art_prompts.md` dosyasındaki hazır prompt'larla harici şeffaf GIF'ler üretip `art_source/<karakter>/<hareket>.gif` klasörüne koyduktan sonra tek komutla Phaser 4 atlasını yeniden paketleyebilirsiniz:

```bash
python3 tools/import_ai_assets.py popeye 188
```

Oyun kodunda hiçbir değişiklik gerekmez.
