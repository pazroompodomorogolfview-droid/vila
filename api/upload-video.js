// POST /api/upload-video — issues a one-time token so the admin's browser can upload
// a video straight to Vercel Blob (videos are larger than the 4.5 MB function limit).
import { handleUpload } from '@vercel/blob/client';
import { json, fail, handle, requireAdmin, HttpError } from '../lib/http.js';

const TYPES = ['video/mp4', 'video/webm', 'video/quicktime'];
const MAX = 300 * 1024 * 1024; // 300 MB

export const POST = handle(async (request) => {
  await requireAdmin(request);
  if (!process.env.BLOB_READ_WRITE_TOKEN) {
    return fail('Unggah video butuh Vercel Blob (aktif di website online). Untuk sementara, tempel link YouTube.', 503);
  }
  const body = await request.json().catch(() => null);
  if (body?.type !== 'blob.generate-client-token') return fail('Permintaan tidak valid.');
  const result = await handleUpload({
    request,
    body,
    onBeforeGenerateToken: async (pathname) => {
      if (!/^videos\/[\w.-]+$/.test(pathname)) throw new HttpError('Nama file tidak valid.');
      return { allowedContentTypes: TYPES, maximumSizeInBytes: MAX, addRandomSuffix: true, cacheControlMaxAge: 31536000 };
    },
  });
  return json(result);
});
