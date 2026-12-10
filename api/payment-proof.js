// POST /api/payment-proof — public: a guest uploads the photo/screenshot of their DP transfer.
// Body: raw image bytes (the browser shrinks it first). Returns { url } to send with the booking.
// The file gets a long random name, so only the guest and the admin (via the booking) know it.
import { randomBytes } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { IS_VERCEL, rateLimit } from '../lib/store.js';
import { json, fail, handle, clientIp } from '../lib/http.js';

const MAX = 4 * 1024 * 1024; // Vercel functions accept bodies up to 4.5 MB

/** Real image type from the first bytes (the Content-Type header is not trusted). */
function sniff(buf) {
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return ['jpg', 'image/jpeg'];
  if (buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return ['png', 'image/png'];
  if (buf.toString('ascii', 0, 4) === 'RIFF' && buf.toString('ascii', 8, 12) === 'WEBP') return ['webp', 'image/webp'];
  return null;
}

export const POST = handle(async (request) => {
  if (!(await rateLimit(`proof:${clientIp(request)}`, 6, 3600))) return fail('Terlalu banyak unggahan. Coba lagi nanti atau kirim bukti lewat WhatsApp.', 429);
  const buf = Buffer.from(await request.arrayBuffer());
  if (!buf.length) return fail('File kosong.');
  if (buf.length > MAX) return fail('Gambar terlalu besar (maks 4 MB).', 413);
  const kind = sniff(buf);
  if (!kind) return fail('Bukti transfer harus berupa foto atau screenshot (JPG, PNG, atau WebP).', 415);
  const [ext, type] = kind;
  const name = `proofs/${Date.now()}-${randomBytes(12).toString('hex')}.${ext}`;

  if (process.env.BLOB_READ_WRITE_TOKEN) {
    const { put } = await import('@vercel/blob');
    const blob = await put(name, buf, { access: 'public', contentType: type, addRandomSuffix: false });
    return json({ url: blob.url }, 201);
  }
  if (IS_VERCEL) return fail('Penyimpanan belum terhubung. Kirim bukti transfer lewat WhatsApp admin.', 503);
  await mkdir(join(process.cwd(), 'uploads', 'proofs'), { recursive: true });
  await writeFile(join(process.cwd(), 'uploads', name), buf);
  return json({ url: `/uploads/${name}` }, 201);
});
