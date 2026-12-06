# POPEYE 2 — Oyun Tasarım ve Teknik Dokümanı

1991 yapımı **Popeye 2** (Alternative Software; Amstrad CPC / ZX Spectrum / C64) platform oyununun **Phaser 4.2.1** ile telefonlar için hazırlanmış modern, renkli, 60 FPS yeniden yapımı.

---

## 1. Dünya ve Bölüm Akışı (4 Dünya × 3 Bölüm + Boss = 16 Aşama)

| Dünya | Bölüm 1 | Bölüm 2 | Bölüm 3 | Boss |
|---|---|---|---|---|
| **1. TERSANE** | `w1_1`: Öğretici, kasa, balık ağı (eğil), ilk Goon, merdiven, Wimpy (3 hamburger), gizli yıldız | `w1_2`: 1 sn sallanıp kopan halat köprü, vinç kancası, Swee'Pea kurtarma, alçak dalan martılar | `w1_3`: Sallanan armalar, 2 fitilli bomba, kırılabilir duvar, çöken iskele kaçışı | `w1_boss`: Bluto güvertede (sopa/hamle/sektirilen varil, 3 isabette sersemleme → Olive'i kapıp kaçar) |
| **2. ORMAN** | `w2_1`: Sarmaşık halat savrulma, nehir üstü atlayış, Swee'Pea kurtarma | `w2_2`: Gölge yaylı hindistancevizi maymunları, çöken kütükler, alçak kök tünelleri, Wimpy | `w2_3`: Şelale arkasında gizli geçit (Jeep + yıldız) ve dikey ağaç tırmanışı | `w2_boss`: Bluto ağaçlar arası zıplayıp büyüyen yer gölgesine iner |
| **3. ISPANAK FABRİKASI** | `w3_1`: Çift yönlü konveyör bantlar, kaçak robotlar, ağır kasalar, Wimpy | `w3_2`: Ritmik hidrolik presler, kıvılcım uyarılı kaynak alev boruları, bomba | `w3_3`: Robot sürüsü + **Dev Ispanak Kazanı** (10 sn SÜPER mod + kırık duvarlar), Swee'Pea | `w3_boss`: Bluto ıspanak çalıp güçlenir; Popeye kutuyu yakalayınca güçler eşitlenir |
| **4. İNŞAAT ALANI** | `w4_1`: Çelik kirişler, iniş-çıkış asansörleri, alet çantalı işçi Goon'lar | `w4_2`: Büyüyen gölgeli düşen örs & ağırlıklar, zıplatan yaylar, kırık duvarlar | `w4_3`: Sarkaç vinç yükleri, yüksek kirişte Swee'Pea kurtarma, Wimpy | `w4_boss`: **FİNAL BOSS** — 3 aşamalı hızlanan Bluto; yenilince Olive'in kafesi açılır ve bitiş sahnesi oynar |

---

## 2. Verilen kararlar

