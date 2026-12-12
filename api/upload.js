// POST /api/upload — admin image upload. Body: raw image bytes (browser compresses first).
// Production: Vercel Blob. Local dev: saved to ./uploads/.
import { randomBytes } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { IS_VERCEL } from '../lib/store.js';
import { json, fail, handle, requireAdmin } from '../lib/http.js';

const TYPES = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/avif': 'avif' };
const MAX = 4 * 1024 * 1024; // Vercel functions accept bodies up to 4.5 MB

export const POST = handle(async (request) => {
  await requireAdmin(request);
  const type = (request.headers.get('content-type') || '').split(';')[0].trim();
  const ext = TYPES[type];
  if (!ext) return fail('Format gambar harus JPG, PNG, WebP, atau AVIF.', 415);
  const buf = Buffer.from(await request.arrayBuffer());
  if (!buf.length) return fail('File kosong.');
  if (buf.length > MAX) return fail('Gambar terlalu besar (maks 4 MB).', 413);
  const name = `uploads/${Date.now()}-${randomBytes(6).toString('hex')}.${ext}`;

  if (process.env.BLOB_READ_WRITE_TOKEN) {
    const { put } = await import('@vercel/blob');
    const blob = await put(name, buf, { access: 'public', contentType: type, addRandomSuffix: false, cacheControlMaxAge: 31536000 });
    return json({ url: blob.url }, 201);
  }
  if (IS_VERCEL) return fail('Penyimpanan foto belum terhubung. Hubungkan Vercel Blob di tab Storage, lalu redeploy.', 503);
  await mkdir(join(process.cwd(), 'uploads'), { recursive: true });
  await writeFile(join(process.cwd(), name), buf);
  return json({ url: `/${name}` }, 201);
});
