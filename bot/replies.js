// What the bot answers. Pure functions (no WhatsApp, no database), so they can be tested:
// `npm test` in this folder.
import { withDefaults } from '../lib/defaults.js';
import { isBlocking, findClash, bookedRanges, todayWIB } from '../lib/availability.js';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
const DAYS = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];
const MONTH_WORDS = {
  jan: 1, januari: 1, january: 1, feb: 2, februari: 2, february: 2, mar: 3, maret: 3, march: 3,
  apr: 4, april: 4, mei: 5, may: 5, jun: 6, juni: 6, june: 6, jul: 7, juli: 7, july: 7,
  agu: 8, agt: 8, ags: 8, agus: 8, agustus: 8, aug: 8, august: 8, sep: 9, sept: 9, september: 9,
  okt: 10, oktober: 10, oct: 10, october: 10, nov: 11, nopember: 11, november: 11,
  des: 12, desember: 12, dec: 12, december: 12,
};
const MONTH_RE = `(${Object.keys(MONTH_WORDS).sort((a, b) => b.length - a.length).join('|')})\\b`;
const SEP = '\\s*(?:-|–|—|s\\.?\\/d\\.?|sd|sampai|hingga|to|ke)\\s*';

const pad = (n) => String(n).padStart(2, '0');
const iso = (y, m, d) => `${y}-${pad(m)}-${pad(d)}`;
const toDate = (s) => new Date(`${s}T00:00:00Z`);
const addDays = (s, n) => new Date(toDate(s).getTime() + n * 864e5).toISOString().slice(0, 10);
const validDay = (y, m, d) => m >= 1 && m <= 12 && d >= 1 && toDate(iso(y, m, d)).getUTCDate() === d && toDate(iso(y, m, d)).getUTCMonth() === m - 1;
export const fmtDay = (s) => { const d = toDate(s); return `${DAYS[d.getUTCDay()]}, ${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`; };
const fmtShort = (s) => { const d = toDate(s); return `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]}`; };
const fmtTime = (isoTime) => new Date(isoTime).toLocaleString('id-ID', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Jakarta' });
const rupiah = (n) => `Rp${Math.round(Number(n)).toLocaleString('id-ID')}`;
export const bookingCode = (b) => b.id.slice(0, 8).toUpperCase();
const norm = (s) => ` ${String(s).toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, ' ').trim()} `;

/* ---------------- dates ---------------- */

/** Dates written in a message, in order, as YYYY-MM-DD ("20-22 Des", "30 des - 2 jan", "20/12/2026", "besok"). */
export function findDates(text, today = todayWIB()) {
  let t = ` ${String(text).toLowerCase()} `;
  const found = []; // [position, y|null, m, d]
  const take = (re, fn) => { t = t.replace(re, (...a) => { const pos = a[a.length - 2]; fn(pos, a); return ' '.repeat(a[0].length); }); };
  const y4 = (y) => (y ? (y.length === 2 ? 2000 + Number(y) : Number(y)) : null);

  take(/\b(\d{4})-(\d{2})-(\d{2})\b/g, (p, a) => found.push([p, Number(a[1]), Number(a[2]), Number(a[3])]));
  // "20-22 des 2026", "20 sampai 22 desember"
  take(new RegExp(`\\b(\\d{1,2})${SEP}(\\d{1,2})\\s*${MONTH_RE}(?:\\s*(\\d{4}))?`, 'g'), (p, a) => {
    const m = MONTH_WORDS[a[3]], y = y4(a[4]);
    found.push([p, y, m, Number(a[1])], [p + 1, y, m, Number(a[2])]);
  });
  // "21 des 2026", "sen, 21 des"
  take(new RegExp(`\\b(\\d{1,2})\\s*${MONTH_RE}(?:\\s*(\\d{4}))?`, 'g'), (p, a) => found.push([p, y4(a[3]), MONTH_WORDS[a[2]], Number(a[1])]));
  // "20/12/2026", "20-12-26", "20/12" ("." only with a year, so "1.5 juta" or "14.00" are not dates)
  take(/\b(\d{1,2})[/-](\d{1,2})(?:[/-](\d{4}|\d{2}))?\b/g, (p, a) => found.push([p, y4(a[3]), Number(a[2]), Number(a[1])]));
  take(/\b(\d{1,2})\.(\d{1,2})\.(\d{4})\b/g, (p, a) => found.push([p, Number(a[3]), Number(a[2]), Number(a[1])]));
  for (const [word, n] of [['hari ini', 0], ['malam ini', 0], ['besok', 1], ['lusa', 2]]) {
    const i = t.indexOf(` ${word} `);
    if (i >= 0) { const d = addDays(today, n); found.push([i, ...d.split('-').map(Number)]); }
  }

  found.sort((a, b) => a[0] - b[0]);
  const out = [];
  const [ty] = today.split('-').map(Number);
  for (const [, y, m, d] of found) {
    let year = y;
    if (!year) {
      year = ty;
      if (!validDay(year, m, d) || iso(year, m, d) < today) year++;
      // "30 des - 2 jan": the second date belongs to the next year.
      const prev = out[out.length - 1];
      if (prev && validDay(year, m, d) && iso(year, m, d) <= prev) year = Number(prev.slice(0, 4)) + 1;
    }
    if (validDay(year, m, d)) out.push(iso(year, m, d));
  }
  return out;
}

/** Check-in/check-out from a message: two dates, or one date + "3 malam" (default 1 night). */
export function findStay(text, today = todayWIB()) {
  const dates = findDates(text, today);
  if (!dates.length) return null;
  let [checkin, checkout] = dates;
  if (!checkout || checkout <= checkin) {
    const nights = Number((String(text).match(/(\d{1,2})\s*(?:malam|mlm|night)/i) || [])[1]) || 1;
    checkout = addDays(checkin, Math.min(nights, 30));
  }
  const nights = Math.round((toDate(checkout) - toDate(checkin)) / 864e5);
  return { checkin, checkout, nights };
}

/* ---------------- villas ---------------- */

/** Villas named in a message ("dinar 2", "zio2", "villa nadira"; "phinus" alone = every Phinus). */
export function findVillas(text, villas) {
  const msg = norm(text);
  const flat = msg.replace(/ (\d)/g, '$1');
  const exact = villas.filter((v) => {
    const name = norm(v.name.replace(/^villa\s+/i, '')).trim();
    return name && (msg.includes(` ${name} `) || flat.includes(` ${name.replace(/ /g, '')} `) || msg.includes(` ${norm(v.id).trim()} `));
  });
  if (exact.length) return exact;
  return villas.filter((v) => {
    const first = norm(v.name.replace(/^villa\s+/i, '')).trim().split(' ')[0];
    return first.length >= 4 && msg.includes(` ${first} `);
  });
}

/** Removes villa names from a message, so "Dinar 2 20-22 Des" is not read as the date "2 20". */
function withoutVillaNames(text, villas) {
  let t = String(text);
  for (const v of villas) {
    for (const n of [v.name, v.name.replace(/^villa\s+/i, '')]) {
      t = t.replace(new RegExp(n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\s+/g, '\\s*'), 'gi'), ' ');
    }
  }
  return t;
}

