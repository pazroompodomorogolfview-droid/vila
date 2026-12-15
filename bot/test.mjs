// `npm test`: the bot's replies, without WhatsApp or a database.
import assert from 'node:assert/strict';
import { findDates, findStay, findVillas, replyTo, statusChangeText } from './replies.js';
import { withDefaults } from '../lib/defaults.js';

const today = '2026-12-15';
const now = '2026-12-15T05:00:00.000Z';
const content = withDefaults(null);
const villas = content.villas;
content.villas.find((v) => v.id === 'dinar-2').price = 1500000;

// Dates
assert.deepEqual(findDates('20-22 Des', today), ['2026-12-20', '2026-12-22']);
assert.deepEqual(findDates('30 des - 2 jan', today), ['2026-12-30', '2027-01-02']);
assert.deepEqual(findDates('Check-in: Sen, 21 Des 2026\nCheck-out: Rab, 23 Des 2026 (2 malam)', today), ['2026-12-21', '2026-12-23']);
assert.deepEqual(findDates('tgl 20/12 sampai 22/12', today), ['2026-12-20', '2026-12-22']);
assert.deepEqual(findDates('5 jan', today), ['2027-01-05']); // past this year -> next year
assert.deepEqual(findDates('2026-12-24', today), ['2026-12-24']);
assert.deepEqual(findDates('harga 1.5 juta jam 14.00 wa 0851-2942-7471', today), []);
assert.deepEqual(findDates('besok', today), ['2026-12-16']);
assert.deepEqual(findStay('24 des 3 malam', today), { checkin: '2026-12-24', checkout: '2026-12-27', nights: 3 });

// Villas
assert.deepEqual(findVillas('cek dinar 2 dong', villas).map((v) => v.id), ['dinar-2']);
assert.deepEqual(findVillas('zio2 kosong?', villas).map((v) => v.id), ['zio-2']);
assert.deepEqual(findVillas('villa phinus ada?', villas).map((v) => v.id), ['phinus-1', 'phinus-2']);
assert.deepEqual(findVillas('Villa: Villa D Jayat', villas).map((v) => v.id), ['d-jayat']);

const booking = {
  id: 'a1b2c3d4-0000-4000-8000-000000000000', status: 'dp-masuk', name: 'Budi', villaId: 'dinar-2', villaName: 'Villa Dinar 2',
  checkin: '2026-12-20', checkout: '2026-12-22', nights: 2, total: 3000000, dpAmount: 1500000, holdUntil: '2026-12-15T17:00:00.000Z',
};
const ctx = { content, bookings: [booking], now, today };

// Booking code
let r = replyTo('Halo admin, saya sudah bayar DP.\nKode booking: A1B2C3D4\nVilla: Villa Dinar 2', ctx);
assert.equal(r.intent, 'code'); assert.equal(r.link, booking.id); assert.match(r.text, /sedang dicek admin/);
assert.equal(replyTo('kode booking saya FFFF0000', ctx).intent, 'code-unknown');

// Availability
r = replyTo('cek dinar 2 20-22 des', ctx);
assert.equal(r.intent, 'dates'); assert.match(r.text, /Dinar 2: sudah terisi \(20 Des–22 Des\)/);
assert.doesNotMatch(r.text, /Budi/); // never another guest's name
r = replyTo('cek dinar 2 22-24 des', ctx); // the checkout day is free for the next guest
assert.match(r.text, /Dinar 2: \*kosong\* · Rp1\.500\.000\/malam \(total Rp3\.000\.000\)/);
r = replyTo('yang kosong 21 des?', ctx);
assert.match(r.text, /Nadira: \*kosong\*/); assert.match(r.text, /Dinar 2: sudah terisi/);
assert.equal(replyTo('cek dinar 2 1 des', ctx).intent, 'dates'); // "1 des" = next year's
assert.equal(replyTo('cek dinar 2', ctx).intent, 'dates-missing');
// An expired hold no longer blocks.
assert.match(replyTo('cek dinar 2 20-22 des', { ...ctx, now: '2026-12-16T00:00:00.000Z' }).text, /kosong/);
// The website survey message
r = replyTo('Halo admin villapuncak_paz, saya mau survey villa dulu sebelum DP.\nVilla: Villa Nadira\nCheck-in: Kam, 24 Des 2026\nCheck-out: Sab, 26 Des 2026 (2 malam)\nJumlah tamu: 10\nNama: Ani', ctx);
assert.match(r.text, /permintaan survey/); assert.match(r.text, /Nadira: \*kosong\*/);

// Other intents
assert.equal(replyTo('mau bicara sama admin', ctx).handoff, true);
assert.equal(replyTo('Halo', ctx).intent, 'menu');
assert.equal(replyTo('Assalamualaikum kak', ctx).intent, 'menu');
assert.equal(replyTo('minta norek / qris', ctx).intent, 'qris');
assert.equal(replyTo('jam check in jam berapa ya', ctx).intent, 'info');
assert.equal(replyTo('daftar villa', ctx).intent, 'list');
assert.equal(replyTo('oke siap terima kasih banyak', ctx), null); // the admin carries the chat

// Status messages
assert.match(statusChangeText({ ...booking, status: 'dikonfirmasi' }, content.settings), /Rp1\.500\.000/);
assert.equal(statusChangeText({ ...booking, status: 'selesai' }, content.settings), null);

console.log('Semua tes bot lulus.');