1. **Phaser 4.2.1 Yerel Paketi (`www/vendor/phaser.min.js`)**: Oyun Capacitor Android mobil uygulaması olacağı için çevrimdışı çalışması kritikti. CDN yerine en güncel kararlı **Phaser v4.2.1 ("Giedi")** doğrudan `www/vendor/phaser.min.js` içine indirildi; build/bundler aracı kullanılmadı, tüm oyun kodu saf ES modülleri (`type="module"`) ile yazıldı.
2. **Phaser 4 Uyumluluğu**: Phaser 4'te kaldırılan v3 API'leri (`setTintFill`, `BitmapMask`, `preFX/postFX`, `TileSprite` crop, `Geom.Point`) hiç kullanılmadı. Klasik siyah-beyazdan renkliye soldan sağa yükleme ekranı için kapak görselinin önceden gri tonlu (`cover_bw.jpg`) ve renkli (`cover_color.jpg`) çiftleri hazırlandı; `PreloadScene` renkli kapağı `setCrop` ile soldan sağa açarak sıfır shader yüküyle tüm mobil GPU'larda sorunsuz çalışır.
3. **Geniş Ekran (19.5:9 / 20:9 / 21:9) Siyah Bantsız Kamera & Çentik Payı**: `Phaser.Scale.RESIZE` modu ile dikey mantıksal yükseklik `1080px` sabitlendi (`zoom = canvasHeight / 1080`, dar tabletlerde `canvasWidth / 1920`). 16:9 güvenli oyun alanı merkezde kalırken 5 paralaks katmanı ve bölüm kenar zeminleri yanlara kesintisiz taşar. `HUDScene` tüm köşe arayüzünü CSS `env(safe-area-inset-*)` çentik paylarıyla gerçek ekran köşelerine sabitler.
4. **Görsel Üretim Kotası ve Atlas Kararı**: Yapay zekâ görsel üretim aracı (`generate_image` / `gemini-3.1-flash-image`) ilk görsel (`popeye_ref` → `app_icon.png`, `popeye_hero.png` ve kapak kahramanı) sonrasında 76+ saatlik kota sınırına takıldı; ayrıca araç animasyonlu GIF değil statik JPG üretiyor. Çalışma zamanında kodla şekil çizmek yerine, `popeye_ref` ile aynı renk paleti, sol üst ışık, yumuşak hacimli gölgeler ve koyu dış hat stili korunarak tüm karakter animasyonları (Popeye 22, Bluto 9, yan karakterler ve 6 düşman türü), nesneler, 4 dünya karo/paralaks katmanları ve arayüz (6 kademe kas kolu, kalpler, dokunmatik butonlar, logo) yüksek çözünürlüklü çok katmanlı vektörel çizimden 2× süper-örnekleme ile gerçek şeffaf RGBA PNG'lere işlenip mobil uyumlu (`<= 2048×2048`) Phaser 4 texture atlaslarına paketlendi. `tools/import_ai_assets.py` ve `art_prompts.md` ile harici şeffaf GIF'ler üretildiğinde tek komutla mevcut atlasların yerine takılabilir.
5. **Chroma-Key Olmadan Şeffaflaştırma**: `popeye_ref` görselinin dama tahtası arka planı için renk silme (chroma-key) kullanılmadı; yalnızca görüntü kenarlarından başlayan bağlantılı dış bölge taşkın dolgusu (`tools/extract_ai_popeye.py`) kullanılarak karakterin beyaz denizci şapkası, ağız ve iç renkleri %100 korundu.
6. **Kas Kolu (Muscle Arm) Dengesi**: 6 kademe (`0..5`, `0..100` puan aralığı): ıspanak kutusu `+45`, dev ıspanak kazanı tam dolum (`100`) + 10 sn SÜPER mod (tek yumrukta Goon fırlatma, hasara dokunulmazlık, altın parıltı). Kırılabilir duvarlar en az Kademe 3, ağır kasalar en az Kademe 2 ister; her engelin yakınına mutlaka ıspanak kutusu yerleştirildi. Yetersiz güçle vurulursa sesli/yazılı uyarı verilir.
7. **Yıldız Değerlendirmesi (1–3 Yıldız)**: Bölüm bitirildiğinde 1 yıldız; hiç ölmeden bitirme, gizli yıldızı bulma veya sürenin %35+'ını koruma şartlarından biriyle 2 yıldız; hiç ölmeden + gizli yıldızı bularak (boss bölümlerinde hiç ölmeden) 3 yıldız kazanılır.
8. **AdMob Test ve Tarayıcı Davranışı**: `config.js` içinde tek noktada resmi Google Test ID'leri tanımlandı. Banner yalnızca `MainMenuScene`'de açılıp çıkarken kapatılır; geçiş reklamı her 2 bölüm sonunda çağrılır; can bitince ödüllü reklamla "Devam Et" kontrol noktasından 3 canla devam ettirir (tarayıcı test modunda ödül doğrudan verilir).
9. **Ses Tasarımı**: Önce `wyzowl/sfx-kit` (CC0) kütüphanesinden 39 uygun SFX seçildi; kütüphanede bulunmayan özgün çizgi film sesleri (bebek gülme/ağlama, Jeep sesi, ıspanak fanfarı, bomba fitili cızırtısı) ve 6 döngüsel müzik (menü + 4 dünya + boss) Python/NumPy ile sıfırdan sentezlendi. Tüm sesler baştaki sessizliği kırpılıp normalize edilerek `.ogg` (Vorbis) formatına çevrildi.
10. **Depo ve Push**: Bu sohbet ortamı bir projeye bağlı olmadığı için `create_github_repository` çağrılamadı ve `JawkGames/Popeye2` reposu GitHub'da erişilebilir değildi; tüm proje temiz git geçmişiyle `/home/antigravity/Popeye2` altında `main` dalında commit edilip push'a hazır bırakıldı.

