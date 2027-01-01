# CATATAN PENGEMBANGAN & PENGUJIAN — WARUNG BAKSO RAKA (JEJAK HILANG 3D)

Catatan setiap tahap pengerjaan, hasil pengujian, serta perbaikan bug sesuai rencana di [RENCANA.md](RENCANA.md).

---

## Tahap 1 — Warung Bakso 3D, Meracik 5 Langkah, & 1 Pelanggan Pertama (Bu Sari)
**Status:** ✅ Selesai & Lulus Uji

### Yang Dikerjakan
- **Peta & Properti 3D Warung ([WorldBuilder.js](src/world/WorldBuilder.js), [osmMapData.js](src/data/osmMapData.js)):**
  - Mengubah halaman Landmark 1 (`Jl. Yudistira No. 17`) menjadi **Warung Bakso Raka** lengkap dengan gerobak bakso 3D (etalase kaca, dandang kuah stainless, tumpukan mangkok, botol sambal & kecap), 3 meja makan + bangku, serta properti siap-pakai untuk Pos Ronda (`setRondaMode`) dan Gudang Rampasan (`setWarehouseLootVisible`, tanpa adegan berdarah).
  - Menjaga utuh peta kota OpenStreetMap, jalan, trotoar, rumput 3D instanced, pepohonan instanced, pagar pembatas trotoar, Portal Gang, Motor `H 17 RK`, Mobil `H 1998 HN`, karakter berartikulasi, GPS Dijkstra, serta sistem Save/Load.
- **Sistem Menu & Warung ([baksoMenuData.js](src/data/baksoMenuData.js), [BaksoShopSystem.js](src/systems/BaksoShopSystem.js)):**
  - 4 menu utama (`Bakso Biasa`, `Bakso Besar`, `Bakso Daging`, `Mie Ayam Bakso`) + 3 permintaan (`tidak pedas`, `tanpa kecap`, `kuah banyak`). Kesalahan racikan otomatis menurunkan bayaran dan menghapus tip.
  - Sistem 3 meja makan (mendukung 2–3 pelanggan duduk bersamaan), bar kesabaran, dan waypoint GPS dinamis.
- **UI & Audio ([index.html](index.html), [style.css](src/style.css), [UIManager.js](src/ui/UIManager.js), [AudioEngine.js](src/systems/AudioEngine.js), [main.js](src/main.js)):**
  - Menambahkan Modal Meracik 5 Langkah (`1. Wadah → 2. Isi → 3. Kuah → 4. Bumbu → 5. Sajikan`), HUD pesanan & bar kesabaran (di-throttle agar tetap 60 FPS), serta Modal Rekap Tidur + Auto-Save.
  - Memutus impor `voiceManifest.js` lama agar rekaman cerita lama tidak pernah terputar; voice dialog diset nonaktif default sesuai permintaan user; menambahkan musik pelog adaptif (`senja`, `warung`, `tense`, `chase`, `ending`) dan efek suara warung bakso.

### Error yang Ditemukan & Diperbaiki
1. **Pagar sisi utara halaman Warung menghalangi jalur keluar Motor `H 17 RK`:** Panjang pagar `fNorth` dipendekkan dari `5.2 m` menjadi `3.0 m` (`z = -7.2`) sehingga Motor keluar ke `Jl. Yudistira` mulus tanpa nyangkut.
2. **Potensi DOM rebuild 60x/detik pada kartu pesanan HUD:** Menambahkan signature throttling di `UIManager.updateWarungHUD()` agar kartu pesanan hanya diperbarui saat nilai uang/kesabaran berubah.

### Hasil Pengujian Tahap 1
- `node --check` pada seluruh 18 file JS di `src/`: **0 syntax error**.
- Uji headless Node (`test_tahap1.mjs`): **13/13 PASS** (WorldBuilder, keluar Motor dari warung, evaluasi racikan tepat vs salah, kedatangan Bu Sari di Meja 1, catat pesanan → racik → sajikan → shift selesai).

