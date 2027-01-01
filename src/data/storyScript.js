import { STORY_LANDMARKS } from './osmMapData.js';

// NASKAH BARU — WARUNG BAKSO RAKA (5 MALAM, JALUR A & JALUR B, 4 ENDING TANPA DARAH)
// Tahap 1 aktif: Tutorial buka warung, meracik 5 langkah, & melayani 1 pelanggan pertama (Bu Sari).
// Tahap 2–6 akan melengkapi seluruh 6 pelanggan per malam, Malam 1–5, Jalur A/B, & Menu Pilih Malam!

export const FLOWCHART_NODES = [
  { id: 'node_malam1', tier: 1, title: 'Malam 1: Buka Perdana Warung Bakso', desc: 'Belajar meracik bakso, melayani warga, & mendengar peringatan rawan begal.' },
  { id: 'node_malam2', tier: 2, title: 'Malam 2: Dicegat di Jalan Sepi', desc: 'Sepulang mengantar pesanan malam, Raka dicegat sosok begal dan kabur naik motor.' },
  { id: 'node_malam3', tier: 3, title: 'Malam 3: Mata di Seberang Jalan', desc: 'Sosok misterius mengawasi warung bakso dari seberang jalan.' },
  { id: 'node_jalur_A', tier: 4, title: 'Pilihan 1A: Ajak Warga Ronda', desc: 'Mengajak Pak RT & warga menjadikan warung sebagai pos ronda.' },
  { id: 'node_jalur_B', tier: 4, title: 'Pilihan 1B: Selidiki Sendiri', desc: 'Diam-diam mencari jejak begal sendiri saat mengantar pesanan.' },
  { id: 'node_malam4A', tier: 5, title: 'Malam 4A: Jadwal Ronda Bocor', desc: 'Antar bakso ke pos ronda warga & menyadari begal tahu jadwal ronda.' },
  { id: 'node_malam4B', tier: 5, title: 'Malam 4B: Gudang Rampasan Kanal', desc: 'Membuntuti begal hingga menemukan motor & barang rampasan di gudang.' },
  { id: 'node_malam5A', tier: 6, title: 'Malam 5A: Listrik Padam Total', desc: 'Listrik lingkungan padam dan begal mendatangi warung.' },
  { id: 'node_malam5B', tier: 6, title: 'Malam 5B: Nota Tantangan Begal', desc: 'Menemukan nota tantangan dari si begal di warung.' },
  { id: 'end_good_A', tier: 7, title: 'GOOD ENDING A: Kepungan Warga', desc: 'Begal terpojok & kabur meninggalkan rampasan. Pelanggan misterius berpesan esoknya.' },
  { id: 'end_bad_A', tier: 7, title: 'BAD ENDING A: Mengejar di Kegelapan', desc: 'Raka terluka saat mengejar sendirian; warung tutup dengan nota "Besok saya datang lagi."' },
  { id: 'end_good_B', tier: 7, title: 'GOOD ENDING B: Jebakan Pos Polisi', desc: 'Begal terpancing ke pos polisi & kabur meninggalkan rampasan. Pesan misterius keesokannya.' },
  { id: 'end_bad_B', tier: 7, title: 'BAD ENDING B: Jebakan Gudang Kanal', desc: 'Raka terluka di gudang; warung tutup dengan nota "Besok saya datang lagi."' }
];

export const INITIAL_NEWS = [
  {
    id: 'news_bakso_1',
    time: 'Hari Ini, 15:30',
    title: 'Warga Diimbau Waspada Saat Melintas Malam Hari di Distrik Yudistira',
    body: 'Beberapa warga melaporkan adanya pengendara motor serba tertutup tanpa plat nomor yang kerap menghadang di jalanan sepi selepas jam sembilan malam.'
  },
  {
    id: 'news_bakso_2',
    time: 'Kemarin, 18:10',
    title: 'Portal Gang Kampung Aktif di Gang Sadewa, Gang Melati, & Jalur Tanggul',
    body: 'Pengurus RT memasang portal besi agar kendaraan roda empat tidak memotong lewat gang perumahan. Sepeda motor dan pejalan kaki tetap dapat melintas.'
  }
];

export const INITIAL_CHATS = [
  {
    sender: 'Ibu (Rumah)',
    time: '16:15',
    text: 'Selamat ya Nak Raka, akhirnya Warung Bakso Raka buka hari ini! Jangan lupa istirahat kalau udah tutup, pulang langsung ke Kos Melati.'
  },
  {
    sender: 'Raka',
    time: '16:20',
    text: 'Makasih Bu! Ini lagi siap-siap nyalain kompor kuah di Jl. Yudistira No. 17. Doain laris ya Bu!'
  }
];

// Pelanggan Malam 1 Penuh: 6 pelanggan (5 makan di tempat, 2-3 duduk bersamaan, + 1 pesanan antar naik Motor!)
export const NIGHT1_CUSTOMERS = [
  {
    id: 'm1_c1_sari',
    customerName: 'Bu Sari',
    menuId: 'bakso_biasa',
    tidakPedas: true,
    tanpaKecap: false,
    kuahBanyak: true,
    isDelivery: false,
    maxPatience: 195,
    appearance: { shirt: '#b45309', pants: '#451a03', headgear: 'hijab', headgearColor: '#d97706', isFemale: true },
    orderDialogue: [
      { speaker: 'Bu Sari', text: 'Wah, beneran udah buka nih Mas Raka! Ibu pesan Bakso Biasa satu ya—jangan pedas, terus kuahnya agak banyak biar segar.' },
      { speaker: 'Raka', text: 'Siap Bu Sari! Bakso Biasa, tidak pedas, kuah banyak. Sebentar ya Bu, saya racik di gerobak dulu!' }
    ],
    afterServeDialogue: [
      { speaker: 'Bu Sari', text: 'Enak kuahnya, gurih banget Mas! Eh Mas Raka, nanti kalau jualan jangan sampai kemalaman banget ya. Hati-hati, di sini rawan begal.' },
      { speaker: 'Raka', text: 'Begal, Bu? Di pinggir jalan besar begini masih sering kejadian?' },
      { speaker: 'Bu Sari', text: 'Justru kalau udah lewat jam sembilan sepi banget, Mas. Orangnya selalu pakai helm gelap sama masker, nggak pernah ada yang lihat mukanya. Pokoknya hati-hati ya.' }
    ]
  },
  {
    id: 'm1_c2_dimas',
    customerName: 'Mas Dimas',
    menuId: 'bakso_besar',
    tidakPedas: false,
    tanpaKecap: false,
    kuahBanyak: false,
    isDelivery: false,
    maxPatience: 185,
    appearance: { shirt: '#2563eb', pants: '#1e293b', headgear: 'hair', isFemale: false },
    orderDialogue: [
      { speaker: 'Mas Dimas', text: 'Sore Mas! Akhirnya ada warung bakso dekat kos. Aku pesan Bakso Besar satu, pedas ya, kecap sama kuah standar aja.' },
      { speaker: 'Raka', text: 'Oke Mas Dimas, Bakso Besar pedas satu. Ditunggu sebentar ya!' }
    ],
    afterServeDialogue: [
      { speaker: 'Mas Dimas', text: 'Mantap uratnya kerasa! Ngomong-ngomong Mas Raka ngekos di Gang Melati juga ya? Kalau pulang malam lewat gang itu penerangannya agak redup, kencengin aja dikit.' }
    ]
  },
  {
    id: 'm1_c3_rina',
    customerName: 'Mbak Rina',
    menuId: 'mie_ayam_bakso',
    tidakPedas: true,
    tanpaKecap: true,
    kuahBanyak: false,
    isDelivery: false,
    maxPatience: 185,
    appearance: { shirt: '#be185d', pants: '#1f2937', headgear: 'hijab', headgearColor: '#f472b6', isFemale: true },
    orderDialogue: [
      { speaker: 'Mbak Rina', text: 'Mas Raka, Mie Ayam Bakso satu dong. Aku lagi nggak kuat pedas, jadi tidak pedas dan tanpa kecap ya.' },
      { speaker: 'Raka', text: 'Siap Mbak Rina! Mie Ayam Bakso, tidak pedas, tanpa kecap.' }
    ],
    afterServeDialogue: [
      { speaker: 'Mbak Rina', text: 'Makasih Mas! Eh bener kata Bu Sari tadi, minggu kemarin tetanggaku pernah dipepet motor hitam pas pulang kerja malam. Untung dia sempat ngebut ke jalan ramai.' }
    ]
  },
  {
    id: 'm1_c4_jaka_antar',
    customerName: 'Bang Jaka (Bengkel)',
    menuId: 'bakso_daging',
    tidakPedas: false,
    tanpaKecap: false,
    kuahBanyak: true,
    isDelivery: true,
    deliveryPoint: {
      x: STORY_LANDMARKS.bengkel_jaka.interactX,
      z: STORY_LANDMARKS.bengkel_jaka.interactZ,
      label: 'Bengkel Bang Jaka (Jl. Indraprasta 52)'
    },
    maxPatience: 230,
    afterServeDialogue: [
      { speaker: 'Bang Jaka', text: 'Wuih cepat juga antarnya, masih ngebul nih Bakso Dagingnya! Makasih banyak ya Raka!' },
      { speaker: 'Raka', text: 'Sama-sama Bang Jaka! Sekalian kenalan sama jalanan sekitar sini.' },
      { speaker: 'Bang Jaka', text: 'Sip, motor kamu tarikannya enak tuh. Tapi kalau udah malam beneran waspada ya, Ka. Si begal di sini motornya tanpa plat, lincah banget motong lewat gang.' }
    ]
  },
  {
    id: 'm1_c5_harno',
    customerName: 'Pak Harno',
    menuId: 'bakso_biasa',
    tidakPedas: false,
    tanpaKecap: true,
    kuahBanyak: false,
    isDelivery: false,
    maxPatience: 185,
    appearance: { shirt: '#047857', pants: '#334155', headgear: 'peci', wearsSarung: true },
    orderDialogue: [
      { speaker: 'Pak Harno', text: 'Sore menjelang magrib gini paling cocok makan anget-anget. Bakso Biasa satu Mas, pedas ya, tapi tanpa kecap.' },
      { speaker: 'Raka', text: 'Baik Pak Harno, Bakso Biasa pedas tanpa kecap segera meluncur!' }
    ],
    afterServeDialogue: [
      { speaker: 'Pak Harno', text: 'Josss kuah beningnya! Nanti kalau tutup warung jangan lupa cek kunci gembok gerobak ya, Mas.' }
    ]
  },
  {
    id: 'm1_c6_pakrt',
    customerName: 'Pak RT Darmawan',
    menuId: 'bakso_besar',
    tidakPedas: true,
    tanpaKecap: false,
    kuahBanyak: true,
    isDelivery: false,
    maxPatience: 195,
    appearance: { shirt: '#7c2d12', pants: '#1e293b', headgear: 'peci', isFemale: false },
    orderDialogue: [
      { speaker: 'Pak RT Darmawan', text: 'Halo Mas Raka, selamat datang dan selamat buka usaha di RT kita! Saya pesan Bakso Besar satu, tidak pedas, kuah banyak ya.' },
      { speaker: 'Raka', text: 'Terima kasih banyak Pak RT! Siap, saya racikkan yang paling mantap buat Bapak.' }
    ],
    afterServeDialogue: [
      { speaker: 'Pak RT Darmawan', text: 'Wah, layak jadi langganan warga ini mah! Eh, Mas Raka sudah dengar dari warga soal gangguan begal belakangan ini?' },
      { speaker: 'Raka', text: 'Iya Pak, tadi Bu Sari sama Bang Jaka sempat cerita. Katanya belum ada yang tahu pelakunya siapa ya?' },
      { speaker: 'Pak RT Darmawan', text: 'Betul, Mas. Orangnya nggak pernah buka helm dan selalu tahu kapan jalanan lagi sepi. Malam ini kalau sudah beres, langsung pulang ke Kos Melati ya. Kalau butuh apa-apa, kabari saya.' }
    ]
  }
];

