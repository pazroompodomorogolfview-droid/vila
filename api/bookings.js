// POST /api/bookings — public request from the website form: "survey" (no payment, dates stay
// open) or "dp" (DP paid by QRIS, proof uploaded: the dates are held as "dp-masuk").
// GET / PATCH / DELETE — admin: list, update status/notes, delete.
import { randomUUID, createHmac } from 'node:crypto';
import { getContent, listBookings, getBooking, putBooking, deleteBooking, rateLimit, withBookingLock } from '../lib/store.js';
import { withDefaults } from '../lib/defaults.js';
import { json, fail, readJson, handle, requireAdmin, clientIp, HttpError } from '../lib/http.js';
import { BLOCKING, findClash, isBlocking, holdUntil, todayWIB } from '../lib/availability.js';
import { isProof, deleteProof, sweepOrphanProofs } from '../lib/proofs.js';
import { notifyAdmin } from '../lib/notify.js';

const STATUSES = ['baru', 'dp-masuk', 'dikonfirmasi', 'lunas', 'selesai', 'batal'];
const str = (v, max) => String(v ?? '').trim().slice(0, max);
const parse = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(Date.UTC(y, m - 1, d)); };
/** A real calendar day as YYYY-MM-DD (31 February and the like are refused). */
const isDate = (s) => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && parse(s).toISOString().slice(0, 10) === s;
const fmt = (iso) => parse(iso).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', timeZone: 'UTC' });
/** One person (IP) may hold at most this many unconfirmed DPs at once: a random picture uploaded
 *  as "proof" must not be enough to strike out a whole calendar. */
const MAX_OPEN_DP = 2;
/** Who sent a booking, without storing the raw IP address (keyed, so it cannot be reversed). */
const ipTag = (request) => createHmac('sha256', `pz-ip:${process.env.SESSION_SECRET || process.env.ADMIN_PASSWORD || ''}`).update(clientIp(request)).digest('hex').slice(0, 16);
const clashError = (c) => new HttpError(`Tanggal bentrok dengan pesanan ${c.name} (${fmt(c.checkin)}–${fmt(c.checkout)}). Batalkan atau ubah pesanan itu dulu.`, 409);

