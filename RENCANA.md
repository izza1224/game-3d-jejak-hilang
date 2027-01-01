# RENCANA PEROMBAKAN CERITA & GAMEPLAY — *JEJAK HILANG 3D: WARUNG BAKSO RAKA*

Dokumen ini berisi rencana arsitektur, desain mekanik warung bakso, naskah lengkap **5 Malam (Jalur A & Jalur B + 4 Ending)**, serta tahapan pengerjaan bertahap. **Tidak ada kode game yang diubah sebelum dokumen ini disetujui.**

---

## 1. Audit Kode Saat Ini & Sistem yang Dipertahankan (100% Aman)

Berdasarkan pembacaan seluruh file proyek (`index.html`, `src/main.js`, `src/data/osmMapData.js`, `src/data/storyScript.js`, `src/data/voiceManifest.js`, `src/world/WorldBuilder.js`, `src/world/Atmosphere.js`, `src/world/ProceduralTextures.js`, `src/entities/*`, `src/systems/*`, `src/ui/UIManager.js`):

| Sistem yang Dipertahankan Utuh | Lokasi File | Penyesuaian yang Dilakukan |
| :--- | :--- | :--- |
| **Peta Kota OpenStreetMap, Jalan, Kanstin, Trotoar, Pohon (*Instanced*), Rumput 3D, Pagar Trotoar & Portal Gang** | `osmMapData.js`, `WorldBuilder.js`, `ProceduralTextures.js` | **Tidak merusak struktur kota.** Hanya mengganti papan nama & properti di *Jl. Yudistira No. 17* menjadi **Warung Bakso Raka** (gerobak bakso + 3 meja makan) dan *Gang Melati No. 13B* menjadi **Kos Raka**. |
| **Kendaraan Motor (`H 17 RK`) & Mobil (`H 1998 HN`) + Karakter Bersendi** | `VehicleSystem.js`, `PlayerController.js`, `HumanoidBuilder.js` | Dipertahankan penuh. Motor dipakai aktif untuk pesan-antar bakso, kabur dari begal, antar ke pos ronda, & membuntuti begal. |
| **Lalu Lintas AI & 26 Warga Kota** | `NPCAndHorrorManager.js` | Dipertahankan penuh + ditambah pool **NPC Pelanggan Warung** (duduk di 3 meja) dan **Sosok Begal Misterius** (berhelm & berjaket gelap tertutup, identitas tak pernah terlihat). |
| **Navigasi GPS Dijkstra & Banner Belokan** | `MinimapRenderer.js` | Dipertahankan 100% utuh; langsung dipakai untuk rute pesan-antar bakso, pos ronda, gudang, dan pulang ke kos. |
| **Musik Pelog & Slider Volume** | `AudioEngine.js` (`_startMusic`) | Dipertahankan 100% utuh. |
| **Audio Dialog & Manifest Lama** | `audio/`, `voiceManifest.js`, `AudioEngine.js` | **Diputus dari dialog baru.** File di `audio/` dan `voiceManifest.js` lama tidak dipakai untuk cerita baru. Dialog baru akan memakai TTS browser/Style Instruction + disiapkan naskah rekaman baru di **`NASKAH_SUARA.md`**. |
| **Sistem Save Multi-Slot, Auto-Save, & Export/Import** | `SaveManager.js` | Dipertahankan penuh dan diperluas untuk menyimpan `currentNight`, `routePath`, uang/tip, status pelanggan, serta daftar malam & ending terbuka untuk **Menu Pilih Malam**. |

> **Cerita Lama yang Dihapus Total:** Paman Hendra, Nadia, Pak RT sebagai dalang, kasus pembunuhan/penculikan, bercak darah, map merah, dan sindikat kota atas. **Seluruh cerita baru bebas adegan berdarah.**

---

## 2. Pemetaan Lokasi di Peta Kota (Tanpa Mengubah Jalan)