// Pelanggan Malam 2: 6 pelanggan (termasuk pesanan antar terakhir ke area sepi Jl. Arjuna yang berujung dicegat begal!)
export const NIGHT2_CUSTOMERS = [
  {
    id: 'm2_c1_tono',
    customerName: 'Mas Tono',
    menuId: 'mie_ayam_bakso',
    tidakPedas: false,
    tanpaKecap: false,
    kuahBanyak: false,
    isDelivery: false,
    maxPatience: 175,
    appearance: { shirt: '#0284c7', pants: '#1e293b', headgear: 'cap', headgearColor: '#0f172a' },
    orderDialogue: [
      { speaker: 'Mas Tono', text: 'Sore Mas Raka! Mie Ayam Bakso satu ya, pakai sambal pedas sama kecap standar.' },
      { speaker: 'Raka', text: 'Siap Mas Tono! Mie Ayam Bakso pedas segera dibuat.' }
    ],
    afterServeDialogue: [
      { speaker: 'Mas Tono', text: 'Enak banget! Eh semalam ada anak kos gang sebelah yang tasnya hampir ditarik motor hitam di tikungan Arjuna. Untung dia sempat lari ke warung.' }
    ]
  },
  {
    id: 'm2_c2_yanti',
    customerName: 'Bu Yanti',
    menuId: 'bakso_daging',
    tidakPedas: true,
    tanpaKecap: true,
    kuahBanyak: true,
    isDelivery: false,
    maxPatience: 175,
    appearance: { shirt: '#7e22ce', pants: '#312e81', headgear: 'hijab', headgearColor: '#c084fc', isFemale: true },
    orderDialogue: [
      { speaker: 'Bu Yanti', text: 'Mas, Bakso Daging satu ya. Jangan pedas, tanpa kecap, kuahnya minta banyak biar hangat.' },
      { speaker: 'Raka', text: 'Baik Bu Yanti! Bakso Daging, tidak pedas, tanpa kecap, kuah banyak.' }
    ]
  },
  {
    id: 'm2_c3_hendra_warga',
    customerName: 'Pak Slamet',
    menuId: 'bakso_biasa',
    tidakPedas: false,
    tanpaKecap: false,
    kuahBanyak: false,
    isDelivery: false,
    maxPatience: 175,
    appearance: { shirt: '#15803d', pants: '#27272a', headgear: 'peci', wearsSarung: true },
    orderDialogue: [
      { speaker: 'Pak Slamet', text: 'Bakso Biasa pedas satu Mas Raka. Sore gini udah mulai sepi ya jalan selatan?' },
      { speaker: 'Raka', text: 'Iya Pak, belakangan warga makin cepat pulang ke rumah. Sebentar ya Pak.' }
    ]
  },
  {
    id: 'm2_c4_sari_antar',
    customerName: 'Warung Bu Sari (Antar)',
    menuId: 'bakso_besar',
    tidakPedas: true,
    tanpaKecap: false,
    kuahBanyak: true,
    isDelivery: true,
    deliveryPoint: {
      x: STORY_LANDMARKS.warung_sari.interactX,
      z: STORY_LANDMARKS.warung_sari.interactZ,
      label: 'Warung Bu Sari (Jl. Imam Bonjol 28)'
    },
    maxPatience: 220,
    afterServeDialogue: [
      { speaker: 'Bu Sari', text: 'Makasih Mas Raka udah dianterin! Ini buat anak Ibu yang belum sempat keluar. Hati-hati balik ke warung ya!' }
    ]
  },
  {
    id: 'm2_c5_fajar',
    customerName: 'Mas Fajar',
    menuId: 'bakso_daging',
    tidakPedas: false,
    tanpaKecap: true,
    kuahBanyak: false,
    isDelivery: false,
    maxPatience: 170,
    appearance: { shirt: '#dc2626', pants: '#18181b', headgear: 'hair' },
    orderDialogue: [
      { speaker: 'Mas Fajar', text: 'Mas, Bakso Daging pedas, tanpa kecap satu ya. Laper banget baru pulang lembur.' },
      { speaker: 'Raka', text: 'Siap Mas Fajar, langsung saya racik!' }
    ]
  },
  {
    id: 'm2_c6_budi_antar_rawan',
    customerName: 'Pak Budi (Jl. Arjuna 44)',
    menuId: 'bakso_besar',
    tidakPedas: false,
    tanpaKecap: false,
    kuahBanyak: true,
    isDelivery: true,
    deliveryPoint: {
      x: STORY_LANDMARKS.rumah_rt.interactX,
      z: STORY_LANDMARKS.rumah_rt.interactZ - 10,
      label: 'Rumah Ujung Jl. Arjuna No. 44'
    },
    maxPatience: 230,
    afterServeDialogue: [
      { speaker: 'Pak Budi', text: 'Makasih ya Mas Raka mau jauh-jauh antar malam begini! Ini uangnya sekalian tip.' },
      { speaker: 'Pak Budi', text: 'Tapi Mas buruan balik ke jalan besar deh... barusan ada suara motor tanpa lampu pelan-pelan berhenti di ujung tikungan sana.' },
      { speaker: 'Raka', text: 'Waduh... oke Pak, saya langsung tancap gas balik ke warung sekarang!' }
    ]
  }
];

// Pelanggan Malam 3: 6 pelanggan (di tengah malam, sosok begal muncul mengawasi warung dari seberang jalan!)
export const NIGHT3_CUSTOMERS = [
  {
    id: 'm3_c1_dimas',
    customerName: 'Mas Dimas',
    menuId: 'bakso_biasa',
    tidakPedas: false,
    tanpaKecap: false,
    kuahBanyak: true,
    isDelivery: false,
    maxPatience: 175,
    appearance: { shirt: '#2563eb', pants: '#1e293b', headgear: 'hair' },
    orderDialogue: [
      { speaker: 'Mas Dimas', text: 'Serius Mas, semalam kamu beneran dicegat di Jalan Arjuna?! Untung motor kamu kenceng ya! Aku pesan Bakso Biasa pedas, kuah banyak deh biar tenang.' },
      { speaker: 'Raka', text: 'Beneran Mas, jantungku sampai mau copot semalam. Helmnya hitam pekat, nggak kelihatan sama sekali mukanya. Sebentar ya aku buatin.' }
    ]
  },
  {
    id: 'm3_c2_rina',
    customerName: 'Mbak Rina',
    menuId: 'mie_ayam_bakso',
    tidakPedas: true,
    tanpaKecap: true,
    kuahBanyak: false,
    isDelivery: false,
    maxPatience: 170,
    appearance: { shirt: '#be185d', pants: '#1f2937', headgear: 'hijab', headgearColor: '#f472b6', isFemale: true },
    orderDialogue: [
      { speaker: 'Mbak Rina', text: 'Mas Raka, Mie Ayam Bakso satu—tidak pedas, tanpa kecap ya. Aku jadi merinding dengar kejadian semalam.' },
      { speaker: 'Raka', text: 'Tenang Mbak, di warung sini terang kok. Langsung saya racik ya.' }
    ]
  },
  {
    id: 'm3_c3_pakharno',
    customerName: 'Pak Harno',
    menuId: 'bakso_daging',
    tidakPedas: false,
    tanpaKecap: true,
    kuahBanyak: true,
    isDelivery: false,
    maxPatience: 170,
    appearance: { shirt: '#047857', pants: '#334155', headgear: 'peci', wearsSarung: true },
    orderDialogue: [
      { speaker: 'Pak Harno', text: 'Bakso Daging pedas, tanpa kecap, kuah banyak ya Mas. Eh, barusan perasaan Bapak lihat motor hitam berhenti agak lama di seberang sana...' },
      { speaker: 'Raka', text: 'Di seberang jalan, Pak? Sebentar ya, saya racik pesanan Bapak dulu sambil saya awasi.' }
    ],
    afterServeEffect: 'spawn_begal_watch_warung',
    afterServeDialogue: [
      { speaker: 'Pak Harno', text: 'Tuh, lihat ke seberang Jalan Yudistira, Mas! Orang berhelm gelap itu diam aja di atas motornya sambil menghadap ke warung kita!' },
      { speaker: 'Raka', text: 'Dia... ngawasin warungku?! Oke, jangan panik dulu—layani sisa pelanggan sambil tetap waspada!' }
    ]
  },
  {
    id: 'm3_c4_jaka_antar',
    customerName: 'Bang Jaka (Antar)',
    menuId: 'bakso_besar',
    tidakPedas: false,
    tanpaKecap: false,
    kuahBanyak: false,
    isDelivery: true,
    deliveryPoint: {
      x: STORY_LANDMARKS.bengkel_jaka.interactX,
      z: STORY_LANDMARKS.bengkel_jaka.interactZ,
      label: 'Bengkel Bang Jaka (Jl. Indraprasta 52)'
    },
    maxPatience: 225,
    afterServeDialogue: [
      { speaker: 'Bang Jaka', text: 'Bro, kamu aman kan? Aku dengar semalam kamu dikejar! Kalau si begal sampai berani nongkrong di depan warungmu, kita nggak bisa diam aja.' }
    ]
  },
  {
    id: 'm3_c5_wati',
    customerName: 'Bu Wati',
    menuId: 'bakso_biasa',
    tidakPedas: true,
    tanpaKecap: false,
    kuahBanyak: false,
    isDelivery: false,
    maxPatience: 170,
    appearance: { shirt: '#ca8a04', pants: '#422006', headgear: 'hijab', headgearColor: '#fef08a', isFemale: true },
    orderDialogue: [
      { speaker: 'Bu Wati', text: 'Mas, Bakso Biasa tidak pedas satu ya, standar aja. Suasananya kok mendadak tegang gini ya malam ini?' },
      { speaker: 'Raka', text: 'Nggak apa-apa Bu, tetap aman kok. Sebentar ya saya buatkan.' }
    ]
  },
  {
    id: 'm3_c6_pakrt',
    customerName: 'Pak RT Darmawan',
    menuId: 'mie_ayam_bakso',
    tidakPedas: false,
    tanpaKecap: false,
    kuahBanyak: true,
    isDelivery: false,
    maxPatience: 180,
    appearance: { shirt: '#7c2d12', pants: '#1e293b', headgear: 'peci' },
    orderDialogue: [
      { speaker: 'Pak RT Darmawan', text: 'Mas Raka, saya dapat kabar dari Pak Harno barusan ada motor mencurigakan mengawasi warung. Saya pesan Mie Ayam Bakso pedas, kuah banyak dulu, habis ini kita bahas serius ya.' },
      { speaker: 'Raka', text: 'Baik Pak RT! Sebentar saya racik dulu biar enak ngobrolnya.' }
    ]
  }
];