---

## Tahap 2 — Malam 1 Penuh (6 Pelanggan, 2–3 Duduk Bersamaan, Pesanan Antar Motor, Pulang Kos & Tidur)
**Status:** ✅ Selesai & Lulus Uji

### Yang Dikerjakan
- **Malam 1 Lengkap ([storyScript.js](src/data/storyScript.js), [main.js](src/main.js)):**
  - Melengkapi 6 pelanggan Malam 1 (`Bu Sari`, `Mas Dimas`, `Mbak Rina`, pesanan antar motor `Bang Jaka` ke `Jl. Indraprasta 52`, `Pak Harno`, dan `Pak RT Darmawan` sebagai warga baik).
  - Pelanggan datang bertahap hingga 3 orang duduk bersamaan di 3 meja warung sementara pesanan antar motor aktif dengan rute GPS otomatis begitu Raka membungkus bakso.
  - Alur tutup warung (`m1_close_warung`) → pulang ke `Kos Melati No. 13B` → masuk rumah kos jalan kaki (`m1_go_home_kos`) → tidur + **Auto-Save** + rekap penghasilan malam.
  - Menambahkan peta pelanggan `NIGHT_CUSTOMERS_MAP` dan hook `afterServeEffect` di `main.js` agar siap dipakai untuk Malam 2–5.

### Error yang Ditemukan & Diperbaiki
- Tidak ditemukan error runtime pada kode game; seluruh 18 modul JS lolos cek sintaks.

### Hasil Pengujian Tahap 2
- `node --check` pada seluruh 18 file JS di `src/`: **0 syntax error**.
- Uji headless Node (`test_tahap2.mjs`): **12/12 PASS** (6 pelanggan Malam 1, 3 duduk bersamaan, pesanan antar aktif + waypoint GPS ke Bengkel Bang Jaka, 6 pesanan tersaji tepat dengan total penjualan Rp 110.000 + tip Rp 30.000, stage tidur Kos Melati terkonfigurasi).

---

## Tahap 3 — Malam 2 (Dicegat Begal & Kabur Motor) & Malam 3 (Mengawasi Warung + Pilihan 1)
**Status:** ✅ Selesai & Lulus Uji

### Yang Dikerjakan
- **Entitas Begal Bermotor 3D ([NPCAndHorrorManager.js](src/entities/NPCAndHorrorManager.js)):**
  - Membangun model motor hitam tanpa plat dengan pengendara berhelm gelap full-face (identitas tertutup rapat, tanpa darah) untuk menggantikan sedan hitam cerita lama pada adegan begal.
  - Mendukung 3 perilaku AI: `watch_warung` (mengawasi dari seberang jalan lalu kabur ke utara saat didekati), `ambush_chase` (mencegat & mengejar motor Raka), serta `tail_target` (siap dipakai Malam 4B untuk dibuntuti ke gudang).
- **Naskah & Gameplay Malam 2 & 3 ([storyScript.js](src/data/storyScript.js), [main.js](src/main.js)):**
  - **Malam 2:** 6 pelanggan; pesanan antar ke-6 menuju area sepi `Jl. Arjuna No. 44` memicu adegan dicegat begal (`m2_ambush_escape`), pemain kabur naik Motor menuju Warung No. 17, lalu tutup warung dan pulang tidur ke kos.
  - **Malam 3:** 6 pelanggan; selepas melayani pelanggan ke-3 (Pak Harno), sosok begal muncul diam mengawasi warung di seberang `Jl. Yudistira`. Dilanjutkan diskusi Pak RT + **Auto-Save + Pilihan 1** (`Jalur A: Ajak Warga Ronda` vs `Jalur B: Selidiki Sendiri`), tutup warung, dan pulang tidur ke kos.

