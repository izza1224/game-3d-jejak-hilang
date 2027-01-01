# 🍜 JEJAK HILANG 3D — *Warung Bakso Raka (5 Malam Misteri Begal)*

![Three.js](https://img.shields.io/badge/Three.js-0.182-black?logo=threedotjs)
![OpenStreetMap](https://img.shields.io/badge/Map-OpenStreetMap-7EBC6F?logo=openstreetmap)
![Platform](https://img.shields.io/badge/Platform-Web%20PC%20%26%20Mobile%20HP-17392e)
![Story](https://img.shields.io/badge/Cerita-5%20Malam%20Bercabang-b91c1c)

**Jejak Hilang 3D — Warung Bakso Raka** adalah game 3D **simulasi warung bakso & misteri malam lokal Indonesia** berbasis **Three.js** dan **OpenStreetMap** (*Distrik Yudistira, Semarang*).

Permainan dimulai setiap sore pukul **16:30 Senja** saat **Raka** membuka kios warung bakso barunya di *Jl. Yudistira No. 17*—meracik pesanan 5 langkah, melayani pelanggan, hingga mengantar bakso naik **Motor**—sementara warga sekitar berulang kali memperingatkan: *"Hati-hati, di sini rawan begal."* Sepanjang **5 malam bercabang** (~50 menit gameplay), ketegangan semakin meningkat hingga **2 jalur pilihan besar, 4 variasi ending tanpa adegan berdarah, Menu Pilih Malam setelah tamat, dan epilog menggantung menuju seri berikutnya**.

---

## 📸 Tangkapan Layar (*Gameplay Preview*)

### Eksplorasi Jalan Kaki di Jalan Yudistira (Pagar Trotoar, Rumah No. 17, Warga & Pepohonan Rindang)
![Gameplay Jalan Kaki Distrik Yudistira](./assets/preview-jalan-kaki.jpg)

### Mengendarai Motor Bebek `H 17 RK` di Suasana Senja Distrik Yudistira
![Gameplay Motor Distrik Yudistira](./assets/preview-motor.jpg)

---

## 🌙 Sinopsis & Alur 5 Malam

Kamu bermain sebagai **Raka**, pemuda yang baru membuka **Warung Bakso Raka** di *Jl. Yudistira No. 17* dan tinggal di *Kos Melati No. 13B*. Suasana sore yang hangat perlahan berubah tegang di malam hari karena kemunculan **begal bermotor hitam berhelm gelap** yang tidak pernah terungkap identitasnya:

- **Malam 1:** Jualan perdana, belajar meracik bakso 5 langkah, antar pesanan motor, dan mendengar peringatan warga soal rawan begal sebelum pulang tidur ke kos.
- **Malam 2:** Sepulang mengantar pesanan ke area sepi *Jl. Arjuna*, Raka dicegat begal bermotor dan harus kabur naik Motor kembali ke warung.
- **Malam 3:** Begal berani berhenti mengawasi warung dari seberang jalan → **PILIHAN 1**:
  - **Jalur A — Ajak Warga Ronda:**
    - **Malam 4A:** Warung menjadi **Pos Ronda** (lengkap dengan kentongan & papan pos ronda), antar bakso ke 3 pos warga, lalu menyadari bahwa begal mengetahui jadwal ronda.
    - **Malam 5A:** **Listrik padam total**, begal datang → **PILIHAN 2A**: *Kepung Bersama Warga* (**Good Ending A**) atau *Kejar Sendirian* (**Bad Ending A**).
  - **Jalur B — Selidiki Sendiri:**
    - **Malam 4B:** Antar pesanan ke jalur rawan utara, buntuti motor begal diam-diam hingga menemukan motor & barang rampasan di *Gudang Tua Tepi Kanal*.
    - **Malam 5B:** Begal meninggalkan **nota tantangan** → **PILIHAN 2B**: *Pancing ke Pos Polisi Perbatasan Bonjol* (**Good Ending B**) atau *Temui di Gudang* (**Bad Ending B**).

---

## ✨ Fitur Utama

- 🍜 **Kios Warung Bakso 3D Luas & Meracik 5 Langkah:**
  - Bangunan **Kios tertutup (`12,6 m × 10,4 m`) mepet trotoar** lengkap dengan **Spanduk Banner Warung Bakso Raka**, Neon-Box pinggir jalan, **Pintu Rolling Door yang bisa dibuka/ditutup (`[E]` / `[G]`)**, **Gerobak Bakso modif** (etalase bahan 3D, mangkok ayam jago, toples kerupuk, dandang kuah mengepul), **8 meja makan & 16 bangku**, papan menu, dan kulkas minuman.
  - **Meracik 5 Langkah:** `1. Wadah (Mangkok / Bungkus Antar) → 2. Isi (4 Menu: Bakso Biasa, Bakso Besar, Bakso Daging, Mie Ayam Bakso) → 3. Kuah (Normal / Banyak) → 4. Bumbu (Pedas/Tidak Pedas & Pakai/Tanpa Kecap) → 5. Sajikan` — lengkap dengan tombol **📝 Cek Nota** (tutup sementara tanpa menghapus progres racikan).
  - Pelanggan berjalan kaki natural dari trotoar `Jl. Yudistira` → masuk Kios → duduk di meja → dilayani (dengan **bar kesabaran**, bayaran, & tip) → berdiri & berjalan keluar secara tertib.
- 🏃 **Gerakan & Kamera Karakter Natural Ala GTA V:**
  - Kontrol *third-person* modern dengan arah tubuh terpisah dari kamera, rotasi halus menghadap arah gerak, momentum akselerasi/deselerasi, *body leaning* saat belok, *head look-ahead*, serta kamera orbit bebas 360°.
- 🗺️ **Dunia 3D OpenStreetMap (*Distrik Yudistira*) & GPS Turn-by-Turn:**
  - Jalan raya utama, gang sempit ber-**Portal Kampung** (khusus Motor & Jalan Kaki), kanstin hitam-putih, trotoar merah-krem, kabel listrik PLN, pepohonan & rumput 3D *instanced* (60 FPS), 26 warga kota, 11 lalu lintas AI, serta **Minimap GPS Dijkstra + banner petunjuk belok**.
- 🛵🚗 **Kendaraan High-Poly Motor & Mobil:**
  - **Motor (`H 17 RK`):** Parkir di sebelah warung untuk antar pesanan bakso & menembus **Portal Gang** (*Gang Sadewa*, *Gang Melati*, *Jalur Tikus Tanggul*).
  - **Mobil (`H 1998 HN`):** Parkir di carport samping **Kos Melati No. 13B** (rumah tempat tidur Raka).
- 🎵 **Musik Pelog Adaptif & Backsound Warung:**
  - Musik gamelan/pelog dinamis mengikuti suasana (*senja*, *warung*, *tegang*, *kejaran*, *ending*) + pengatur volume musik (`🎵`) dan efek suara lengkap (mangkok, tuang kuah, kasir, kentongan ronda, listrik padam, tidur kos).
  - Naskah dialog baru siap rekam tersedia terpisah di [NASKAH_SUARA.md](NASKAH_SUARA.md) (`B001`–`B155`).
- 📱 **Smartphone In-Game, Auto-Save Tidur Kos, & Menu Pilih Malam:**
  - **Auto-Save otomatis** setiap selesai tidur di kos maupun sebelum titik pilihan, ditambah **3 Slot Save Manual**, **Export/Import Kode Save (PC ↔ HP)**, **OteweChat**, **Catatan & Berita**, **Bagan Alur Cerita**, serta **🌙 Menu Pilih Malam** yang terbuka otomatis setelah menamatkan salah satu ending.

---

## 🎮 Kontrol Permainan

| Aksi | PC / Laptop | HP (Layar Sentuh) |
| :--- | :--- | :--- |
| Jalan (Ala GTA V) / Gas / Rem / Belok | `W A S D` atau `Panah` | D-Pad / Tombol `‹ ›`, `Gas`, `Rem`, `Mendadak` |
| Lari (*Sprint*) | `Shift` | Tombol `🏃 Lari` |
| Buka/Tutup Warung, Catat Pesanan, Racik, & Sajikan | `E` | Tombol hijau kontekstual |
| Buka / Tutup Rolling Door Kios (di Koridor Pintu) | `G` atau `E` | Tombol `🚪 Buka / 🔒 Tutup Pintu Kios` |
| Naik / Parkir Motor & Mobil | `F` | Tombol `🛵 Naik` / `🚗 Naik` / `🅿️ Parkir` |
| Ganti Sudut Kamera (TPP / FPP / Kabin) | `C` | Ikon `👁️` |
| Senter / Lampu Kendaraan | `L` | Ikon `🔦` |
| Klakson | `H` | Ikon `📢` |
| Buka Smartphone (Save, Chat, Bukti, Alur) | `Tab` / `Esc` | Ikon `📱` / `❚❚` |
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
├── index.html                    # Kerangka halaman, HUD Warung, Modal Racik 5 Langkah, & Pilih Malam
├── server.js                     # Server HTTP lokal (mendukung akses LAN HP)
├── RENCANA.md                    # Rencana arsitektur & ringkasan cerita 5 malam
├── CATATAN.md                    # Log pengembangan, pengujian bertahap, & perbaikan bug
├── NASKAH_SUARA.md               # Naskah 155 baris dialog baru + Style Instruction untuk rekaman suara
├── assets/                       # Gambar preview untuk dokumentasi README
└── src/
    ├── main.js                   # Game loop utama, kamera GTA V, misi 5 malam, & integrasi warung
    ├── style.css                 # Styling HUD, pesanan + bar kesabaran, modal racik, & Smartphone OS
    ├── data/
    │   ├── osmMapData.js         # Data jaringan jalan & landmark OpenStreetMap Distrik Yudistira
    │   ├── baksoMenuData.js      # Data 4 menu bakso, permintaan khusus, & penilaian bayaran/tip
    │   └── storyScript.js        # Naskah lengkap Malam 1–5, Jalur A & B, & 4 Ending menggantung
    ├── world/
    │   ├── WorldBuilder.js       # Kios Warung Bakso 3D, Rolling Door, Gerobak modif, kota & pohon instanced
    │   ├── Atmosphere.js         # Siklus Senja -> Malam, listrik padam Malam 5A, PMREM & volumetric light
    │   └── ProceduralTextures.js # Generator tekstur PBR & spanduk/banner Warung Bakso Raka
    ├── entities/
    │   ├── HumanoidBuilder.js    # Rig karakter manusia bersendi lengkap + body leaning & look-ahead
    │   ├── PlayerController.js   # Gerakan jalan kaki & kamera third-person natural ala GTA V
    │   ├── VehicleSystem.js      # Fisika & model high-poly Motor (H 17 RK) dan Mobil (H 1998 HN)
    │   └── NPCAndHorrorManager.js# NPC warga, 11 lalu lintas AI, & entitas Begal bermotor misterius
    ├── systems/
    │   ├── BaksoShopSystem.js    # Alur pelanggan jalan masuk -> duduk -> pesan -> berdiri keluar & antrean
    │   ├── AudioEngine.js        # Musik pelog adaptif 5 mood & SFX warung/malam
    │   ├── SaveManager.js        # Multi-slot Save/Load, Auto-Save, Export/Import & pembuka Pilih Malam
    │   └── MinimapRenderer.js    # Minimap OpenStreetMap, rute Dijkstra, & banner belokan GPS
    └── ui/
        └── UIManager.js          # Pengelola HUD warung, modal racik 5 langkah, rekap tidur, & Pilih Malam
```

---

## 🔜 Kelanjutan Cerita

Keempat *Ending* (**Good Ending A/B** dengan pesan pelanggan misterius *"Nggak usah ngebut lagi ya."* dan **Bad Ending A/B** dengan nota *"Besok saya datang lagi."*) meninggalkan misteri identitas sang begal yang siap dilanjutkan pada seri berikutnya menggunakan sistem ekspor *Save Code*.

---

*Data peta dan nama jalan terinspirasi dari **© OpenStreetMap contributors**.*