// ===================== PELANGGAN JALUR A: MALAM 4A (POS RONDA) =====================
export const NIGHT4A_CUSTOMERS = [
  {
    id: 'm4a_c1_harno',
    customerName: 'Pak Harno (Ronda)',
    menuId: 'bakso_biasa',
    tidakPedas: false,
    tanpaKecap: false,
    kuahBanyak: true,
    isDelivery: false,
    maxPatience: 175,
    appearance: { shirt: '#047857', pants: '#334155', headgear: 'peci', wearsSarung: true },
    orderDialogue: [
      { speaker: 'Pak Harno', text: 'Mantap Mas Raka, warung jadi Pos Ronda beneran! Bapak pesan Bakso Biasa pedas, kuah banyak dulu buat bekal jaga malam.' },
      { speaker: 'Raka', text: 'Siap Pak Harno! Biar badan anget buat ronda malam ini.' }
    ]
  },
  {
    id: 'm4a_c2_pos_barat',
    customerName: 'Pos Ronda Barat (Bang Jaka)',
    menuId: 'bakso_daging',
    tidakPedas: false,
    tanpaKecap: true,
    kuahBanyak: false,
    isDelivery: true,
    deliveryPoint: {
      x: STORY_LANDMARKS.bengkel_jaka.interactX,
      z: STORY_LANDMARKS.bengkel_jaka.interactZ,
      label: 'Pos Ronda Barat (Jl. Indraprasta 52)'
    },
    maxPatience: 225,
    afterServeDialogue: [
      { speaker: 'Bang Jaka', text: 'Sip, pas banget Bakso Dagingnya! Eh Ka, aneh banget nih: jadwal ronda Pos Barat baru ganti jam 9 malam, eh pas jam 9 lewat 5 ada warga laporan lihat motor hitam lewat gang kosong sebelah timur!' },
      { speaker: 'Raka', text: 'Kok pas banget ya sama jam pergantian ronda? Aku catat dulu, Bang.' }
    ]
  },
  {
    id: 'm4a_c3_dimas',
    customerName: 'Mas Dimas (Ronda)',
    menuId: 'mie_ayam_bakso',
    tidakPedas: true,
    tanpaKecap: false,
    kuahBanyak: false,
    isDelivery: false,
    maxPatience: 170,
    appearance: { shirt: '#2563eb', pants: '#1e293b', headgear: 'hair' },
    orderDialogue: [
      { speaker: 'Mas Dimas', text: 'Mas Raka, Mie Ayam Bakso satu tidak pedas ya. Lumayan rame nih yang ikut jaga malam.' },
      { speaker: 'Raka', text: 'Siap Mas Dimas, langsung saya racik!' }
    ]
  },
  {
    id: 'm4a_c4_pos_selatan',
    customerName: 'Pos Ronda Selatan (Bu Sari)',
    menuId: 'bakso_besar',
    tidakPedas: true,
    tanpaKecap: false,
    kuahBanyak: true,
    isDelivery: true,
    deliveryPoint: {
      x: STORY_LANDMARKS.warung_sari.interactX,
      z: STORY_LANDMARKS.warung_sari.interactZ,
      label: 'Pos Ronda Selatan (Jl. Imam Bonjol 28)'
    },
    maxPatience: 225,
    afterServeDialogue: [
      { speaker: 'Bu Sari', text: 'Makasih Mas Raka, bapak-bapak pos selatan jadi semangat jaga! Tapi kata mereka kemarin pas pos selatan istirahat minum kopi, motor hitam itu melintas persis 3 menit kemudian.' },
      { speaker: 'Raka', text: 'Lagi-lagi tepat waktu pas pos lagi kosong... ini nggak mungkin kebetulan, Bu.' }
    ]
  },
  {
    id: 'm4a_c5_slamet',
    customerName: 'Pak Slamet (Ronda)',
    menuId: 'bakso_biasa',
    tidakPedas: false,
    tanpaKecap: true,
    kuahBanyak: false,
    isDelivery: false,
    maxPatience: 170,
    appearance: { shirt: '#15803d', pants: '#27272a', headgear: 'peci', wearsSarung: true },
    orderDialogue: [
      { speaker: 'Pak Slamet', text: 'Bakso Biasa pedas tanpa kecap satu Mas Raka. Habis ini Bapak keliling gang selatan.' },
      { speaker: 'Raka', text: 'Oke Pak Slamet, sebentar ya saya siapkan.' }
    ]
  },
  {
    id: 'm4a_c6_pos_timur',
    customerName: 'Pos Ronda Timur (Pak RT)',
    menuId: 'bakso_daging',
    tidakPedas: true,
    tanpaKecap: true,
    kuahBanyak: true,
    isDelivery: true,
    deliveryPoint: {
      x: STORY_LANDMARKS.rumah_rt.interactX,
      z: STORY_LANDMARKS.rumah_rt.interactZ,
      label: 'Pos Ronda Timur (Jl. Arjuna 44)'
    },
    maxPatience: 230,
    afterServeDialogue: [
      { speaker: 'Pak RT Darmawan', text: 'Terima kasih Mas Raka! Tunggu... kamu dengar laporan Pos Barat dan Pos Selatan tadi?' },
      { speaker: 'Raka', text: 'Iya Pak RT! Setiap kali warga ganti shift ronda atau istirahat, begal itu langsung lewat titik yang kosong.' },
      { speaker: 'Pak RT Darmawan', text: 'Berarti dia tahu jadwal ronda kita... entah dari papan pengumuman atau dia memang dengar obrolan di sekitar sini. Besok malam kita ubah jadwal diam-diam tanpa pengumuman!' }
    ]
  }
];

// ===================== PELANGGAN JALUR A: MALAM 5A (LISTRIK PADAM) =====================
export const NIGHT5A_CUSTOMERS = [
  {
    id: 'm5a_c1_sari',
    customerName: 'Bu Sari',
    menuId: 'bakso_biasa',
    tidakPedas: true,
    tanpaKecap: false,
    kuahBanyak: true,
    isDelivery: false,
    maxPatience: 170,
    appearance: { shirt: '#b45309', pants: '#451a03', headgear: 'hijab', headgearColor: '#d97706', isFemale: true },
    orderDialogue: [
      { speaker: 'Bu Sari', text: 'Malam kelima ya Mas! Bakso Biasa tidak pedas, kuah banyak satu. Warga pada siaga semua malam ini.' },
      { speaker: 'Raka', text: 'Siap Bu Sari! Semoga malam ini aman ya Bu.' }
    ]
  },
  {
    id: 'm5a_c2_tono',
    customerName: 'Mas Tono',
    menuId: 'bakso_besar',
    tidakPedas: false,
    tanpaKecap: false,
    kuahBanyak: false,
    isDelivery: false,
    maxPatience: 165,
    appearance: { shirt: '#0284c7', pants: '#1e293b', headgear: 'cap', headgearColor: '#0f172a' },
    orderDialogue: [
      { speaker: 'Mas Tono', text: 'Bakso Besar pedas satu Mas. Lampu jalan depan kok dari tadi kedip-kedip ya?' },
      { speaker: 'Raka', text: 'Iya nih, agak tegang juga lihatnya. Sebentar ya Mas.' }
    ]
  },
  {
    id: 'm5a_c3_rina',
    customerName: 'Mbak Rina',
    menuId: 'mie_ayam_bakso',
    tidakPedas: true,
    tanpaKecap: true,
    kuahBanyak: false,
    isDelivery: false,
    maxPatience: 165,
    appearance: { shirt: '#be185d', pants: '#1f2937', headgear: 'hijab', headgearColor: '#f472b6', isFemale: true },
    orderDialogue: [
      { speaker: 'Mbak Rina', text: 'Mie Ayam Bakso tidak pedas tanpa kecap satu Mas Raka. Aku makan cepat terus langsung pulang ya.' },
      { speaker: 'Raka', text: 'Oke Mbak Rina, aku bikin cepat!' }
    ]
  },
  {
    id: 'm5a_c4_jaka_antar',
    customerName: 'Pos Siaga Barat (Bang Jaka)',
    menuId: 'bakso_daging',
    tidakPedas: false,
    tanpaKecap: false,
    kuahBanyak: true,
    isDelivery: true,
    deliveryPoint: {
      x: STORY_LANDMARKS.bengkel_jaka.interactX,
      z: STORY_LANDMARKS.bengkel_jaka.interactZ,
      label: 'Pos Siaga Barat (Jl. Indraprasta 52)'
    },
    maxPatience: 220,
    afterServeDialogue: [
      { speaker: 'Bang Jaka', text: 'Makasih Ka! Kalau nanti kentongan di warungmu bunyi, aku sama anak-anak langsung lari nutup pertigaan selatan!' }
    ]
  },
  {
    id: 'm5a_c5_fajar',
    customerName: 'Mas Fajar',
    menuId: 'bakso_besar',
    tidakPedas: false,
    tanpaKecap: true,
    kuahBanyak: false,
    isDelivery: false,
    maxPatience: 165,
    appearance: { shirt: '#dc2626', pants: '#18181b', headgear: 'hair' },
    orderDialogue: [
      { speaker: 'Mas Fajar', text: 'Bakso Besar pedas, tanpa kecap satu Mas. Hawa malam ini sepi banget nggak biasa.' },
      { speaker: 'Raka', text: 'Siap Mas Fajar, tunggu sebentar.' }
    ]
  },
  {
    id: 'm5a_c6_pakrt',
    customerName: 'Pak RT Darmawan',
    menuId: 'bakso_biasa',
    tidakPedas: true,
    tanpaKecap: false,
    kuahBanyak: false,
    isDelivery: false,
    maxPatience: 175,
    appearance: { shirt: '#7c2d12', pants: '#1e293b', headgear: 'peci' },
    orderDialogue: [
      { speaker: 'Pak RT Darmawan', text: 'Bakso Biasa tidak pedas satu Mas Raka. Semua pos sudah standby dengan jadwal rahasia malam ini.' },
      { speaker: 'Raka', text: 'Siap Pak RT, sebentar saya sajikan!' }
    ],
    afterServeDialogue: [
      { speaker: 'Pak RT Darmawan', text: 'Lho... tunggu, dengar suara trafo di ujung gang nggak?!' },
      { speaker: 'Raka', text: 'JETREEKKK!! Listrik seluruh jalan padam total!!' }
    ]
  }
];