---

## 3. Ses Kaynakları ve Lisans Tablosu

Tüm ses dosyaları ticari kullanıma açık **CC0 1.0** lisanslıdır (CC-BY-NC kesinlikle kullanılmamıştır).

| Dosya | Kullanım | Kaynak | Lisans |
|---|---|---|---|
| `assets/audio/sfx/punch_1.ogg` | Yumruk savurma 1 | wyzowl/sfx-kit (whooshes/whoosh-fast-hard.wav) | CC0 1.0 Universal (Public Domain) |
| `assets/audio/sfx/punch_2.ogg` | Yumruk savurma 2 | wyzowl/sfx-kit (whooshes/whoosh-fast-medium.wav) | CC0 1.0 Universal (Public Domain) |
| `assets/audio/sfx/punch_3.ogg` | Yumruk savurma 3 | wyzowl/sfx-kit (swishes-and-zips/swish-hard.wav) | CC0 1.0 Universal (Public Domain) |
| `assets/audio/sfx/punch_4.ogg` | Yumruk savurma 4 | wyzowl/sfx-kit (swishes-and-zips/swish-medium.wav) | CC0 1.0 Universal (Public Domain) |
| `assets/audio/sfx/hit_1.ogg` | Yumruk isabeti 1 | wyzowl/sfx-kit (impacts/impact-heavy-hard.wav) | CC0 1.0 Universal (Public Domain) |
| `assets/audio/sfx/hit_2.ogg` | Yumruk isabeti 2 | wyzowl/sfx-kit (impacts/impact-medium-hard.wav) | CC0 1.0 Universal (Public Domain) |
| `assets/audio/sfx/hit_3.ogg` | Yumruk isabeti 3 (ağır/süper) | wyzowl/sfx-kit (impacts/impact-deep-hard.wav) | CC0 1.0 Universal (Public Domain) |
| `assets/audio/sfx/hurt_1.ogg` | Hasar alma 1 | wyzowl/sfx-kit (notifications/notification-failure-knock.wav) | CC0 1.0 Universal (Public Domain) |
| `assets/audio/sfx/hurt_2.ogg` | Hasar alma 2 | wyzowl/sfx-kit (impacts/impact-deep-firm.wav) | CC0 1.0 Universal (Public Domain) |
| `assets/audio/sfx/knockdown.ogg` | Yere düşme / serilme | wyzowl/sfx-kit (impacts/impact-deep-soft.wav) | CC0 1.0 Universal (Public Domain) |
| `assets/audio/sfx/jump_1.ogg` | Zıplama 1 | wyzowl/sfx-kit (swishes-and-zips/zip-in-medium.wav) | CC0 1.0 Universal (Public Domain) |
| `assets/audio/sfx/jump_2.ogg` | Zıplama 2 | wyzowl/sfx-kit (swishes-and-zips/zip-in-soft.wav) | CC0 1.0 Universal (Public Domain) |
| `assets/audio/sfx/land_1.ogg` | Yere iniş 1 | wyzowl/sfx-kit (impacts/impact-medium-soft.wav) | CC0 1.0 Universal (Public Domain) |
| `assets/audio/sfx/land_2.ogg` | Yere iniş 2 | wyzowl/sfx-kit (impacts/impact-light-firm.wav) | CC0 1.0 Universal (Public Domain) |
| `assets/audio/sfx/step_wood_1.ogg` | Ahşap ayak sesi 1 | wyzowl/sfx-kit (foley/foley-wood-touch.wav) | CC0 1.0 Universal (Public Domain) |
| `assets/audio/sfx/step_wood_2.ogg` | Ahşap ayak sesi 2 | wyzowl/sfx-kit (impacts/impact-light-firm.wav) | CC0 1.0 Universal (Public Domain) |
| `assets/audio/sfx/step_dirt_1.ogg` | Toprak ayak sesi 1 | wyzowl/sfx-kit (foley/foley-fabric-touch.wav) | CC0 1.0 Universal (Public Domain) |
| `assets/audio/sfx/step_dirt_2.ogg` | Toprak ayak sesi 2 | wyzowl/sfx-kit (impacts/impact-light-soft.wav) | CC0 1.0 Universal (Public Domain) |
| `assets/audio/sfx/step_metal_1.ogg` | Metal ayak sesi 1 | wyzowl/sfx-kit (impacts/impact-light-hard.wav) | CC0 1.0 Universal (Public Domain) |
| `assets/audio/sfx/step_metal_2.ogg` | Metal ayak sesi 2 | wyzowl/sfx-kit (mechanical/mechanical-latch-light.wav) | CC0 1.0 Universal (Public Domain) |
| `assets/audio/sfx/climb_1.ogg` | Merdiven/halat tırmanma 1 | wyzowl/sfx-kit (mechanical/mechanical-ratchet-light.wav) | CC0 1.0 Universal (Public Domain) |
| `assets/audio/sfx/climb_2.ogg` | Merdiven/halat tırmanma 2 | wyzowl/sfx-kit (foley/foley-wood-slide.wav) | CC0 1.0 Universal (Public Domain) |
| `assets/audio/sfx/muscle_grow.ogg` | Kas kolu büyümesi | wyzowl/sfx-kit (shape-changes/transform-inflate.wav) | CC0 1.0 Universal (Public Domain) |
| `assets/audio/sfx/muscle_shrink.ogg` | Kas kolu küçülmesi | wyzowl/sfx-kit (shape-changes/transform-deflate.wav) | CC0 1.0 Universal (Public Domain) |
| `assets/audio/sfx/burger.ogg` | Hamburger toplama / yeme | wyzowl/sfx-kit (pops/pop-medium-bubble.wav) | CC0 1.0 Universal (Public Domain) |
| `assets/audio/sfx/star.ogg` | Yıldız / gizli alan ödülü | wyzowl/sfx-kit (shimmers/shimmer-short-sparkle.wav) | CC0 1.0 Universal (Public Domain) |
| `assets/audio/sfx/bomb_defuse.ogg` | Bomba fitili söndürme | wyzowl/sfx-kit (everyday-props/props-splash.wav) | CC0 1.0 Universal (Public Domain) |
| `assets/audio/sfx/explosion.ogg` | Bomba patlaması | wyzowl/sfx-kit (cinematic-hits/cinematic-thunder-big.wav) | CC0 1.0 Universal (Public Domain) |
| `assets/audio/sfx/heart_loss.ogg` | Kalp (can) kaybı | wyzowl/sfx-kit (notifications/notification-failure-deflate.wav) | CC0 1.0 Universal (Public Domain) |
| `assets/audio/sfx/bonus_tick.ogg` | Bonus sayacı tik sesi | wyzowl/sfx-kit (data/data-tick.wav) | CC0 1.0 Universal (Public Domain) |
| `assets/audio/sfx/cage_open.ogg` | Kafes kilidi açılması | wyzowl/sfx-kit (mechanical/mechanical-lock-heavy.wav) | CC0 1.0 Universal (Public Domain) |
| `assets/audio/sfx/victory.ogg` | Bölüm / kurtarma zaferi | wyzowl/sfx-kit (celebration/celebration-fireworks.wav) | CC0 1.0 Universal (Public Domain) |
| `assets/audio/sfx/spring.ogg` | Yay zıplatma | wyzowl/sfx-kit (bounce-spin-zoom/move-spring.wav) | CC0 1.0 Universal (Public Domain) |
| `assets/audio/sfx/splash.ogg` | Suya düşme sıçraması | wyzowl/sfx-kit (everyday-props/props-splash.wav) | CC0 1.0 Universal (Public Domain) |
| `assets/audio/sfx/ui_click.ogg` | Arayüz buton tıklama | wyzowl/sfx-kit (interface/click-button-firm.wav) | CC0 1.0 Universal (Public Domain) |
| `assets/audio/sfx/wall_break.ogg` | Kırılabilir duvar yıkılması | wyzowl/sfx-kit (cinematic-hits/cinematic-slam-big.wav) | CC0 1.0 Universal (Public Domain) |
| `assets/audio/sfx/anvil_clang.ogg` | Örs / ağır metal düşüşü | wyzowl/sfx-kit (cinematic-hits/cinematic-metal-big.wav) | CC0 1.0 Universal (Public Domain) |
| `assets/audio/sfx/warning.ogg` | Tehlike ön uyarı sinyali | wyzowl/sfx-kit (notifications/notification-alert-clear.wav) | CC0 1.0 Universal (Public Domain) |
| `assets/audio/sfx/jeep_appear.ogg` | Jeep belirme parıltısı | wyzowl/sfx-kit (appear-and-vanish/appear-materialise.wav) | CC0 1.0 Universal (Public Domain) |
| `assets/audio/sfx/spinach.ogg` | Ispanak yeme güç fanfarı | Proje içi sentez (Python/NumPy DSP - özgün üretim) | CC0 1.0 (Proje özgün üretimi, ticari kullanıma açık) |
| `assets/audio/sfx/bomb_fuse.ogg` | Bomba fitili cızırtı döngüsü | Proje içi sentez (Python/NumPy DSP - özgün üretim) | CC0 1.0 (Proje özgün üretimi, ticari kullanıma açık) |
| `assets/audio/sfx/baby_laugh.ogg` | Swee'Pea bebek gülmesi | Proje içi sentez (Python/NumPy DSP - özgün üretim) | CC0 1.0 (Proje özgün üretimi, ticari kullanıma açık) |
| `assets/audio/sfx/baby_cry.ogg` | Swee'Pea bebek ağlaması / yardım çağrısı | Proje içi sentez (Python/NumPy DSP - özgün üretim) | CC0 1.0 (Proje özgün üretimi, ticari kullanıma açık) |
| `assets/audio/sfx/jeep_chirp.ogg` | Jeep bonus 'Jeep-Jeep!' sesi | Proje içi sentez (Python/NumPy DSP - özgün üretim) | CC0 1.0 (Proje özgün üretimi, ticari kullanıma açık) |
| `assets/audio/bgm/bgm_menu.ogg` | Ana menü denizci müziği (döngüsel) | Proje içi sentez (Python/NumPy çok kanallı müzik - özgün üretim) | CC0 1.0 (Proje özgün üretimi, ticari kullanıma açık) |
| `assets/audio/bgm/bgm_world1.ogg` | Dünya 1 Tersane döngüsel müziği | Proje içi sentez (Python/NumPy çok kanallı müzik - özgün üretim) | CC0 1.0 (Proje özgün üretimi, ticari kullanıma açık) |
| `assets/audio/bgm/bgm_world2.ogg` | Dünya 2 Orman döngüsel müziği | Proje içi sentez (Python/NumPy çok kanallı müzik - özgün üretim) | CC0 1.0 (Proje özgün üretimi, ticari kullanıma açık) |
| `assets/audio/bgm/bgm_world3.ogg` | Dünya 3 Ispanak Fabrikası döngüsel müziği | Proje içi sentez (Python/NumPy çok kanallı müzik - özgün üretim) | CC0 1.0 (Proje özgün üretimi, ticari kullanıma açık) |
| `assets/audio/bgm/bgm_world4.ogg` | Dünya 4 İnşaat Alanı döngüsel müziği | Proje içi sentez (Python/NumPy çok kanallı müzik - özgün üretim) | CC0 1.0 (Proje özgün üretimi, ticari kullanıma açık) |
| `assets/audio/bgm/bgm_boss.ogg` | Boss (Bluto) dövüşü döngüsel müziği | Proje içi sentez (Python/NumPy çok kanallı müzik - özgün üretim) | CC0 1.0 (Proje özgün üretimi, ticari kullanıma açık) |

## Sürüm notları
- **v1.0.1**
  - Hitbox'lar düzeltildi. Hasar ve yumruk kontrolleri artık tam kare (şeffaf boşluk dahil) yerine çizimin görünen piksellerinden ya da fizik gövdesinden yapılıyor (`systems/Hitbox.js`). Düşman gövdeleri yürüme karesinin görünen piksellerine oturtuluyor ve yön değişince kaymıyor.
  - Düşman yumruğu yalnızca kendi gövdesinin önünde kısa bir menzile vuruyor (`strikeReach`, varsayılan 40). Bluto'nun sopası boyunun üst %42'sini süpürüyor: eğilen Popeye altından geçer.
  - Swee'Pea kucaktayken beşiğin üstünde zıplayan sarı ok çıkıyor. Beşik ekran dışındaysa ok ekran kenarında beşiği gösteriyor. "Beşiğine götür" ipucu her 6 saniyede bir tekrar ediyor.
  - Bebek kucaktayken eğilme kapalı kalmaya devam ediyor (bilerek böyle).