1. **Warung Bakso Raka (`Jl. Yudistira No. 17`)** — Lokasi utama: terdapat **Gerobak Racik Bakso** (dandang kuah, etalase bahan, mangkok, botol bumbu), **3 Meja Makan Pelanggan** (2–3 pelanggan bisa duduk bersamaan), papan status **BUKA / TUTUP**, dan tempat parkir **Motor (`H 17 RK`)**.
2. **Kos Raka (`Gang Melati No. 13B`)** — Tempat tinggal Raka. Setiap malam setelah warung ditutup, Raka pulang ke sini, masuk ke pintu rumah kos, dan tidur (**Auto-Save + Rekap Penghasilan Malam**).
3. **Warung Kopi Bu Sari (`Gang Sadewa No. 24`)** — Tetangga akrab & tujuan antar pesanan dekat.
4. **Bengkel Bang Jaka (`Jl. Indraprasta No. 52`)** — Pelanggan tetap, tempat isi bensin, & rekan warga saat ronda.
5. **Rumah Pak RT Darmawan (`Jl. Arjuna No. 81`)** — **Sekarang warga baik & Ketua RT normal** yang memimpin jadwal ronda di Jalur A (bukan pelaku!).
6. **Area Rawan / Rumah Tua (`Jl. Arjuna No. 44`)** — Jalur gelap minim lampu tempat pengantaran malam rawan & titik cegatan/pengintaian begal.
7. **Gudang Tua Tepi Kanal (`Jl. Kali Semarang No. 99`)** — Lokasi persembunyian motor & barang rampasan begal pada **Jalur B (Malam 4 & 5)**.
8. **Pos Polisi Perbatasan Bonjol (`Simpang Jl. Imam Bonjol Timur`)** — Titik pancingan polisi pada **Jalur B Malam 5 (Good Ending)**.
9. **3 Titik Pos Ronda (`Gang Sadewa`, `Simpang Indraprasta`, `Jl. Arjuna`)** — Tujuan pengantaran bakso ronda pada **Jalur A Malam 4**.

---

## 3. Desain Mekanik Warung Bakso & Loop Tiap Malam

### A. Siklus Tiap Malam (Target Durasi: ~9–11 menit/malam, Total 5 Malam ≈ 50 menit)
1. **Buka Warung (16:30 Senja):** Raka tiba di Warung Bakso No. 17, klik papan **Buka Warung**.
2. **Jam Ramai — 6 Pelanggan per Malam:**
   - **2–3 pelanggan bisa datang dan duduk bersamaan** di Meja 1, Meja 2, dan Meja 3.
   - Di setiap malam juga masuk **1–2 Pesanan Antar (Delivery)** lewat HP Raka yang harus diracik, dibungkus, lalu **diantar naik Motor** mengikuti jalur GPS!
   - **Bar Kesabaran (*Patience Bar*):** Setiap pelanggan yang menunggu pesanan memiliki bar kesabaran di atas/kartu pesanannya (Hijau → Kuning → Merah). Jika habis, pelanggan bangkit pergi tanpa membayar.
3. **Alur Pelayanan di Meja:**
   - Pelanggan datang & duduk → Raka menghampiri meja (`[E] Catat Pesanan`) → Pesanan muncul di kartu nota.
   - Raka menuju **Gerobak Bakso** (`[E] Racik Bakso`) → Membuka UI **Meja Racik Interaktif 5 Langkah**:
     1. **Ambil Mangkok** *(klik mangkok / bungkus plastik untuk pesan-antar)*
     2. **Isi Menu:**
        - `Bakso Biasa` *(Rp 15.000)*
        - `Bakso Besar` *(Rp 20.000)*
        - `Bakso Daging` *(Rp 22.000)*
        - `Mie Ayam Bakso` *(Rp 18.000)*
     3. **Kuah:** `Kuah Normal` atau `Kuah Banyak`
     4. **Bumbu (Checkbox):** `Pedas (Sambal)` / `Tidak Pedas`, dan `Pakai Kecap` / `Tanpa Kecap`
     5. **Sajikan!** *(Raka membawa mangkok/bungkusan siap antar)*
   - Raka mengantar ke meja pelanggan (`[E] Antar ke Meja X`) atau naik **Motor** mengantar ke alamat tujuan GPS.
   - **Sistem Bayar & Tip:**
     - **Tepat 100%** (menu + kuah + bumbu cocok) → Bayaran penuh + **Tip Rp 3.000 – Rp 5.000** (makin tinggi jika bar kesabaran masih hijau).
     - **Ada 1 kesalahan** (misal minta tidak pedas malah dikasih sambal, atau minta tanpa kecap/kuah banyak terlewat) → Pelanggan menegur santai, **bayaran turun 40%** dan tanpa tip.
     - **Salah menu utama** → **Bayaran turun 65%** dan tanpa tip.