// ===================== PELANGGAN JALUR B: MALAM 4B (ANTAR RAWAN & BUNTUTI KE GUDANG) =====================
export const NIGHT4B_CUSTOMERS = [
  {
    id: 'm4b_c1_sari',
    customerName: 'Bu Sari',
    menuId: 'bakso_biasa',
    tidakPedas: true,
    tanpaKecap: false,
    kuahBanyak: false,
    isDelivery: false,
    maxPatience: 175,
    appearance: { shirt: '#b45309', pants: '#451a03', headgear: 'hijab', headgearColor: '#d97706', isFemale: true },
    orderDialogue: [
      { speaker: 'Bu Sari', text: 'Mas Raka, Bakso Biasa tidak pedas satu ya. Katanya kemarin malam jalanan utara dekat kanal makin sepi banget.' },
      { speaker: 'Raka', text: 'Iya Bu Sari, makasih infonya. Sebentar saya racik dulu.' }
    ]
  },
  {
    id: 'm4b_c2_dimas',
    customerName: 'Mas Dimas',
    menuId: 'bakso_besar',
    tidakPedas: false,
    tanpaKecap: true,
    kuahBanyak: false,
    isDelivery: false,
    maxPatience: 170,
    appearance: { shirt: '#2563eb', pants: '#1e293b', headgear: 'hair' },
    orderDialogue: [
      { speaker: 'Mas Dimas', text: 'Bakso Besar pedas, tanpa kecap satu Mas. Kamu jadi ikut ronda nggak?' },
      { speaker: 'Raka', text: 'Lagi fokus jaga warung sama kirim orderan dulu Mas. Tunggu sebentar ya.' }
    ]
  },
  {
    id: 'm4b_c3_rina',
    customerName: 'Mbak Rina',
    menuId: 'mie_ayam_bakso',
    tidakPedas: true,
    tanpaKecap: false,
    kuahBanyak: true,
    isDelivery: false,
    maxPatience: 170,
    appearance: { shirt: '#be185d', pants: '#1f2937', headgear: 'hijab', headgearColor: '#f472b6', isFemale: true },
    orderDialogue: [
      { speaker: 'Mbak Rina', text: 'Mie Ayam Bakso tidak pedas, kuah banyak satu Mas Raka.' },
      { speaker: 'Raka', text: 'Siap Mbak Rina, segera jadi!' }
    ]
  },
  {
    id: 'm4b_c4_jaka_antar',
    customerName: 'Bang Jaka (Bengkel)',
    menuId: 'bakso_daging',
    tidakPedas: false,
    tanpaKecap: false,
    kuahBanyak: false,
    isDelivery: true,
    deliveryPoint: {
      x: STORY_LANDMARKS.bengkel_jaka.interactX,
      z: STORY_LANDMARKS.bengkel_jaka.interactZ,
      label: 'Bengkel Bang Jaka (Jl. Indraprasta 52)'
    },
    maxPatience: 220,
    afterServeDialogue: [
      { speaker: 'Bang Jaka', text: 'Makasih Ka! Eh dengar-dengar motor hitam itu sering belok ke arah barat laut, dekat gudang tua tepi kanal. Jangan nekat sendirian ya!' }
    ]
  },
  {
    id: 'm4b_c5_slamet',
    customerName: 'Pak Slamet',
    menuId: 'bakso_biasa',
    tidakPedas: false,
    tanpaKecap: false,
    kuahBanyak: true,
    isDelivery: false,
    maxPatience: 170,
    appearance: { shirt: '#15803d', pants: '#27272a', headgear: 'peci', wearsSarung: true },
    orderDialogue: [
      { speaker: 'Pak Slamet', text: 'Bakso Biasa pedas, kuah banyak satu Mas. Udah mulai gelap nih.' },
      { speaker: 'Raka', text: 'Siap Pak Slamet!' }
    ]
  },
  {
    id: 'm4b_c6_antar_rawan',
    customerName: 'Pak Darto (Jalur Utara Rawan)',
    menuId: 'bakso_daging',
    tidakPedas: true,
    tanpaKecap: true,
    kuahBanyak: true,
    isDelivery: true,
    deliveryPoint: {
      x: -44,
      z: -32,
      label: 'Pos Penjaga Utara (Jl. Indraprasta Utara)'
    },
    maxPatience: 235,
    afterServeDialogue: [
      { speaker: 'Pak Darto', text: 'Terima kasih banyak Mas Raka mau antar sampai jalanan sepi utara sini!' },
      { speaker: 'Raka', text: 'Sama-sama Pak... eh tunggu! Pak, lihat di depan sana!' },
      { speaker: 'Raka', text: 'Itu motor hitam tanpa plat lagi jalan pelan ke arah barat laut! Ini kesempatanku buat membuntuti dari jarak aman!' }
    ]
  }
];

// ===================== PELANGGAN JALUR B: MALAM 5B (NOTA TANTANGAN) =====================
export const NIGHT5B_CUSTOMERS = [
  {
    id: 'm5b_c1_tono',
    customerName: 'Mas Tono',
    menuId: 'mie_ayam_bakso',
    tidakPedas: false,
    tanpaKecap: false,
    kuahBanyak: false,
    isDelivery: false,
    maxPatience: 170,
    appearance: { shirt: '#0284c7', pants: '#1e293b', headgear: 'cap', headgearColor: '#0f172a' },
    orderDialogue: [
      { speaker: 'Mas Tono', text: 'Malam kelima Mas Raka! Mie Ayam Bakso pedas satu ya. Kok kamu kelihatan tegang banget malam ini?' },
      { speaker: 'Raka', text: 'Cuma agak capek aja Mas, hehe. Sebentar ya aku buatin.' }
    ]
  },
  {
    id: 'm5b_c2_yanti',
    customerName: 'Bu Yanti',
    menuId: 'bakso_biasa',
    tidakPedas: true,
    tanpaKecap: true,
    kuahBanyak: true,
    isDelivery: false,
    maxPatience: 165,
    appearance: { shirt: '#7e22ce', pants: '#312e81', headgear: 'hijab', headgearColor: '#c084fc', isFemale: true },
    orderDialogue: [
      { speaker: 'Bu Yanti', text: 'Bakso Biasa tidak pedas, tanpa kecap, kuah banyak satu ya Mas.' },
      { speaker: 'Raka', text: 'Siap Bu Yanti, segera disajikan!' }
    ]
  },
  {
    id: 'm5b_c3_fajar',
    customerName: 'Mas Fajar',
    menuId: 'bakso_besar',
    tidakPedas: false,
    tanpaKecap: false,
    kuahBanyak: false,
    isDelivery: false,
    maxPatience: 165,
    appearance: { shirt: '#dc2626', pants: '#18181b', headgear: 'hair' },
    orderDialogue: [
      { speaker: 'Mas Fajar', text: 'Bakso Besar pedas satu Mas Raka. Aku makan cepat ya, malam ini jalanan sepi banget.' },
      { speaker: 'Raka', text: 'Oke Mas Fajar!' }
    ]
  },
  {
    id: 'm5b_c4_sari_antar',
    customerName: 'Warung Bu Sari (Antar)',
    menuId: 'bakso_biasa',
    tidakPedas: true,
    tanpaKecap: false,
    kuahBanyak: false,
    isDelivery: true,
    deliveryPoint: {
      x: STORY_LANDMARKS.warung_sari.interactX,
      z: STORY_LANDMARKS.warung_sari.interactZ,
      label: 'Warung Bu Sari (Jl. Imam Bonjol 28)'
    },
    maxPatience: 220,
    afterServeDialogue: [
      { speaker: 'Bu Sari', text: 'Makasih Mas! Eh di perbatasan Imam Bonjol timur ada Pos Polisi yang lagi jaga malam ini lho, lampu sirinenya kelihatan dari sini.' }
    ]
  },
  {
    id: 'm5b_c5_harno',
    customerName: 'Pak Harno',
    menuId: 'bakso_daging',
    tidakPedas: false,
    tanpaKecap: true,
    kuahBanyak: true,
    isDelivery: false,
    maxPatience: 165,
    appearance: { shirt: '#047857', pants: '#334155', headgear: 'peci', wearsSarung: true },
    orderDialogue: [
      { speaker: 'Pak Harno', text: 'Bakso Daging pedas, tanpa kecap, kuah banyak satu Mas. Tadi ada yang sempat mendekat ke motormu terus langsung pergi, kamu kenal?' },
      { speaker: 'Raka', text: 'Hah? Mendekat ke motorku?! Sebentar Pak, saya selesaikan pesanan dulu lalu saya cek!' }
    ]
  },
  {
    id: 'm5b_c6_wati',
    customerName: 'Bu Wati',
    menuId: 'mie_ayam_bakso',
    tidakPedas: true,
    tanpaKecap: false,
    kuahBanyak: false,
    isDelivery: false,
    maxPatience: 170,
    appearance: { shirt: '#ca8a04', pants: '#422006', headgear: 'hijab', headgearColor: '#fef08a', isFemale: true },
    orderDialogue: [
      { speaker: 'Bu Wati', text: 'Mie Ayam Bakso tidak pedas satu ya Mas Raka, buat pulang.' },
      { speaker: 'Raka', text: 'Siap Bu Wati, sebentar ya!' }
    ]
  }
];

export const NIGHT_CUSTOMERS_MAP = {
  m1_serve_customers: NIGHT1_CUSTOMERS,
  m2_serve_customers: NIGHT2_CUSTOMERS,
  m3_serve_customers: NIGHT3_CUSTOMERS,
  m4a_serve_customers: NIGHT4A_CUSTOMERS,
  m5a_serve_customers: NIGHT5A_CUSTOMERS,
  m4b_serve_customers: NIGHT4B_CUSTOMERS,
  m5b_serve_customers: NIGHT5B_CUSTOMERS
};

// Alias kompatibilitas Tahap 1
export const STAGE1_TEST_CUSTOMERS = NIGHT1_CUSTOMERS;

