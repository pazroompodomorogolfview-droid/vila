// Default website content. The admin panel edits a copy of this object,
// stored in Redis (production) or .data/content.json (local).
//
// Photos from images.unsplash.com are ILLUSTRATIONS: the site labels them
// "Foto ilustrasi" automatically. Photos uploaded in the admin panel are real
// villa photos and are shown without that label.
const U = (id) => `https://images.unsplash.com/photo-${id}`;

/** Bump when the content shape changes; stored content with another version is ignored. */
export const CONTENT_VERSION = 2;

const PHOTO = {
  misty: U('1470071459604-3b5ec3a7fe05'), // misty green mountains
  fogPine: U('1448375240586-882707db888b'), // pine forest in fog
  pine: U('1441974231531-c6227db76b6e'), // pine forest path
  cabinPine: U('1449158743715-0a90ebb6d2d8'), // wooden cabin among pines
  cabinPine2: U('1587061949409-02df41d5e562'), // wooden house in a pine forest
  cabinDusk: U('1542718610-a1d656d1884c'), // cabin at dusk with pines
  cabinHammock: U('1499696010180-025ef6e1a8f9'), // cabin with hammock in the woods
  villaPool: U('1566073771259-6a8506099945'), // wooden villa with pool
  poolMountain: U('1520250497591-112f2f40a3f4'), // pool with mountains behind
  hills: U('1501854140801-50d01698950b'), // green rolling hills
  forestPeak: U('1511497584788-876760111969'), // pine forest and mountain
};

/** Villa feature keys → label shown as a badge. Order here = badge order. */
export const VILLA_FEATURES = {
  pool: 'Kolam renang',
  karaoke: 'Karaoke',
  bbq: 'Alat BBQ',
  heater: 'Air panas',
  hall: 'Aula',
  view: 'View gunung',
  kitchen: 'Dapur lengkap',
  wifi: 'Wi-Fi',
  parking: 'Parkir mobil',
};

// null = not known yet → the site shows "Detail kamar & kapasitas via admin".
// gallery: extra photos [{ src, alt }] · videos: [{ url, title }] (YouTube, video file, Instagram/TikTok link)
// details: longer text for the villa page · mapsUrl: Google Maps link of the villa
// Built-in background clips (Mixkit free licence, illustrations — not our villas).
// sm = light 360p version for small frames; poster = first frame shown before playing.
const clip = (name, label) => ({ src: `/assets/video/${name}.mp4`, sm: `/assets/video/${name}-sm.mp4`, poster: `/assets/video/${name}.jpg`, label });
export const VIDEOS = {
  hero: clip('villa-kolam', 'Villa dengan kolam renang, taman hijau, dan langit biru'),
  about: clip('bukit-hijau', 'Perbukitan hijau dan hutan pinus di bawah langit biru'),
  facilities: clip('kolam-palem', 'Kolam renang dengan pohon palem dan langit biru'),
  cta: clip('teh-awan', 'Awan bergerak di atas kebun teh dan perbukitan hijau'),
  villas: clip('pagi-berkabut', 'Kabut pagi di perbukitan saat matahari terbit'),
  location: clip('hutan-langit', 'Hutan hijau di bawah langit biru berawan'),
  how: clip('kebun-teh', 'Kebun teh hijau dilihat dari udara'),
  booking: clip('kolam-daun', 'Kolam renang biru dengan daun palem'),
  faq: clip('sawah-gunung', 'Sawah hijau dengan latar pegunungan'),
  villaPage: clip('rumah-bukit', 'Rumah di lereng bukit yang dikelilingi hutan hijau'),
};
/** Sections that get a video banner, in page order (key, admin label). */
export const SECTION_VIDEOS = [
  ['villas', 'Daftar villa (judul bagian)'],
  ['location', 'Area & wisata (judul bagian)'],
  ['how', 'Cara pesan (judul bagian)'],
  ['booking', 'Pesan villa (di samping formulir)'],
  ['faq', 'Tanya jawab (judul bagian)'],
  ['villaPage', 'Halaman detail villa (judul atas, bila villa belum punya video sendiri)'],
];
/** The built-in clip a URL belongs to, or null for the owner's own videos. */
export const builtInVideo = (src) => Object.values(VIDEOS).find((v) => v.src === src) || null;
export const HERO_VIDEO = VIDEOS.hero.src;
export const HERO_VIDEO_POSTER = VIDEOS.hero.poster;
const OLD_HERO_VIDEOS = ['/assets/video/puncak-kabut.mp4'];