/* ---------------- replies ---------------- */

const site = (s) => (s.siteUrl || process.env.SITE_URL || '').replace(/\/$/, '');

export function menuText(s) {
  return [
    `Halo kak, makasih udah chat *${s.siteName}* 🙏`,
    'Lagi cari villa buat tanggal berapa dan berapa orang? Biar aku bantu cekin.',
    '',
    'Bisa juga langsung ketik:',
    '• *cek* + villa + tanggal, contoh: _cek Dinar 2 20-22 Des_',
    '• *kosong* + tanggal, contoh: _yang kosong 24-25 Des_',
    '• *kode booking* Anda, contoh: _A1B2C3D4_',
    '• *daftar villa*',
    '• *info*: jam check-in, DP, survey, lokasi',
    '• *qris*: cara bayar DP',
    '• *admin*: bicara langsung dengan admin',
  ].join('\n');
}

export function infoText(s) {
  const url = site(s);
  return [
    `ℹ️ *Info ${s.siteName}*`,
    `• Check-in mulai jam ${s.checkin}, check-out paling lambat jam ${s.checkout}`,
    '• Boleh survey villa dulu sebelum membayar',
    `• DP ${s.dpPercent || 50}% dari total sewa lewat QRIS untuk mengunci tanggal, sisanya dilunasi sebelum check-in`,
    '• Harga berbeda tiap villa dan tanggal, admin mengonfirmasi harga di chat ini',
    `• Area: ${s.address}`,
    url && `• Daftar villa & kalender: ${url}`,
  ].filter(Boolean).join('\n');
}

