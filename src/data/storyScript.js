import { STORY_LANDMARKS } from './osmMapData.js';

// Struktur Bagan Alur Cerita (Story Flowchart) untuk dilacak & dibuka oleh pemain (ala Detroit: Become Human)
export const FLOWCHART_NODES = [
  { id: 'node_act1_senja', tier: 1, title: 'Babak 1: Senja di Garasi No. 17', desc: 'Tiba pukul 16:30 & berkeliling mengenali Distrik Yudistira.' },
  { id: 'node_act2_trunk', tier: 2, title: 'Babak 2: Rahasia Bagasi Mobil', desc: 'Menemukan HP rahasia Paman Hendra saat Maghrib tiba.' },
  // Cabang Pilihan 1
  { id: 'node_p1_A', tier: 3, title: 'Jalur 1A: Rekaman Dashcam Bengkel', desc: 'Memilih ke Bengkel Bang Jaka menyelamatkan SD Card Dashcam.' },
  { id: 'node_p1_B', tier: 3, title: 'Jalur 1B: Kamar Kos Nadia 13B', desc: 'Memilih menembus Portal Gang Melati menuju kos saksi Nadia.' },
  // Cabang Pilihan 2 (4 Jalur Investigasi Tengah Malam!)
  { id: 'node_p2_A1', tier: 4, title: 'Jalur 2A-1: Tamu di Rumah Pak RT', desc: 'Mencari perlindungan ke Pak RT & memergoki bukti mencengangkan.' },
  { id: 'node_p2_A2', tier: 4, title: 'Jalur 2A-2: Pengintaian Rumah No. 44', desc: 'Menyembunyikan mobil & menyelinap naik motor ke Rumah Kosong 44.' },
  { id: 'node_p2_B1', tier: 4, title: 'Jalur 2B-1: Jejak Radio Rumah No. 44', desc: 'Menelusuri kunci Nadia lewat Gang Sadewa menuju Rumah Kosong 44.' },
  { id: 'node_p2_B2', tier: 4, title: 'Jalur 2B-2: Linggis & Cadangan Cloud', desc: 'Kembali ke Garasi 17 menyiapkan linggis, mobil & cadangan bukti.' },
  // Klimaks Babak 5
  { id: 'node_act5_tkp', tier: 5, title: 'Babak 5: Gudang Tua Tepi Kanal', desc: 'Menemukan korban sekapan di Jl. Kali Semarang No. 99.' },
  { id: 'node_p3_car', tier: 6, title: 'Pilihan 3A: Terobos Jalan Raya (Mobil)', desc: 'Mengangkut korban & bukti menerobos kepungan dengan Mobil.' },
  { id: 'node_p3_motor', tier: 6, title: 'Pilihan 3B: Jalur Tikus Tanggul (Motor)', desc: 'Membawa bukti memotong portal tanggul sempit dengan Motor.' },
  { id: 'node_p3_confront', tier: 6, title: 'Pilihan 3C: Negosiasi Berbahaya', desc: 'Mencoba menghadapi langsung komplotan di depan gudang.' },
  // 4 Variasi Ending
  { id: 'end_true_good', tier: 7, title: 'TRUE GOOD ENDING: Fajar di Perbatasan', desc: 'Korban selamat & bukti lengkap sampai ke polisi perbatasan.' },
  { id: 'end_partial_good', tier: 7, title: 'PARTIAL GOOD ENDING: Saksi di Balik Kabut', desc: 'Lolos hidup-hidup, namun sebagian arsip gudang sempat dibakar.' },
  { id: 'end_bad_framed', tier: 7, title: 'BAD ENDING 1: Kambing Hitam', desc: 'Dijebak komplotan kota sebagai pelaku di TKP.' },
  { id: 'end_bad_missing', tier: 7, title: 'BAD ENDING 2: Garasi Kembali Kosong', desc: 'Tertangkap sedan hitam di tengah pelarian malam.' }
];

// Artikel Berita Awal di Aplikasi HP "BeritaKota"
export const INITIAL_NEWS = [
  {
    id: 'news_1',
    time: 'Hari Ini, 15:40',
    title: 'Dua Warga Distrik Yudistira Dilaporkan Hilang dalam Sepekan',
    body: 'Warga diimbau waspada saat melintas di sekitar Jl. Kali Semarang pada malam berkabut. Saksi sempat melihat sedan hitam tanpa plat nomor parkir dekat gudang lama.'
  },
  {
    id: 'news_2',
    time: 'Kemarin, 21:10',
    title: 'Portal Gang Kampung Diperketat Mulai Sore Ini',
    body: 'Pengurus RW memasang portal besi di mulut Gang Sadewa, Gang Melati, dan Jalur Tanggul. Hanya pejalan kaki dan pengendara sepeda motor yang dapat melintas.'
  }
];

// Pesan Chat Awal di Aplikasi HP "OteweChat"
export const INITIAL_CHATS = [
  {
    sender: 'Ibu (Rumah)',
    time: '16:25',
    text: 'Raka, udah sampai di Garasi Paman Hendra? Tolong cek rumahnya ya Nak, HP Paman nggak aktif 2 hari ini. Ibu khawatir.'
  },
  {
    sender: 'Raka',
    time: '16:28',
    text: 'Baru sampai di Jl. Yudistira No. 17 Bu. Motor sama Mobil Paman masih lengkap di garasi, tapi orangnya nggak ada. Di meja ada surat catatan.'
  }
];