4. **Event Cerita Malam:** Terjadi saat pelanggan tertentu mengobrol, saat pulang mengantar pesanan, atau menjelang tutup warung.
5. **Tutup Warung → Pulang ke Kos → Masuk Rumah → Tidur (Auto-Save):**
   - Setelah 6 pelanggan selesai, Raka klik `[E] Tutup Warung`.
   - GPS otomatis mengarah ke **Kos Raka (`Gang Melati No. 13B`)**.
   - Raka berkendara/jalan pulang, masuk pintu kos (`[E] Masuk Kos`), lalu menuju kasur/interaksi **`[E] Tidur`**.
   - Layar menampilkan **Rekap Penghasilan & Tip Malam Ini**, menyimpan **Auto-Save** otomatis, dan membuka malam berikutnya!

---

## 4. Naskah Lengkap 5 Malam & 4 Ending

> **Aturan Cerita Utama:**
> - Nada: **tegang dan misterius**, tetapi dialog **santai sehari-hari** (bahasa Indonesia kasual alami).
> - **Identitas begal TIDAK PERNAH terungkap** (selalu tertutup helm gelap, jaket tebal, masker/buff; suara samar atau hanya pesan singkat).
> - **Tanpa adegan berdarah.**

### Bagan Alur 5 Malam
```mermaid
flowchart TD
    M1["Malam 1: Buka Perdana - Belajar Racik & Peringatan Begal"] --> M2["Malam 2: Antar Pesanan, Dicegat Begal & Kabur Naik Motor"]
    M2 --> M3["Malam 3: Begal Mengawasi Warung"]
    M3 --> P1{"PILIHAN 1"}
    P1 -->|"Jalur A: Ajak Warga Ronda"| M4A["Malam 4A: Warung Jadi Pos Ronda & Jadwal Bocor"]
    P1 -->|"Jalur B: Selidiki Sendiri"| M4B["Malam 4B: Buntuti Begal ke Gudang Rampasan"]
    M4A --> M5A["Malam 5A: Listrik Padam & Begal Datang"]
    M4B --> M5B["Malam 5B: Nota Tantangan Begal"]
    M5A --> P2A{"PILIHAN 2A"}
    M5B --> P2B{"PILIHAN 2B"}
    P2A -->|"Kepung Bersama Warga"| EAG["GOOD ENDING A: Kepungan Warga + Pelanggan Misterius"]
    P2A -->|"Kejar Sendirian"| EAB["BAD ENDING A: Terluka, Warung Tutup + Nota Besok Datang Lagi"]
    P2B -->|"Pancing ke Pos Polisi"| EBG["GOOD ENDING B: Jebakan Pos Polisi + Pelanggan Misterius"]
    P2B -->|"Temui di Gudang"| EBB["BAD ENDING B: Terluka di Gudang, Warung Tutup + Nota Besok Datang Lagi"]
```

---