### Error yang Ditemukan & Diperbaiki
- Indikator `isChased` di `main.js` sebelumnya hanya memeriksa `stalkerMode === 'chase'`; diperluas agar juga aktif pada `stalkerMode === 'ambush_chase'` sehingga vignette merah dan audio kejaran aktif di Malam 2 & 5B.

### Hasil Pengujian Tahap 3
- `node --check` pada seluruh 18 file JS di `src/`: **0 syntax error**.
- Uji headless Node (`test_tahap3.mjs`): **9/9 PASS** (entitas motor begal aktif, `watch_warung` mundur kabur saat didekati, `ambush_chase` & `tail_target` bergerak akurat, 6 pelanggan Malam 2 & 3 lengkap, percabangan Pilihan 1A/1B valid).

---

## Tahap 4 — Jalur A Lengkap (Malam 4A Pos Ronda & Malam 5A Listrik Padam + 2 Ending A)
**Status:** ✅ Selesai & Lulus Uji

### Yang Dikerjakan
- **Malam 4A — Warung Jadi Pos Ronda ([storyScript.js](src/data/storyScript.js)):**
  - Mengaktifkan properti 3D Pos Ronda (kentongan + papan pos ronda) di Warung Bakso Raka via `activate_ronda_decor`.
  - 6 pelanggan Malam 4A (3 makan di meja + 3 pesanan antar motor ke Pos Ronda Barat, Selatan, dan Timur) yang merangkai kesaksian bahwa begal tahu persis jadwal pergantian ronda warga.
  - Tutup warung + simpan petunjuk `clue_m4a_ronda_leak` → pulang tidur ke Kos Melati 13B (Auto-Save) → lanjut Malam 5A.
- **Malam 5A — Listrik Padam Total & Pilihan 2A ([storyScript.js](src/data/storyScript.js)):**
  - 6 pelanggan Malam 5A; setelah pelanggan terakhir, `start_m5a_blackout` memadamkan seluruh lampu jalan & jendela rumah serta memunculkan motor begal mendekati warung.
  - **Auto-Save + Pilihan 2A:**
    - `Kepung Bersama Warga` (`m5a_good_surround`) → **Good Ending A** (begal terpojok, kabur meninggalkan rampasan tanpa identitas terungkap; esoknya pelanggan misterius berkata *"Nggak usah ngebut lagi ya."*).
    - `Kejar Sendirian` (`m5a_bad_chase`) → **Bad Ending A** (Raka terjatuh terkilir tanpa darah, warung tutup dengan nota *"Besok saya datang lagi."*).

### Error yang Ditemukan & Diperbaiki
- Tidak ditemukan error sintaks maupun logika; seluruh validasi anti-gore dan anti-cerita-lama lolos bersih.

### Hasil Pengujian Tahap 4
- `node --check` pada seluruh 18 file JS di `src/`: **0 syntax error**.
- Uji headless Node (`test_tahap4.mjs`): **10/10 PASS** (dekorasi Pos Ronda 3D, 6 pelanggan Malam 4A termasuk 3 antar pos ronda, 6 pelanggan Malam 5A, Pilihan 2A ke Good/Bad Ending A, teks epilog & nota tepat, bebas adegan berdarah).

---

## Tahap 5 — Jalur B Lengkap (Malam 4B Gudang Rampasan & Malam 5B Nota Tantangan + 2 Ending B)
**Status:** ✅ Selesai & Lulus Uji

### Yang Dikerjakan
- **Malam 4B — Buntuti Begal ke Gudang ([storyScript.js](src/data/storyScript.js), [main.js](src/main.js)):**
  - 6 pelanggan Malam 4B (termasuk pesanan antar ke-6 di area rawan `Jl. Indraprasta Utara`).
  - Memicu stage `m4b_tail_begal` dengan jalur motor begal (`tail_target`) melaju menyusuri `Jl. Kali Semarang` menuju `Gudang Tua Tepi Kanal` (`Jl. Kali Semarang No. 99`), lalu menampilkan motor hitam & tas/helm rampasan warga di dalam gudang (`setWarehouseLootVisible(true)`, tanpa adegan berdarah), tutup warung, dan pulang tidur ke Kos Melati 13B.
