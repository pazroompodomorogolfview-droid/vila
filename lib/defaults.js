// Default website content. The admin panel edits a copy of this object,
// stored in Redis (production) or .data/content.json (local).
const U = (id) => `https://images.unsplash.com/photo-${id}`;

export const DEFAULT_CONTENT = {
  settings: {
    siteName: 'Villa Pazroom Podomoro Golf View',
    siteUrl: '', // empty = use the domain the site is served from
    whatsapp: '6285129427471',
    instagram: '',
    email: '',
    address: 'Apartemen Podomoro Golf View, Gunung Putri, Kabupaten Bogor, Jawa Barat',
    mapsQuery: 'Podomoro Golf View',
    checkin: '14:00',
    checkout: '12:00',
    seoTitle: 'Villa Pazroom Podomoro Golf View – Sewa Harian Cibubur',
    seoDescription: 'Menginap nyaman dengan pemandangan golf, kolam renang & Wi-Fi cepat, 5 menit dari Tol Jagorawi. Pesan langsung via WhatsApp, harga terbaik.',
  },
  hero: {
    eyebrow: 'Staycation premium · Cimanggis – Bogor',
    title: 'Tenang, Mewah, dengan',
    titleAccent: 'Pemandangan Golf',
    lead: 'Villa Pazroom di Podomoro Golf View — hunian nyaman berperabot lengkap, udara sejuk, dan akses tol hanya beberapa menit. Cocok untuk keluarga, bisnis, maupun liburan akhir pekan.',
    image: U('1613490493576-7fde63acd811'),
    imageAlt: 'Villa Pazroom dengan kolam renang dan pemandangan hijau',
  },
  stats: [
    { value: '4.9', unit: '/5', label: 'Kepuasan tamu' },
    { value: '5', unit: ' mnt', label: 'Ke akses Tol Jagorawi' },
    { value: '24', unit: ' jam', label: 'Self check-in & bantuan' },
    { value: '100', unit: '%', label: 'Dibersihkan profesional' },
  ],
  about: {
    title: 'Rumah kedua Anda di Podomoro Golf View',
    text: 'Villa Pazroom menghadirkan pengalaman menginap yang hangat dan berkelas di kawasan Podomoro Golf View. Setiap unit ditata dengan interior modern, perlengkapan lengkap, dan sentuhan personal — sehingga Anda bisa beristirahat dengan tenang sejak pertama kali membuka pintu.',
    image: U('1600210492486-724fe5c67fb0'),
    badgeTitle: 'Golf View',
    badgeText: 'Pemandangan hijau dari jendela',
    points: [
      { text: 'Interior modern, kasur premium & linen hotel' },
      { text: 'Pemandangan lapangan golf & city light' },
      { text: 'Self check-in fleksibel dan host yang responsif' },
      { text: 'Lokasi strategis: Cibubur, Depok, Bogor & Jakarta' },
    ],
  },
  rooms: [
    { id: 'studio', name: 'Studio Golf View', tag: 'Favorit pasangan', featured: false, maxGuests: 2, bed: 'Queen bed', size: '24 m²', description: 'Studio hangat dengan jendela menghadap lapangan golf, pantry mini, dan smart TV.', weekday: 450000, weekend: 550000, image: U('1631049307264-da0ec9d70304') },
    { id: '2br', name: 'Suite 2 Kamar Tidur', tag: 'Paling populer', featured: true, maxGuests: 4, bed: '1 Queen + 2 Single', size: '36 m²', description: 'Ideal untuk keluarga kecil: ruang keluarga, dapur lengkap, dan balkon dengan view golf.', weekday: 750000, weekend: 900000, image: U('1600607687939-ce8a6c25118c') },
    { id: 'villa', name: 'Family Villa', tag: 'Rombongan', featured: false, maxGuests: 8, bed: '3 kamar tidur', size: '90 m²', description: 'Ruang luas untuk keluarga besar atau gathering, lengkap dengan area BBQ dan akses kolam.', weekday: 1250000, weekend: 1500000, image: U('1600596542815-ffad4c1539a9') },
  ],
  roomsNote: 'Semua tarif sudah termasuk Wi-Fi, air mineral, toiletries, dan parkir. Diskon khusus untuk menginap mingguan & bulanan — tanyakan via WhatsApp.',
  facilities: [
    { icon: 'pool', title: 'Kolam Renang', text: 'Infinity pool dengan pemandangan golf' },
    { icon: 'wifi', title: 'Wi-Fi Cepat', text: 'Internet fiber hingga 50 Mbps' },
    { icon: 'tv', title: 'Smart TV', text: 'Netflix & YouTube siap pakai' },
    { icon: 'ac', title: 'AC Setiap Ruang', text: 'Sejuk dan nyaman sepanjang hari' },
    { icon: 'kitchen', title: 'Dapur Lengkap', text: 'Kulkas, kompor, microwave, alat makan' },
    { icon: 'parking', title: 'Parkir Gratis', text: 'Area parkir aman 24 jam' },
    { icon: 'security', title: 'Keamanan 24 Jam', text: 'CCTV, akses kartu & security' },
    { icon: 'heater', title: 'Air Panas', text: 'Water heater & toiletries premium' },
  ],
  gallery: [
    { src: U('1566073771259-6a8506099945'), alt: 'Kolam renang dikelilingi pepohonan', category: 'fasilitas', size: 'wide' },
    { src: U('1505693416388-ac5ce068fe85'), alt: 'Kamar tidur dengan linen putih', category: 'kamar', size: 'normal' },
    { src: U('1600566753190-17f0baa2a6c3'), alt: 'Dapur modern dengan meja makan', category: 'interior', size: 'tall' },
    { src: U('1540518614846-7eded433c457'), alt: 'Kamar tidur utama yang hangat', category: 'kamar', size: 'normal' },
    { src: U('1560448204-e02f11c3d0e2'), alt: 'Ruang tamu dengan sofa dan dekorasi', category: 'interior', size: 'normal' },
    { src: U('1587174486073-ae5e5cff23aa'), alt: 'Pemandangan lapangan golf yang hijau', category: 'fasilitas', size: 'wide' },
    { src: U('1582719478250-c89cae4dc85b'), alt: 'Kamar bergaya hotel dengan pencahayaan lembut', category: 'kamar', size: 'normal' },
    { src: U('1584132967334-10e028bd69f7'), alt: 'Kamar mandi bersih dengan perlengkapan lengkap', category: 'interior', size: 'normal' },
    { src: U('1571896349842-33c89424de2d'), alt: 'Area santai di tepi kolam', category: 'fasilitas', size: 'normal' },
  ],
  distances: [
    { place: 'Akses Tol Jagorawi', time: '± 5 menit' },
    { place: 'Stasiun LRT Jabodebek', time: '± 10 menit' },
    { place: 'Cibubur Junction / Mall', time: '± 15 menit' },
    { place: 'Taman Wisata Matahari / Puncak', time: '± 60 menit' },
    { place: 'Jakarta (Cawang)', time: '± 30 menit' },
  ],
  faq: [
    { q: 'Jam berapa check-in dan check-out?', a: 'Check-in mulai pukul 14:00 dan check-out paling lambat pukul 12:00. Early check-in atau late check-out bisa diatur sesuai ketersediaan.' },
    { q: 'Bagaimana cara pembayaran?', a: 'Setelah ketersediaan dikonfirmasi via WhatsApp, Anda cukup membayar DP 50% melalui transfer bank atau QRIS. Pelunasan dilakukan sebelum check-in.' },
    { q: 'Apakah ada deposit?', a: 'Ya, deposit keamanan yang dapat dikembalikan penuh setelah check-out jika tidak ada kerusakan.' },
    { q: 'Bagaimana kebijakan pembatalan?', a: 'Pembatalan hingga 3 hari sebelum check-in mendapatkan refund DP penuh atau bisa reschedule. Pembatalan kurang dari 3 hari, DP tidak dapat dikembalikan namun dapat dialihkan ke tanggal lain.' },
    { q: 'Apakah boleh membawa hewan peliharaan atau merokok?', a: 'Demi kenyamanan bersama, unit kami bebas asap rokok dan tidak menerima hewan peliharaan.' },
    { q: 'Apakah tersedia parkir?', a: 'Ya, parkir tersedia gratis di area basement dengan pengamanan 24 jam.' },
  ],
  cta: {
    title: 'Siap untuk staycation yang berkesan?',
    text: 'Tanggal favorit cepat penuh, terutama akhir pekan & libur panjang.',
    image: U('1587174486073-ae5e5cff23aa'),
  },
};

/** Merge stored content over defaults so newly added fields always exist. */
export function withDefaults(stored) {
  if (!stored || typeof stored !== 'object') return structuredClone(DEFAULT_CONTENT);
  const out = structuredClone(DEFAULT_CONTENT);
  for (const [k, v] of Object.entries(stored)) {
    if (!(k in out)) continue;
    if (Array.isArray(out[k])) { if (Array.isArray(v)) out[k] = v; }
    else if (out[k] && typeof out[k] === 'object') { if (v && typeof v === 'object') out[k] = { ...out[k], ...v }; }
    else if (typeof v === typeof out[k]) out[k] = v;
  }
  return out;
}