// Definisi Lengkap Seluruh Tahap Misi (5 Babak + 3 Lapis Percabangan)
export const STORY_STAGES = {
  act1_read_note: {
    id: 'act1_read_note',
    actTitle: 'BABAK 1 • SENJA DI YUDISTIRA',
    flowchartNode: 'node_act1_senja',
    targetHour: 16.5,
    noteTitle: 'Cek Catatan di Meja Garasi',
    noteDesc: 'Berjalanlah ke meja kerja di dalam Garasi No. 17 untuk membaca pesan yang ditinggalkan Paman Hendra.',
    waypoint: { x: 13.4, z: 47.5, label: 'Meja Garasi No. 17' },
    promptLabel: 'Baca Surat Paman Hendra',
    requiredMode: 'any',
    dialogue: [
      { speaker: 'Catatan Paman Hendra', text: '"Raka, kalau kamu baca surat ini sore hari, tolong bantu Paman bereskan 3 urusan sambil kamu kenalan sama jalanan kota ini sebelum gelap."' },
      { speaker: 'Catatan Paman Hendra', text: '"1) Ambil titipan makan malam di Warung Bu Sari (lewat Portal Gang Sadewa, enak pakai MOTOR). 2) Isi penuh bensin MOBIL di Bengkel Bang Jaka di Jl. Indraprasta. 3) Lapor diri ke Rumah Pak RT Darmawan No. 81 di Jl. Arjuna."' },
      { speaker: 'Raka (Batin)', text: 'Tunggu... tulisan di baris paling bawah kok gemetar banget?! "Kalau sampai Maghrib Paman belum pulang, periksa kompartemen bawah BAGASI MOBIL. Jangan sampai orang luar lihat."' }
    ],
    addClue: {
      id: 'clue_note_paman',
      title: 'Surat Terburu-buru Paman Hendra',
      desc: 'Meminta Raka mengenali 3 titik kota saat sore, dengan pesan rahasia memeriksa bagasi mobil saat Maghrib.'
    },
    nextStage: 'act1_warung_sari'
  },

  act1_warung_sari: {
    id: 'act1_warung_sari',
    actTitle: 'BABAK 1 • MENGENALI KOTA (1/3)',
    flowchartNode: 'node_act1_senja',
    targetHour: 16.85,
    noteTitle: 'Mampir ke Warung Bu Sari',
    noteDesc: 'Kendarai MOTOR masuk ke Portal Gang Sadewa (atau parkir Mobil di luar gang lalu jalan kaki) menuju Warung Bu Sari.',
    waypoint: {
      x: STORY_LANDMARKS.warung_sari.interactX,
      z: STORY_LANDMARKS.warung_sari.interactZ,
      label: 'Warung Bu Sari (Gg. Sadewa)'
    },
    promptLabel: 'Ngobrol dengan Bu Sari',
    requiredMode: 'any',
    dialogue: [
      { speaker: 'Bu Sari (Penjaga Warung)', text: 'Eh, Mas Raka keponakannya Pak Hendra ya? Ini bungkusan nasinya udah Ibu siapin. Ngomong-ngomong... Pak Hendra beneran pergi ke luar kota?' },
      { speaker: 'Raka', text: 'Kurang tahu Bu, dompet sama mobilnya malah masih di garasi. Memangnya terakhir Ibu lihat Paman kapan?' },
      { speaker: 'Bu Sari (Berbisik)', text: 'Dua malam lalu jam setengah satu pagi, Mas! Ibu dengar suara ban mobil ngebut dari arah Kanal Utara, terus Pamanmu lewat gang ini mukanya pucat banget. Besoknya Mbak Nadia—perawat yang kos di Gang Melati 13B—juga nyariin Pamanmu sambil nangis ketakutan!' }
    ],
    addClue: {
      id: 'clue_kesaksian_sari',
      title: 'Kesaksian Bu Sari tentang Malam Itu',
      desc: 'Paman terlihat pucat dari arah Kanal Utara 2 malam lalu. Perawat bernama Nadia (Kos Gang Melati 13B) juga mencarinya sambil ketakutan.'
    },
    nextStage: 'act1_bengkel_jaka'
  },

  act1_bengkel_jaka: {
    id: 'act1_bengkel_jaka',
    actTitle: 'BABAK 1 • MENGENALI KOTA (2/3)',
    flowchartNode: 'node_act1_senja',
    targetHour: 17.3,
    noteTitle: 'Isi Bensin di Bengkel Bang Jaka',
    noteDesc: 'Pergilah ke jalan raya barat Jl. Indraprasta No. 52 (coba kendarai MOBIL Paman dari garasi agar hafal jalan utama!).',
    waypoint: {
      x: STORY_LANDMARKS.bengkel_jaka.interactX,
      z: STORY_LANDMARKS.bengkel_jaka.interactZ,
      label: 'Bengkel & Bensin Bang Jaka'
    },
    promptLabel: 'Isi Bensin & Bicara ke Bang Jaka',
    requiredMode: 'any',
    onCompleteEffect: 'refuel_all',
    dialogue: [
      { speaker: 'Bang Jaka (Montir)', text: 'Sip, tangki bensin udah gue penuhin semua, Raka! Eh, mendekat sini bentar... jangan keras-keras.' },
      { speaker: 'Bang Jaka (Montir)', text: 'Kemarin pagi sebelum hilang, Paman lo nitipin modul kamera Dashcam mobilnya yang korslet buat gue selametin datanya. Katanya malam sebelumnya dia nggak sengaja ngerekam kejadian gila di dekat Gudang Tua Tepi Kanal!' },
      { speaker: 'Raka', text: 'Rekamannya sekarang di mana Bang?!' },
      { speaker: 'Bang Jaka (Montir)', text: 'Masih proses pemulihan file di komputer belakang, sekitar habis Maghrib kelar. Lo lapor ke Pak RT dulu aja biar nggak dicurigai warga, nanti malam cek HP ya!' }
    ],
    addClue: {
      id: 'clue_info_dashcam',
      title: 'Rekaman Dashcam yang Sedang Dipulihkan',
      desc: 'Bang Jaka sedang memulihkan video Dashcam Paman yang merekam kejadian mencurigakan di dekat Gudang Tepi Kanal.'
    },
    nextStage: 'act1_lapor_rt'
  },

  act1_lapor_rt: {
    id: 'act1_lapor_rt',
    actTitle: 'BABAK 1 • MENGENALI KOTA (3/3)',
    flowchartNode: 'node_act1_senja',
    targetHour: 17.75,
    noteTitle: 'Lapor Diri ke Rumah Pak RT No. 81',
    noteDesc: 'Matahari mulai turun. Pergilah ke Jl. Arjuna No. 81 di sisi timur kota untuk melapor pada Pak RT Darmawan.',
    waypoint: {
      x: STORY_LANDMARKS.rumah_rt.interactX,
      z: STORY_LANDMARKS.rumah_rt.interactZ,
      label: 'Rumah Pak RT No. 81 (Jl. Arjuna)'
    },
    promptLabel: 'Sapa Pak RT Darmawan',
    requiredMode: 'any',
    dialogue: [
      { speaker: 'Pak RT Darmawan', text: 'Selamat sore menjelang Maghrib, Nak Raka! Wah, syukurlah ada yang jaga Garasi No. 17. Masuk malam begini jangan keluyuran ke daerah Kanal Utara ya, sedang rawan.' },
      { speaker: 'Raka', text: 'Baik Pak RT. Ngomong-ngomong, Bapak tahu kira-kira Paman Hendra pergi ke mana? Soalnya semua kendaraannya masih di rumah.' },
      { speaker: 'Pak RT Darmawan (Tersenyum Kaku)', text: 'Lho, katanya urusan keluarga mendadak. Oh iya Nak Raka... Pamanmu nggak ada ninggalin berkas, kamera mobil, atau pesan aneh-aneh di garasi kan? Kalau nemu apa-apa, langsung serahkan ke Bapak saja ya. Jangan ke orang lain.' },
      { speaker: 'Raka (Batin)', text: 'Kok Pak RT langsung nanyain soal kamera mobil?! Padahal aku sama sekali belum cerita soal Dashcam! Hari sudah mulai gelap... aku harus segera balik ke Garasi dan buka Bagasi Mobil Paman!' }
    ],
    addClue: {
      id: 'clue_gelagat_rt',
      title: 'Pertanyaan Janggal Pak RT Darmawan',
      desc: 'Tanpa dipancing, Pak RT menanyakan apakah Paman meninggalkan kamera mobil atau berkas di garasi.'
    },
    nextStage: 'act2_inspect_trunk'
  },

  // ================= BABAK 2: MAGHRIB & PILIHAN BESAR 1 =================
  act2_inspect_trunk: {
    id: 'act2_inspect_trunk',
    actTitle: 'BABAK 2 • RAHASIA BAGASI MOBIL',
    flowchartNode: 'node_act2_trunk',
    targetHour: 18.85,
    noteTitle: 'Periksa Bagasi Mobil Paman',
    noteDesc: 'Malam mulai turun! Kembalilah ke tempat MOBIL Paman diparkir (atau ke Garasi No. 17) dan periksa bagasi belakangnya.',
    dynamicCarTrunkWaypoint: true,
    waypoint: {
      x: STORY_LANDMARKS.garasi_paman.trunkInteract.x,
      z: STORY_LANDMARKS.garasi_paman.trunkInteract.z,
      label: 'Bagasi Mobil Paman (H 1998 HN)'
    },
    promptLabel: 'Buka Kompartemen Rahasia Bagasi',
    requiredMode: 'foot_near_car',
    incomingChats: [
      {
        sender: 'NOMOR TAK DIKENAL (Ke HP Paman)',
        time: '18:52',
        text: 'Pak Hendra tolong!! Saya Nadia (Kos Gang Melati 13B). Orang yang menculik warga di kanal malam itu tahu saya saksi matanya! Saya mau kabur jam 7 malam ini!'
      },
      {
        sender: 'Bang Jaka (Bengkel)',
        time: '18:53',
        text: 'RAKA GAWAT! Ada sedan hitam tanpa plat berhenti depan bengkel nanyain dashcam paman lo! Gue mau kabur nutup bengkel SEKARANG, kalau mau ambil SD Card-nya ke Jl. Indraprasta detik ini juga!'
      }
    ],
    dialogue: [
      { speaker: 'Raka', text: 'Astaga... di balik karpet bagasi mobil Paman ada sarung tangan bernoda darah kering dan HP cadangan Paman yang layarnya retak!' },
      { speaker: 'Raka', text: 'Di galeri HP Paman ada foto buram SEDAN HITAM sedang menurunkan seseorang yang terikat di Gudang Kanal! Berarti Paman diculik karena memergoki pembunuhan mereka!' },
      { speaker: 'Raka (Panik)', text: 'Tunggu—ada dua pesan darurat masuk bersamaan! Bang Jaka mau tutup bengkel karena diintai sedan hitam di Jl. Indraprasta, sementara saksi bernama Nadia terancam di Kos Gang Melati 13B! Waktuku cuma cukup ke salah satu tempat duluan!' }
    ],
    addClue: {
      id: 'clue_hp_paman',
      title: 'HP Rahasia Paman & Noda Darah di Bagasi',
      desc: 'Foto sedan hitam di tepi kanal membuktikan Paman diculik komplotan pembunuh. Dua saksi kini dalam bahaya bersamaan.'
    },
    choice: {
      id: 'choice_1_direction',
      layerLabel: 'PILIHAN CERITA 1 DARI 3 • ARAH PENYELIDIKAN MALAM',
      question: 'Dua lokasi darurat terjadi bersamaan di dua sisi kota. Ke mana Raka harus bergerak malam ini?',
      options: [
        {
          id: 'opt_1A_dashcam',
          label: 'JALUR A — Selamatkan Bukti SD Card Dashcam di Bengkel Bang Jaka',
          subtext: 'Rekomendasi: Kendarai MOBIL lewat jalan raya ke Jl. Indraprasta sebelum Bang Jaka kabur.',
          flagKey: 'choice1',
          flagValue: 'A',
          nextStage: 'act3A_get_dashcam'
        },
        {
          id: 'opt_1B_nadia',
          label: 'JALUR B — Susul Saksi Nadia di Kos Putri Melati 13B',
          subtext: 'Rekomendasi: Kendarai MOTOR memotong Portal Gang Melati yang sempit.',
          flagKey: 'choice1',
          flagValue: 'B',
          nextStage: 'act3B_check_kos'
        }
      ]
    }
  },

  // ================= BABAK 3 (CABANG A & CABANG B) + PILIHAN BESAR 2 =================
  act3A_get_dashcam: {
    id: 'act3A_get_dashcam',
    actTitle: 'BABAK 3A • REKAMAN DASHCAM MALAM',
    flowchartNode: 'node_p1_A',
    targetHour: 20.6,
    noteTitle: 'Ambil SD Card di Bengkel Bang Jaka',
    noteDesc: 'Pacu kendaraanmu menuju Bengkel Bang Jaka di Jl. Indraprasta No. 52 sebelum terlambat!',
    waypoint: {
      x: STORY_LANDMARKS.bengkel_jaka.interactX,
      z: STORY_LANDMARKS.bengkel_jaka.interactZ,
      label: 'Bengkel Bang Jaka (Malam)'
    },
    promptLabel: 'Ambil SD Card Dashcam dari Bang Jaka',
    requiredMode: 'any',
    onCompleteEffect: 'spawn_stalker_tail_west',
    dialogue: [
      { speaker: 'Bang Jaka (Gemetar)', text: 'Raka! Ambil SD Card ini, masukin kantong! Gue udah lihat videonya sekilas... gila, yang berdiri ngasih perintah di depan sedan hitam waktu nyekap korban itu pakai JAM TANGAN EMAS berukir kepala garuda!' },
      { speaker: 'Raka', text: 'Jam tangan emas?! Aku harus cari tahu siapa di kota ini yang pakai jam tangan itu! Bang Jaka hati-hati!' },
      { speaker: 'Bang Jaka (Panik)', text: 'AWAS RAKA! Lihat ke ujung jalan selatan—lampu merah menyala itu SEDAN HITAMNYA balik lagi! Cepat pergi ke persimpangan terang Jl. Imam Bonjol!' }
    ],
    addClue: {
      id: 'clue_sdcard_dashcam',
      title: 'Rekaman SD Card Dashcam Asli',
      desc: 'Menampilkan pelaku utama memberi perintah di dekat kanal sambil mengenakan jam tangan emas berukir khusus.'
    },
    setFlag: { hasDashcam: true },
    nextStage: 'act3A_stalked_decision'
  },

  act3A_stalked_decision: {
    id: 'act3A_stalked_decision',
    actTitle: 'BABAK 3A • DIBUNTUTI SEDAN HITAM!',
    flowchartNode: 'node_p1_A',
    targetHour: 21.4,
    noteTitle: 'Lolos ke Simpang Jl. Yudistira - Bonjol',
    noteDesc: 'Sedan Hitam tanpa plat membuntutimu di Minimap! Melajulah ke titik terang Simpang Jl. Yudistira Selatan untuk menentukan langkah.',
    waypoint: { x: 0, z: 72, label: 'Simpang Terang Yudistira' },
    promptLabel: 'Tentukan Taktik Menghadapi Penguntit',
    requiredMode: 'auto_radius',
    triggerRadius: 11,
    dialogue: [
      { speaker: 'Raka (Tegang)', text: 'Sial, sedan hitam itu terus menjaga jarak di belakangku! Dia tahu aku baru dari bengkel Bang Jaka!' },
      { speaker: 'Raka (Batin)', text: 'Kalau aku bawa bukti ini sendirian, aku bisa disergap. Apa aku minta perlindungan ke Rumah Pak RT Darmawan karena dia pejabat warga... atau jangan percaya siapa pun dan ganti naik Motor diam-diam ke Rumah Kosong No. 44?' }
    ],
    choice: {
      id: 'choice_2A_response',
      layerLabel: 'PILIHAN CERITA 2 DARI 3 • KEPUTUSAN SAAT DIBUNTUTI',
      question: 'Sedan hitam mengawasimu dari kejauhan. Siapa dan strategi apa yang kamu pilih?',
      options: [
        {
          id: 'opt_2A1_rt',
          label: 'PILIHAN A1 — Lapor & Minta Perlindungan ke Rumah Pak RT No. 81',
          subtext: 'Menuju Jl. Arjuna No. 81 untuk meminta bantuan aparat lingkungan.',
          flagKey: 'choice2',
          flagValue: 'A1',
          nextStage: 'act4_A1_rt_trap'
        },
        {
          id: 'opt_2A2_stealth',
          label: 'PILIHAN A2 — Jangan Percaya Pejabat Kota! Intai Rumah Kosong No. 44',
          subtext: 'Putuskan jejak penguntit dan selidiki langsung Rumah Tua Terbengkalai No. 44 di Jl. Arjuna.',
          flagKey: 'choice2',
          flagValue: 'A2',
          nextStage: 'act4_A2_abandoned_44'
        }
      ]
    }
  },

  act3B_check_kos: {
    id: 'act3B_check_kos',
    actTitle: 'BABAK 3B • PENYELIDIKAN GANG MELATI',
    flowchartNode: 'node_p1_B',
    targetHour: 20.6,
    noteTitle: 'Masuk ke Kos Putri Melati 13B',
    noteDesc: 'Lewati Portal Gang Melati (gunakan MOTOR atau Jalan Kaki) menuju kamar kos Nadia No. 13B!',
    waypoint: {
      x: STORY_LANDMARKS.kos_nadia.interactX,
      z: STORY_LANDMARKS.kos_nadia.interactZ,
      label: 'Kos Putri Melati 13B'
    },
    promptLabel: 'Periksa Pintu Kamar Nadia yang Rusak',
    requiredMode: 'any',
    onCompleteEffect: 'spawn_stalker_tail_west',
    dialogue: [
      { speaker: 'Raka', text: 'Pintunya dijebol paksa! Nadia sudah nggak ada di kamar... tapi tunggu, di bawah ranjang ada Buku Harian Nadia dan segenggam kunci besi!' },
      { speaker: 'Buku Harian Nadia', text: '"Kalau aku diculik malam ini, siapapun tolong baca ini: Otak penculikan warga & Pak Hendra adalah pejabat lingkungan di Jl. Arjuna! Mereka transit di RUMAH KOSONG NO. 44 sebelum menyekap korban di GUDANG KANAL NO. 99!"' },
      { speaker: 'Raka (Terkejut)', text: 'Astaga, suara mesin mobil berat berhenti di mulut luar Gang Melati! Untung mobil sedan mereka nggak muat masuk portal gang ini!' }
    ],
    addClue: {
      id: 'clue_diary_nadia',
      title: 'Buku Harian Nadia & Petunjuk Rumah No. 44',
      desc: 'Mengungkap bahwa pelaku memakai Rumah Kosong No. 44 sebagai transit menuju tempat penyekapan di Gudang Kanal No. 99.'
    },
    setFlag: { hasNadiaDiary: true },
    nextStage: 'act3B_alley_decision'
  },

  act3B_alley_decision: {
    id: 'act3B_alley_decision',
    actTitle: 'BABAK 3B • KEPUTUSAN DI MULUT GANG',
    flowchartNode: 'node_p1_B',
    targetHour: 21.4,
    noteTitle: 'Keluar ke Mulut Timur Gang Melati',
    noteDesc: 'Kembalilah ke mulut timur Gang Melati (Jl. Yudistira) sambil menghindari sorot lampu pengintai di barat.',
    waypoint: { x: -8.5, z: -22, label: 'Mulut Timur Gang Melati' },
    promptLabel: 'Ambil Keputusan Langkah Tengah Malam',
    requiredMode: 'auto_radius',
    triggerRadius: 9,
    dialogue: [
      { speaker: 'Raka (Batin)', text: 'Buku Nadia menyebut dua tempat kunci: Rumah Kosong No. 44 dan Gudang Kanal No. 99. Tapi pintu gudang pasti digembok rapat, dan di luar ada sedan hitam yang patroli...' }
    ],
    choice: {
      id: 'choice_2B_response',
      layerLabel: 'PILIHAN CERITA 2 DARI 3 • TAKTIK TENGAH MALAM',
      question: 'Dengan Buku Harian Nadia di tanganmu, apa langkah Raka selanjutnya?',
      options: [
        {
          id: 'opt_2B1_house44',
          label: 'PILIHAN B1 — Langsung Selidiki Rumah Tua Terbengkalai No. 44',
          subtext: 'Potong lewat Portal Gang Sadewa pakai MOTOR untuk menyergap jejak transit pelaku di Jl. Arjuna No. 44.',
          flagKey: 'choice2',
          flagValue: 'B1',
          nextStage: 'act4_B1_abandoned_44'
        },
        {
          id: 'opt_2B2_garage_prep',
          label: 'PILIHAN B2 — Balik ke Garasi Ambil Linggis, Mobil & Cadangkan Bukti ke Cloud',
          subtext: 'Siapkan peralatan pembobol & kirim salinan foto buku Nadia ke kontak darurat sebelum menyerbu TKP.',
          flagKey: 'choice2',
          flagValue: 'B2',
          nextStage: 'act4_B2_garage_prep'
        }
      ]
    }
  },

  // ================= BABAK 4: EMPAT CABANG TENGAH MALAM =================
  act4_A1_rt_trap: {
    id: 'act4_A1_rt_trap',
    actTitle: 'BABAK 4 • TAMU TENGAH MALAM PAK RT',
    flowchartNode: 'node_p2_A1',
    targetHour: 23.6,
    noteTitle: 'Temui Pak RT di Jl. Arjuna No. 81',
    noteDesc: 'Pergilah ke Rumah Pak RT Darmawan No. 81 untuk melaporkan penguntit dan rekaman Dashcam.',
    waypoint: {
      x: STORY_LANDMARKS.rumah_rt.interactX,
      z: STORY_LANDMARKS.rumah_rt.interactZ,
      label: 'Teras Rumah Pak RT No. 81'
    },
    promptLabel: 'Ketuk Pintu & Intip Meja Teras Pak RT',
    requiredMode: 'any',
    onCompleteEffect: 'horror_stinger_and_stop_stalker',
    dialogue: [
      { speaker: 'Pak RT Darmawan', text: 'Masuk dulu ke teras, Nak Raka! Kamu bawa SD Card Dashcam-nya?! Tunggu sebentar di luar ya, jangan ke mana-mana, Bapak ke belakang ambilkan minum sambil telepon "petugas" Bapak!' },
      { speaker: 'Raka (Merinding)', text: 'Tunggu dulu... itu di meja teras dekat jendela Pak RT... JAM TANGAN EMAS BERUKIR GARUDA?! Dan di bawah asbaknya ada SIM milik PAMAN HENDRA!!' },
      { speaker: 'Suara Pak RT (Dari Balik Jendela)', text: '"Halo! Bocahnya datang sendiri ke rumah gue bawa SD Card-nya! Cepat kirim anak-anak dari Gudang Kanal No. 99 ke rumah gue, sekalian kita beresin sama Hendra sebelum subuh!"' },
      { speaker: 'Raka (Panik)', text: 'PAK RT ADALAH KOMPLOTAN PEMBUNUHNYA! Aku udah memotret SIM Paman & jam tangan Pak RT, sekarang aku harus kabur ke GUDANG TUA TEPI KANAL NO. 99 buat menyelamatkan Paman sebelum mereka pindah tempat!' }
    ],
    addClue: {
      id: 'clue_pengkhianatan_rt',
      title: 'Bukti Telak Pengkhianatan Pak RT Darmawan',
      desc: 'Jam tangan emas di video Dashcam & SIM Paman Hendra ditemukan di rumah Pak RT! Paman disekap di Gudang Kanal No. 99.'
    },
    setFlag: { hasFullProof: true, alertedSyndicate: true },
    nextStage: 'act5_infiltrate_warehouse'
  },

  act4_A2_abandoned_44: {
    id: 'act4_A2_abandoned_44',
    actTitle: 'BABAK 4 • MISTERI RUMAH KOSONG NO. 44',
    flowchartNode: 'node_p2_A2',
    targetHour: 23.7,
    noteTitle: 'Selidiki Rumah Tua Terbengkalai No. 44',
    noteDesc: 'Nyalakan senter/lampu dan periksa halaman Rumah Kosong No. 44 di Jl. Arjuna (perhatikan lampu meteran merah yang berkedip!).',
    waypoint: {
      x: STORY_LANDMARKS.rumah_kosong.interactX,
      z: STORY_LANDMARKS.rumah_kosong.interactZ,
      label: 'Rumah Kosong No. 44 (Jl. Arjuna)'
    },
    promptLabel: 'Geledah Teras Gelap Rumah No. 44',
    requiredMode: 'any',
    onCompleteEffect: 'horror_stinger_and_stop_stalker',
    dialogue: [
      { speaker: 'Raka', text: 'Gelap banget... cuma bunyi meteran listrik habis *tit-tit-tit*. Eh, di balik pintu kayu yang lapuk ini ada meja lipat baru dan berkas berstempel RT 04!' },
      { speaker: 'Raka (Terkejut)', text: 'Ini dokumen pemalsuan tanah warga yang hilang—ditandatangani PAK RT DARMAWAN! Dan di sebelahnya ada Kunci Besi bertuliskan: "PINTU SAMPING GUDANG KANAL NO. 99"!' },
      { speaker: 'Raka', text: 'Berarti Paman Hendra disekap di Gudang Tua Tepi Kanal di Jl. Kali Semarang! Aku harus ke sana sekarang sebelum jam 3 pagi!' }
    ],
    addClue: {
      id: 'clue_dokumen_44',
      title: 'Dokumen Gelap RT & Kunci Gudang Kanal 99',
      desc: 'Ditemukan di Rumah Kosong No. 44: bukti keterlibatan Pak RT dan kunci pintu samping Gudang Tua Tepi Kanal.'
    },
    setFlag: { hasFullProof: true, hasSideKey: true },
    nextStage: 'act5_infiltrate_warehouse'
  },

  act4_B1_abandoned_44: {
    id: 'act4_B1_abandoned_44',
    actTitle: 'BABAK 4 • PENYERGAPAN JEJAK RUMAH NO. 44',
    flowchartNode: 'node_p2_B1',
    targetHour: 23.7,
    noteTitle: 'Periksa Rumah Transit No. 44 di Jl. Arjuna',
    noteDesc: 'Ikuti petunjuk Buku Harian Nadia menuju Rumah Tua Terbengkalai No. 44 (bisa memotong lewat Portal Gang Sadewa!).',
    waypoint: {
      x: STORY_LANDMARKS.rumah_kosong.interactX,
      z: STORY_LANDMARKS.rumah_kosong.interactZ,
      label: 'Rumah Kosong No. 44'
    },
    promptLabel: 'Periksa Radio & Kunci di Rumah No. 44',
    requiredMode: 'any',
    onCompleteEffect: 'horror_stinger_and_stop_stalker',
    dialogue: [
      { speaker: 'Suara Walkie-Talkie Tertinggal', text: '*Krrzztt...* "Pak Darmawan bilang kedua saksi—Hendra sama perawat kos itu—udah dikunci di Gudang Kanal No. 99. Jam 3 pagi truk dari Kota Atas datang angkut mereka!"' },
      { speaker: 'Raka', text: 'Pak Darmawan... PAK RT?! Jadi selama ini dia dalang di distrik ini! Di samping radio ini juga ada Kunci Cadangan Gudang Kanal 99 dan peta Jalur Tikus Tanggul Timur!' },
      { speaker: 'Raka', text: 'Paman Hendra dan Nadia masih hidup di Gudang Tua Tepi Kanal! Aku harus segera ke Jl. Kali Semarang No. 99!' }
    ],
    addClue: {
      id: 'clue_radio_44',
      title: 'Sadapan Radio Komplotan & Kunci Gudang 99',
      desc: 'Paman Hendra dan Nadia disekap hidup-hidup di Gudang Kanal No. 99 atas perintah Pak RT Darmawan.'
    },
    setFlag: { hasFullProof: true, hasSideKey: true },
    nextStage: 'act5_infiltrate_warehouse'
  },

  act4_B2_garage_prep: {
    id: 'act4_B2_garage_prep',
    actTitle: 'BABAK 4 • PERSIAPAN PENYERBUAN GARASI 17',
    flowchartNode: 'node_p2_B2',
    targetHour: 23.7,
    noteTitle: 'Ambil Linggis & Cadangkan Bukti di Garasi 17',
    noteDesc: 'Kembalilah ke Garasi Paman No. 17 di Jl. Yudistira untuk mengambil Linggis Baja, mengatur kendaraan, & mencadangkan foto bukti.',
    waypoint: { x: 13.4, z: 47.5, label: 'Meja Alat Garasi No. 17' },
    promptLabel: 'Ambil Linggis & Unggah Cadangan Bukti',
    requiredMode: 'any',
    onCompleteEffect: 'stop_stalker',
    incomingChats: [
      {
        sender: 'Raka (Cloud Darurat)',
        time: '23:45',
        text: '[TERKIRIM] Cadangan foto Buku Harian Nadia & koordinat Gudang Kanal No. 99 tersimpan ke email terjadwal.'
      }
    ],
    dialogue: [
      { speaker: 'Raka', text: 'Oke! Foto Buku Harian Nadia sudah terunggah ke Cloud darurat, dan Linggis Baja Paman sudah di tangan buat membongkar gembok Gudang Kanal!' },
      { speaker: 'Raka (Strategi)', text: 'Sekarang aku juga bisa memilih mau berangkat menyerbu Gudang Tua Tepi Kanal (Jl. Kali Semarang No. 99) pakai MOBIL (biar nanti bisa angkut korban) atau pakai MOTOR (biar lincah lewat jalur tikus)!' }
    ],
    addClue: {
      id: 'clue_cloud_linggis',
      title: 'Linggis Baja & Cadangan Bukti Cloud',
      desc: 'Foto bukti telah diamankan secara digital, dan linggis siap membuka paksa pintu Gudang Kanal No. 99.'
    },
    setFlag: { hasCrowbar: true, cloudBackupSent: true, hasFullProof: true },
    nextStage: 'act5_infiltrate_warehouse'
  },

  // ================= BABAK 5: KLIMAKS TKP & PILIHAN BESAR 3 =================
  act5_infiltrate_warehouse: {
    id: 'act5_infiltrate_warehouse',
    actTitle: 'BABAK 5 • KLIMAKS GUDANG TEPI KANAL',
    flowchartNode: 'node_act5_tkp',
    targetHour: 26.6, // 02:36 Dini Hari!
    noteTitle: 'Masuk ke Gudang Tua Tepi Kanal No. 99',
    noteDesc: 'Kabut makin pekat. Pergilah ke tepi utara Jl. Kali Semarang No. 99 untuk membebaskan Paman Hendra!',
    waypoint: {
      x: STORY_LANDMARKS.gudang_tua.interactX,
      z: STORY_LANDMARKS.gudang_tua.interactZ,
      label: 'Pintu Gudang Tua Tepi Kanal'
    },
    promptLabel: 'Buka Paksa / Menyusup ke Gudang Kanal',
    requiredMode: 'any',
    dialogue: [
      { speaker: 'Raka', text: 'PAMAN HENDRA! MBAK NADIA! Syukurlah kalian masih hidup! Tahan sebentar, aku buka ikatan kalian!' },
      { speaker: 'Paman Hendra (Lemah)', text: 'Raka...?! Kenapa kamu ke sini Nak, bahaya! Ambil MAP MERAH di atas peti itu—itu daftar seluruh korban dan transaksi gelap Darmawan dengan sindikat Kota Atas!' },
      { speaker: 'Nadia (Panik)', text: 'DENGAR! Itu suara mesin Sedan Hitam dan mobil Pak RT berhenti di ujung jalan kanal! Mereka memasang barikade di jalur tengah!' },
      { speaker: 'Paman Hendra', text: 'Kakiku terkilir parah, Raka! Kalau mau bawa kami berdua keluar kota sekarang, kamu WAJIB angkut kami pakai MOBIL menuju Pos Polisi Perbatasan Bonjol di tenggara! Atau kunci kami dari dalam ruang besi ini dan bawa kabur Map Merah pakai MOTOR lewat Portal Jalur Tikus Tanggul di ujung timur!' }
    ],
    addClue: {
      id: 'clue_map_merah',
      title: 'Map Merah Konspirasi Pembunuhan Distrik',
      desc: 'Dokumen asli yang menghubungkan pembunuhan di Distrik Yudistira dengan sindikat besar di Kota Atas.'
    },
    choice: {
      id: 'choice_3_climax',
      layerLabel: 'PILIHAN CERITA 3 DARI 3 • KEPUTUSAN KLIMAKS & RUTE PELARIAN',
      question: 'Sedan Hitam pelaku sudah menyalakan lampu jauh ke arah gudang! Bagaimana cara Raka mengakhiri malam ini?',
      options: [
        {
          id: 'opt_3A_car_rescue',
          label: 'PILIHAN 3A — Angkut Paman, Nadia & Map Merah Naik MOBIL Terobos Jalan Raya!',
          subtext: 'Wajib tiba di Pos Polisi Perbatasan Bonjol dengan mengendarai MOBIL Paman (H 1998 HN).',
          flagKey: 'choice3',
          flagValue: 'CAR_RESCUE',
          nextStage: 'act5_escape_car'
        },
        {
          id: 'opt_3B_motor_alley',
          label: 'PILIHAN 3B — Kunci Ruang Aman Korban & Pacu MOTOR Lewat Portal Jalur Tikus Tanggul!',
          subtext: 'Gunakan MOTOR / Jalan Kaki memotong Jalur Tikus Tanggul Timur yang tidak bisa dimasuki sedan pelaku.',
          flagKey: 'choice3',
          flagValue: 'MOTOR_ALLEY',
          nextStage: 'act5_escape_motor'
        },
        {
          id: 'opt_3C_confront',
          label: 'PILIHAN 3C — Keluar Menghadapi & Bernegosiasi Langsung dengan Pak RT',
          subtext: 'Mencoba mengulur waktu dan menggertak Pak RT di depan pintu gudang.',
          flagKey: 'choice3',
          flagValue: 'CONFRONT',
          nextStage: 'act5_confront_ending'
        }
      ]
    }
  },

  act5_escape_car: {
    id: 'act5_escape_car',
    actTitle: 'BABAK 5 • PELARIAN MAUT (JALUR MOBIL)',
    flowchartNode: 'node_p3_car',
    targetHour: 27.1,
    noteTitle: 'Bawa MOBIL Paman ke Pos Polisi Perbatasan!',
    noteDesc: 'DARURAT! Naik ke MOBIL Paman (ikon mobil biru di Minimap) dan tancap gas ke Pos Polisi Perbatasan Bonjol di ujung Tenggara sebelum Sedan Hitam menangkapmu!',
    waypoint: {
      x: STORY_LANDMARKS.pos_polisi.interactX,
      z: STORY_LANDMARKS.pos_polisi.interactZ,
      label: 'Pos Polisi Perbatasan Bonjol'
    },
    promptLabel: 'Tiba di Pos Polisi Perbatasan!',
    requiredMode: 'auto_radius',
    triggerRadius: 13,
    onEnterEffect: 'start_climax_chase',
    climaxEscapeType: 'CAR_RESCUE'
  },

  act5_escape_motor: {
    id: 'act5_escape_motor',
    actTitle: 'BABAK 5 • PELARIAN MAUT (JALUR TIKUS MOTOR)',
    flowchartNode: 'node_p3_motor',
    targetHour: 27.1,
    noteTitle: 'Potong Jalur Tikus Tanggul ke Pos Polisi!',
    noteDesc: 'DARURAT! Pacu MOTOR melewati Portal Jalur Tikus Tanggul di sisi paling Timur peta langsung menuju Pos Polisi Perbatasan Bonjol!',
    waypoint: {
      x: STORY_LANDMARKS.pos_polisi.interactX,
      z: STORY_LANDMARKS.pos_polisi.interactZ,
      label: 'Pos Polisi Perbatasan Bonjol'
    },
    promptLabel: 'Serahkan Bukti ke Polisi Perbatasan!',
    requiredMode: 'auto_radius',
    triggerRadius: 13,
    onEnterEffect: 'start_climax_chase',
    climaxEscapeType: 'MOTOR_ALLEY'
  },

  act5_confront_ending: {
    id: 'act5_confront_ending',
    actTitle: 'BABAK 5 • KONFRONTASI DI DEPAN GUDANG',
    flowchartNode: 'node_p3_confront',
    targetHour: 27.0,
    instantEnding: 'end_bad_framed'
  }
};

