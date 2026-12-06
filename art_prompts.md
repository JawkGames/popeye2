# Popeye 2 — Yapay Zekâ Görsel Üretim Promptları

Aşağıdaki stil ön eki **her promptun başına aynen eklenir**:

> `Modern renkli 2D mobil oyun çizimi, parlak çizgi film stili, yumuşak hacimli gölgeler, ışık sol üstten, temiz koyu dış hat, canlı doygun renkler, yandan görünüm, ŞEFFAF arka plan (transparent PNG/GIF, alpha), yer gölgesi yok, yazı yok.`

Her karakterin ilk referans görseli (`www/assets/ui/popeye_hero.png` gibi) sonraki tüm üretimlerde referans olarak verilmeli, tüm GIF kareleri aynı tuval boyutu ve sabit ayak tabanı hizasında olmalıdır. Üretilen şeffaf GIF'ler `art_source/<karakter>/<hareket>.gif` altına konulduğunda `python3 tools/import_ai_assets.py <karakter>` komutuyla doğrudan Phaser 4 atlasına dönüştürülür.

## 1. Popeye (22 Hareket — Referans: `www/assets/ui/popeye_hero.png`)
`idle` · `walk` · `run` · `jump_up` · `fall` · `land` · `crouch` · `crouch_walk` · `climb_ladder` · `climb_rope` · `rope_swing` · `punch` (2 vuruş kombo) · `crouch_punch` · `air_kick` · `hurt` · `knockdown` · `eat_spinach` · `super_run` · `carry_baby` · `defuse_bomb` · `victory` · `death`

## 2. Bluto (9 Hareket)
`idle` · `walk` · `club_swing` · `charge` · `throw` · `hurt` · `stunned` · `defeat` · `carry_olive`

## 3. Yan Karakterler
- **Olive:** `olive_cage_wait` · `olive_call_help` · `olive_joy`
- **Wimpy:** `wimpy_ask_burger` · `wimpy_eat` · `wimpy_step_aside`
- **Swee'Pea:** `sweepea_crawl` · `sweepea_cry` · `sweepea_laugh`
- **Jeep:** `jeep_appear` · `jeep_jump` · `jeep_vanish`

## 4. Düşmanlar
- **Goon:** `goon_walk` · `goon_punch` · `goon_hurt` · `goon_defeat`
- **Tersane:** `seagull` (`walk`/`attack`/`defeat`), `rat` (`walk`/`attack`/`defeat`)
- **Orman:** `monkey` (`walk`/`attack`/`defeat`)
- **Ispanak Fabrikası:** `robot` (`walk`/`attack`/`defeat`)
- **İnşaat Alanı:** `worker_goon` (`walk`/`attack`/`defeat`)

## 5. Toplu Nesne Sayfaları (≥ 9 nesne / sayfa)
- **Sayfa 1:** ıspanak kutusu, dev ıspanak kazanı, hamburger, fitilli bomba, kalp, yıldız, altın anahtar, Jeep izi, kontrol noktası zili
- **Sayfa 2:** Olive kafesi, merdiven, halat, sarmaşık, ağır kasa, varil, örs, demir ağırlık, zıplatan yay
- **Sayfa 3:** çürük tahta, hazine sandığı, fıçı, sarkan balık ağı, vinç kancası, hidrolik pres, alev borusu, sallanan vinç yükü, kırılabilir duvar