- **Malam 5B — Nota Tantangan & Pilihan 2B ([storyScript.js](src/data/storyScript.js)):**
  - 6 pelanggan Malam 5B → menemukan Nota Tantangan di dekat motor (`m5b_challenge_note`) → **Auto-Save + Pilihan 2B:**
    - `Pancing ke Pos Polisi Perbatasan Bonjol` (`m5b_good_lure`) → kejar-kejaran naik Motor menuju Pos Polisi → **Good Ending B** (terpojok & kabur meninggalkan motor/rampasan tanpa identitas terungkap; epilog besok sore *"Nggak usah ngebut lagi ya."*).
    - `Temui di Gudang Kanal` (`m5b_bad_warehouse`) → jebakan di gudang, terjatuh terkilir tanpa darah → **Bad Ending B** (warung tutup dengan nota *"Besok saya datang lagi."*).

### Error yang Ditemukan & Diperbaiki
1. **Mismatch nama key landmark `gudang_kanal` vs `gudang_tua`:** Uji Tahap 5 langsung mendeteksi `STORY_LANDMARKS.gudang_kanal` bernilai `undefined` karena key resmi di `osmMapData.js` adalah `gudang_tua` (`x: 34, z: -71`). Sudah diperbaiki di `storyScript.js` sekaligus menyelaraskan rute `tailPath` begal di `main.js` menuju `Jl. Kali Semarang No. 99`.

### Hasil Pengujian Tahap 5
- `node --check` pada seluruh 18 file JS di `src/`: **0 syntax error**.
- Uji headless Node (`test_tahap5.mjs`): **8/8 PASS** (termasuk verifikasi integritas graf lengkap seluruh **38 stage** dengan **0 broken links**, dan validasi 0 konten berdarah/cerita lama di seluruh naskah).

---

## Tahap 6 — Menu Pilih Malam, Bagan Alur Baru, `NASKAH_SUARA.md`, & Uji Tuntas Akhir
**Status:** ✅ Selesai & Lulus Uji

### Yang Dikerjakan
- **Menu Pilih Malam Setelah Tamat ([SaveManager.js](src/systems/SaveManager.js), [index.html](index.html), [style.css](src/style.css), [UIManager.js](src/ui/UIManager.js), [main.js](src/main.js)):**
  - Menambahkan penanda `hasCompletedOnce` / `hasCompletedGame()` pada metadata Save global (tetap terjaga saat Export/Import Kode Save).
  - Setelah menamatkan salah satu dari 4 ending, tombol **🌙 Pilih Malam** otomatis terbuka di Layar Judul maupun Layar Ending untuk langsung mengulang Malam 1, 2, 3, 4A, 5A, 4B, atau 5B dari sore pukul 16:30 dengan kondisi uang, dekorasi Pos Ronda, dan flag jalur yang sesuai.
- **Naskah Suara Baru ([NASKAH_SUARA.md](NASKAH_SUARA.md)):**
  - Membuat daftar lengkap **155 baris dialog baru (`B001`–`B155`)** beserta karakter dan **Style Instruction 3-bagian** untuk rekaman suara di tahap berikutnya, terpisah penuh dari `audio/` dan `voiceManifest.js` lama.
- **Audio & Musik ([AudioEngine.js](src/systems/AudioEngine.js)):**
  - Musik pelog dinamis (`senja`, `warung`, `tense`, `chase`, `ending`) + kontrol volume musik (`🎵`) dan efek suara warung bakso, kentongan ronda, listrik padam, serta tidur kos aktif optimal sementara voice orang dinonaktifkan sementara (`voiceEnabled = false`).