// Detail Keempat Variasi Ending + Cliffhanger Versi 2
export const ENDINGS_DATA = {
  end_true_good: {
    id: 'end_true_good',
    badge: 'TRUE GOOD ENDING (ENDING TERBAIK)',
    color: '#22c55e',
    title: 'FAJAR DI PERBATASAN BONJOL',
    summary:
      'Mobil sedan tua Paman Hendra menerobos kabut dini hari dan berhenti tepat di bawah sirine biru Pos Polisi Perbatasan Bonjol! Polisi sektor perbatasan langsung mencegat sedan hitam komplotan Pak RT Darmawan. Paman Hendra dan Nadia berhasil diselamatkan hidup-hidup, lengkap dengan Map Merah dan bukti rekaman kejahatan mereka.',
    cliffhangerTitle: 'EPILOG & TEASER VERSI 2 — "PANGGILAN DARI KOTA ATAS"',
    cliffhangerText:
      'Pukul 05:30 pagi, saat langit fajar mulai menghangat dan Darmawan digiring ke mobil tahanan, Paman Hendra mencengkeram pergelangan tangan Raka dengan wajah pucat:\n\n"Raka... jangan tenang dulu. Darmawan cuma tukang bersih-bersih di distrik bawah ini. Lihat halaman terakhir Map Merah yang sobek itu... Sindikat aslinya beroperasi di DISTRIK BUKIT ATAS sejak 10 tahun lalu—dan nama AYAH KANDUNGMU tertulis sebagai saksi pertama yang mereka buru!"\n\nDetik itu juga, HP Raka bergetar hebat. Sebuah foto masuk dari nomor tak dikenal: foto garasi rumah orang tua Raka yang diambil barusan dari balik kaca mobil hitam lain, disertai pesan:\n"Selamat sudah lulus dari Garasi 17, Raka. Sampai ketemu di Kota Atas."'
  },
  end_partial_good: {
    id: 'end_partial_good',
    badge: 'PARTIAL GOOD ENDING (SELAMAT DENGAN MISTERI TERSISA)',
    color: '#eab308',
    title: 'SAKSI DI BALIK KABUT',
    summary:
      'Raka berhasil menembus kepungan malam hingga tiba di Pos Polisi Perbatasan Bonjol! Tim patroli segera menyerbu Gudang Tua Tepi Kanal dan mengevakuasi Paman Hendra serta Nadia tepat waktu. Namun sebelum kabur lewat kanal, komplotan Pak RT sempat membakar separuh ruang arsip gudang sehingga beberapa nama atasan mereka hangus.',
    cliffhangerTitle: 'EPILOG & TEASER VERSI 2 — "ABU YANG TERSISA"',
    cliffhangerText:
      'Di tengah kepulan asap pagi di tepi kanal, Paman Hendra menyerahkan kepingan logam dan sobekan kertas yang sempat ia sembunyikan di sepatunya:\n\n"Darmawan lolos ke utara menuju DISTRIK BUKIT ATAS, Raka... Dan sebelum pergi, dia menyebut nama Ayahmu sebagai target berikutnya. Kita harus menyusul ke Kota Atas sebelum malam berikutnya tiba!"\n\nHP Raka berdenting menerima satu pesan tanpa pengirim: "Bukti kalian kurang separuh. Kalau berani, jemput sisanya di Kota Atas."'
  },
  end_bad_framed: {
    id: 'end_bad_framed',
    badge: 'BAD ENDING 1 (JEBAKAN KOMPLOTAN)',
    color: '#ef4444',
    title: 'KAMBING HITAM DISTRIK YUDISTIRA',
    summary:
      'Keputusan Raka untuk keluar berhadapan langsung dengan Pak RT Darmawan berbuah petaka. Tiga orang berjas hujan gelap sudah mengepung dari sisi kanal. Raka dipukul pingsan, seluruh rekaman di tangannya dihancurkan, dan saat warga berdatangan pagi harinya, Pak RT menunjuk Raka yang terbangun di dalam gudang sebagai pelaku penyekapan!',
    cliffhangerTitle: 'PETUNJUK REPLAY (GUNAKAN FITUR LOAD SAVE!)',
    cliffhangerText:
      'Jangan menyerah! Kamu bisa langsung menekan tombol "Muat Save Terakhir" untuk kembali ke titik sebelum Pilihan Klimaks (atau mencoba jalur Pilihan 1 & Pilihan 2 yang belum terbuka di Bagan Alur Cerita) demi menyelamatkan Paman Hendra dan membuka rahasia Versi 2!'
  },
  end_bad_missing: {
    id: 'end_bad_missing',
    badge: 'BAD ENDING 2 (TERTANGKAP DI JALAN MALAM)',
    color: '#dc2626',
    title: 'GARASI YANG KEMBALI KOSONG',
    summary:
      'Sorot lampu merah Sedan Hitam memepet kendaraan Raka di tengah jalanan berkabut yang sunyi. Suara benturan logam memecah keheningan malam, diikuti langkah kaki berat yang mendekat ke pintu kendaraanmu sebelum semuanya menjadi gelap.',
    cliffhangerTitle: 'PETUNJUK REPLAY (COBA STRATEGI KENDARAAN & RUTE LAIN!)',
    cliffhangerText:
      'Esok sorenya pukul 16:30, Garasi No. 17 di Jl. Yudistira kembali sepi tak berpenghuni—kini bertambah satu poster "ORANG HILANG" baru di tiang listrik kota. Muat kembali Save-mu: gunakan Portal Gang Sempit jika naik Motor, atau jaga kecepatan penuh di Jalan Raya Utama jika naik Mobil!'
  }
};