export function qrisCaption(s) {
  const url = site(s);
  return [
    `💳 *Pembayaran DP ${s.siteName}*`,
    `Scan QRIS ini untuk membayar DP ${s.dpPercent || 50}% dari total sewa.`,
    'Nominal DP sesuai villa dan tanggal: tanyakan ke admin di chat ini dulu bila belum tahu.',
    url ? `Setelah transfer, unggah bukti di ${url}/#pesan (tanggal langsung dikunci), atau kirim fotonya di sini.` : 'Setelah transfer, kirim foto bukti transfernya di sini.',
  ].join('\n');
}

export function villaListText(content) {
  const url = site(content.settings);
  const lines = content.villas.map((v) => {
    const facts = [v.area, v.capacity && `maks. ${v.capacity} orang`, v.bedrooms && `${v.bedrooms} kamar`].filter(Boolean).join(', ');
    return `• *${v.name}*${facts ? ` (${facts})` : ''}${url ? `\n  ${url}/villa/${v.id}` : ''}`;
  });
  return ['🏡 *Daftar villa*', ...lines, '', 'Ketik misalnya _cek Dinar 2 20-22 Des_ untuk melihat tanggal kosong.'].join('\n');
}

/** Status of one booking, for the guest who sent its code. */
export function bookingStatusText(b, s, now = new Date().toISOString()) {
  const head = `📋 *Kode booking ${bookingCode(b)}*\n${b.villaName}\n${fmtDay(b.checkin)} → ${fmtDay(b.checkout)} (${b.nights} malam)`;
  const body = {
    baru: 'Status: *permintaan survey diterima*. Admin akan menghubungi Anda untuk jadwal survey dan harga. Tanggal belum dikunci sampai DP dibayar.',
    'dp-masuk': b.holdUntil && b.holdUntil > now
      ? `Status: *DP diterima, sedang dicek admin*. Tanggal dikunci untuk Anda sampai ${fmtTime(b.holdUntil)} WIB. Konfirmasi akan dikirim di chat ini.`
      : 'Status: *DP sedang dicek admin*. Konfirmasi akan dikirim di chat ini secepatnya.',
    dikonfirmasi: `Status: *dikonfirmasi* ✅. Tanggal sudah terkunci untuk Anda.${b.total && b.dpAmount ? ` Sisa pembayaran ${rupiah(b.total - b.dpAmount)} dilunasi sebelum check-in.` : ' Sisa pembayaran dilunasi sebelum check-in.'} Check-in mulai jam ${s.checkin}.`,
    lunas: `Status: *lunas* ✅. Terima kasih! Check-in mulai jam ${s.checkin}, check-out jam ${s.checkout}.`,
    selesai: 'Status: *selesai*. Terima kasih sudah menginap bersama kami 🙏',
    batal: 'Status: *dibatalkan*. Bila ada pertanyaan, balas chat ini dan admin akan membantu.',
  }[b.status] || 'Admin akan mengecek pesanan Anda.';
  return `${head}\n\n${body}`;
}

