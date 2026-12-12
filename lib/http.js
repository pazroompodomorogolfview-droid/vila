// HTTP helpers + admin session auth (HMAC-signed cookie, no database needed).
import { createHmac, createHash, timingSafeEqual } from 'node:crypto';
import { IS_VERCEL, getSessionEpoch } from './store.js';

export const json = (data, status = 200, headers = {}) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...headers },
  });

export const fail = (message, status = 400) => json({ error: message }, status);

export async function readJson(request, maxBytes = 200_000) {
  const text = await request.text();
  if (text.length > maxBytes) throw new HttpError('Data terlalu besar.', 413);
  try { return JSON.parse(text || '{}'); } catch { throw new HttpError('JSON tidak valid.', 400); }
}

export class HttpError extends Error {
  constructor(message, status = 400) { super(message); this.status = status; }
}

export function clientIp(request) {
  return (request.headers.get('x-forwarded-for') || '').split(',')[0].trim() || request.headers.get('x-real-ip') || 'local';
}

/* ---------- admin auth ---------- */
const COOKIE = 'pz_admin';
const SESSION_DAYS = 7;

export function adminPassword() {
  if (process.env.ADMIN_PASSWORD) return process.env.ADMIN_PASSWORD;
  return IS_VERCEL ? null : 'admin123'; // local development only
}

function secret() {
  return process.env.SESSION_SECRET || createHash('sha256').update(`pz-session:${adminPassword()}`).digest('hex');
}
const sign = (value) => createHmac('sha256', secret()).update(value).digest('base64url');

export function safeEqual(a, b) {
  const ha = createHash('sha256').update(String(a)).digest();
  const hb = createHash('sha256').update(String(b)).digest();
  return timingSafeEqual(ha, hb);
}

/** Shorter than this, ADMIN_PASSWORD can be guessed by an attacker using many IP addresses. */
export const MIN_PASSWORD = 12;
export const weakPassword = () => Boolean(process.env.ADMIN_PASSWORD) && process.env.ADMIN_PASSWORD.length < MIN_PASSWORD;

// Cookie value: <issued-at>.<expires>.<signature>. "Keluar dari semua perangkat" moves the session
// epoch forward, which voids every cookie issued before it, on any device.
export function sessionCookie(request) {
  const iat = Date.now();
  const exp = iat + SESSION_DAYS * 864e5;
  const value = `${iat}.${exp}.${sign(`${iat}.${exp}`)}`;
  const secure = new URL(request.url).protocol === 'https:' ? '; Secure' : '';
  return `${COOKIE}=${value}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${SESSION_DAYS * 86400}${secure}`;
}
export const clearCookie = () => `${COOKIE}=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0`;

export async function isAdmin(request) {
  if (!adminPassword()) return false;
  const cookie = request.headers.get('cookie') || '';
  const m = cookie.match(new RegExp(`(?:^|;\\s*)${COOKIE}=([^;]+)`));
  if (!m) return false;
  const [iat, exp, sig] = m[1].split('.');
  if (!iat || !exp || !sig || Number(exp) < Date.now()) return false;
  if (!safeEqual(sig, sign(`${iat}.${exp}`))) return false;
  return Number(iat) >= await getSessionEpoch();
}

/** Throws unless the request comes from a logged-in admin. Mutations also
 *  need the custom header, which cross-site forms cannot send (CSRF guard). */
export async function requireAdmin(request) {
  if (!(await isAdmin(request))) throw new HttpError('Sesi berakhir. Silakan login kembali.', 401);
  if (request.method !== 'GET' && request.headers.get('x-pz-admin') !== '1') throw new HttpError('Permintaan ditolak.', 403);
}

/** Wrap a handler so thrown errors become JSON responses. */
export const handle = (fn) => async (request) => {
  try { return await fn(request); }
  catch (err) {
    if (err instanceof HttpError) return fail(err.message, err.status);
    if (err?.name === 'StorageError') return fail(err.message, 503);
    console.error(err);
    return fail('Terjadi kesalahan pada server.', 500);
  }
};
