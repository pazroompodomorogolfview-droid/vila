// POST /api/auth — login. DELETE — logout (?all=1: every device). GET — session status.
import { rateLimit, hitCount, bumpSessionEpoch } from '../lib/store.js';
import { json, fail, readJson, handle, isAdmin, requireAdmin, adminPassword, safeEqual, sessionCookie, clearCookie, clientIp } from '../lib/http.js';

export const GET = handle(async (request) =>
  json({ loggedIn: await isAdmin(request), configured: Boolean(adminPassword()), defaultPassword: !process.env.ADMIN_PASSWORD && Boolean(adminPassword()) }));

export const POST = handle(async (request) => {
  const expected = adminPassword();
  if (!expected) return fail('ADMIN_PASSWORD belum diatur di Vercel → Settings → Environment Variables.', 503);
  // Only failed attempts count: 8 wrong passwords per IP locks login for 15 minutes.
  const key = `login:${clientIp(request)}`;
  const locked = 'Terlalu banyak percobaan gagal. Coba lagi dalam 15 menit.';
  if ((await hitCount(key)) >= 8) return fail(locked, 429);
  const { password } = await readJson(request, 2000);
  if (!password || !safeEqual(password, expected)) {
    return (await rateLimit(key, 8, 900)) ? fail('Password salah.', 401) : fail(locked, 429);
  }
  return json({ ok: true }, 200, { 'Set-Cookie': sessionCookie(request) });
});

export const DELETE = handle(async (request) => {
  if (new URL(request.url).searchParams.get('all') === '1') {
    await requireAdmin(request); // only a logged-in admin may sign everyone out
    await bumpSessionEpoch();
  }
  return json({ ok: true }, 200, { 'Set-Cookie': clearCookie() });
});
