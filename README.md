# Heads Up! — Tebak Kata

Game tebak kata ala Heads Up / Cha Yen. Frontend only: Vite + React + Tailwind v4.
Ukuran data: **42 kategori, 4.513 kata** (`src/data/*.json`).

## Main di HP (langsung, tanpa laptop)

**https://albertichal.github.io/heads-up/**

Hosting GitHub Pages, HTTPS otomatis, jadi sensor miring langsung aktif.
Deploy ulang otomatis tiap push ke `main` (`.github/workflows/deploy.yml`,
build pakai `BASE_PATH=/heads-up/`).

## Jalankan lokal

```bash
npm install
npm run dev            # http://localhost:5173
npm run dev:https      # HTTPS (self-signed) — wajib buat sensor di HP via LAN
npm run build          # produksi ke dist/
```

Buka di HP: `https://<IP-laptop>:5173`, terima peringatan sertifikat sekali.
Sensor `deviceorientation`, fullscreen, screen orientation lock, dan wake lock
butuh secure context (HTTPS atau localhost).

## Cara main

1. Pilih kategori (atau Custom: ketik kata dipisah koma, tersimpan di localStorage).
2. Pilih durasi 30 / 60 / 90 detik.
3. Taruh HP di dahi (landscape), hitung mundur 3-2-1 sambil kalibrasi posisi netral.
4. Miring ke **bawah** (layar ke lantai) = BENAR. Miring ke **atas** = LEWATI.
   Harus balik ke netral dulu sebelum kata berikutnya; cooldown 800 ms.
5. Tanpa sensor: tap kiri = lewati, tap kanan = benar. Di laptop: panah kiri/atas = lewati,
   panah kanan/bawah/space = benar.

## Struktur

```
src/
  data/*.json        32 deck (id, name, emoji, color, words)
  data/index.js      loader + urutan kategori
  lib/device.js      tilt (kalibrasi + threshold + cooldown), fullscreen, orientation, wake lock
  lib/audio.js       WebAudio: ding / buzz / tick / countdown / end
  lib/storage.js     localStorage: skor tertinggi, kata custom, preferensi durasi
  screens/Home.jsx   grid kategori + durasi + modal custom
  screens/Game.jsx   hitung mundur, timer, kontrol miring, fallback tap/keyboard
  screens/Results.jsx skor, daftar kata, rekor, main lagi
```

Logika kemiringan: sumber utama **gravity dari `devicemotion`** (`-gz/|g|`), karena
`deviceorientation` kena gimbal lock saat HP landscape (gamma ≈ ±90) sehingga `cos(beta)*cos(gamma)`
bisa macet ~0 dan miring ke atas tidak terdeteksi. `deviceorientation` hanya fallback.
Kalibrasi = median sampel selama hitung mundur 3-2-1. Ada 3 preset kepekaan di Home
(disimpan di `hu_prefs_v1`), default **Longgar**:

| preset | threshold | netral | dwell | cooldown |
| --- | --- | --- | --- | --- |
| longgar | 0.78 (~51°) | 0.40 | 300 ms | 1300 ms |
| normal | 0.62 | 0.32 | 220 ms | 1000 ms |
| ketat | 0.45 (~27°) | 0.22 | 160 ms | 800 ms |

Selain itu kemiringan harus bertahan `DWELL` ms sebelum dihitung, jadi gerakan sekilas tidak
memicu jawaban.

Debug: saat bermain, tap chip **SENSOR AKTIF** untuk melihat `src / face / base / delta` live.
Kalau `face` tidak bergerak saat HP dimiringkan, sensor browser diblokir — pakai mode tap.
Layar siap menampilkan status sensor (`sensor hidup · 0.00` vs `tidak ada data sensor`) dan
mendeteksi browser dalam aplikasi (Instagram/WhatsApp/TikTok) yang memblokir sensor.

Kontrol yang didukung: miring HP, tap kiri = lewati / kanan = benar, keyboard panah,
plus `keydown` `VolumeUp`/`VolumeDown`. **Tombol volume hardware tidak bisa dibaca browser
biasa** — Chrome/Safari tidak meneruskan `KEYCODE_VOLUME_*` ke halaman web; listener hanya
berfungsi di WebView/native yang meneruskannya.
