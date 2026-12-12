// Storage: Upstash Redis (REST) in production, JSON files in .data/ for local dev.
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { join } from 'node:path';

const REDIS_URL = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
const REDIS_TOKEN = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
export const IS_VERCEL = Boolean(process.env.VERCEL);
export const HAS_REDIS = Boolean(REDIS_URL && REDIS_TOKEN);

export class StorageError extends Error {}

async function redis(...command) {
  const res = await fetch(REDIS_URL, {
    method: 'POST',
    headers: { Authorization: `Bearer ${REDIS_TOKEN}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(command),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || data.error) throw new StorageError(`Redis: ${data.error || res.status}`);
  return data.result;
}

/* ---------- local file fallback ---------- */
const DATA_DIR = join(process.cwd(), '.data');
async function readLocal(name, fallback) {
  try { return JSON.parse(await readFile(join(DATA_DIR, name), 'utf8')); } catch { return fallback; }
}
async function writeLocal(name, value) {
  await mkdir(DATA_DIR, { recursive: true });
  await writeFile(join(DATA_DIR, name), JSON.stringify(value, null, 2));
}
function assertWritable() {
  if (!HAS_REDIS && IS_VERCEL) {
    throw new StorageError('Database belum terhubung. Hubungkan Upstash Redis di Vercel → Storage, lalu redeploy.');
  }
}

/* ---------- content ---------- */
const CONTENT_KEY = 'pz:content';

export async function getContent() {
  if (HAS_REDIS) {
    const raw = await redis('GET', CONTENT_KEY);
    return raw ? JSON.parse(raw) : null;
  }
  return readLocal('content.json', null);
}

export async function saveContent(content) {
  assertWritable();
  if (HAS_REDIS) await redis('SET', CONTENT_KEY, JSON.stringify(content));
  else await writeLocal('content.json', content);
}

/* ---------- bookings (hash: id -> JSON) ---------- */
const BOOKINGS_KEY = 'pz:bookings';

export async function listBookings() {
  if (HAS_REDIS) {
    const flat = (await redis('HGETALL', BOOKINGS_KEY)) || [];
    const out = [];
    for (let i = 1; i < flat.length; i += 2) { try { out.push(JSON.parse(flat[i])); } catch { /* skip corrupt */ } }
    return out;
  }
  return Object.values(await readLocal('bookings.json', {}));
}

export async function getBooking(id) {
  if (HAS_REDIS) {
    const raw = await redis('HGET', BOOKINGS_KEY, id);
    return raw ? JSON.parse(raw) : null;
  }
  return (await readLocal('bookings.json', {}))[id] || null;
}

export async function putBooking(booking) {
  assertWritable();
  if (HAS_REDIS) { await redis('HSET', BOOKINGS_KEY, booking.id, JSON.stringify(booking)); return; }
  const all = await readLocal('bookings.json', {});
  all[booking.id] = booking;
  await writeLocal('bookings.json', all);
}

export async function deleteBooking(id) {
  assertWritable();
  if (HAS_REDIS) { await redis('HDEL', BOOKINGS_KEY, id); return; }
  const all = await readLocal('bookings.json', {});
  delete all[id];
  await writeLocal('bookings.json', all);
}

/* ---------- simple fixed-window rate limit ---------- */
const localHits = new Map();
/** Current hit count for a key (without incrementing). */
export async function hitCount(key) {
  const k = `pz:rl:${key}`;
  if (HAS_REDIS) return Number(await redis('GET', k)) || 0;
  const e = localHits.get(k);
  return e && e.reset >= Date.now() ? e.n : 0;
}
/** Increments the key; returns false once the limit is exceeded. */
export async function rateLimit(key, limit, windowSec) {
  const k = `pz:rl:${key}`;
  if (HAS_REDIS) {
    const n = await redis('INCR', k);
    if (n === 1) await redis('EXPIRE', k, windowSec);
    return n <= limit;
  }
  const now = Date.now();
  const e = localHits.get(k);
  if (!e || e.reset < now) { localHits.set(k, { n: 1, reset: now + windowSec * 1000 }); return true; }
  e.n++;
  return e.n <= limit;
}

/** True at most once per window for a key (e.g. a cleanup that should not run on every request). */
export async function once(key, windowSec) {
  const k = `pz:once:${key}`;
  if (HAS_REDIS) return (await redis('SET', k, '1', 'NX', 'EX', windowSec)) === 'OK';
  const now = Date.now();
  const e = localHits.get(k);
  if (e && e.reset >= now) return false;
  localHits.set(k, { n: 1, reset: now + windowSec * 1000 });
  return true;
}

/* ---------- admin session epoch ---------- */
// Admin cookies issued before this moment (ms) are void: "Keluar dari semua perangkat".
const EPOCH_KEY = 'pz:session-epoch';
export async function getSessionEpoch() {
  if (HAS_REDIS) return Number(await redis('GET', EPOCH_KEY)) || 0;
  return Number((await readLocal('session.json', {})).epoch) || 0;
}
export async function bumpSessionEpoch() {
  assertWritable();
  const epoch = Date.now();
  if (HAS_REDIS) await redis('SET', EPOCH_KEY, String(epoch));
  else await writeLocal('session.json', { epoch });
  return epoch;
}

/* ---------- lock: one booking change at a time ---------- */
// Without it, two guests paying for the same dates at the same moment could both pass the
// "dates still free?" check before either booking is saved.
let localChain = Promise.resolve();
const pause = (ms) => new Promise((r) => setTimeout(r, ms));

/** Runs fn while holding the bookings lock (Redis SET NX, auto-expires after 10 s). */
export async function withBookingLock(fn) {
  if (!HAS_REDIS) {
    const run = localChain.then(fn, fn);
    localChain = run.catch(() => {});
    return run;
  }
  const key = 'pz:lock:bookings';
  const token = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
  for (let i = 0; ; i++) {
    if ((await redis('SET', key, token, 'NX', 'EX', 10)) === 'OK') break;
    if (i >= 30) throw new StorageError('Sedang banyak pesanan masuk. Coba kirim lagi sebentar lagi.');
    await pause(150);
  }
  try { return await fn(); }
  finally { if ((await redis('GET', key).catch(() => null)) === token) await redis('DEL', key).catch(() => {}); }
}