export const STORY_STAGES = {
  m1_open_warung: {
    id: 'm1_open_warung',
    nightNumber: 1,
    actTitle: 'MALAM 1 • BUKA PERDANA',
    flowchartNode: 'node_malam1',
    targetHour: 16.5,
    musicMood: 'senja',
    noteTitle: 'Buka Warung Bakso Raka',
    noteDesc: 'Dekati Gerobak Bakso di halaman Warung No. 17 lalu tekan [E] untuk mulai membuka warung sore ini.',
    waypoint: { x: 7.8, z: 50.8, label: 'Koridor Pintu Kios Bakso Raka' },
    promptLabel: 'Buka Warung Bakso',
    requiredMode: 'foot',
    dialogue: [
      { speaker: 'Raka', text: 'Akhirnya kesampaian juga buka Warung Bakso sendiri di Jalan Yudistira. Kuahnya udah mendidih, mangkok rapi, motor juga siap kalau ada pesanan antar.' },
      { speaker: 'Raka', text: 'Oke, papan warung udah dibalik jadi BUKA! Tinggal tunggu pelanggan pertama datang duduk di meja.' }
    ],
    onCompleteEffect: 'open_warung_stage1',
    nextStage: 'm1_serve_customers'
  },

  m1_serve_customers: {
    id: 'm1_serve_customers',
    nightNumber: 1,
    actTitle: 'MALAM 1 • LAYANI 6 PELANGGAN',
    flowchartNode: 'node_malam1',
    targetHour: 17.6,
    musicMood: 'warung',
    noteTitle: 'Layani 6 Pelanggan Malam Pertama',
    noteDesc: 'Catat pesanan di meja [E] → racik 5 langkah di Gerobak [E] → sajikan! Untuk pesanan antar, pilih Bungkus lalu naik Motor [F].',
    isWarungShift: true,
    nextStage: 'm1_close_warung'
  },

  m1_close_warung: {
    id: 'm1_close_warung',
    nightNumber: 1,
    actTitle: 'MALAM 1 • TUTUP WARUNG',
    flowchartNode: 'node_malam1',
    targetHour: 20.1,
    musicMood: 'tense',
    noteTitle: 'Tutup Warung Bakso',
    noteDesc: 'Semua 6 pelanggan sudah selesai dilayani! Kembali ke Gerobak Bakso [E] untuk beres-beres dan menutup warung.',
    waypoint: { x: 7.8, z: 50.8, label: 'Tutup Pintu Rolling Door Kios' },
    promptLabel: 'Tutup Warung Bakso',
    requiredMode: 'foot',
    onCompleteEffect: 'close_warung',
    dialogue: [
      { speaker: 'Raka', text: 'Alhamdulillah, 6 pelanggan di hari pertama beres semua! Kompor udah dimatiin, gerobak udah dikunci rapi.' },
      { speaker: 'Raka', text: 'Tapi hampir semua warga—Bu Sari, Mbak Rina, Bang Jaka, sampai Pak RT—semuanya ngingetin soal begal. Udah makin sepi nih, mending langsung pulang ke Kos Melati 13B.' }
    ],
    nextStage: 'm1_go_home_kos'
  },

  m1_go_home_kos: {
    id: 'm1_go_home_kos',
    nightNumber: 1,
    actTitle: 'MALAM 1 • PULANG KE KOS',
    flowchartNode: 'node_malam1',
    targetHour: 20.6,
    musicMood: 'tense',
    noteTitle: 'Pulang ke Kos Melati No. 13B & Tidur',
    noteDesc: 'Naik Motor [F] (lewat Portal Gang Melati) atau jalan kaki menuju pintu Kos Raka No. 13B, masuk rumah lalu tidur (Auto-Save).',
    waypoint: {
      x: STORY_LANDMARKS.kos_nadia.interactX,
      z: STORY_LANDMARKS.kos_nadia.interactZ,
      label: 'Kos Raka (Gg. Melati 13B)'
    },
    promptLabel: 'Masuk Rumah Kos & Tidur',
    requiredMode: 'foot',
    onCompleteEffect: 'sleep_end_night',
    nextNightStage: 'm2_open_warung',
    dialogue: [
      { speaker: 'Raka', text: 'Akhirnya sampai di depan pintu Kos Melati 13B. Parkir aman, masuk kamar dulu...' },
      { speaker: 'Raka', text: 'Pintu udah dikunci ganda, hasil jualan hari pertama udah disimpan rapi. Waktunya tidur buat besok sore.' }
    ]
  },

  // ===================== MALAM 2: DICEGAT BEGAL & KABUR MOTOR =====================
  m2_open_warung: {
    id: 'm2_open_warung',
    nightNumber: 2,
    actTitle: 'MALAM 2 • HARI KEDUA JUALAN',
    flowchartNode: 'node_malam2',
    targetHour: 16.5,
    musicMood: 'senja',
    noteTitle: 'Buka Warung Bakso (Malam 2)',
    noteDesc: 'Sore hari kedua! Dekati Gerobak Bakso [E] untuk membuka warung. Hati-hati jika ada pesanan antar saat hari mulai gelap.',
    waypoint: { x: 7.8, z: 50.8, label: 'Koridor Pintu Kios Bakso Raka' },
    promptLabel: 'Buka Warung (Malam 2)',
    requiredMode: 'foot',
    incomingChats: [
      {
        sender: 'Bang Jaka',
        time: '16:28',
        text: 'Ka, info warga: semalam ada yang lihat motor hitam tanpa plat muter-muter dekat Jalan Arjuna. Kalau ada orderan ke arah sana malam-malam, mending ekstra waspada ya!'
      }
    ],
    dialogue: [
      { speaker: 'Raka', text: 'Hari kedua buka warung! Semoga makin ramai dari kemarin. Papan udah dibalik BUKA, yuk mulai melayani pelanggan.' }
    ],
    onCompleteEffect: 'open_warung_stage1',
    nextStage: 'm2_serve_customers'
  },

  m2_serve_customers: {
    id: 'm2_serve_customers',
    nightNumber: 2,
    actTitle: 'MALAM 2 • LAYANI 6 PELANGGAN',
    flowchartNode: 'node_malam2',
    targetHour: 18.2,
    musicMood: 'warung',
    noteTitle: 'Layani 6 Pelanggan Malam Kedua',
    noteDesc: 'Racik & sajikan 6 pesanan malam ini. Pesanan terakhir harus diantar ke ujung Jl. Arjuna yang mulai sepi!',
    isWarungShift: true,
    nextStage: 'm2_ambush_escape'
  },

  m2_ambush_escape: {
    id: 'm2_ambush_escape',
    nightNumber: 2,
    actTitle: 'MALAM 2 • DICEGAT BEGAL!',
    flowchartNode: 'node_malam2',
    targetHour: 21.1,
    musicMood: 'chase',
    noteTitle: 'KABUR NAIK MOTOR KE WARUNG BAKSO!',
    noteDesc: 'Sosok begal berhelm gelap menghadang di jalan pulang! Gas pol Motor [F] kembali ke Warung Bakso No. 17 yang terang!',
    waypoint: { x: 9.2, z: 48.2, label: 'Kabur ke Warung Bakso No. 17!' },
    triggerRadius: 11.5,
    requiredMode: 'auto_radius',
    onEnterEffect: 'start_m2_ambush_chase',
    onCaughtRetryStage: 'm2_ambush_escape',
    onCompleteEffect: 'stop_begal_chase',
    addClue: {
      id: 'clue_m2_ambush',
      title: 'Ciri Motor Begal (Malam 2)',
      desc: 'Pengendara motor hitam tanpa plat nomor, helm full-face gelap, dan jaket tertutup rapat. Sangat hafal jalanan Distrik Yudistira.'
    },
    dialogue: [
      { speaker: 'Raka', text: 'Hah... hah... akhirnya sampai di depan warung! Begitu masuk area terang dan ramai, motor hitam itu langsung belok kabur ke kegelapan.' },
      { speaker: 'Raka', text: 'Gila, itu tadi beneran begal yang dibicarain warga! Wajahnya nggak kelihatan sama sekali, tapi cara bawa motornya tenang banget kayak udah hafal semua gang sini.' },
      { speaker: 'Raka', text: 'Mending cepat tutup warung dan langsung pulang ke kos sebelum larut banget.' }
    ],
    nextStage: 'm2_close_warung'
  },

  m2_close_warung: {
    id: 'm2_close_warung',
    nightNumber: 2,
    actTitle: 'MALAM 2 • TUTUP WARUNG',
    flowchartNode: 'node_malam2',
    targetHour: 21.4,
    musicMood: 'tense',
    noteTitle: 'Tutup Warung Bakso (Malam 2)',
    noteDesc: 'Dekati Gerobak Bakso [E] untuk mengunci warung setelah lolos dari hadangan begal.',
    waypoint: { x: 7.8, z: 50.8, label: 'Tutup Pintu Rolling Door Kios' },
    promptLabel: 'Tutup Warung Bakso',
    requiredMode: 'foot',
    onCompleteEffect: 'close_warung',
    dialogue: [
      { speaker: 'Raka', text: 'Gerobak udah dikunci rapat. Sekarang langsung gas pelan tapi waspada ke Kos Melati 13B.' }
    ],
    nextStage: 'm2_go_home_kos'
  },

  m2_go_home_kos: {
    id: 'm2_go_home_kos',
    nightNumber: 2,
    actTitle: 'MALAM 2 • PULANG KE KOS',
    flowchartNode: 'node_malam2',
    targetHour: 21.8,
    musicMood: 'tense',
    noteTitle: 'Masuk Kos Melati 13B & Tidur',
    noteDesc: 'Pulang ke Kos Melati No. 13B, turun jalan kaki lalu tekan [E] untuk masuk kamar dan tidur (Auto-Save).',
    waypoint: {
      x: STORY_LANDMARKS.kos_nadia.interactX,
      z: STORY_LANDMARKS.kos_nadia.interactZ,
      label: 'Kos Raka (Gg. Melati 13B)'
    },
    promptLabel: 'Masuk Rumah Kos & Tidur',
    requiredMode: 'foot',
    onCompleteEffect: 'sleep_end_night',
    nextNightStage: 'm3_open_warung',
    dialogue: [
      { speaker: 'Raka', text: 'Untung sampai kos dengan selamat tanpa lecet sedikit pun. Kunci pintu dua kali... istirahat dulu, besok harus lebih siap.' }
    ]
  },

  // ===================== MALAM 3: BEGAL MENGAWASI WARUNG & PILIHAN 1 =====================
  m3_open_warung: {
    id: 'm3_open_warung',
    nightNumber: 3,
    actTitle: 'MALAM 3 • MATA DI SEBERANG JALAN',
    flowchartNode: 'node_malam3',
    targetHour: 16.5,
    musicMood: 'senja',
    noteTitle: 'Buka Warung Bakso (Malam 3)',
    noteDesc: 'Hari ketiga berjualan! Dekati Gerobak Bakso [E] untuk membuka warung sore ini.',
    waypoint: { x: 7.8, z: 50.8, label: 'Koridor Pintu Kios Bakso Raka' },
    promptLabel: 'Buka Warung (Malam 3)',
    requiredMode: 'foot',
    incomingChats: [
      {
        sender: 'Pak RT Darmawan',
        time: '16:25',
        text: 'Mas Raka, saya dengar semalam kamu hampir dicegat di Arjuna. Malam ini saya mampir ke warung ya, kita pikirkan langkah paling aman bareng-bareng.'
      }
    ],
    dialogue: [
      { speaker: 'Raka', text: 'Malam ketiga. Meski semalam sempat dicegat, aku nggak boleh takut nutup usaha. Yuk buka warung dulu!' }
    ],
    onCompleteEffect: 'open_warung_stage1',
    nextStage: 'm3_serve_customers'
  },

  m3_serve_customers: {
    id: 'm3_serve_customers',
    nightNumber: 3,
    actTitle: 'MALAM 3 • LAYANI 6 PELANGGAN',
    flowchartNode: 'node_malam3',
    targetHour: 18.5,
    musicMood: 'warung',
    noteTitle: 'Layani 6 Pelanggan Malam Ketiga',
    noteDesc: 'Layani 6 pelanggan malam ini dan perhatikan jalan di seberang warung ketika hari mulai gelap!',
    isWarungShift: true,
    nextStage: 'm3_choice_1'
  },

  m3_choice_1: {
    id: 'm3_choice_1',
    nightNumber: 3,
    actTitle: 'MALAM 3 • KEPUTUSAN BESAR',
    flowchartNode: 'node_malam3',
    targetHour: 21.0,
    musicMood: 'tense',
    noteTitle: 'Diskusi dengan Pak RT di Gerobak (Pilihan 1)',
    noteDesc: 'Sosok begal berani mengawasi warung dari seberang jalan! Kembali ke Gerobak Bakso [E] untuk memutuskan langkah Raka.',
    waypoint: { x: 7.8, z: 50.8, label: 'Koridor Pintu Kios Warung' },
    promptLabel: 'Bicara dengan Pak RT & Tentukan Rencana',
    requiredMode: 'foot',
    onCompleteEffect: 'stop_begal_chase',
    addClue: {
      id: 'clue_m3_watcher',
      title: 'Pengawas di Seberang Jalan (Malam 3)',
      desc: 'Begal berhelm gelap sempat berhenti lama di seberang Warung Bakso Raka, seolah mengamati jadwal buka-tutup dan kebiasaan warga.'
    },
    dialogue: [
      { speaker: 'Pak RT Darmawan', text: 'Mas Raka, kalau dia sudah berani berhenti mengawasi warungmu begini, berarti dia memang mengamati kebiasaan lingkungan kita.' },
      { speaker: 'Raka', text: 'Iya Pak RT, aku juga merasa nggak bakal tenang kalau cuma nunggu dia lewat lagi.' },
      { speaker: 'Pak RT Darmawan', text: 'Warga siap kalau Mas mau warung ini dijadikan pusat ronda malam mulai besok. Atau Mas punya rencana lain?' }
    ],
    choice: {
      layerLabel: 'PILIHAN 1 • TENTUKAN JALUR CERITA',
      question: 'Begal mulai berani mengawasi warung. Langkah apa yang Raka pilih untuk Malam 4 & 5?',
      options: [
        {
          label: '🔦 Jalur A: Ajak Warga Ronda Bersama',
          subtext: 'Jadikan Warung Bakso sebagai Pos Ronda, antar bakso ke pos-pos warga, & kumpulkan informasi bersama.',
          flagKey: 'routePath',
          flagValue: 'A',
          nextStage: 'm3_close_warung_A'
        },
        {
          label: '🕵️ Jalur B: Selidiki Sendiri Secara Diam-Diam',
          subtext: 'Jangan bikin warga panik—manfaatkan pesanan antar malam untuk membuntuti ke mana begal itu pergi.',
          flagKey: 'routePath',
          flagValue: 'B',
          nextStage: 'm3_close_warung_B'
        }
      ]
    }
  },

  m3_close_warung_A: {
    id: 'm3_close_warung_A',
    nightNumber: 3,
    actTitle: 'MALAM 3 • JALUR A DIPILIH',
    flowchartNode: 'node_jalur_A',
    targetHour: 21.3,
    musicMood: 'tense',
    noteTitle: 'Tutup Warung & Bersiap Ronda Besok',
    noteDesc: 'Tekan [E] di Gerobak Bakso untuk menutup warung. Besok halaman warung akan menjadi Pos Ronda warga!',
    waypoint: { x: 7.8, z: 50.8, label: 'Tutup Pintu Rolling Door Kios' },
    promptLabel: 'Tutup Warung (Jalur A)',
    requiredMode: 'foot',
    onCompleteEffect: 'close_warung',
    dialogue: [
      { speaker: 'Raka', text: 'Keputusan bulat: besok kita jadikan Warung Bakso sebagai Pos Ronda warga! Kalau ramai-ramai pasti lebih aman.' },
      { speaker: 'Pak RT Darmawan', text: 'Mantap Mas Raka! Besok sore saya pasang kentongan dan papan Pos Ronda di sini. Sekarang pulang dulu ya ke kos.' }
    ],
    nextStage: 'm3_go_home_kos'
  },

  m3_close_warung_B: {
    id: 'm3_close_warung_B',
    nightNumber: 3,
    actTitle: 'MALAM 3 • JALUR B DIPILIH',
    flowchartNode: 'node_jalur_B',
    targetHour: 21.3,
    musicMood: 'tense',
    noteTitle: 'Tutup Warung & Siapkan Rencana Sendiri',
    noteDesc: 'Tekan [E] di Gerobak Bakso untuk menutup warung. Besok Raka akan melacak jejak begal sendiri lewat jalur antar.',
    waypoint: { x: 7.8, z: 50.8, label: 'Tutup Pintu Rolling Door Kios' },
    promptLabel: 'Tutup Warung (Jalur B)',
    requiredMode: 'foot',
    onCompleteEffect: 'close_warung',
    dialogue: [
      { speaker: 'Raka', text: 'Biar warga tetap tenang dulu Pak RT. Besok malam kalau ketemu motor itu lagi di rute antar, aku coba buntuti diam-diam dari jauh.' },
      { speaker: 'Pak RT Darmawan', text: 'Waduh, hati-hati sekali ya Mas Raka. Jangan sampai gegabah. Pulang istirahat dulu malam ini.' }
    ],
    nextStage: 'm3_go_home_kos'
  },

  m3_go_home_kos: {
    id: 'm3_go_home_kos',
    nightNumber: 3,
    actTitle: 'MALAM 3 • PULANG KE KOS',
    flowchartNode: 'node_malam3',
    targetHour: 21.8,
    musicMood: 'tense',
    noteTitle: 'Masuk Kos Melati 13B & Tidur',
    noteDesc: 'Pulang ke Kos Melati No. 13B, turun jalan kaki lalu tekan [E] untuk masuk kamar dan tidur (Auto-Save).',
    waypoint: {
      x: STORY_LANDMARKS.kos_nadia.interactX,
      z: STORY_LANDMARKS.kos_nadia.interactZ,
      label: 'Kos Raka (Gg. Melati 13B)'
    },
    promptLabel: 'Masuk Rumah Kos & Tidur',
    requiredMode: 'foot',
    onCompleteEffect: 'sleep_end_night',
    nextNightByRoute: { A: 'm4a_open_warung', B: 'm4b_open_warung' },
    dialogue: [
      { speaker: 'Raka', text: 'Sampai kos dengan aman. Besok malam keempat—entah apa yang bakal terungkap nanti. Tidur dulu biar fokus besok.' }
    ]
  },

  // ===================== JALUR A — MALAM 4A: WARUNG JADI POS RONDA =====================
  m4a_open_warung: {
    id: 'm4a_open_warung',
    nightNumber: 4,
    actTitle: 'MALAM 4A • WARUNG POS RONDA',
    flowchartNode: 'node_malam4A',
    targetHour: 16.5,
    musicMood: 'senja',
    noteTitle: 'Buka Warung & Aktifkan Pos Ronda',
    noteDesc: 'Dekati Gerobak Bakso [E] untuk membuka warung sekaligus memasang kentongan Pos Ronda bersama warga.',
    waypoint: { x: 7.8, z: 50.8, label: 'Pintu Kios & Pos Ronda' },
    promptLabel: 'Buka Warung & Pasang Pos Ronda',
    requiredMode: 'foot',
    incomingChats: [
      {
        sender: 'Pak RT Darmawan',
        time: '16:22',
        text: 'Papan Pos Ronda dan kentongan sudah saya siapkan di halaman Warung No. 17 ya Mas Raka. Malam ini ada 3 pos yang bakal pesan bakso antar!'
      }
    ],
    dialogue: [
      { speaker: 'Raka', text: 'Keren juga halaman warung jadi Pos Ronda! Ada kentongan bambu juga. Yuk buka warung dan kirim bakso anget ke pos-pos warga malam ini!' }
    ],
    onCompleteEffect: 'activate_ronda_decor',
    nextStage: 'm4a_serve_customers'
  },

  m4a_serve_customers: {
    id: 'm4a_serve_customers',
    nightNumber: 4,
    actTitle: 'MALAM 4A • ANTAR KE POS RONDA',
    flowchartNode: 'node_malam4A',
    targetHour: 18.8,
    musicMood: 'warung',
    noteTitle: 'Layani 6 Pelanggan & Antar ke 3 Pos Ronda',
    noteDesc: 'Sajikan 3 pelanggan di meja dan antar 3 pesanan bakso ke Pos Ronda Barat, Selatan, & Timur sambil mengumpulkan cerita warga!',
    isWarungShift: true,
    nextStage: 'm4a_close_warung'
  },

  m4a_close_warung: {
    id: 'm4a_close_warung',
    nightNumber: 4,
    actTitle: 'MALAM 4A • JADWAL RONDA BOCOR',
    flowchartNode: 'node_malam4A',
    targetHour: 21.5,
    musicMood: 'tense',
    noteTitle: 'Tutup Warung & Catat Temuan Ronda',
    noteDesc: 'Kembali ke Gerobak Bakso [E] untuk menutup warung setelah menemukan bahwa begal tahu jadwal ronda warga.',
    waypoint: { x: 7.8, z: 50.8, label: 'Tutup Pintu Rolling Door Kios' },
    promptLabel: 'Tutup Warung & Catat Temuan',
    requiredMode: 'foot',
    onCompleteEffect: 'close_warung',
    addClue: {
      id: 'clue_m4a_ronda_leak',
      title: 'Begal Tahu Jadwal Ronda (Malam 4A)',
      desc: 'Laporan dari Pos Barat, Selatan, dan Timur konsisten: motor hitam selalu muncul tepat 3–5 menit saat pos sedang berganti shift atau istirahat.'
    },
    dialogue: [
      { speaker: 'Raka', text: 'Gila sih... berarti si begal itu hafal banget jadwal ronda kita. Entah dia ngintip papan jadwal atau memang sering dengar obrolan di sini.' },
      { speaker: 'Raka', text: 'Besok malam jadwal ronda bakal diubah diam-diam. Sekarang pulang dulu ke Kos Melati 13B buat istirahat.' }
    ],
    nextStage: 'm4a_go_home_kos'
  },

  m4a_go_home_kos: {
    id: 'm4a_go_home_kos',
    nightNumber: 4,
    actTitle: 'MALAM 4A • PULANG KE KOS',
    flowchartNode: 'node_malam4A',
    targetHour: 22.0,
    musicMood: 'tense',
    noteTitle: 'Masuk Kos Melati 13B & Tidur',
    noteDesc: 'Pulang ke Kos Melati No. 13B, turun jalan kaki lalu tekan [E] untuk tidur (Auto-Save) menuju Malam 5A.',
    waypoint: {
      x: STORY_LANDMARKS.kos_nadia.interactX,
      z: STORY_LANDMARKS.kos_nadia.interactZ,
      label: 'Kos Raka (Gg. Melati 13B)'
    },
    promptLabel: 'Masuk Rumah Kos & Tidur',
    requiredMode: 'foot',
    onCompleteEffect: 'sleep_end_night',
    nextNightStage: 'm5a_open_warung',
    dialogue: [
      { speaker: 'Raka', text: 'Kunci pintu rapat-rapat. Besok malam kelima—malam penentuan buat warga Yudistira.' }
    ]
  },

  // ===================== JALUR A — MALAM 5A: LISTRIK PADAM & PILIHAN 2A =====================
  m5a_open_warung: {
    id: 'm5a_open_warung',
    nightNumber: 5,
    actTitle: 'MALAM 5A • MALAM PENENTUAN',
    flowchartNode: 'node_malam5A',
    targetHour: 16.5,
    musicMood: 'senja',
    noteTitle: 'Buka Warung Pos Ronda (Malam 5A)',
    noteDesc: 'Malam terakhir! Dekati Gerobak Bakso [E] untuk membuka warung. Semua warga ronda siaga dengan jadwal baru.',
    waypoint: { x: 7.8, z: 50.8, label: 'Koridor Pintu Kios Bakso Raka' },
    promptLabel: 'Buka Warung (Malam 5A)',
    requiredMode: 'foot',
    dialogue: [
      { speaker: 'Raka', text: 'Malam kelima. Cuaca agak mendung dan angin dingin banget sore ini. Tetap fokus jualan dan siap siaga!' }
    ],
    onCompleteEffect: 'activate_ronda_decor',
    nextStage: 'm5a_serve_customers'
  },

  m5a_serve_customers: {
    id: 'm5a_serve_customers',
    nightNumber: 5,
    actTitle: 'MALAM 5A • LAYANI 6 PELANGGAN',
    flowchartNode: 'node_malam5A',
    targetHour: 19.3,
    musicMood: 'warung',
    noteTitle: 'Layani 6 Pelanggan Malam Terakhir',
    noteDesc: 'Layani 6 pelanggan malam ini. Lampu jalan tampak berkedip tidak stabil menjelang tengah malam...',
    isWarungShift: true,
    nextStage: 'm5a_blackout_choice'
  },

  m5a_blackout_choice: {
    id: 'm5a_blackout_choice',
    nightNumber: 5,
    actTitle: 'MALAM 5A • LISTRIK PADAM TOTAL!',
    flowchartNode: 'node_malam5A',
    targetHour: 22.4,
    musicMood: 'chase',
    noteTitle: 'Listrik Padam & Begal Datang! (Pilihan 2A)',
    noteDesc: 'Seluruh lampu jalan mati! Motor begal berhenti tepat di depan warung! Cepat putuskan di dekat Gerobak [E]!',
    waypoint: { x: 7.8, z: 50.8, label: 'Hadapi Begal di Depan Pintu Kios!' },
    promptLabel: 'Tentukan Aksi Saat Listrik Padam!',
    requiredMode: 'foot',
    onEnterEffect: 'start_m5a_blackout',
    dialogue: [
      { speaker: 'Raka', text: 'Gelap total! Cuma lampu senter sama sorot motor hitam itu di seberang jalan!' },
      { speaker: 'Pak RT Darmawan', text: 'Mas Raka, dia mengira warga lagi panik dan pos kosong! Kentongan ada di sebelahmu—mau kita pukul buat kepung rame-rame, atau gimana?!' }
    ],
    choice: {
      layerLabel: 'PILIHAN 2A • KLIMAKS JALUR RONDA',
      question: 'Listrik padam total dan begal sudah ada di depan warung. Apa tindakan Raka?',
      options: [
        {
          label: '🔔 Kepung Bersama Warga (Pukul Kentongan)',
          subtext: 'Bunyikan kentongan isyarat! Raka dan warga ronda menutup pertigaan selatan bersama-sama.',
          flagKey: 'choice2A',
          flagValue: 'surround',
          nextStage: 'm5a_good_surround'
        },
        {
          label: '🏍️ Kejar Sendirian Naik Motor',
          subtext: 'Jangan tunggu warga—langsung tancap gas mengejar motor hitam itu sendirian di jalanan gelap!',
          flagKey: 'choice2A',
          flagValue: 'solo_chase',
          nextStage: 'm5a_bad_chase'
        }
      ]
    }
  },

  m5a_good_surround: {
    id: 'm5a_good_surround',
    nightNumber: 5,
    actTitle: 'MALAM 5A • KEPUNGAN WARGA!',
    flowchartNode: 'end_good_A',
    targetHour: 22.7,
    musicMood: 'chase',
    noteTitle: 'Tutup Pertigaan Selatan Bersama Warga!',
    noteDesc: 'Kentongan sudah berbunyi! Cepat menuju Simpang Jl. Yudistira – Jl. Imam Bonjol bersama warga untuk memojokkan begal!',
    waypoint: { x: 0, z: 72, label: 'Kepung di Simpang Imam Bonjol!' },
    triggerRadius: 11,
    requiredMode: 'auto_radius',
    onCompleteEffect: 'kentongan_surround',
    dialogue: [
      { speaker: 'Raka', text: 'TUNG! TUNG! TUNG! Semua pos bergerak! Bang Jaka dan warga udah nutup sisi barat sama timur!' },
      { speaker: 'Pak RT Darmawan', text: 'BERHENTI! Kamu sudah dikepung warga dari tiga arah!' },
      { speaker: 'Raka', text: 'Motor hitam itu berhenti mendadak. Pengendaranya sempat mengangkat kedua tangan seolah menyerah—wajahnya tetap tertutup helm gelap dan masker...' },
      { speaker: 'Raka', text: 'Tiba-tiba dia menjatuhkan tas besar berisi barang rampasan warga, lalu meloncat masuk ke celah gang sempit gelap sebelum ada yang sempat membuka helmnya!' },
      { speaker: 'Pak RT Darmawan', text: 'Biarin, jangan dikejar ke gelap! Yang penting semua aman dan barang warga berhasil kembali!' },
      { speaker: 'Raka', text: 'Keesokan sorenya, Warung Bakso Raka buka lagi dengan tenang. Seorang pelanggan bertopi selesai makan, menaruh uang pas dan tip di meja, lalu berkata pelan sambil berjalan pergi...' },
      { speaker: 'Pelanggan Misterius', text: 'Nggak usah ngebut lagi ya.' }
    ],
    nextStage: 'trigger_end_good_A'
  },

  m5a_bad_chase: {
    id: 'm5a_bad_chase',
    nightNumber: 5,
    actTitle: 'MALAM 5A • KEJAR SENDIRIAN',
    flowchartNode: 'end_bad_A',
    targetHour: 22.7,
    musicMood: 'chase',
    noteTitle: 'Kejar Motor Begal ke Utara Jl. Yudistira!',
    noteDesc: 'Lampu jalan mati total! Kejar motor hitam yang melesat ke utara menuju tikungan gelap Jl. Yudistira!',
    waypoint: { x: 0, z: -58, label: 'Tikungan Gelap Utara Jl. Yudistira' },
    triggerRadius: 12,
    requiredMode: 'auto_radius',
    onCompleteEffect: 'stop_begal_chase',
    dialogue: [
      { speaker: 'Raka', text: 'Aku hampir dapat dia—tunggu, jalannya gelap banget tanpa lampu, di depan ada lubang besar!' },
      { speaker: 'Raka', text: 'BRUKK!! Setang motor oleng di aspal gelap... aduh, pergelangan kaki sama bahuku terkilir keras pas jatuh!' },
      { speaker: 'Raka', text: 'Dari kejauhan suara knalpot motor hitam itu melambat sebentar, lalu lenyap begitu saja ke kegelapan. Untung warga ronda cepat datang menolong membawaku pulang...' },
      { speaker: 'Raka', text: 'Keesokan harinya, Warung Bakso Raka terpaksa tutup sementara aku memulihkan cedera. Di sela pintu depan, terselip secarik nota bertuliskan tulisan tangan rapi: "Besok saya datang lagi."' }
    ],
    nextStage: 'trigger_end_bad_A'
  },

  trigger_end_good_A: {
    id: 'trigger_end_good_A',
    nightNumber: 5,
    flowchartNode: 'end_good_A',
    instantEnding: 'end_good_A'
  },

  trigger_end_bad_A: {
    id: 'trigger_end_bad_A',
    nightNumber: 5,
    flowchartNode: 'end_bad_A',
    instantEnding: 'end_bad_A'
  },

  // ===================== JALUR B — MALAM 4B: BUNTUTI BEGAL KE GUDANG RAMPASAN =====================
  m4b_open_warung: {
    id: 'm4b_open_warung',
    nightNumber: 4,
    actTitle: 'MALAM 4B • SELIDIKI SENDIRI',
    flowchartNode: 'node_malam4B',
    targetHour: 16.5,
    musicMood: 'senja',
    noteTitle: 'Buka Warung Bakso (Malam 4B)',
    noteDesc: 'Dekati Gerobak Bakso [E] untuk membuka warung. Raka memilih mencari jejak begal diam-diam tanpa membuat warga panik.',
    waypoint: { x: 7.8, z: 50.8, label: 'Koridor Pintu Kios Bakso Raka' },
    promptLabel: 'Buka Warung (Malam 4B)',
    requiredMode: 'foot',
    incomingChats: [
      {
        sender: 'Pak RT Darmawan',
        time: '16:24',
        text: 'Mas Raka, hati-hati ya malam ini. Kalau sampai melihat tempat persembunyian motor hitam itu, jangan langsung masuk sendirian.'
      }
    ],
    dialogue: [
      { speaker: 'Raka', text: 'Malam keempat. Fokus jualan dulu, dan kalau ada pesanan antar ke area rawan malam ini, aku bakal pasang mata baik-baik.' }
    ],
    onCompleteEffect: 'open_warung_stage1',
    nextStage: 'm4b_serve_customers'
  },

  m4b_serve_customers: {
    id: 'm4b_serve_customers',
    nightNumber: 4,
    actTitle: 'MALAM 4B • LAYANI 6 PELANGGAN',
    flowchartNode: 'node_malam4B',
    targetHour: 18.8,
    musicMood: 'warung',
    noteTitle: 'Layani 6 Pelanggan & Antar ke Area Rawan',
    noteDesc: 'Sajikan 6 pesanan malam ini. Pesanan ke-6 harus diantar ke jalan sepi Indraprasta Utara!',
    isWarungShift: true,
    nextStage: 'm4b_tail_begal'
  },

  m4b_tail_begal: {
    id: 'm4b_tail_begal',
    nightNumber: 4,
    actTitle: 'MALAM 4B • BUNTUTI BEGAL!',
    flowchartNode: 'node_malam4B',
    targetHour: 21.4,
    musicMood: 'tense',
    noteTitle: 'Buntuti Motor Hitam ke Gudang Tua Tepi Kanal!',
    noteDesc: 'Naik Motor [F] dan ikuti motor hitam tanpa plat menuju barat laut sampai Gudang Tua Tepi Kanal, lalu tekan [E] untuk mengintip isinya.',
    waypoint: {
      x: STORY_LANDMARKS.gudang_tua.interactX,
      z: STORY_LANDMARKS.gudang_tua.interactZ,
      label: 'Gudang Tua Tepi Kanal (Jl. Kali Semarang 99)'
    },
    promptLabel: 'Periksa Isi Gudang Tua Tepi Kanal',
    triggerRadius: 7.5,
    requiredMode: 'any',
    onEnterEffect: 'start_m4b_tail_begal',
    onCompleteEffect: 'reveal_warehouse_loot',
    addClue: {
      id: 'clue_m4b_warehouse',
      title: 'Gudang Rampasan Tepi Kanal (Malam 4B)',
      desc: 'Di dalam Gudang Tua Tepi Kanal terparkir motor hitam tanpa plat, tumpukan tas, dan helm rampasan warga—tapi tidak ada tanda identitas pelaku.'
    },
    dialogue: [
      { speaker: 'Raka', text: 'Pelan-pelan... pintu gudangnya sedikit terbuka! Di dalam ada motor hitam tanpa plat itu, plus beberapa tas selempang dan helm yang kayaknya barang rampasan warga!' },
      { speaker: 'Raka', text: 'Tapi nggak ada KTP, foto, atau tanda apa pun soal siapa pemiliknya. Tunggu—ada suara langkah dari lorong samping! Cepat balik ke warung sebelum ketahuan!' }
    ],
    nextStage: 'm4b_close_warung'
  },

  m4b_close_warung: {
    id: 'm4b_close_warung',
    nightNumber: 4,
    actTitle: 'MALAM 4B • TUTUP WARUNG',
    flowchartNode: 'node_malam4B',
    targetHour: 21.9,
    musicMood: 'tense',
    noteTitle: 'Kembali & Tutup Warung Bakso',
    noteDesc: 'Kembali ke Gerobak Warung Bakso No. 17 [E] untuk mengunci warung setelah menemukan gudang rampasan.',
    waypoint: { x: 7.8, z: 50.8, label: 'Tutup Pintu Rolling Door Kios' },
    promptLabel: 'Tutup Warung Bakso',
    requiredMode: 'foot',
    onCompleteEffect: 'close_warung',
    dialogue: [
      { speaker: 'Raka', text: 'Akhirnya sampai warung lagi. Aku udah tahu lokasi gudang rampasannya, tapi feeling-ku nggak enak—kayaknya dia sempat sadar ada yang membuntuti tadi.' },
      { speaker: 'Raka', text: 'Langsung pulang ke Kos Melati 13B dulu.' }
    ],
    nextStage: 'm4b_go_home_kos'
  },

  m4b_go_home_kos: {
    id: 'm4b_go_home_kos',
    nightNumber: 4,
    actTitle: 'MALAM 4B • PULANG KE KOS',
    flowchartNode: 'node_malam4B',
    targetHour: 22.3,
    musicMood: 'tense',
    noteTitle: 'Masuk Kos Melati 13B & Tidur',
    noteDesc: 'Pulang ke Kos Melati No. 13B, turun jalan kaki lalu tekan [E] untuk tidur (Auto-Save) menuju Malam 5B.',
    waypoint: {
      x: STORY_LANDMARKS.kos_nadia.interactX,
      z: STORY_LANDMARKS.kos_nadia.interactZ,
      label: 'Kos Raka (Gg. Melati 13B)'
    },
    promptLabel: 'Masuk Rumah Kos & Tidur',
    requiredMode: 'foot',
    onCompleteEffect: 'sleep_end_night',
    nextNightStage: 'm5b_open_warung',
    dialogue: [
      { speaker: 'Raka', text: 'Pintu kos terkunci. Besok malam kelima—aku harus pintar menentukan langkah sebelum si begal bergerak duluan.' }
    ]
  },

  // ===================== JALUR B — MALAM 5B: NOTA TANTANGAN & PILIHAN 2B =====================
  m5b_open_warung: {
    id: 'm5b_open_warung',
    nightNumber: 5,
    actTitle: 'MALAM 5B • TENANG SEBELUM BADAI',
    flowchartNode: 'node_malam5B',
    targetHour: 16.5,
    musicMood: 'senja',
    noteTitle: 'Buka Warung Bakso (Malam 5B)',
    noteDesc: 'Malam kelima! Dekati Gerobak Bakso [E] untuk membuka warung sambil waspada terhadap reaksi si begal.',
    waypoint: { x: 7.8, z: 50.8, label: 'Koridor Pintu Kios Bakso Raka' },
    promptLabel: 'Buka Warung (Malam 5B)',
    requiredMode: 'foot',
    dialogue: [
      { speaker: 'Raka', text: 'Sore hari kelima. Aku sengaja jualan seperti biasa biar nggak mencurigakan. Ayo buka warung dulu.' }
    ],
    onCompleteEffect: 'open_warung_stage1',
    nextStage: 'm5b_serve_customers'
  },

  m5b_serve_customers: {
    id: 'm5b_serve_customers',
    nightNumber: 5,
    actTitle: 'MALAM 5B • LAYANI 6 PELANGGAN',
    flowchartNode: 'node_malam5B',
    targetHour: 19.3,
    musicMood: 'warung',
    noteTitle: 'Layani 6 Pelanggan Malam Terakhir',
    noteDesc: 'Layani 6 pelanggan malam ini. Pak Harno sempat melihat seseorang meletakkan sesuatu di dekat motormu...',
    isWarungShift: true,
    nextStage: 'm5b_challenge_note'
  },

  m5b_challenge_note: {
    id: 'm5b_challenge_note',
    nightNumber: 5,
    actTitle: 'MALAM 5B • NOTA TANTANGAN BEGAL!',
    flowchartNode: 'node_malam5B',
    targetHour: 22.1,
    musicMood: 'tense',
    noteTitle: 'Baca Nota Tantangan di Dekat Gerobak (Pilihan 2B)',
    noteDesc: 'Semua pelanggan sudah pulang. Cek secarik kertas yang diselipkan si begal di dekat Gerobak/Motor [E]!',
    waypoint: { x: 7.8, z: 50.8, label: 'Nota Tantangan di Pintu Kios' },
    promptLabel: 'Baca Nota Tantangan Begal',
    requiredMode: 'foot',
    onCompleteEffect: 'close_warung',
    addClue: {
      id: 'clue_m5b_note',
      title: 'Nota Tantangan Begal (Malam 5B)',
      desc: 'Tulisan singkat di kertas nota: "Sudah lihat gudang ya? Datang sendiri ke gudang tepi kanal malam ini. Jangan ajak orang lain."'
    },
    dialogue: [
      { speaker: 'Raka', text: 'Ada kertas nota terselip di spion motorku... isinya: "Sudah lihat gudang ya? Datang sendiri ke gudang tepi kanal malam ini. Jangan ajak orang lain."' },
      { speaker: 'Raka', text: 'Dia tahu aku membuntutinya semalam! Dan sekarang dia menungguku bergerak. Tadi Bu Sari bilang Pos Polisi Perbatasan Bonjol sedang penuh petugas jaga malam...' }
    ],
    choice: {
      layerLabel: 'PILIHAN 2B • KLIMAKS JALUR PENYELIDIKAN',
      question: 'Begal meninggalkan tantangan. Apa strategi Raka malam ini?',
      options: [
        {
          label: '🚔 Pancing Begal ke Pos Polisi Perbatasan Bonjol',
          subtext: 'Keluar naik Motor biar dia mengejar, lalu bawa lurus masuk ke halaman Pos Polisi Perbatasan Bonjol!',
          flagKey: 'choice2B',
          flagValue: 'police_lure',
          nextStage: 'm5b_good_lure'
        },
        {
          label: '🏚️ Temui Begal Sendirian di Gudang Kanal',
          subtext: 'Turuti tantangannya dan datangi Gudang Tua Tepi Kanal malam ini seorang diri.',
          flagKey: 'choice2B',
          flagValue: 'meet_warehouse',
          nextStage: 'm5b_bad_warehouse'
        }
      ]
    }
  },

  m5b_good_lure: {
    id: 'm5b_good_lure',
    nightNumber: 5,
    actTitle: 'MALAM 5B • PANCING KE POS POLISI!',
    flowchartNode: 'end_good_B',
    targetHour: 22.5,
    musicMood: 'chase',
    noteTitle: 'Pancing Begal ke Pos Polisi Perbatasan Bonjol!',
    noteDesc: 'Naik Motor [F] dan tancap gas menuju Pos Polisi Perbatasan Bonjol (Simpang Jl. Imam Bonjol Timur)! Begal sudah mengejar di belakangmu!',
    waypoint: {
      x: STORY_LANDMARKS.pos_polisi.interactX,
      z: STORY_LANDMARKS.pos_polisi.interactZ,
      label: 'Pos Polisi Perbatasan Bonjol!'
    },
    triggerRadius: 11.5,
    requiredMode: 'auto_radius',
    onEnterEffect: 'start_m5b_police_lure',
    onCaughtEnding: 'end_bad_B',
    onCompleteEffect: 'stop_begal_chase',
    dialogue: [
      { speaker: 'Raka', text: 'PAK POLISI! MOTOR HITAM DI BELAKANG SAYA ITU BEGAL YANG DICARI WARGA!' },
      { speaker: 'Petugas Polisi', text: 'BERHENTI! MATIKAN MESIN DAN ANGKAT TANGAN!' },
      { speaker: 'Raka', text: 'Sorot lampu patroli langsung menyorot jalan. Motor hitam tanpa plat itu terpojok di ujung pagar, pengendaranya sempat mengangkat tangan seolah menyerah—wajahnya tetap tertutup rapat di balik helm gelap...' },
      { speaker: 'Raka', text: 'Sedetik kemudian dia menjatuhkan motor dan tas barang rampasannya, lalu kabur menghilang ke celah gelap perbatasan! Barang rampasan warga berhasil diamankan semua, tapi siapa orangnya tetap misteri.' },
      { speaker: 'Raka', text: 'Keesokan sorenya di Warung Bakso Raka yang kembali ramai, seorang pelanggan berjaket biasa selesai makan, membayar pas, lalu berucap santai sambil tersenyum tipis sebelum pergi...' },
      { speaker: 'Pelanggan Misterius', text: 'Nggak usah ngebut lagi ya.' }
    ],
    nextStage: 'trigger_end_good_B'
  },

  m5b_bad_warehouse: {
    id: 'm5b_bad_warehouse',
    nightNumber: 5,
    actTitle: 'MALAM 5B • TEMUI DI GUDANG',
    flowchartNode: 'end_bad_B',
    targetHour: 22.5,
    musicMood: 'tense',
    noteTitle: 'Datangi Gudang Tua Tepi Kanal Sendirian',
    noteDesc: 'Menuju Gudang Tua Tepi Kanal di ujung barat laut sesuai isi nota tantangan begal.',
    waypoint: {
      x: STORY_LANDMARKS.gudang_tua.interactX,
      z: STORY_LANDMARKS.gudang_tua.interactZ,
      label: 'Gudang Tua Tepi Kanal (Jl. Kali Semarang 99)'
    },
    triggerRadius: 8.5,
    requiredMode: 'auto_radius',
    onCompleteEffect: 'stop_begal_chase',
    dialogue: [
      { speaker: 'Raka', text: 'Lho... gudangnya kosong?! Motor hitam sama tas-tas rampasan semalam udah nggak ada semua!' },
      { speaker: 'Raka', text: 'BRAKK!! Pintu gudang tiba-tiba didorong dari luar! Aku lari menerobos pintu samping yang sempit tapi malah terpeleset jatuh keras di tangga semen...' },
      { speaker: 'Raka', text: 'Aduh, lutut sama lenganku terkilir dan memar! Suara motor menjauh cepat di luar sana... ini memang jebakan dari awal.' },
      { speaker: 'Raka', text: 'Keesokan harinya Warung Bakso Raka terpaksa tutup sementara aku beristirahat. Di kaca gerobak bakso tertempel secarik nota bertuliskan: "Besok saya datang lagi."' }
    ],
    nextStage: 'trigger_end_bad_B'
  },

  trigger_end_good_B: {
    id: 'trigger_end_good_B',
    nightNumber: 5,
    flowchartNode: 'end_good_B',
    instantEnding: 'end_good_B'
  },

  trigger_end_bad_B: {
    id: 'trigger_end_bad_B',
    nightNumber: 5,
    flowchartNode: 'end_bad_B',
    instantEnding: 'end_bad_B'
  }
};

