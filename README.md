# 🌇 JEJAK HILANG 3D — *Episode 1: Garasi No. 17*

![Three.js](https://img.shields.io/badge/Three.js-0.182-black?logo=threedotjs)
![OpenStreetMap](https://img.shields.io/badge/Map-OpenStreetMap-7EBC6F?logo=openstreetmap)
![Platform](https://img.shields.io/badge/Platform-Web%20PC%20%26%20Mobile%20HP-17392e)
![Voice](https://img.shields.io/badge/Voice-Bahasa%20Indonesia-d97706)

**Jejak Hilang 3D (Episode 1: Garasi No. 17)** adalah game 3D **misteri pembunuhan & horor psikologis lokal Indonesia** berbasis **Three.js** dan **OpenStreetMap** (*Distrik Yudistira, Semarang*).

Permainan dimulai dari sore hari yang ramai dan hangat pukul **16:30 Senja**—saat kamu berkeliling mengenali jalanan kota menggunakan **Motor** maupun **Mobil**—sebelum perlahan tenggelam ke malam berkabut yang mencekam dengan **5 babak cerita, 3 lapis pilihan bercabang, 4 variasi ending, dan cliffhanger menuju Episode 2**.

---

## 📸 Tangkapan Layar (*Gameplay Preview*)

### Eksplorasi Jalan Kaki di Jalan Yudistira (Pagar Trotoar, Rumah No. 17, Warga & Pepohonan Rindang)
![Gameplay Jalan Kaki Distrik Yudistira](./assets/preview-jalan-kaki.jpg)

### Mengendarai Motor Bebek `H 17 RK` di Suasana Senja Distrik Yudistira
![Gameplay Motor Distrik Yudistira](./assets/preview-motor.jpg)

---

## 🕵️ Sinopsis Singkat (Episode 1)

Kamu bermain sebagai **Raka**, mahasiswa yang datang ke **Garasi & Rental Hendra No. 17** di *Jl. Yudistira* untuk menjaga rumah pamannya yang dikabarkan pergi mendadak. Namun dompet, **Motor (`H 17 RK`)**, dan **Mobil Sedan (`H 1998 HN`)** milik Paman Hendra masih lengkap di garasi—hanya menyisakan secarik surat terburu-buru di meja kerja.

Saat sore menjelang Maghrib berubah menjadi malam gelap berkabut, sebuah temuan di bagasi mobil mengungkap bahwa Paman Hendra tidak pergi begitu saja—melainkan memergoki komplotan pembunuhan berantai di tepi kanal kota. Setiap pilihan jalan, saksi, dan kendaraan yang kamu ambil akan membawa cerita ke cabang penyelidikan yang berbeda!

---

## ✨ Fitur Utama

- 🗺️ **Dunia 3D Berbasis OpenStreetMap (*Distrik Yudistira*):** Jalan raya utama, gang sempit ber-**Portal Kampung** (khusus Motor & Jalan Kaki), kanstin hitam-putih, trotoar pola merah-krem, kabel listrik PLN, rumah warga berpagar, pepohonan rindang (*instanced* 60 FPS), rerumputan 3D, serta *minimap* GPS interaktif.
- 🛵🚗 **Bisa Jalan Kaki, Naik Motor, dan Naik Mobil:**
  - **Motor (`H 17 RK`):** Lincah, setang & roda depan berbelok nyata, dan bisa menembus **Portal Gang** (*Gang Sadewa*, *Gang Melati*, *Jalur Tikus Tanggul*).
  - **Mobil (`H 1998 HN`):** Bodi *clearcoat* reflektif, 4 roda terpisah dengan kemudi depan, lampu jauh, kabin aman di jalan raya, bagasi, dan **Spion Kabin** di malam hari.
- 🌇➡️🌙 **Siklus Waktu Senja ke Malam & Visual PBR:** Pencahayaan *golden hour* senja berubah perlahan ke Maghrib hingga dini hari berkabut, lengkap dengan tekstur PBR, refleksi lingkungan (*PMREM*), *soft contact shadows*, sorot cahaya *volumetric*, dan *film grain* sinematik.
- 🌆 **Kota Hidup & Lalu Lintas AI:** 11 kendaraan lalu lintas aktif (mobil warga, angkot kuning, pengendara motor) dan 26 warga kota (termasuk rombongan anak SD merah-putih & bapak bersarung) yang meramaikan sore hari sebelum kota berubah sunyi mencekam di tengah malam.
- 🌳 **5 Babak Cerita, 3 Lapis Pilihan Bercabang, & 4 Ending:**
  - Pilihan di Babak 2, Babak 3, dan Klimaks Babak 5 bercabang menjadi jalur investigasi berbeda menuju **True Good Ending**, **Partial Good Ending**, **Bad Ending 1**, dan **Bad Ending 2** — lengkap dengan **Bagan Alur Cerita (*Story Flowchart*)** dan epilog bersambung ke **Versi 2**.
- 🎙️ **Voice Acting Bahasa Indonesia:** Mendukung pemutaran file rekaman suara `.wav` di folder `audio/` serta sistem *Style Instruction* ekspresif & dukungan opsional *Gemini TTS* di Setelan HP.
- 📱 **Smartphone In-Game Realistis & Save Kapan Saja:**
  - Tampilan *smartphone* realistis berisi **Cloud Save (Auto-Save + 3 Slot Manual + Export/Import Kode PC ↔ HP)**, **OteweChat**, **Galeri Bukti & Berita**, **Peta Alur Cerita**, dan **Setelan**.
- 💻📱 **Responsif di PC & HP:** Kontrol otomatis menyesuaikan antara *Keyboard/Mouse* di PC dan tombol layar sentuh ergonomis di browser HP.

---

## 🎮 Kontrol Permainan

| Aksi | PC / Laptop | HP (Layar Sentuh) |
| :--- | :--- | :--- |
| Jalan / Gas / Rem / Belok | `W A S D` atau `Panah` | D-Pad / Tombol `‹ ›`, `Gas`, `Rem`, `Mendadak` |
| Naik / Parkir Motor & Mobil | `F` | Tombol `🛵 Naik` / `🚗 Naik` / `🅿️ Parkir` |
| Interaksi / Baca / Bicara | `E` | Tombol hijau `🔍 Periksa` |
| Ganti Sudut Kamera (TPP / FPP / Kabin) | `C` | Ikon `👁️` |
| Senter / Lampu Kendaraan | `L` | Ikon `🔦` |
| Klakson | `H` | Ikon `📢` |
| Buka Smartphone (Chat, Bukti, Save) | `Tab` / `Esc` | Ikon `📱` / `❚❚` |
| Simpan Cepat (*Quick Save*) | `F5` | Tombol `💾 Save` |

---

## 🚀 Cara Menjalankan

Pastikan sudah terpasang **Node.js** (v18+).

```bash
# 1. Clone repository
git clone https://github.com/izza1224/game-3d-jejak-hilang.git
cd game-3d-jejak-hilang

# 2. Install dependensi (Three.js)
npm install

# 3. Jalankan server lokal (otomatis menampilkan URL PC & Wi-Fi HP)
npm start
```

Buka di browser:
- **PC / Laptop:** `http://localhost:5173`
- **HP (Wi-Fi yang sama):** Buka alamat IP LAN yang muncul di terminal (contoh `http://192.168.1.x:5173`).

---

## 📁 Struktur Proyek

```text
├── index.html                   # Kerangka halaman, HUD PC/HP, & Smartphone UI
├── server.js                    # Server HTTP lokal (mendukung akses LAN HP)
├── audio/                       # Koleksi file suara dialog Bahasa Indonesia (.wav)
├── assets/                      # Gambar preview untuk dokumentasi README
└── src/
    ├── main.js                  # Game loop utama, kamera, kontrol, & alur misi
    ├── style.css                # Styling HUD, Smartphone realistis, & Film Grain
    ├── data/
    │   ├── osmMapData.js        # Data jaringan jalan & landmark OpenStreetMap
    │   ├── storyScript.js       # Naskah 5 babak, 3 lapis pilihan, 4 ending & teaser V2
    │   └── voiceManifest.js     # Pemetaan dialog ke file audio .wav
    ├── world/
    │   ├── WorldBuilder.js      # Builder 3D kota, pagar, cor semen, rumput & pohon instanced
    │   ├── Atmosphere.js        # Siklus Senja -> Malam, PMREM reflection & volumetric light
    │   └── ProceduralTextures.js# Generator tekstur PBR (aspal, trotoar, tembok, kayu, semen)
    ├── entities/
    │   ├── HumanoidBuilder.js   # Rig karakter manusia bersendi lengkap
    │   ├── PlayerController.js  # Kontrol jalan kaki & senter volumetrik
    │   ├── VehicleSystem.js     # Fisika & model high-poly Motor dan Mobil
    │   └── NPCAndHorrorManager.js # NPC cerita, 26 warga, 11 lalu lintas AI, & penguntit
    ├── systems/
    │   ├── AudioEngine.js       # Audio mesin, SFX, pemutar .wav & TTS Style Instruction
    │   ├── VoiceStyleDirector.js# Pengarah persona, tempo, & emosi per kalimat
    │   ├── SaveManager.js       # Sistem Save/Load multi-slot, Auto-Save & Export/Import
    │   └── MinimapRenderer.js   # Render GPS Minimap OpenStreetMap
    └── ui/
        └── UIManager.js         # Pengelola HUD, dialog, pilihan cabang, & Smartphone OS
```

---

## 🔜 Rencana Versi 2 (*Episode 2*)

Data *Save* dan *Ending* dari **Versi 1** sudah dirancang agar dapat dibawa langsung ke **Versi 2: *"Panggilan dari Kota Atas"*** dengan peta OpenStreetMap baru (*Distrik Bukit Atas*), lanjutan misteri keluarga Raka, dan konsekuensi dari pilihanmu di Episode 1!

---

*Data peta dan nama jalan terinspirasi dari **© OpenStreetMap contributors**.*