/** The message sent to the guest when the admin changes the status in the admin panel. */
export function statusChangeText(b, s) {
  const code = bookingCode(b);
  const stay = `${b.villaName}, ${fmtDay(b.checkin)} → ${fmtDay(b.checkout)} (${b.nights} malam)`;
  if (b.status === 'dikonfirmasi') {
    const rest = b.total && b.dpAmount ? `Sisa pembayaran *${rupiah(b.total - b.dpAmount)}* dilunasi sebelum check-in.` : 'Sisa pembayaran dilunasi sebelum check-in.';
    return `✅ *DP dikonfirmasi*\nKode booking ${code}\n${stay}\n\nTerima kasih, DP Anda sudah kami terima dan tanggal sudah terkunci untuk Anda. ${rest} Check-in mulai jam ${s.checkin}.`;
  }
  if (b.status === 'lunas') return `✅ *Pembayaran lunas*\nKode booking ${code}\n${stay}\n\nTerima kasih! Check-in mulai jam ${s.checkin}, check-out jam ${s.checkout}. Sampai jumpa di Puncak 🌿`;
  if (b.status === 'batal') return `Pesanan dengan kode booking ${code} (${stay}) *dibatalkan*.\nBila ada pertanyaan, balas chat ini dan admin akan membantu.`;
  return null;
}

/** Free/booked answer for a stay, for the named villas or (none named) every villa. */
function availabilityText(stay, villas, bookings, s, now) {
  const head = `📅 *${fmtDay(stay.checkin)} → ${fmtDay(stay.checkout)}* (${stay.nights} malam)`;
  const line = (v) => {
    const probe = { villaId: v.id, checkin: stay.checkin, checkout: stay.checkout };
    if (!findClash(bookings.filter((b) => isBlocking(b, now)), probe)) {
      const price = process.env.BOT_SHOW_PRICES !== '0' && v.price ? ` · ${rupiah(v.price)}/malam${stay.nights > 1 ? ` (total ${rupiah(v.price * stay.nights)})` : ''}` : '';
      return `✅ ${v.name}: *kosong*${price}`;
    }
    const taken = bookedRanges(bookings.filter((b) => isBlocking(b, now)), v.id, stay.checkin).filter((r) => r[0] < stay.checkout);
    return `❌ ${v.name}: sudah terisi${taken.length ? ` (${taken.map(([a, b]) => `${fmtShort(a)}–${fmtShort(b)}`).join(', ')})` : ''}`;
  };
  const lines = villas.map(line);
  const free = lines.filter((l) => l.startsWith('✅')).length;
  const out = [head, ...lines];
  if (villas.length > 1 && !free) out.push('', 'Yah, semuanya udah keisi di tanggal itu kak. Coba geser tanggal, atau aku bantu cariin alternatif?');
  out.push('', free
    ? (process.env.BOT_SHOW_PRICES !== '0' && villas.some((v) => v.price)
      ? `Itu sesuai kalender ya kak, harga dasar bisa beda pas akhir pekan atau libur panjang. DP-nya ${s.dpPercent || 50}% buat kunci tanggal. Nanti aku pastikan lagi totalnya. Mau buat berapa orang?`
      : 'Itu sesuai kalender ya kak, nanti aku pastikan lagi sekalian kasih harganya. Mau dicek untuk berapa orang?')
    : 'Mau aku cekin tanggal lain kak?');
  const url = site(s);
  if (free && url) out.push(`Booking & DP online: ${url}/#pesan`);
  return out.join('\n');
}

