// POST /api/bookings — public booking request from the website form.
// GET / PATCH / DELETE — admin: list, update status/notes, delete.
import { randomUUID } from 'node:crypto';
import { getContent, listBookings, getBooking, putBooking, deleteBooking, rateLimit } from '../lib/store.js';
import { withDefaults } from '../lib/defaults.js';
import { json, fail, readJson, handle, requireAdmin, clientIp, HttpError } from '../lib/http.js';

const STATUSES = ['baru', 'dikonfirmasi', 'lunas', 'selesai', 'batal'];
const ISO = /^\d{4}-\d{2}-\d{2}$/;
const str = (v, max) => String(v ?? '').trim().slice(0, max);
const parse = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(Date.UTC(y, m - 1, d)); };

export const POST = handle(async (request) => {
  const b = await readJson(request, 5000);
  if (b.website) return json({ ok: true }); // honeypot: silently ignore bots
  if (!(await rateLimit(`book:${clientIp(request)}`, 10, 3600))) return fail('Terlalu banyak permintaan.', 429);

  const name = str(b.name, 80);
  const phone = str(b.phone, 20);
  if (name.length < 2) throw new HttpError('Nama wajib diisi.');
  if (!/^[0-9+\s-]{9,16}$/.test(phone)) throw new HttpError('Nomor WhatsApp tidak valid.');
  if (!ISO.test(b.checkin) || !ISO.test(b.checkout)) throw new HttpError('Tanggal tidak valid.');
  const ci = parse(b.checkin), co = parse(b.checkout);
  const nights = Math.round((co - ci) / 864e5);
  if (nights < 1 || nights > 90) throw new HttpError('Rentang tanggal tidak valid.');

  // Recompute the price on the server from current rates (never trust the browser).
  const content = withDefaults(await getContent());
  const room = content.rooms.find((r) => r.id === b.room);
  if (!room) throw new HttpError('Tipe kamar tidak ditemukan.');
  let total = 0;
  for (let i = 0; i < nights; i++) {
    const day = new Date(ci.getTime() + i * 864e5).getUTCDay();
    total += day === 5 || day === 6 ? room.weekend : room.weekday;
  }

  const booking = {
    id: randomUUID(),
    createdAt: new Date().toISOString(),
    status: 'baru',
    name, phone,
    roomId: room.id, roomName: room.name,
    checkin: b.checkin, checkout: b.checkout, nights,
    guests: Math.max(1, Math.min(50, Number(b.guests) || 1)),
    notes: str(b.notes, 300),
    estimate: total,
    adminNote: '',
  };
  await putBooking(booking);
  return json({ ok: true, id: booking.id }, 201);
});

export const GET = handle(async (request) => {
  requireAdmin(request);
  const list = (await listBookings()).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  return json({ bookings: list, statuses: STATUSES });
});

export const PATCH = handle(async (request) => {
  requireAdmin(request);
  const { id, status, adminNote } = await readJson(request, 5000);
  const booking = await getBooking(String(id));
  if (!booking) throw new HttpError('Reservasi tidak ditemukan.', 404);
  if (status !== undefined) {
    if (!STATUSES.includes(status)) throw new HttpError('Status tidak valid.');
    booking.status = status;
  }
  if (adminNote !== undefined) booking.adminNote = str(adminNote, 1000);
  booking.updatedAt = new Date().toISOString();
  await putBooking(booking);
  return json({ ok: true, booking });
});

export const DELETE = handle(async (request) => {
  requireAdmin(request);
  const id = new URL(request.url).searchParams.get('id');
  if (!id) throw new HttpError('ID wajib diisi.');
  await deleteBooking(id);
  return json({ ok: true });
});