### MALAM 1 — *Buka Perdana* (16:30 – 21:00)
* **Fokus:** Tutorial santai meracik bakso di pelanggan ke-1, melayani total 6 pelanggan (termasuk 1 antar dekat ke Bengkel Bang Jaka), mendengar gosip santai tapi bikin waswas soal begal.
* **Ringkasan Adegan & Dialog Kunci:**
  - **Pembukaan Warung (Raka):** *"Akhirnya buka juga warung bakso sendiri. Bismillah, semoga hari pertama ramai. Yuk siapin gerobak dulu."*
  - **Pelanggan 1 (Bu Sari — Tutorial Racik):** Memesan *Bakso Biasa, tidak pedas, kuah banyak*.
    - Bu Sari: *"Wah, beneran udah buka nih Mas Raka! Ibu pesan bakso biasa satu ya, jangan pedas, kuahnya agak banyak biar segar."*
    - Setelah makan: *"Enak kuahnya, gurih! Eh Mas, nanti kalau tutup jangan kemalaman ya. Hati-hati, di sini rawan begal."*
    - Raka: *"Begal, Bu? Di jalan besar begini masih ada?"*
    - Bu Sari: *"Justru kalau udah lewat jam sembilan sepi banget, Mas. Minggu lalu orang pulang kerja hampir kena cegat dekat tikungan Arjuna. Wajahnya nggak ada yang lihat, serba tertutup."*
  - **Pelanggan 2–4 (2–3 duduk bersamaan — Warga & Anak Kos):** Memesan variasi `Bakso Besar` (tanpa kecap), `Mie Ayam Bakso` (pedas), `Bakso Daging` (kuah banyak). Salah satu warga nyeletuk: *"Katanya motornya gelap tanpa plat, munculnya pas jalanan udah sepi."*
  - **Pelanggan 5 (Pesanan Antar — Bang Jaka di Bengkel Jl. Indraprasta):** Chat masuk pesan *Bakso Daging, pedas, tanpa kecap* minta diantar. Raka racik, bungkus, naik Motor antar ke Bengkel.
    - Bang Jaka: *"Mantap, masih panas! Raka, rem motor lo aman kan? Kalau malam-malam lewat jalan pinggir, jangan berhenti kalau ada orang asing manggil dari gelap-gelap ya. Rawan begal belakangan ini."*
  - **Pelanggan 6 (Pak RT Darmawan — Makan di Warung):** Memesan *Bakso Besar, tidak pedas*.
    - Pak RT: *"Alhamdulillah ada warung bakso di Jalan Yudistira, jadi agak terang daerah sini. Tetap waspada ya Nak Raka, kalau pulang ke kos lewat gang aja biar aman."*
  - **Penutup Malam 1:** Tutup warung → Pulang ke Kos Melati 13B → Masuk kamar → Tidur (**Auto-Save Malam 2**).

---

### MALAM 2 — *Dicegat di Jalan Sepi* (16:30 – 22:15)
* **Fokus:** Ritme jualan makin padat (2–3 pelanggan duduk bareng, kombinasi permintaan khusus). Pesanan ke-6 adalah **antar bakso ke ujung Jl. Arjuna** saat malam sudah gelap berkabut.
* **Event Utama (Dicegat Begal & Kabur Naik Motor):**
  - Pelanggan 1–5 makan di warung (termasuk 1 antar ke Warung Bu Sari). Seorang pelanggan cerita: *"Semalam ada warga lihat sosok jaket gelap nunggu di dekat lampu jalan mati."*
  - **Pelanggan 6 (Pesanan Antar ke Jl. Arjuna No. 44 / Ujung Jalan):** Pembeli lewat chat minta diantar *Mie Ayam Bakso, kuah banyak, tanpa kecap* dan minta ditaruh di pagar luar karena "lagi jaga rumah".
  - Saat Raka menaruh pesanan dan hendak **pulang naik Motor**, lampu jalan dekat tikungan berkedip! **Sosok begal berhelm gelap & bermasker** muncul menghadang di depan jalan sambil menyalakan sorot motor/kendaraan gelap!
    - Sosok Begal (suara serak teredam masker): *"Berhenti. Matiin mesin motornya."*
    - Raka (kaget, tancap gas): *"Waduh—begal! Nggak mungkin aku berhenti!"*
  - **Gameplay Kejar-Kejaran Live 3D:** Raka memacu **Motor** kabur menyusuri jalanan OpenStreetMap (bisa memotong lewat **Portal Gang Sadewa** yang aman!) kembali ke area ramai **Warung Bakso No. 17**!
  - Tiba di warung dengan napas terengah: *"Gila... beneran ada begal di sini! Untung motorku sempat lolos. Lampu jalan sana gelap banget, aku nggak sempat lihat mukanya sama sekali."*
  - Tutup warung → Pulang ke Kos → Masuk rumah → Tidur (**Auto-Save Malam 3**).

---