const WANTS_ADMIN = /\b(admin|cs|customer service|operator|manusia|orang asli|telepon|telpon|nelpon)\b/;
const WANTS_QRIS = /\b(qris|rekening|rek|norek|transfer|tf|bayar|pembayaran|cara bayar|dp nya|dpnya)\b/;
const WANTS_INFO = /\b(info|informasi|check ?in|checkin|check ?out|checkout|jam masuk|jam keluar|lokasi|alamat|survey|survei|syarat|ketentuan|dp)\b/;
const WANTS_LIST = /\b(daftar villa|list villa|villa apa|pilihan villa|ada villa apa|katalog|villa nya apa|villanya apa)\b/;
const WANTS_MENU = /^(menu|halo+|hal+o|hai+|hi+|hello|p+|ping|assalamu.?alaikum|asw|permisi|selamat (pagi|siang|sore|malam)|pagi|siang|sore|malam|min|kak|gan|bot)\b/;
const ASKS_DATES = /\b(kosong|tersedia|available|ready|ada|cek|cekin|booking|book|sewa|pesan|nginap|menginap|check ?in|tanggal|tgl|survey|survei|dp)\b/;

/**
 * The reply to one incoming message, or null to stay silent (the admin answers).
 * Returns { text?, image?, caption?, link?: booking id, handoff?: true, intent }.
 */
export function replyTo(text, { content, bookings, now = new Date().toISOString(), today = todayWIB() }) {
  const c = withDefaults(content);
  const s = c.settings;
  const raw = String(text || '').trim();
  if (!raw) return null;
  const low = raw.toLowerCase();

  // 1. A booking code (the website's "Kode booking: A1B2C3D4", or the code alone).
  for (const m of raw.matchAll(/(?:^|[^0-9a-z])#?([0-9a-f]{8})(?![0-9a-z])/gi)) {
    const b = bookings.find((x) => x.id.slice(0, 8).toLowerCase() === m[1].toLowerCase());
    if (b) return { intent: 'code', text: bookingStatusText(b, s, now), link: b.id };
  }
  if (/kode\s*booking/i.test(raw)) return { intent: 'code-unknown', text: 'Hmm kode booking itu belum ketemu kak. Coba cek lagi 8 huruf/angkanya ya, nanti aku bantu cek juga 🙏' };

  // 2. "admin": the bot steps aside in this chat.
  if (WANTS_ADMIN.test(low) && raw.length < 120) {
    return { intent: 'admin', handoff: true, text: 'Siap kak, bentar ya 🙏' };
  }

  // 3. Free dates (also the website's survey / DP messages, which carry the villa and dates).
  const villasNamed = findVillas(raw, c.villas);
  const stay = findStay(withoutVillaNames(raw, c.villas), today);
  if (stay && (villasNamed.length || ASKS_DATES.test(low))) {
    if (stay.checkin < today) return { intent: 'dates-past', text: `Tanggal ${fmtDay(stay.checkin)} udah lewat kak 😅 Mau cek tanggal yang mana? Contoh: _cek Dinar 2 20-22 Des_` };
    let reply = availabilityText(stay, villasNamed.length ? villasNamed : c.villas, bookings, s, now);
    if (/survey|survei/i.test(raw) && /saya mau survey/i.test(raw)) reply = `Siap kak, permintaan survey-nya udah aku catat ya. Nanti aku kabarin jadwal survey sama harganya 🙏\n\n${reply}`;
    return { intent: 'dates', text: reply };
  }
  if (villasNamed.length && ASKS_DATES.test(low)) {
    return { intent: 'dates-missing', text: `Boleh kak, ${villasNamed.map((v) => v.name).join(' / ')} mau dicek buat tanggal berapa? Contoh: _cek ${villasNamed[0].name.replace(/^villa\s+/i, '')} 20-22 Des_` };
  }

  // 4. Villa list, payment, general info.
  if (WANTS_LIST.test(low)) return { intent: 'list', text: villaListText(c) };
  if (WANTS_QRIS.test(low)) return { intent: 'qris', image: s.qris, caption: qrisCaption(s) };
  if (WANTS_INFO.test(low)) return { intent: 'info', text: infoText(s) };

  // 5. A greeting: the menu.
  if (WANTS_MENU.test(low) && raw.length < 60) return { intent: 'menu', text: menuText(s) };
  return null;
}