export const POST = handle(async (request) => {
  const b = await readJson(request, 5000);
  // Admin "Tutup tanggal": a booking made outside the website (WhatsApp, phone, other platforms).
  const manual = b.manual === true;
  if (manual) await requireAdmin(request);
  else {
    if (b.website) return json({ ok: true }); // honeypot: silently ignore bots
    if (!(await rateLimit(`book:${clientIp(request)}`, 10, 3600))) return fail('Terlalu banyak permintaan.', 429);
  }

  const name = str(b.name, 80);
  // The website form has no phone field (the guest is already chatting on WhatsApp); kept optional.
  const phone = str(b.phone, 20);
  if (name.length < 2) throw new HttpError('Nama wajib diisi.');
  if (phone && !/^[0-9+\s-]{9,16}$/.test(phone)) throw new HttpError('Nomor WhatsApp tidak valid.');
  if (!isDate(b.checkin) || !isDate(b.checkout)) throw new HttpError('Tanggal tidak valid.');
  const ci = parse(b.checkin), co = parse(b.checkout);
  const nights = Math.round((co - ci) / 864e5);
  if (nights < 1 || nights > 90) throw new HttpError('Rentang tanggal tidak valid.');
  // Guests book from today (WIB) on. The admin may also record a stay that already began.
  if (manual ? b.checkout < todayWIB() : b.checkin < todayWIB()) throw new HttpError('Tanggal check-in sudah lewat. Pilih mulai hari ini.');

  // Empty villa = "Belum tahu, minta rekomendasi admin".
  const content = withDefaults(await getContent());
  const villa = b.villa ? content.villas.find((v) => v.id === b.villa) : null;
  if (b.villa && !villa) throw new HttpError('Villa tidak ditemukan.');
  if (manual && !villa) throw new HttpError('Pilih villa yang tanggalnya ditutup.');
  const type = manual ? 'admin' : b.type === 'dp' ? 'dp' : 'survey';
  const proofUrl = type === 'dp' ? String(b.proofUrl || '') : '';
  if (type === 'dp') {
    if (!villa) throw new HttpError('Pilih villa dulu untuk membayar DP.');
    if (!isProof(proofUrl)) throw new HttpError('Unggah bukti transfer DP dulu.');
  }
  const surveyDate = type === 'survey' && isDate(b.surveyDate) && b.surveyDate >= todayWIB() ? b.surveyDate : '';
  const status = manual ? (BLOCKING.includes(b.status) ? b.status : 'dikonfirmasi') : type === 'dp' ? 'dp-masuk' : 'baru';
  // DP amount from the villa's price (the client's number is never trusted).
  const s = content.settings;
  const total = villa && villa.price ? villa.price * nights : null;
  const dpAmount = total ? Math.round((total * (s.dpPercent || 50)) / 100) : null;

  const booking = {
    id: randomUUID(),
    createdAt: new Date().toISOString(),
    status,
    name, phone,
    villaId: villa ? villa.id : '',
    villaName: villa ? villa.name : 'Minta rekomendasi admin',
    checkin: b.checkin, checkout: b.checkout, nights,
    guests: Math.max(1, Math.min(500, Math.round(Number(b.guests)) || 1)),
    notes: str(b.notes, 400),
    adminNote: manual ? str(b.adminNote, 1000) : '',
    type,
    ...(type === 'dp' && { proofUrl, total, dpAmount, dpPercent: s.dpPercent || 50, holdUntil: holdUntil(s.holdHours) }),
    ...(surveyDate && { surveyDate }),
    ...(manual ? { source: 'admin' } : { ipTag: ipTag(request) }),
  };

  // Dates already struck out on the calendar cannot be requested (or closed twice). The check
  // and the save run under one lock, so two guests cannot take the same nights at once.
  await withBookingLock(async () => {
    const all = villa ? await listBookings() : [];
    if (type === 'dp' && all.filter((x) => x.ipTag === booking.ipTag && isBlocking(x) && x.status === 'dp-masuk').length >= MAX_OPEN_DP) {
      throw new HttpError('Anda masih punya DP yang menunggu konfirmasi admin. Hubungi admin via WhatsApp untuk pesanan berikutnya.', 429);
    }
    const clash = findClash(all, booking);
    if (clash) {
      if (manual) throw clashError(clash);
      throw new HttpError(type === 'dp'
        ? 'Maaf, tanggal ini baru saja dipesan tamu lain. Hubungi admin via WhatsApp: DP Anda dikembalikan penuh atau dipindah ke tanggal lain.'
        : 'Sebagian tanggal itu sudah dipesan. Pilih tanggal yang belum dicoret di kalender.', 409);
    }
    await putBooking(booking);
  });
  if (!manual) await notifyAdmin(booking, s, new URL(request.url).origin); // email the admin (if set up)
  // Short code the guest can quote on WhatsApp.
  return json({ ok: true, id: booking.id, code: booking.id.slice(0, 8).toUpperCase(), status, dpAmount, ...(manual && { booking }) }, 201);
});

export const GET = handle(async (request) => {
  await requireAdmin(request);
  const list = (await listBookings()).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  await sweepOrphanProofs(list);
  // The guest's IP tag only serves the limit above: it never leaves the server.
  return json({ bookings: list.map(({ ipTag: _, ...b }) => b), statuses: STATUSES });
});

export const PATCH = handle(async (request) => {
  await requireAdmin(request);
  const { id, status, adminNote, villa } = await readJson(request, 5000);
  const content = villa ? withDefaults(await getContent()) : null;
  const booking = await withBookingLock(async () => {
    const booking = await getBooking(String(id));
    if (!booking) throw new HttpError('Reservasi tidak ditemukan.', 404);
    if (villa !== undefined) { // assign a villa (e.g. a "minta rekomendasi" request)
      if (villa === '') { booking.villaId = ''; booking.villaName = 'Minta rekomendasi admin'; }
      else {
        const v = content.villas.find((x) => x.id === villa);
        if (!v) throw new HttpError('Villa tidak ditemukan.');
        booking.villaId = v.id; booking.villaName = v.name;
      }
    }
    if (status !== undefined) {
      if (!STATUSES.includes(status)) throw new HttpError('Status tidak valid.');
      booking.status = status;
      delete booking.holdUntil; // the admin has decided: the 24-hour hold no longer applies
    }
    if (isBlocking(booking)) {
      const clash = findClash(await listBookings(), booking, booking.id);
      if (clash) throw clashError(clash);
    }
    if (adminNote !== undefined) booking.adminNote = str(adminNote, 1000);
    booking.updatedAt = new Date().toISOString();
    await putBooking(booking);
    return booking;
  });
  const { ipTag: _, ...safe } = booking;
  return json({ ok: true, booking: safe });
});

export const DELETE = handle(async (request) => {
  await requireAdmin(request);
  const id = new URL(request.url).searchParams.get('id');
  if (!id) throw new HttpError('ID wajib diisi.');
  const booking = await getBooking(id);
  await deleteBooking(id);
  if (booking?.proofUrl) await deleteProof(booking.proofUrl); // the transfer photo goes with it
  return json({ ok: true });
});