### MALAM 3 — *Mata di Seberang Jalan* (16:30 – 22:45)
* **Fokus:** Jualan 6 pelanggan sambil suasana makin tegang. Di tengah malam, sosok begal muncul diam-diam **mengawasi Warung Bakso Raka dari seberang jalan**. Di akhir malam muncul **PILIHAN 1**.
* **Event Utama:**
  - Pelanggan 1–3 dilayani normal; Raka cerita singkat ke Bang Jaka / Bu Sari soal cegatan semalam.
  - Saat melayani pelanggan ke-4 & ke-5 (jam ~20:45 Malam), **sosok berjaket & helm gelap berdiri diam di seberang Jl. Yudistira** menatap lurus ke arah warung! Begitu Raka menoleh/melangkah maju ke pinggir jalan, sosok itu berjalan mundur masuk ke gang gelap dan menghilang.
    - Pelanggan 5: *"Mas Raka, barusan orang yang berdiri di seberang itu... kok cuma ngelihatin warung sini doang terus pergi ya? Merinding deh."*
  - Pelanggan ke-6 selesai dilayani (pesanan antar cepat). Sebelum menutup warung, **Pak RT** mampir mengecek kondisi:
    - Pak RT: *"Nak Raka, Bapak dengar semalam kamu dicegat terus barusan ada yang ngawasin warung. Kalau dibiarkan, warga sini makin resah. Menurutmu kita harus gimana?"*
  - **⚡ Auto-Save otomatis + PILIHAN 1:**
    - **PILIHAN A — Ajak Warga Ronda Bersama:** *"Pak RT, gimana kalau mulai besok malam kita aktifkan ronda bareng? Warung saya bisa jadi tempat kumpul biar jalanan nggak sepi."* → Masuk **JALUR A (Malam 4A)**.
    - **PILIHAN B — Selidiki Sendiri Diam-Diam:** *"Biar warga jangan panik dulu, Pak. Saya mau coba perhatikan sendiri arah geraknya pelan-pelan pas lagi nganter pesanan."* → Masuk **JALUR B (Malam 4B)**.
  - Setelah memilih, Raka menutup warung → Pulang ke Kos → Masuk rumah → Tidur (**Auto-Save Malam 4**).

---

### JALUR A — MALAM 4A: *Warung Jadi Pos Ronda* (16:30 – 23:30)
* **Fokus:** Warung Bakso Raka berubah jadi titik kumpul ronda warga (ada kentongan/lampu terang & warga berjaga). Raka melayani 6 pelanggan — **3 makan di warung + 3 pesanan antar bakso hangat ke Pos Ronda warga** sambil mengumpulkan cerita warga.
* **Alur Investigasi Santai & Tegang:**
  - **Antar Pos Ronda 1 (Gang Sadewa — Pak RT):** *"Tumben jam sembilan sepi begini, biasanya ada suara motor lewat kanal. Oh iya, jadwal ronda kita udah ditempel di papan pengumuman gang kemarin sore."*
  - **Antar Pos Ronda 2 (Simpang Indraprasta — Bang Jaka):** *"Aneh deh Raka. Setiap giliran kita patroli ke timur, laporan orang dicegat malah muncul di barat. Pas kita pindah ke barat, jejaknya muncul di selatan."*
  - **Antar Pos Ronda 3 (Jl. Arjuna — Warga Ronda):** *"Barusan aku lihat kertas jadwal ronda di pos depan sobek sebagian, kayak baru difoto atau dicabut orang. Jangan-jangan... dia tahu persis jam kita muter!"*
  - **Kesimpulan Raka:** *"Pantesan selalu lolos... begal itu tahu jadwal ronda warga! Besok malam pasti bakal ada kejadian kalau kita lengah."*
  - Tutup warung → Pulang ke Kos → Masuk rumah → Tidur (**Auto-Save Malam 5A**).

---