export const ENDINGS_DATA = {
  end_good_A: {
    id: 'end_good_A',
    badge: 'GOOD ENDING • JALUR A (KEPUNGAN WARGA)',
    color: '#22c55e',
    title: 'KEPUNGAN WARGA YUDISTIRA',
    summary:
      'Begal terpojok di persimpangan gelap oleh Raka dan warga ronda, lalu kabur ke lorong sempit meninggalkan barang rampasan warga tanpa pernah terungkap wajahnya.',
    cliffhangerTitle: 'KEESOKAN SORENYA DI WARUNG BAKSO...',
    cliffhangerText:
      'Warung Bakso Raka kembali ramai. Seorang pelanggan bertopi selesai makan, menaruh uang pas dan tip di meja, lalu berkata santai sebelum melangkah pergi:\n\n"Nggak usah ngebut lagi ya."'
  },
  end_bad_A: {
    id: 'end_bad_A',
    badge: 'BAD ENDING • JALUR A (KEJAR SENDIRIAN)',
    color: '#ef4444',
    title: 'MENGEJAR DI KEGELAPAN',
    summary:
      'Mengejar sendirian saat listrik padam membuat motor Raka tergelincir di tikungan gelap. Raka terjatuh hingga terkilir dan memar (tanpa luka parah), sementara sosok begal menghilang.',
    cliffhangerTitle: 'KEESOKAN HARINYA — WARUNG TUTUP',
    cliffhangerText:
      'Warung Bakso Raka terpaksa tutup sementara Raka memulihkan diri. Di sela pintu depan terselip secarik nota bertuliskan:\n\n"Besok saya datang lagi."'
  },
  end_good_B: {
    id: 'end_good_B',
    badge: 'GOOD ENDING • JALUR B (POS POLISI)',
    color: '#22c55e',
    title: 'JEBAKAN POS POLISI BONJOL',
    summary:
      'Raka memancing kejaran begal tepat ke depan Pos Polisi Perbatasan Bonjol. Sosok itu terpojok lalu kabur ke jalur gelap meninggalkan motor dan barang rampasan tanpa terungkap identitasnya.',
    cliffhangerTitle: 'KEESOKAN SORENYA DI WARUNG BAKSO...',
    cliffhangerText:
      'Seorang pelanggan berjaket biasa tersenyum tipis usai membayar baksonya, lalu berbisik santai:\n\n"Nggak usah ngebut lagi ya."'
  },
  end_bad_B: {
    id: 'end_bad_B',
    badge: 'BAD ENDING • JALUR B (GUDANG KANAL)',
    color: '#dc2626',
    title: 'JEBAKAN GUDANG KANAL',
    summary:
      'Menemui tantangan sendirian di gudang ternyata jebakan. Raka terdorong jatuh hingga terkilir saat berusaha keluar dari pintu samping sementara isi gudang sudah lenyap.',
    cliffhangerTitle: 'KEESOKAN HARINYA — WARUNG TUTUP',
    cliffhangerText:
      'Warung Bakso Raka tutup. Di atas kaca gerobak bakso tertempel secarik nota bertuliskan:\n\n"Besok saya datang lagi."'
  }
};