export const VILLA_BLANK = {
  id: '', name: '', area: '', bedrooms: null, bathrooms: null, capacity: null, price: null, features: [], description: '', image: '', imageAlt: '',
  gallery: [], videos: [], details: '', mapsUrl: '',
};
const villa = (id, name, area, image, extra = {}) => ({ ...structuredClone(VILLA_BLANK), id, name, area, image, ...extra });

export const DEFAULT_CONTENT = {
  version: CONTENT_VERSION,
  settings: {
    siteName: 'villapuncak_paz',
    siteUrl: '', // empty = use the domain the site is served from
    whatsapp: '6285129427471',
    instagram: '',
    email: '',
    address: 'Cisarua, Bogor, Jawa Barat',
    mapsQuery: 'Cisarua, Bogor, Jawa Barat',
    checkin: '14:00',
    checkout: '12:00',
    // Down payment: percentage of (price per night × nights), paid by scanning this QRIS image.
    dpPercent: 50,
    qris: '/assets/img/qris.jpg',
    seoTitle: 'villapuncak_paz · Sewa Villa di Puncak Bogor',
    seoDescription: 'Sewa villa di Puncak Bogor untuk rombongan & keluarga di Cisarua, Tugu, dan Megamendung. Kolam renang, karaoke, BBQ, view gunung. Survey dulu atau DP 50% via QRIS.',
  },
  hero: {
    eyebrow: 'Sewa villa · Cisarua · Tugu Selatan · Megamendung',
    title: 'Temukan ketenangan pagi di lereng Puncak bersama keluarga',
    lead: 'Villa untuk rombongan dan keluarga di Cisarua dan Tugu Selatan, dengan udara sejuk dan pemandangan gunung. Pilih villa dan tanggal, lalu survey dulu atau langsung DP lewat QRIS untuk mengunci tanggal.',
    image: PHOTO.misty,
    imageAlt: 'Perbukitan hijau berkabut di pegunungan',
    // Moving background (muted, looping). Empty = photo only. Stock clip: Mixkit free license.
    video: VIDEOS.hero.src,
  },
  about: {
    title: 'Kami bantu pilihkan villa yang pas',
    text: 'villapuncak_paz membantu Anda memilih villa di kawasan Puncak sesuai jumlah tamu, kebutuhan, dan tanggal menginap. Ceritakan rencana Anda, mulai dari liburan keluarga, arisan, reuni, sampai acara kantor, lalu admin mencarikan villa yang cocok.',
    sister: 'Kami juga mengelola PAZROOM, apartemen harian di Podomoro Golf View, Cimanggis.',
    image: PHOTO.hills,
    imageAlt: 'Perbukitan hijau di kawasan pegunungan',
    video: VIDEOS.about.src,
    points: [
      { text: 'Pilihan villa untuk keluarga dan rombongan besar' },
      { text: 'Rekomendasi villa sesuai jumlah tamu dan kebutuhan acara' },
      { text: 'Boleh survey villa dulu sebelum membayar' },
      { text: 'DP 50% lewat QRIS untuk mengunci tanggal, pelunasan sebelum check-in' },
    ],
  },
  villas: [
    villa('nadira', 'Villa Nadira', 'Jl. Raya Puncak Km 84, Cisarua', PHOTO.poolMountain, { features: ['pool', 'view'] }),
    villa('phinus-1', 'Villa Phinus 1', 'Puncak, Bogor', PHOTO.cabinPine),
    villa('phinus-2', 'Villa Phinus 2', 'Puncak, Bogor', PHOTO.cabinPine2),
    villa('zio-2', 'Villa Zio 2', 'Cisarua, Bogor', PHOTO.villaPool, { bedrooms: 5, capacity: 50, features: ['pool', 'hall'], description: 'Kolam renang pribadi dan aula untuk acara rombongan.' }),
    villa('bernihouse', 'Villa Bernihouse', 'Puncak, Bogor', PHOTO.cabinHammock),
    villa('luxury', 'Villa Luxury', 'Puncak, Bogor', PHOTO.cabinDusk),
    villa('phinisi', 'Villa Phinisi', 'Puncak, Bogor', PHOTO.forestPeak),
    villa('d-jayat', 'Villa D Jayat', 'Puncak, Bogor', PHOTO.fogPine),
    villa('dinar-1', 'Villa Dinar 1', 'Cisarua, Bogor', PHOTO.pine),
    villa('dinar-2', 'Villa Dinar 2', 'Jl. Ciburial Km 85, Tugu, Cisarua', PHOTO.hills, { bedrooms: 3, bathrooms: 3, capacity: 20, features: ['pool', 'karaoke', 'bbq', 'heater'] }),
  ],
  villasNote: 'Harga berbeda tiap villa dan tanggal. Kirim pilihan villa dan tanggal Anda, admin membalas dengan harga dan ketersediaan.',
  facilities: [
    { icon: 'pool', title: 'Kolam renang', text: 'Untuk berenang santai bersama keluarga' },
    { icon: 'mic', title: 'Karaoke', text: 'Hiburan untuk malam bersama rombongan' },
    { icon: 'bbq', title: 'Alat BBQ & gazebo', text: 'Bakar-bakar di udara sejuk Puncak' },
    { icon: 'heater', title: 'Air panas', text: 'Mandi nyaman di pagi yang dingin' },
    { icon: 'kitchen', title: 'Dapur lengkap', text: 'Masak sendiri untuk keluarga' },
    { icon: 'wifi', title: 'Wi-Fi & TV', text: 'Tetap terhubung selama menginap' },
    { icon: 'parking', title: 'Parkir mobil', text: 'Untuk kendaraan rombongan' },
    { icon: 'mountain', title: 'View gunung', text: 'Pemandangan pegunungan dan kabut pagi' },
  ],
  facilitiesNote: 'Fasilitas berbeda di tiap villa. Admin mengonfirmasi fasilitas villa pilihan Anda sebelum DP.',
  facilitiesVideo: VIDEOS.facilities.src,
  attractions: [
    { name: 'Taman Safari Indonesia', text: 'Wisata satwa favorit keluarga di Cisarua.' },
    { name: 'Curug Cilember', text: 'Air terjun bertingkat di tengah hutan pinus.' },
    { name: 'Kebun Teh Gunung Mas', text: 'Hamparan kebun teh untuk jalan pagi dan berfoto.' },
    { name: 'Kuliner Jalan Raya Puncak', text: 'Jagung bakar, sate, dan aneka jajanan di sepanjang jalan.' },
  ],
  travelNote: 'Waktu tempuh ke villa tergantung lalu lintas, aturan ganjil-genap, dan sistem satu arah di jalur Puncak. Cek aturan terbaru sebelum berangkat.',
  policy: {
    payment: [
      { text: 'DP 50% lewat QRIS di website. Tanggal langsung dikunci setelah bukti transfer diunggah, lalu admin memeriksa dan mengonfirmasi.' },
      { text: 'Survey villa dulu boleh tanpa bayar, tetapi tanggal belum dikunci sampai DP dibayar.' },
      { text: 'Pelunasan sebelum check-in.' },
      { text: 'Deposit keamanan berlaku di villa tertentu. Admin menginformasikannya sebelum DP.' },
    ],
    cancel: [
      { text: 'Batal 3 hari atau lebih sebelum check-in: DP kembali penuh, atau bisa reschedule.' },
      { text: 'Batal kurang dari 3 hari sebelum check-in: DP hangus, tetapi tanggal masih bisa dipindah.' },
    ],
  },
  sectionVideos: Object.fromEntries(['villas', 'location', 'how', 'booking', 'faq', 'villaPage'].map((k) => [k, VIDEOS[k].src])),
  faq: [
    { q: 'Berapa harga sewa villa?', a: 'Harga tergantung villa, tanggal, dan jumlah tamu, dan bisa berbeda di akhir pekan atau libur panjang. Kirim pilihan villa dan tanggal lewat formulir, lalu admin membalas dengan harga dan ketersediaan.' },
    { q: 'Bagaimana cara bayarnya?', a: 'Pilih villa dan tanggal di formulir, pilih "Langsung DP", lalu scan QRIS dan bayar DP 50%. Unggah bukti transfernya dan tekan Konfirmasi booking: tanggal langsung dikunci untuk Anda, dan admin memeriksa pembayarannya. Sisanya dilunasi sebelum check-in.' },
    { q: 'Boleh survey villa dulu sebelum bayar?', a: 'Boleh. Pilih "Survey dulu" di formulir dan atur jadwal survey dengan admin lewat WhatsApp, tanpa bayar. Tetapi tanggal belum dikunci: kalau ada tamu lain yang DP lebih dulu, tanggal itu menjadi miliknya.' },
    { q: 'Jam berapa check-in dan check-out?', a: 'Check-in mulai pukul 14.00 dan check-out paling lambat pukul 12.00.' },
    { q: 'Bisa untuk rombongan besar atau acara kantor?', a: 'Bisa. Beberapa villa menampung rombongan besar, misalnya Villa Zio 2 hingga 50 orang dengan aula. Tulis jumlah tamu dan kebutuhan acara di kolom catatan agar admin bisa merekomendasikan villa yang pas.' },
    { q: 'Bagaimana jika saya membatalkan pesanan?', a: 'Batal 3 hari atau lebih sebelum check-in: DP kembali penuh atau bisa reschedule. Batal kurang dari 3 hari sebelum check-in: DP hangus, tetapi tanggal masih bisa dipindah.' },
    { q: 'Bagaimana dengan macet dan ganjil-genap ke Puncak?', a: 'Jalur Puncak sering padat di akhir pekan dan libur panjang, dan pada waktu tertentu berlaku ganjil-genap serta sistem satu arah. Cek aturan terbaru sebelum berangkat dan sediakan waktu lebih untuk perjalanan.' },
  ],
  cta: {
    title: 'Rencanakan liburan ke Puncak sekarang',
    text: 'Akhir pekan dan libur panjang cepat penuh. Kirim tanggal Anda, admin bantu cek villa yang masih kosong.',
    image: PHOTO.fogPine,
    video: VIDEOS.cta.src,
  },
};

/** Merge stored content over defaults so newly added fields always exist. */
export function withDefaults(stored) {
  // Content saved before the redesign (other version) is ignored, so old texts cannot come back.
  if (!stored || typeof stored !== 'object' || stored.version !== CONTENT_VERSION) return structuredClone(DEFAULT_CONTENT);
  const out = structuredClone(DEFAULT_CONTENT);
  for (const [k, v] of Object.entries(stored)) {
    if (!(k in out)) continue;
    if (Array.isArray(out[k])) { if (Array.isArray(v)) out[k] = v; }
    else if (out[k] && typeof out[k] === 'object') { if (v && typeof v === 'object') out[k] = { ...out[k], ...v }; }
    else if (typeof v === typeof out[k]) out[k] = v;
  }
  // A previous built-in clip that was saved in the admin now points to the current one.
  if (OLD_HERO_VIDEOS.includes(out.hero.video)) out.hero.video = HERO_VIDEO;
  // Villas saved before a field existed get that field's empty value.
  out.villas = out.villas.map((v) => ({ ...structuredClone(VILLA_BLANK), ...v }));
  return out;
}