### JALUR A — MALAM 5A: *Malam Listrik Padam* (16:30 – 00:30)
* **Fokus:** Melayani pelanggan sore hingga malam (6 pelanggan, ritme ramai). Tepat saat pelanggan terakhir pergi dan jam menunjukkan pukul 22:30, **LISTRIK SELURUH LINGKUNGAN PADAM TOTAL!**
* **Klimaks & PILIHAN 2A:**
  - Suara *jeglek* gardu listrik terdengar. Seluruh lampu jalan & rumah padam gelap gulita — hanya senter Raka & lampu motor yang menyala!
  - Dari ujung utara `Jl. Yudistira`, **sorot lampu motor gelap berhenti di dekat warung**, sosok begal muncul di kegelapan mencoba mengincar laci uang/motor Raka saat mengira warga ronda sedang berpencar!
  - **⚡ Auto-Save otomatis + PILIHAN 2A:**
    - **PILIHAN A-GOOD — Kepung Bersama Warga:** Raka membunyikan sinyal/memanggil Pak RT & Bang Jaka di grup ronda, lalu **menjaga jalur potong gang naik Motor** bersama warga hingga memojokkan begal di persimpangan! → **GOOD ENDING JALUR A**.
    - **PILIHAN A-BAD — Kejar Sendirian:** Raka langsung menyalakan Motor dan **mengejar begal sendirian** menerobos jalanan gelap tanpa lampu tanpa menunggu warga! → **BAD ENDING JALUR A**.

---

### JALUR B — MALAM 4B: *Jejak di Gudang Kanal* (16:30 – 23:45)
* **Fokus:** Melayani 5 pelanggan di warung seperti biasa, lalu pelanggan ke-6 adalah **pesanan antar ke daerah rawan gelap dekat Jl. Arjuna / Kanal**.
* **Event Membuntuti & Gudang:**
  - Usai mengantar pesanan ke-6 ke rumah di area sepi, Raka melihat **motor gelap yang sama melaju pelan ke arah utara (Jl. Kali Semarang)**!
  - **Gameplay Membuntuti Live 3D:** Raka mematikan/meredupkan laju dan **membuntuti begal dari jarak aman** menuju **Gudang Tua Tepi Kanal (`Jl. Kali Semarang No. 99`)**.
  - Saat sosok itu pergi sebentar, Raka turun jalan kaki menyalakan senter dan memeriksa celah gudang: di dalam terlihat **motor gelap tanpa plat dan tumpukan barang rampasan warga** (beberapa helm, tas kerja, dan dompet kosong — tanpa darah!).
  - Raka (berbisik): *"Ini tempatnya... banyak barang warga yang hilang di sini. Tapi nggak ada satu pun identitas pelakunya. Aku harus balik dulu sebelum dia balik!"*
  - Pulang ke Kos → Masuk rumah → Tidur (**Auto-Save Malam 5B**).

---

### JALUR B — MALAM 5B: *Nota Tantangan* (16:30 – 00:30)
* **Fokus:** Melayani 6 pelanggan di warung. Saat pelanggan terakhir pergi dan Raka membereskan meja depan, ia menemukan **secarik kertas nota warung terlipat** di atas jok motornya — tulisan tangan rapi yang bikin bulu kuduk berdiri:
  > *"Kamu sudah lihat gudangku. Jam 11 malam, datang ke tepi kanal sendirian. Jangan bawa siapa-siapa."*
* **Klimaks & PILIHAN 2B:**
  - **⚡ Auto-Save otomatis + PILIHAN 2B:**
    - **PILIHAN B-GOOD — Pancing ke Pos Polisi:** Raka diam-diam mengabari petugas **Pos Polisi Perbatasan Bonjol**, lalu berangkat memancing sosok begal agar mengejar motornya langsung ke depan Pos Polisi! (**Gameplay Kejar-Kejaran Live 3D ke Pos Polisi!**) → **GOOD ENDING JALUR B**.
    - **PILIHAN B-BAD — Temui di Gudang Sendirian:** Raka menuruti nota tantangan dan datang sendirian ke **Gudang Tua Tepi Kanal** untuk menyelesaikan urusan langsung. → **BAD ENDING JALUR B**.

---

### 4 ADEGAN ENDING (Tiap Jalur Punya Adegan Sendiri • Tanpa Darah • Menggantung untuk Game Berikutnya)