### Hasil Pengujian Akhir (Tahap 1–6)
- `node --check` pada seluruh 18 file JS di `src/`: **0 syntax error**.
- Seluruh rangkaian uji otomatis `test_tahap1.mjs` s.d. `test_tahap6.mjs`: **68/68 PASS** (100% lulus, 0 broken stage links, 0 referensi cerita lama, 0 adegan berdarah, seluruh 7 shift malam × 6 pelanggan + 4 ending + Save/Load + Pilih Malam terverifikasi).

---

## Pembaruan Visual — Kios Warung Bakso Raka Tertutup & Spanduk Banner 3D
**Status:** ✅ Selesai & Lulus Uji

### Yang Dikerjakan
- **Bangunan Kios Tertutup 3 Sisi ([WorldBuilder.js](src/world/WorldBuilder.js)):**
  - Mengganti area terbuka sebelumnya menjadi **Kios Warung Bakso** utuh yang menaungi Gerobak Bakso + seluruh 3 meja makan pelanggan: lantai keramik dalam kios, dinding krem + lis bawah hijau tua, jendela kaca depan & selatan berbingkai hijau, kotak *rolling door* di atas pintu masuk, atap spandek miring + kanopi depan, serta 3 lampu gantung hangat (otomatis padam saat listrik padam di Malam 5A).
- **3 Spanduk & Papan Banner Keren ([ProceduralTextures.js](src/world/ProceduralTextures.js)):**
  - **Spanduk Utama Kios (`8.8 m × 1.42 m`)** di fasad depan atap menghadap `Jl. Yudistira` lengkap dengan ilustrasi mangkok bakso ngebul, judul **WARUNG BAKSO RAKA**, lencana **BUKA SORE 16:30 • TERIMA ANTAR**, dan daftar 4 menu beserta harga.
  - **Neon-Box / Banner Berdiri 2 Sisi** di tepi jalan depan nomor `17` agar langsung terlihat dari arah utara maupun selatan `Jl. Yudistira`.
  - **Papan Daftar Menu & Harga** di dinding dalam kios (termasuk info request *Tidak Pedas • Tanpa Kecap • Kuah Banyak*).
- **Verifikasi Tabrakan:** Uji otomatis memastikan Raka leluasa berjalan dari spawn → Gerobak → pintu masuk Kios → Meja 1, 2, 3, serta Motor `H 17 RK` dan Mobil `H 1998 HN` tetap keluar mulus ke jalan tanpa mentok dinding kios.

---

## Pembaruan Alur Pelanggan & Cek Nota Saat Meracik
**Status:** ✅ Selesai & Lulus Uji

### Yang Dikerjakan
- **Animasi Pelanggan Jalan Masuk, Duduk, Berdiri, & Jalan Keluar ([BaksoShopSystem.js](src/systems/BaksoShopSystem.js)):**
  - Pelanggan makan di tempat kini muncul di trotoar `Jl. Yudistira` dari kejauhan (bergantian utara/selatan), berjalan kaki masuk melewati teras dan pintu Kios menuju meja (Meja 1/2/3 bergiliran), baru duduk di bangku. Bar kesabaran baru mulai berjalan setelah pelanggan duduk.
  - Giliran pelanggan dibuat tertib 1 per 1: pelanggan berikutnya tidak langsung datang membludak sebelum pelanggan saat ini selesai dilayani, berdiri dari kursi, dan berjalan keluar melewati pintu Kios.
- **Tutup Sementara Saat Meracik untuk Cek Nota ([index.html](index.html), [UIManager.js](src/ui/UIManager.js), [style.css](src/style.css), [main.js](src/main.js)):**
  - Menambahkan tombol **📝 Cek Nota** (dan tombol `Esc`) di modal meracik agar pemain bisa menutup layar racik sebentar untuk melihat nota pesanan di HUD tanpa menghapus progres racikan yang sudah dipilih.
  - Memperjelas kotak **Nota Pesanan** langsung di bagian atas modal meracik dengan lencana warna terang (Menu, Pedas/Tidak Pedas, Kecap/Tanpa Kecap, Kuah Normal/Banyak) agar tidak salah racik.