1. **🌟 GOOD ENDING JALUR A — *"Kepungan Warga Yudistira"***
   - Warga ronda dari tiga arah dan Raka menutup jalan di persimpangan gelap. Sosok begal terpojok di antara sorot senter warga, sempat mengangkat kedua tangan seolah menyerah—lalu saat gardu listrik menyala berkedip membutakan pandangan sesaat, ia melompat kabur ke lorong sempit **meninggalkan tas berisi barang rampasan warga**. Wajahnya tetap tidak ada yang melihat.
   - **Epilog Keesokan Sorenya (Cliffhanger):** Warung Bakso Raka kembali ramai dan aman. Saat menjelang Maghrib, seorang pelanggan bertopi yang duduk di sudut menghabiskan baksonya, menaruh uang pas beserta tip di meja, lalu berkata santai sebelum melangkah pergi:
     > *"Baksonya enak, Mas Raka. Lain kali... **nggak usah ngebut lagi ya.**"*
   - Raka terpaku menatap punggung pelanggan itu menghilang di keramaian trotoar. *(Bersambung ke Game Berikutnya!)*

2. **🌟 GOOD ENDING JALUR B — *"Jebakan di Pos Polisi Bonjol"***
   - Raka memacu motor menembus kabut malam sambil dikejar begal hingga tepat di depan **Pos Polisi Perbatasan Bonjol**. Sirine biru menyala, petugas keluar mengepung. Sosok begal terpojok dan mengangkat tangan menyerah, lalu melemparkan kunci motor & karung barang rampasan sebelum menghilang cepat ke balik semak tanggul gelap—identitasnya tetap misteri.
   - **Epilog Keesokan Sorenya (Cliffhanger):** Warga berterima kasih barang-barang mereka kembali. Di sela kesibukan sore, seorang pelanggan berjaket biasa tersenyum tipis usai membayar baksonya dan berujar santai:
     > *"Kuahnya pas banget, Mas. Oh iya... **nggak usah ngebut lagi ya.**"*
   - Raka membeku memegang mangkok kosong, sadar sosok itu masih bebas berkeliaran di kota ini. *(Bersambung ke Game Berikutnya!)*

3. **🌑 BAD ENDING JALUR A — *"Mengejar di Kegelapan"***
   - Karena mengejar sendirian di jalanan gelap tanpa penerangan, motor Raka tergelincir melewati rintangan kayu di tikungan sepi. Raka terjatuh dengan kaki dan bahu **terluka memar/terkilir** (tanpa adegan berdarah), sementara suara motor gelap itu menjauh menghilang. Warga ronda baru menemukannya beberapa menit kemudian.
   - **Epilog Keesokan Harinya (Cliffhanger):** **Warung Bakso Raka tutup** dengan kursi dinaikkan ke meja karena Raka masih memulihkan diri. Saat Pak RT membantu mengecek teras depan, terselip secarik nota kertas warung di bawah pintu bertuliskan:
     > ***"Besok saya datang lagi."***

4. **🌑 BAD ENDING JALUR B — *"Jebakan di Gudang Kanal"***
   - Raka masuk ke Gudang Tua Tepi Kanal memenuhi tantangan sendirian. Pintu besi tiba-tiba dibanting dari belakang; dalam gelap Raka berusaha menerobos keluar lewat pintu samping namun terdorong jatuh hingga tangannya **terkilir & memar** (tanpa adegan berdarah). Saat Raka berhasil keluar, motor dan barang rampasan di dalam gudang sudah lenyap.
   - **Epilog Keesokan Harinya (Cliffhanger):** **Warung Bakso Raka terpaksa tutup**. Di atas etalase kaca gerobak bakso yang terkunci, tertempel selembar nota dengan tulisan tangan yang sama:
     > ***"Besok saya datang lagi."***

---

## 5. Fitur Tambahan: Menu Pilih Malam & Naskah Suara Baru

1. **Menu Pilih Malam (*Night Select*):**
   - Setelah pemain menyelesaikan minimal 1 Ending, tombol **`🌙 Pilih Malam`** terbuka di **Layar Judul** dan **Layar Ending**!
   - Pemain bisa langsung melompat ke: `Malam 1`, `Malam 2`, `Malam 3`, `Malam 4 (Jalur A)`, `Malam 4 (Jalur B)`, `Malam 5 (Jalur A)`, atau `Malam 5 (Jalur B)` untuk mencoba cabang dan ending lain dengan cepat.
2. **Pemisahan Audio Lama & `NASKAH_SUARA.md`:**
   - File `.wav` lama di `audio/` dan `src/data/voiceManifest.js` **tidak akan dipanggil lagi** untuk dialog cerita baru (agar suara Paman Hendra/Nadia tidak pernah muncul di cerita bakso).
   - Kita akan membuat file **`NASKAH_SUARA.md`** berisi daftar bernomor seluruh dialog baru (`B001`, `B002`, ...) lengkap dengan nama tokoh, konteks, dan *Style Instruction* (peran, tempo, emosi) sebagai panduan jika nanti ingin merekam/men-generate suara baru.

---

## 6. Rencana Pengerjaan Bertahap (Step-by-Step + `CATATAN.md`)

Setiap tahap akan langsung dijalankan, diuji, diperbaiki bila ada error, dan didokumentasikan progres & hasil ujinya di **`CATATAN.md`**:

- **Tahap 1 — Fondasi Warung Bakso & Mekanik Meracik (1 Pelanggan):**
  - Mengubah dekorasi *Jl. Yudistira No. 17* jadi **Warung Bakso Raka** (gerobak + 3 meja) dan *Gang Melati 13B* jadi **Kos Raka** tanpa merusak jalan/pohon/pagar.
  - Membuat modul `src/systems/BaksoShopSystem.js` + UI **Meja Racik 5 Langkah** (`Ambil Mangkok → Isi 4 Menu → Kuah → Bumbu → Sajikan`) + **Bar Kesabaran** + penilaian bayaran & tip + 1 pelanggan percobaan (Bu Sari).
  - Memutus `voiceManifest.js` lama dari `AudioEngine.js` dan menyiapkan draf awal `NASKAH_SUARA.md`.
  - Uji coba & catat di `CATATAN.md`.
- **Tahap 2 — Siklus Lengkap Malam 1 (6 Pelanggan, Multi-Meja, Antar Motor, & Pulang Kos Tidur):**
  - Mendukung 2–3 pelanggan duduk bersamaan, antrean 6 pelanggan, pesanan antar pakai Motor via GPS, tutup warung, pulang ke **Kos Raka**, masuk rumah, tidur (**Auto-Save + Rekap Uang/Tip**), serta naskah lengkap Malam 1.
  - Uji coba & catat di `CATATAN.md`.
- **Tahap 3 — Malam 2 (Cegatan & Kabur Motor) & Malam 3 (Pengintaian Warung + Pilihan 1):**
  - Menambahkan NPC **Sosok Begal Misterius**, event cegatan sepulang mengantar pesanan Malam 2 + kejaran kabur ke area aman, event pengawasan seberang jalan Malam 3, dan **Pilihan 1 (Jalur A vs Jalur B)**.
  - Uji coba & catat di `CATATAN.md`.
- **Tahap 4 — Jalur A Lengkap (Malam 4A Pos Ronda & Malam 5A Listrik Padam + 2 Ending A):**
  - Dekorasi Pos Ronda, 3 titik antar bakso ronda + dialog bocornya jadwal ronda, efek **Listrik Padam Total** di Malam 5A, Pilihan 2A, serta **Good Ending A** & **Bad Ending A** lengkap dengan adegan epilognya.
  - Uji coba & catat di `CATATAN.md`.
- **Tahap 5 — Jalur B Lengkap (Malam 4B Gudang Rampasan & Malam 5B Nota Tantangan + 2 Ending B):**
  - Event antar area rawan, membuntuti begal ke **Gudang Tua Tepi Kanal**, prop motor & barang rampasan (tanpa darah), nota tantangan Malam 5B, Pilihan 2B, pengejaran pancingan ke **Pos Polisi**, serta **Good Ending B** & **Bad Ending B**.
  - Uji coba & catat di `CATATAN.md`.
- **Tahap 6 — Menu Pilih Malam, Bagan Alur Baru, Finalisasi `NASKAH_SUARA.md`, & Uji Tuntas:**
  - Membuka **Menu Pilih Malam** setelah tamat, merapikan Flowchart 5 Malam, memastikan Save/Load & Export/Import bekerja mulus, melengkapi seluruh baris `NASKAH_SUARA.md`, dan melakukan pengujian menyeluruh akhir di `CATATAN.md`.

---

*Menunggu persetujuanmu atas rencana & naskah di atas sebelum memulai **Tahap 1 (Meracik Bakso dengan 1 Pelanggan)**!*
